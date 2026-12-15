"""Isolated actual engine smoke test; no changes to learning content."""
import importlib.util, pathlib, tempfile, subprocess, sys, json, hashlib
root=pathlib.Path(__file__).resolve().parents[1]
spec=importlib.util.spec_from_file_location("producer",root/"tools/nemo-produce.py")
nemo=importlib.util.module_from_spec(spec)
spec.loader.exec_module(nemo)
out=pathlib.Path("/tmp/nemo-live-smoke")
out.mkdir(exist_ok=False)
with tempfile.TemporaryDirectory() as tmp:
    fixture=pathlib.Path(tmp)
    (fixture/"content").mkdir()
    (fixture/"audio/nemo").mkdir(parents=True)
    original=fixture/"audio/nemo/001.mp3"
    original.write_bytes((root/"audio/nemo/001.mp3").read_bytes())
    before=nemo.digest(original)
    nemo.ROOT=fixture
    existing={"id":"Kqa0","type":"kanji","order":0,"cat":"검수","jp":"半額","kana":"はんがく","ko":"반값","ruby":[["半額","はんがく"]],"audio":"audio/nemo/001.mp3"}
    duplicate={**existing,"id":"Kqa1","order":1}
    del duplicate["audio"]
    new={"id":"Kqa2","type":"kanji","order":2,"cat":"검수","jp":"病院","kana":"びょういん","ko":"병원","ruby":[["病院","びょういん"]]}
    question={"id":"Lqa","type":"listening","order":0,"cat":"검수","jp":"大丈夫ですか？","kana":"だいじょうぶですか？","ko":"괜찮으세요?","ruby":[["大丈夫","だいじょうぶ"]]}
    nemo.write(fixture/"content/curriculum.json",{"schemaVersion":1,"patterns":[],"extras":[],"categories":["검수"],"roles":[],"exercises":[],"diagnosis":[]})
    nemo.write(fixture/"content/pack.json",{"id":"qa","category":"검수","items":[existing,duplicate,new,question]})
    sys.argv=["nemo-produce.py","--out",str(out),"--generate"]
    nemo.main()
    report=nemo.read(out/"report.json")
    assert len(report)==2 and all(r["status"]=="generated" for r in report)
    sys.argv=["nemo-produce.py","--out",str(out),"--integrate"]
    nemo.main()
    assert nemo.plan()==([], {})
    assert nemo.digest(original)==before
    for r in report:
        assert nemo.digest(fixture/r["file"])==r["sha256"]
    assert nemo.read(fixture/"audio/nemo-generated/report.json")==report
    catalog=fixture/"content/catalog.generated.js"
    assert catalog.is_file()
    nemo.main()
    nemo.write(out/"verification.json",{"generated":len(report),"reused":1,"original_hash_preserved":True,"catalog_generated":True,"idempotence":True,"human_listening":False})
    print("LIVE NEMO SMOKE PASSED",json.dumps([{"text":r["text"],"actual":r["actual"],"seconds":r["seconds"],"sha256":r["sha256"]} for r in report],ensure_ascii=False))
