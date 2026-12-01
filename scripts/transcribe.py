"""Word timings for the recorded voiceover.

    python3 scripts/transcribe.py <model dir>

Runs a speech recogniser over each cleaned voice file in out/voice/ and writes
out/words/<shot id>.json: the words heard, when each starts, and when each word of the
scripted line was spoken (null where the recording differs from the script). The cut uses
these so that pictures follow the words. It also prints where a take differs from the script.

Needs `pip install sherpa-onnx numpy` and the English zipformer model from the sherpa-onnx
releases page on GitHub (sherpa-onnx-zipformer-en-2023-06-26), unpacked into <model dir>.
"""
import json, re, subprocess, sys, difflib
from pathlib import Path
import numpy as np
import sherpa_onnx
M = Path(sys.argv[1]); REPO = Path(__file__).resolve().parent.parent
rec = sherpa_onnx.OfflineRecognizer.from_transducer(
    encoder=str(M/'encoder-epoch-99-avg-1.int8.onnx'), decoder=str(M/'decoder-epoch-99-avg-1.onnx'),
    joiner=str(M/'joiner-epoch-99-avg-1.int8.onnx'), tokens=str(M/'tokens.txt'), num_threads=2, decoding_method='greedy_search')
shots = json.loads((REPO/'out/storyboard.json').read_text())
out = REPO/'out/words'; out.mkdir(exist_ok=True)
norm = lambda w: re.sub(r"[^a-z0-9']", '', w.lower())
report = []
for s in shots:
    wav = REPO/'out/voice'/f"{s['id']}.wav"
    if not wav.exists(): continue
    raw = subprocess.run(['ffmpeg','-v','error','-i',str(wav),'-f','s16le','-ac','1','-ar','16000','-'],capture_output=True).stdout
    x = np.frombuffer(raw, dtype=np.int16).astype(np.float32)/32768
    st = rec.create_stream(); st.accept_waveform(16000, x); rec.decode_stream(st)
    r = st.result
    words = []
    for tok, t in zip(r.tokens, r.timestamps):
        if tok[:1] == ' ' or tok[:1] == chr(0x2581) or not words:
            words.append({'word': tok.strip(' ' + chr(0x2581)), 'start': round(float(t), 2)})
        else:
            words[-1]['word'] += tok
    words = [w for w in words if w['word']]
    for a, b in zip(words, words[1:]): a['end'] = b['start']
    if words: words[-1]['end'] = round(len(x)/16000, 2)
    heard = [norm(w['word']) for w in words]
    want = [norm(w) for w in re.sub(r'[-]', ' ', s['vo']).split() if norm(w)]
    sm = difflib.SequenceMatcher(None, want, heard, autojunk=False)
    ratio = sm.ratio()
    # map each script word to a time where it matched
    cues = [None]*len(want)
    for tag, i1, i2, j1, j2 in sm.get_opcodes():
        if tag == 'equal':
            for k in range(i2-i1): cues[i1+k] = words[j1+k]['start']
    diffs = [(tag, ' '.join(want[i1:i2]), ' '.join(heard[j1:j2])) for tag,i1,i2,j1,j2 in sm.get_opcodes() if tag != 'equal']
    (out/f"{s['id']}.json").write_text(json.dumps({'id': s['id'], 'heard': ' '.join(w['word'] for w in words), 'words': words, 'script': want, 'cues': cues}, indent=1))
    report.append((s['id'], round(ratio,2), len(x)/16000, diffs))
    print(s['id'], round(ratio,2), len(words), [d for d in diffs if len(d[1])+len(d[2])>6][:5], flush=True)
(REPO/'out/words/_report.json').write_text(json.dumps(report, indent=1))
