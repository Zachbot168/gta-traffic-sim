"""Cut the video to the recorded voiceover.

    python3 scripts/assemble.py            # every section that has voice files
    python3 scripts/assemble.py Hook       # only sections whose name starts with this

Voice files live in recordings/voice/<shot id>.m4a (or .wav). For each one this script
  1. trims the silence at both ends, removes hum and hiss, and levels the voice,
  2. writes storyboard/timing.json so each clip is as long as its line,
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

ROOT = Path(__file__).resolve().parent.parent
VOICE = ROOT / "recordings" / "voice"
CLEAN = ROOT / "out" / "voice"
CLIPS = ROOT / "recordings"
PARTS = ROOT / "out" / "parts"
DELIVER = ROOT / "deliver"
TIMING = ROOT / "storyboard" / "timing.json"
LEAD = 0.30  # seconds of picture before the voice starts
TAIL = 0.50  # seconds of picture after the voice ends
FILTER = (
    "highpass=f=80,"
    "silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.08,"
    "areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.15,areverse,"
    "afftdn=nr=10:nf=-55,"
    "loudnorm=I=-16:TP=-1.5:LRA=11"
)


def run(*cmd: str) -> str:
    return subprocess.run(cmd, check=True, capture_output=True, text=True, cwd=ROOT).stdout


def length(path: Path) -> float:
    return float(run("ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(path)))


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
            run("ffmpeg", "-v", "error", "-y", "-i", str(src), "-af", FILTER, "-ar", "48000", "-ac", "1", str(out))
        voiced[shot["id"]] = out
        need = LEAD + length(out) + TAIL
        # A shot with a fixed length (a chase that has to play out) never gets shorter than that.
        fixed = shot.get("fixed")
        timing[shot["id"]] = round(max(need, fixed or 0) * 30) / 30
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
                audio = ["-i", str(voiced[s["id"]]), "-af", f"adelay={int(LEAD * 1000)}:all=1,apad"]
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
        at = 0.0
        for name, c in zip(sections, cuts):
            print(f"  {math.floor(at / 60)}:{math.floor(at % 60):02d}  {name}")
            at += length(c)


if __name__ == "__main__":
    main()
