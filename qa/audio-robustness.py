"""Targeted robustness screening of existing clips; not a pronunciation test."""
import json, hashlib, subprocess, sys
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec
ROOT=Path(__file__).resolve().parents[1]
spec=spec_from_file_location('audio_quality', ROOT/'qa/audio-quality.py')
quality=module_from_spec(spec)
spec.loader.exec_module(quality)
quality.self_test()

def load_evidence():
    evidence=json.loads((ROOT/'qa/audio-review-evidence.json').read_text(encoding='utf-8'))
    refs={r['file']:r for r in json.loads((ROOT/'qa/audio-reading-reference.json').read_text(encoding='utf-8'))['entries']}
    rows=evidence['entries']
    assert len(rows)==21 and len({r['file'] for r in rows})==21
    for r in rows:
        path=(ROOT/r['file']).resolve()
        assert path.is_relative_to(ROOT/'audio') and path.is_file()
        assert hashlib.sha256(path.read_bytes()).hexdigest()==r['sha256'], 'Audio changed since evidence: '+r['file']
        assert refs[r['file']]['text']==r['expected'] and refs[r['file']]['reading']==r['reading']
    targets=[r for r in rows if r['triage']=='priority_review']
    assert len(targets)==13
    return targets,refs

def main():
    targets,refs=load_evidence()
    print('Evidence and input hashes verified: 21 clips; priority: 13',flush=True)
    if '--self-test' in sys.argv: return
    import numpy as np
    from faster_whisper import WhisperModel
    from huggingface_hub import snapshot_download
    model_dir=snapshot_download('Systran/faster-whisper-medium',revision='08e178d48790749d25932bbc082711ddcfdfbc4f',allow_patterns=['config.json','model.bin','tokenizer.json','vocabulary.*','preprocessor_config.json'])
    model=WhisperModel(model_dir,device='cpu',compute_type='int8',cpu_threads=2)
    out=ROOT/'qa/audio-robustness-results'
    out.mkdir(parents=True,exist_ok=True)
    results=[]
    for r in targets:
        path=ROOT/r['file']
        ref=refs[r['file']]
        trials=[]
        for label,tempo in [('padded_original',1.0),('padded_slow',0.8)]:
            raw=subprocess.check_output(['ffmpeg','-nostdin','-v','error','-i',str(path),'-af',f'atempo={tempo}', '-ac','1','-ar','16000','-f','f32le','-'])
            wave=np.frombuffer(raw,dtype='<f4').copy()
            assert wave.size and np.isfinite(wave).all()
            wave=np.pad(wave,(4800,8000))
            segments,_=model.transcribe(wave,language='ja',task='transcribe',beam_size=5,temperature=0,condition_on_previous_text=False,vad_filter=False)
            observed=''.join(s.text for s in segments).strip()
            cls=quality.classify(quality.normalize(ref['text']),quality.normalize(observed),ref)
            trials.append(dict(mode=label,transcript=observed,classification=cls))
        matches=sum(t['classification'] in ('exact','reading_match','script_variant') for t in trials)
        result=dict(file=r['file'],sha256=r['sha256'],expected=ref['text'],reading=ref['reading'],original_small=r['first'],original_medium=r['second'],trials=trials,match_count=matches,status='both_match' if matches==2 else 'one_match' if matches else 'unresolved')
        results.append(result)
        print(json.dumps(result,ensure_ascii=False),flush=True)
        (out/'results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    summary=dict(processed=len(results),counts={k:sum(r['status']==k for r in results) for k in ('both_match','one_match','unresolved')},model_snapshot=Path(model_dir).name,limitations='Same ASR model on padded and tempo-adjusted audio. Not independent phonetic recognition, human listening or authorization to replace audio.')
    print(json.dumps(summary),flush=True)
    (out/'summary.json').write_text(json.dumps(summary,indent=2))
    assert len(results)==13

if __name__=='__main__': main()
