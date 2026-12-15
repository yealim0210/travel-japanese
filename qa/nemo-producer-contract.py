"""Offline contract for the reusable Nemo planner; no engine or network needed."""
import importlib.util, pathlib, tempfile, json, subprocess, sys
root=pathlib.Path(__file__).resolve().parents[1]
script=root/"tools/nemo-produce.py"
spec=importlib.util.spec_from_file_location("nemo",script)
nemo=importlib.util.module_from_spec(spec)
spec.loader.exec_module(nemo)
with tempfile.TemporaryDirectory() as tmp:
    tmp=pathlib.Path(tmp)
    subprocess.run([sys.executable,str(script),"--out",str(tmp/"actual")],check=True)
    actual=json.loads((tmp/"actual/plan.json").read_text())
    assert isinstance(actual["pending"],list) and isinstance(actual["reuse"],dict)
    print("Actual content plan:",len(actual["pending"]),"pending,",len(actual["reuse"]),"reuse")
    fixture=tmp/"fixture"
    (fixture/"content").mkdir(parents=True)
    (fixture/"audio").mkdir()
    original=fixture/"audio/001.mp3"
    original.write_bytes(b"fixture only")
    before=original.read_bytes()
    nemo.ROOT=fixture
    def write(name,value):
        (fixture/"content"/name).write_text(json.dumps(value,ensure_ascii=False),encoding="utf-8")
    write("curriculum.json",{"patterns":[],"extras":[]})
    items=[{"jp":"半額","kana":"はんがく","audio":"audio/001.mp3"},{"jp":"半額","kana":"はんがく"},{"jp":"病院","kana":"びょういん"},{"jp":"病院","kana":"びょういん"},{"jp":"10℃","kana":"10ど","audioReading":"じゅうど","audioSource":"十度"}]
    write("pack.json",{"items":items})
    pending,reuse=nemo.plan()
    assert len(pending)==2 and reuse=={"半額":"audio/001.mp3"}
    assert pending[1]["reading"]=="じゅうど" and pending[1]["source"]=="十度"
    assert nemo.plan()==(pending,reuse)
    assert all(e['file'].startswith('audio/nemo-generated/') and len(pathlib.Path(e['file']).stem)==24 for e in pending)
    assert nemo.mora_key("びょういん")==nemo.mora_key("ビョオイン")
    assert nemo.mora_key("びょいん")!=nemo.mora_key("ビョオイン")
    assert original.read_bytes()==before
    write("pack.json",{"items":items+[{"jp":"病院","kana":"びょいん"}]})
    try:nemo.plan()
    except AssertionError:pass
    else:raise AssertionError("conflicting readings accepted")
    write("pack.json",{"items":[{"jp":"欠損","kana":"けっそん","audio":"audio/002.mp3"}]})
    try:nemo.plan()
    except AssertionError:pass
    else:raise AssertionError("missing referenced audio accepted")
    print("Offline planner contract passed: deduplication, reuse, reading overrides, long vowels, conflicts, missing files, preservation")
    # Exercise the actual import procedure on a disposable, valid content fixture.
    import hashlib
    real_audio=root/"audio/nemo/001.mp3"
    assert real_audio.is_file()
    write("curriculum.json",{"schemaVersion":1,"patterns":[],"extras":[],"categories":["테스트"],"roles":[],"exercises":[],"diagnosis":[]})
    existing={"id":"Kqa0","type":"kanji","order":0,"cat":"테스트","jp":"半額","kana":"はんがく","ko":"반값","ruby":[["半額","はんがく"]],"audio":"audio/nemo/001.mp3"}
    duplicate={**existing,"id":"Kqa1","order":1}
    del duplicate["audio"]
    new={"id":"Kqa2","type":"kanji","order":2,"cat":"테스트","jp":"病院","kana":"びょういん","ko":"병원","ruby":[["病院","びょういん"]]}
    (fixture/"audio/nemo").mkdir()
    (fixture/"audio/nemo/001.mp3").write_bytes(real_audio.read_bytes())
    write("pack.json",{"id":"qa","category":"테스트","items":[existing,duplicate,new]})
    pending,reuse=nemo.plan()
    staging=tmp/"staging"
    staging.mkdir()
    nemo.write(staging/"plan.json",{"pending":pending,"reuse":reuse})
    entry=pending[0]
    staged=staging/pathlib.Path(entry["file"]).name
    # Real decodable bytes as a fixture ONLY; this does not test linguistic quality.
    staged.write_bytes(real_audio.read_bytes())
    evidence={**entry,"status":"generated","actual":"ビョオイン","sha256":hashlib.sha256(staged.read_bytes()).hexdigest()}
    nemo.write(staging/"report.json",[evidence])
    before_pack=(fixture/"content/pack.json").read_bytes()
    staged.write_bytes(b"corrupt")
    try:nemo.integrate(staging)
    except AssertionError:pass
    else:raise AssertionError("corrupt staged file accepted")
    assert (fixture/"content/pack.json").read_bytes()==before_pack
    assert not (fixture/entry["file"]).exists()
    staged.write_bytes(real_audio.read_bytes())
    nemo.integrate(staging)
    assert nemo.plan()==([],{})
    assert (fixture/entry["file"]).read_bytes()==real_audio.read_bytes()
    assert (fixture/"audio/nemo/001.mp3").read_bytes()==real_audio.read_bytes()
    assert nemo.read(fixture/"audio/nemo-generated/report.json")==[evidence]
    linked=nemo.read(fixture/"content/pack.json")["items"]
    assert linked[0]["audio"]==linked[1]["audio"]=="audio/nemo/001.mp3"
    assert linked[2]["audio"]==entry["file"]
    assert (fixture/"content/catalog.generated.js").is_file()
    nemo.integrate(staging)
    print("Offline import contract passed: hash rejection, reuse, copy, evidence, catalog, idempotence")
