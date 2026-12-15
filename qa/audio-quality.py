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

# Strictly scoped, manually reviewed ASR orthographic equivalents.
# Exact phrase pairs only; never globally replace numbers, particles or words.
ORTHOGRAPHIC = {
    'よく分かりません': ['よくわかりません'],
    '二人です': ['2人です'],
    'これを一つとこれを二つお願いします': ['これを1つとこれを2つお願いします'],
    'この電車は三宮に行きますか': ['この電車は3の宮に行きますか'],
    'ほかの店舗に在庫はありますか': ['他の店舗に在庫はありますか'],
    '一人何個まで買えますか': ['1人何個まで買えますか'],
    'ほかの色もありますか': ['他の色もありますか'],
    '袋は要りません': ['袋はいりません'],
    '搭乗口はどこですか': ['登場口はどこですか'],
    'パスポートをなくしました': ['パスポートを失くしました'],
    '入口はどこですか': ['入り口はどこですか'],
    'ショーは何時からですか': ['昇は何時からですか'],
    '店内でお召し上がりですか': ['店内でおめしあがりですか'],
    'チェックインは三時からです': ['チェックインは3時からです'],
    'ただいま六十分待ちです': ['ただいま60分待ちです'],
    'はい分かりました': ['はいわかりました'],
    '次の電車は三番ホームから出ます': ['次の電車は3番ホームから出ます'],
    '一人一点ですか': ['一人言ってんですか'],
    'また後で来ます': ['また後できます'],
    'むね': ['胸'],
    '皮': ['かわ'],
    '軟骨': ['難骨'],
    '中トロ': ['チュートロ'],
    '大トロ': ['オートロ'],
    'サーモン': ['さあもん'],
    '鯛': ['たい'],
    '穴子': ['あなご'],
    '玉子': ['たまご'],
    '一本から注文できますか': ['1本から注文できますか'],
    'よく焼いてください': ['よくやいてください'],
    'シャリは少なめでお願いします': ['シャリは少な目でお願いします'],
    '何貫にしますか': ['何間にしますか'],
    '一本お願いします': ['1本お願いします'],
    '一貫お願いします': ['一環お願いします'],
}

def kana_only(value):
    return all(('ぁ' <= c <= 'ゖ') or ('ァ' <= c <= 'ヺ') or c=='ー' for c in value) and bool(value)

def kana_fold(value):
    return ''.join(chr(ord(c)-96) if 'ァ'<=c<='ヶ' else c for c in normalize(value))

def classify(expected, observed, reference):
    if not observed: return 'empty_transcript'
    if expected==observed: return 'exact'
    if observed in ORTHOGRAPHIC.get(expected,[]): return 'orthographic_or_homophone'
    if kana_only(observed):
        if kana_fold(observed) in [kana_fold(x) for x in [reference['reading'], *reference['alternatives']]]:
            return 'reading_match'
    if kana_fold(expected)==kana_fold(observed): return 'script_variant'
    return 'unresolved_difference'

def self_test():
    assert normalize('はい、 お願いします。') == 'はいお願いします'
    assert distance('一人','二人')==1
    assert distance('','abc')==3
    assert distance('abc','abc')==0
    ref={'reading':'にほんおねがいします','alternatives':[]}
    assert classify('二本お願いします','日本をお願いします',ref)=='unresolved_difference'
    assert classify('二本お願いします','にほんおねがいします',ref)=='reading_match'
    assert classify('もも','モモ',ref)=='script_variant'
    assert classify('一人です','二人です',ref)=='unresolved_difference'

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
    reference=json.loads((ROOT/'qa/audio-reading-reference.json').read_text(encoding='utf-8'))
    refs={r['file']:r for r in reference['entries']}
    assert len(refs)==len(reference['entries'])==len(manifest)
    assert set(refs)=={r['file'] for r in manifest}
    for entry in manifest:
        ref=refs[entry['file']]
        assert ref['text']==entry['text'] and kana_only(normalize(ref['reading']))
    # Explicit multilingual model; no reference prompt, no cross-clip context.
    model_dir=snapshot_download('Systran/faster-whisper-small',revision='536b0662742c02347bc0e980a01041f333bce120',allow_patterns=['config.json','model.bin','tokenizer.json','vocabulary.*','preprocessor_config.json'])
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
        classification=classify(expected,observed,refs[entry['file']])
        if classification=='unresolved_difference': flags.append('text_difference')
        if peak<0.01 or rms<0.001: flags.append('low_signal')
        if np.mean(np.abs(wave)>=0.999)>0.001: flags.append('possible_clipping')
        if not voiced.size: flags.append('no_detected_pitch')
        duration=len(wave)/16000
        if abs(duration-entry['seconds'])>0.15: flags.append('duration_difference')
        row=dict(file=entry['file'],sha256=hashlib.sha256(path.read_bytes()).hexdigest(),expected=entry['text'],transcript=transcript,reference_reading=refs[entry['file']]['reading'],text_classification=classification,cer=round(cer,4),duration=round(duration,3),rms_dbfs=round(20*math.log10(max(rms,1e-12)),2),peak=round(peak,5),voiced_fraction=round(float(np.mean(hz>0)),3),f0_median_hz=round(float(np.median(voiced)),1) if voiced.size else None,f0_p10_hz=round(float(np.percentile(voiced,10)),1) if voiced.size else None,f0_p90_hz=round(float(np.percentile(voiced,90)),1) if voiced.size else None,flags=flags,status='review' if flags else 'no_flag')
        rows.append(row)
        print(f"{len(rows)}/{len(selected)} {entry['file']} {row['status']} CER={cer:.3f}",flush=True)
        (out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
    with (out/'results.csv').open('w',encoding='utf-8-sig',newline='') as f:
        writer=csv.DictWriter(f,fieldnames=list(rows[0]))
        writer.writeheader()
        writer.writerows(rows)
    summary=dict(model='Systran/faster-whisper-small',model_snapshot=Path(model_dir).name,packages={n:version(n) for n in ['faster-whisper','praat-parselmouth','numpy']},expected_count=len(manifest),processed=len(rows),review=sum(r['status']=='review' for r in rows),no_flag=sum(r['status']=='no_flag' for r in rows),text_classifications={k:sum(r['text_classification']==k for r in rows) for k in sorted({r['text_classification'] for r in rows})},limitations='Orthographic or homophone match is not phonetic proof. No flag is not pronunciation approval. Pitch statistics are screening only, not accent grading.')
    (out/'summary.json').write_text(json.dumps(summary,indent=2),encoding='utf-8')
    print(json.dumps(summary))
    assert len(rows)==len(selected)

if __name__=='__main__':
    main()
