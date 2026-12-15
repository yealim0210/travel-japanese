"""Cross-check unresolved clips with a different Whisper checkpoint.
No audio replacement. Results are triage evidence, not pronunciation scores."""
import json, hashlib
from pathlib import Path
from importlib.util import spec_from_file_location, module_from_spec

# Load the existing hyphenated script without renaming its CLI entry point.
spec = spec_from_file_location("audio_quality", Path(__file__).resolve().with_name("audio-quality.py"))
assert spec is not None and spec.loader is not None
quality = module_from_spec(spec)
spec.loader.exec_module(quality)
normalize, classify, distance = quality.normalize, quality.classify, quality.distance
quality.self_test()
ROOT=Path(__file__).resolve().parents[1]
IDS=[10,36,43,47,51,54,58,69,74,80,84,90,93,104,108,110,125,150,152,153,154,155,158,159,162,167,170,171,172,175,176,181,183,188,198,199,201]
# Confirmed orthographic-only differences in run #3. Keep other cases open.
EQUIVALENTS={58:'支着してもいいですか',80:'荷物を取りにきました',84:'パスポートを無くしました',90:'この時間にくればいいですか',104:'お一人様1点までです',110:'1人です',153:'初',162:'赤み'}
FIRST=['ドイレはどこですか','バスノーリバはどこですか','スーツケースを預けられますか?','在庫がありますか?','ボトウチ限定ですか','どこにならればいいですか','支着してもいいですか','嬉しいトークださい','袋2枚お願いします','荷物を取りにきました','パスポートを無くしました','この時間にくればいいですか','昭は何時からですか','お一人様1点までです','こちらは免税体障害です。','1人です','こちらの入り口からを入りください','すくね','砂にも','初','ネバー','もんじ','照らさき','しよう','赤み','どり','でんがら','シネサバ','はあし','エディ','補たって','仕様でお願いします。','ネギマオ日本をお願いします','マグロウ2巻をお願いします。','車輪の量はどうしますか','日本をお願いします','2巻をお願いします']
def main():
    from faster_whisper import WhisperModel
    from huggingface_hub import snapshot_download
    refs={r['file']:r for r in json.loads((ROOT/'qa/audio-reading-reference.json').read_text())['entries']}
    assert len(IDS)==len(set(IDS))==len(FIRST)==37
    model_dir=snapshot_download('Systran/faster-whisper-medium',allow_patterns=['config.json','model.bin','tokenizer.json','vocabulary.*','preprocessor_config.json'])
    model=WhisperModel(model_dir,device='cpu',compute_type='int8',cpu_threads=2)
    out=ROOT/'qa/audio-crosscheck-results'
    out.mkdir(parents=True,exist_ok=True)
    rows=[]
    for i,first in zip(IDS,FIRST):
        file=f'audio/nemo/{i:03}.mp3'
        ref=refs[file]
        path=ROOT/file
        seg,_=model.transcribe(str(path),language='ja',task='transcribe',beam_size=5,temperature=0,condition_on_previous_text=False,vad_filter=False)
        observed=''.join(s.text for s in seg).strip()
        expected=normalize(ref['text'])
        cls=classify(expected,normalize(observed),ref)
        same=normalize(first)==normalize(observed)
        status='second_exact_or_reading_match' if cls in ('exact','reading_match','script_variant') else 'review'
        if i in EQUIVALENTS and normalize(first)==normalize(EQUIVALENTS[i]):
            first_class='orthographic_or_homophone_candidate'
        else: first_class='unresolved'
        rows.append(dict(file=file,sha256=hashlib.sha256(path.read_bytes()).hexdigest(),expected=ref['text'],reading=ref['reading'],first=first,first_class=first_class,second=observed,second_class=cls,models_agree=same,cer=round(distance(expected,normalize(observed))/max(1,len(expected)),4),status=status))
        print(json.dumps(rows[-1],ensure_ascii=False),flush=True)
        (out/'results.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2),encoding='utf-8')
    summary=dict(processed=len(rows),model_snapshot=Path(model_dir).name,second_match=sum(r['status']!='review' for r in rows),review=sum(r['status']=='review' for r in rows),limitations='Different checkpoint of same Whisper family; not independent architecture or human listening. No automatic replacement.')
    print(json.dumps(summary),flush=True)
    (out/'summary.json').write_text(json.dumps(summary,indent=2))
    assert len(rows)==37
if __name__=='__main__': main()
