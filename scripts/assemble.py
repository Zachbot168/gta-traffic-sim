"""Cut the video to the recorded voiceover.

    python3 scripts/assemble.py            # every section that has voice files
    python3 scripts/assemble.py Hook       # only sections whose name starts with this

Voice files live in recordings/voice/<shot id>.m4a (or .wav). For each one this script
  1. trims the silence at both ends, removes hum and hiss, and levels the voice,
  2. writes storyboard/timing.json: how long each clip is, and when each stretch of the line
     is spoken (from scripts/transcribe.py), so camera moves and animations follow the words,
  3. re-records the clips for those sections at the new lengths,
  4. lays the voice over each clip and joins them into deliver/<section>.mp4,
  5. and, once every section exists, joins those into deliver/full-video.mp4.
Shots with no voice file yet keep their script timing and stay silent.
Needs ffmpeg and the same setup as `npm run record`.
"""
import json
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
VOICE = ROOT / "recordings" / "voice"
CLEAN = ROOT / "out" / "voice"
CLIPS = ROOT / "recordings"
PARTS = ROOT / "out" / "parts"
DELIVER = ROOT / "deliver"
TIMING = ROOT / "storyboard" / "timing.json"
WORDS = ROOT / "out" / "words"
WPS = 2.5  # the pace every shot was designed at
LEAD = 0.30  # seconds of picture before the voice starts
TAIL = 0.50  # seconds of picture after the voice ends
FILTER = (
    "highpass=f=80,"
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,"
    "afftdn=nr=10:nf=-55"
)
LOUDNESS = -16.0  # LUFS, about what YouTube plays at


def run(*cmd: str) -> str:
    return subprocess.run(cmd, check=True, capture_output=True, text=True, cwd=ROOT).stdout


def length(path: Path) -> float:
    return float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)))


def anchors(heard: dict, spoken: float, n_words: int) -> list[list[float]]:
    """Pairs of (time in the clip, time in the shot as designed).

    Each shot's camera moves, animation steps and events were placed assuming the line is read
    evenly at 2.5 words a second from the first frame. These pairs say when each stretch of the
    line was really spoken, so the recorder can run those things on the voice's clock.
    """
    cues = heard["cues"]
    pts = [(LEAD + t, k / WPS) for k, t in enumerate(cues) if t is not None]
    keep: list[tuple[float, float]] = []
    for i, (t, s) in enumerate(pts):
        # Every fourth matched word is enough, and keeps the clock from jumping at each pause.
        if i % 4 and i != len(pts) - 1:
            continue
        if keep and (t <= keep[-1][0] + 0.2 or s <= keep[-1][1]):
            continue
        keep.append((t, s))
    end = (LEAD + spoken, n_words / WPS)
    if not keep or end[0] > keep[-1][0] + 0.2:
        keep.append(end)
    if keep[0][1] > 0:
        keep.insert(0, (max(0.0, keep[0][0] - keep[0][1]), 0.0)) if keep[0][0] - keep[0][1] > 0 else keep.insert(0, (0.0, 0.0))
    return [[round(t, 3), round(s, 3)] for t, s in keep]


def speech_end(path: Path) -> float:
    """Where the talking stops. A take can run on in silence, or end on the tap that stopped it."""
    raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(path), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"], capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32) / 32768
    frame = 800  # 50 ms
    n = len(x) // frame
    level = 20 * np.log10(np.sqrt((x[: n * frame].reshape(n, frame) ** 2).mean(1)) + 1e-9)
    loud = level > max(-45.0, np.percentile(level, 95) - 30)
    # Speech is a run of loud frames; a lone click is not.
    run_len = np.convolve(loud.astype(int), np.ones(4, dtype=int), mode="same")
    idx = np.nonzero(run_len >= 3)[0]
    return float(min(len(x) / 16000, (idx[-1] + 2) * 0.05 + 0.15)) if len(idx) else len(x) / 16000


def stamp(t: float) -> str:
    ms = round(t * 1000)
    return f"{ms // 3600000:02d}:{ms // 60000 % 60:02d}:{ms // 1000 % 60:02d},{ms % 1000:03d}"


def captions(shots: list[dict], voiced: dict[str, Path]) -> None:
    """deliver/captions.srt: the script, timed to when each phrase is spoken in the full video."""
    blocks = []
    at = 0.0
    for shot in shots:
        part = PARTS / f"{shot['id']}.mp4"
        cues_file = WORDS / f"{shot['id']}.json"
        if shot["id"] in voiced and cues_file.exists():
            tokens = shot["vo"].split()
            # One cue per scripted word that has letters or digits in it, in order.
            cues = json.loads(cues_file.read_text())["cues"]
            stop = speech_end(voiced[shot["id"]])
            times: list[float | None] = [None] * len(tokens)
            # Map token i to the cue of its first counted word.
            idx = 0
            for i, tok in enumerate(tokens):
                n = len([p for p in re.sub(r"-", " ", tok).split() if re.sub(r"[^a-z0-9']", "", p.lower())])
                if n and idx < len(cues):
                    times[i] = cues[idx]
                idx += n
            # Fill gaps by spreading evenly between known neighbours.
            known = [(i, t) for i, t in enumerate(times) if t is not None]
            if not known:
                at += length(part)
                continue
            known = [(-1, max(0.0, known[0][1] - 0.4 * (known[0][0] + 1)))] + known + [(len(tokens), stop)]
            for (i0, t0), (i1, t1) in zip(known, known[1:]):
                for i in range(i0 + 1, i1):
                    times[i] = t0 + (t1 - t0) * (i - i0) / (i1 - i0)
            # Break into short lines at punctuation, or after eight words.
            line: list[str] = []
            start = 0.0
            for i, tok in enumerate(tokens):
                if not line:
                    start = times[i]
                line.append(tok)
                last = i == len(tokens) - 1
                if last or (tok[-1] in ".?!" and len(line) >= 3) or (tok[-1] == "," and len(line) >= 5) or len(line) >= 8:
                    end = stop if last else times[i + 1]
                    blocks.append((at + LEAD + start, at + LEAD + max(end, start + 0.6), " ".join(line)))
                    line = []
        at += length(part)
    out = DELIVER / "captions.srt"
    out.write_text("".join(f"{n}\n{stamp(a)} --> {stamp(min(b, blocks[n][0]) if n < len(blocks) else b)}\n{text}\n\n" for n, (a, b, text) in enumerate(blocks, 1)))
    print(f"captions -> {out.relative_to(ROOT)}  {len(blocks)} lines")


def slug(section: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", section.lower()).strip("-")


def main() -> None:
    wanted = sys.argv[1:]
    run("npm", "run", "storyboard")
    shots = json.loads((ROOT / "out" / "storyboard.json").read_text())
    for d in (CLEAN, PARTS, DELIVER):
        d.mkdir(parents=True, exist_ok=True)
    timing = json.loads(TIMING.read_text()) if TIMING.exists() else {}

    voiced: dict[str, Path] = {}
    for shot in shots:
        src = next((VOICE / f"{shot['id']}{ext}" for ext in (".m4a", ".wav") if (VOICE / f"{shot['id']}{ext}").exists()), None)
        if src is None:
            continue
        out = CLEAN / f"{shot['id']}.wav"
        if not out.exists() or out.stat().st_mtime < src.stat().st_mtime:
            # One fixed gain per take. A leveller that rides the volume would pull the room noise up in every pause.
            tmp = CLEAN / f"{shot['id']}.tmp.wav"
            run("ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", FILTER, "-ar", "48000", "-ac", "1", str(tmp))
            stats = subprocess.run(["ffmpeg", "-hide_banner", "-i", str(tmp), "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
            measured = float(re.findall(r"I:\s+(-?[0-9.]+) LUFS", stats)[-1])
            gain = LOUDNESS - measured
            run("ffmpeg", "-v", "error", "-y", "-i", str(tmp), "-af", f"volume={gain:.2f}dB,alimiter=limit=0.84:level=disabled", "-ar", "48000", "-ac", "1", str(out))
            tmp.unlink()
        voiced[shot["id"]] = out
        spoken = speech_end(out)
        n_words = len(re.sub(r"-", " ", shot["vo"]).split())
        authored = shot["seconds"]  # the length the shot was designed at, speech assumed to start at 0
        # After the last word: a short beat, or for a shot with a set length (a chase that has to
        # play out, a silent reveal) whatever its design left after the line.
        fixed = shot.get("fixed")
        after = max(TAIL, fixed - n_words / WPS) if fixed else TAIL
        entry = {"seconds": round((LEAD + spoken + after) * 30) / 30}
        cues = WORDS / f"{shot['id']}.json"
        if cues.exists():
            entry["anchors"] = anchors(json.loads(cues.read_text()), spoken, n_words)
        timing[shot["id"]] = entry
    TIMING.write_text(json.dumps(dict(sorted(timing.items())), indent=2) + "\n")

    sections: dict[str, list[dict]] = {}
    for shot in shots:
        sections.setdefault(shot["section"], []).append(shot)
    for name, group in sections.items():
        if wanted and not any(name.lower().startswith(w.lower()) for w in wanted):
            continue
        if not any(s["id"] in voiced for s in group):
            continue
        ids = [s["id"] for s in group]
        print(f"{name}: recording {len(ids)} clips")
        run("npm", "run", "record", "--", *ids)
        listing = []
        for s in group:
            clip = CLIPS / f"{s['id']}.mp4"
            part = PARTS / f"{s['id']}.mp4"
            dur = length(clip)
            if s["id"] in voiced:
                stop = speech_end(voiced[s["id"]])
                audio = ["-i", str(voiced[s["id"]]), "-af", f"atrim=0:{stop:.3f},afade=t=out:st={max(0, stop - 0.08):.3f}:d=0.08,adelay={int(LEAD * 1000)}:all=1,apad"]
            else:
                audio = ["-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono"]
            run("ffmpeg", "-v", "error", "-y", "-i", str(clip), *audio, "-map", "0:v", "-map", "1:a", "-c:v", "copy",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-ac", "2", "-t", f"{dur:.3f}", str(part))
            listing.append(f"file '{part}'")
        (PARTS / "list.txt").write_text("\n".join(listing) + "\n")
        out = DELIVER / f"{slug(name)}.mp4"
        run("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(PARTS / "list.txt"), "-c", "copy", str(out))
        total = length(out)
        print(f"  -> {out.relative_to(ROOT)}  {math.floor(total / 60)}:{total % 60:04.1f}")

    # Once every section has been cut, join them into the full video.
    cuts = [DELIVER / f"{slug(name)}.mp4" for name in sections]
    if all(c.exists() for c in cuts):
        (PARTS / "full.txt").write_text("".join(f"file '{c}'\n" for c in cuts))
        full = DELIVER / "full-video.mp4"
        run("ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", str(PARTS / "full.txt"), "-c", "copy", "-movflags", "+faststart", str(full))
        total = length(full)
        print(f"full video -> {full.relative_to(ROOT)}  {math.floor(total / 60)}:{total % 60:04.1f}")
        captions(shots, voiced)
        at = 0.0
        for name, c in zip(sections, cuts):
            print(f"  {math.floor(at / 60)}:{math.floor(at % 60):02d}  {name}")
            at += length(c)


if __name__ == "__main__":
    main()
