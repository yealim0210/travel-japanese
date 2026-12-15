"""Independent Japanese audio screening. Never modifies audio."""
import argparse, csv, hashlib, json, math, re, unicodedata
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]

def normalize(value):
    return ''.join(c for c in unicodedata.normalize('NFKC', value) if not (unicodedata.category(c).startswith(('P','Z')) or c.isspace()))

def distance(a,b):
    row=list(range(len(b)+1))
    for i,x in enumerate(a,1):
        nxt=[i]
        for j,y in enumerate(b,1):
            nxt.append(min(row[j]+1,nxt[-1]+1,row[j-1]+(x!=y)))
        row=nxt
    return row[-1]

def self_test():
    assert normalize('はい、 お願いします。') == 'はいお願いします'
    assert distance('一人','二人')==1
    assert distance('','abc')==3
    assert distance('abc','abc')==0

def main():
    p=argparse.ArgumentParser()
    p.add_argument('--limit',type=int,default=0)
    p.add_argument('--self-test',action='store_true')
    args=p.parse_args()
    self_test()
    if args.self_test: return
    import numpy as np
    import parselmouth
    from faster_whisper import WhisperModel
    from faster_whisper.audio import decode_audio
    from importlib.metadata import version
    from huggingface_hub import snapshot_download
    out=ROOT/'qa/audio-quality-results'
    out.mkdir(parents=True,exist_ok=True)
    manifest=json.loads((ROOT/'audio/nemo-report.json').read_text(encoding='utf-8'))
    assert len(manifest)==203 and len({r['file'] for r in manifest})==203
    # Explicit multilingual model; no reference prompt, no cross-clip context.
    model_dir=snapshot_download('Systran/faster-whisper-small',allow_patterns=['config.json','model.bin','tokenizer.json','vocabulary.*','preprocessor_config.json'])
    model=WhisperModel(model_dir,device='cpu',compute_type='int8',cpu_threads=2)
    rows=[]
    selected=manifest[:args.limit] if args.limit else manifest
    for entry in selected:
        path=(ROOT/entry['file']).resolve()
        assert path.is_relative_to(ROOT/'audio') and path.is_file()
        wave=decode_audio(str(path),sampling_rate=16000)
        assert wave.size and np.isfinite(wave).all()
        segments,_=model.transcribe(wave,language='ja',task='transcribe',beam_size=5,temperature=0,condition_on_previous_text=False,vad_filter=False)
        segments=list(segments)
        transcript=''.join(s.text for s in segments).strip()
        expected=normalize(entry['text'])
        observed=normalize(transcript)
        cer=distance(expected,observed)/max(1,len(expected))
        sound=parselmouth.Sound(wave.astype(float),sampling_frequency=16000)
        pitch=sound.to_pitch(time_step=0.01,pitch_floor=60,pitch_ceiling=650)
        hz=pitch.selected_array['frequency']
        voiced=hz[hz>0]
        peak=float(np.max(np.abs(wave)))
        rms=float(np.sqrt(np.mean(wave.astype(float)**2)))
        flags=[]
        if not observed: flags.append('empty_transcript')
        elif cer: flags.append('text_difference')
        if peak<0.01 or rms<0.001: flags.append('low_signal')
        if np.mean(np.abs(wave)>=0.999)>0.001: flags.append('possible_clipping')
        if not voiced.size: flags.append('no_detected_pitch')
        duration=len(wave)/16000
        if abs(duration-entry['seconds'])>0.15: flags.append('duration_difference')
        row=dict(file=entry['file'],sha256=hashlib.sha256(path.read_bytes()).hexdigest(),expected=entry['text'],transcript=transcript,cer=round(cer,4),duration=round(duration,3),rms_dbfs=round(20*math.log10(max(rms,1e-12)),2),peak=round(peak,5),voiced_fraction=round(float(np.mean(hz>0)),3),f0_median_hz=round(float(np.median(voiced)),1) if voiced.size else None,f0_p10_hz=round(float(np.percentile(voiced,10)),1) if voiced.size else None,f0_p90_hz=round(float(np.percentile(voiced,90)),1) if voiced.size else None,flags=flags,status='review' if flags else 'no_flag')
        rows.append(row)
        print(f"{len(rows)}/{len(selected)} {entry['file']} {row['status']} CER={cer:.3f}",flush=True)
        (out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
    with (out/'results.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    summary=dict(model='Systran/faster-whisper-small',model_snapshot=Path(model_dir).name,packages={n:version(n) for n in ['faster-whisper','praat-parselmouth','numpy']},expected_count=len(manifest),processed=len(rows),review=sum(r['status']=='review' for r in rows),no_flag=sum(r['status']=='no_flag' for r in rows),limitations='ASR orthography differences may be valid; no_flag is not pronunciation approval. Pitch statistics are screening only, not accent grading.')
    (out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
    print(json.dumps(summary))
    assert len(rows)==len(selected)

if __name__=='__main__':
    main()
