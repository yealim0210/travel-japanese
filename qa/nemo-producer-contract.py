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
