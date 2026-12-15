import json, pathlib, urllib.request, urllib.parse, subprocess, unicodedata
base="http://127.0.0.1:50121"
def api(path,params=None,body=None,post=False):
    url=base+path+("?" + urllib.parse.urlencode(params) if params else "")
    req=urllib.request.Request(url,data=json.dumps(body,ensure_ascii=False).encode() if body is not None else (b"" if post else None),headers={"Content-Type":"application/json"},method="POST" if post else "GET")
    with urllib.request.urlopen(req,timeout=120) as res:return res.read()
entries=json.loads(pathlib.Path("scripts/nemo-manifest.json").read_text())
voices={st["id"]:v["name"] for v in json.loads(api("/speakers")) for st in v["styles"]}
assert all(voices.get(i)==name for i,name in {10005:"女声1",10006:"女声6",10001:"男声1",10002:"男声3"}.items())
# Targeted corrections from review of generated mora readings; leave other assets intact.
fixes=json.loads("{\"辛いですか？\":[\"からいですか？\",\"カライ\"],\"辛さを控えめにできますか？\":[\"からさを控えめにできますか？\",\"カラサ\"],\"搭乗口はどこですか？\":[\"搭乗ぐちはどこですか？\",\"トオジョオグチ\"],\"おすすめは何ですか？\":[\"おすすめはなんですか？\",\"ナンデ\"]}")
report_path=pathlib.Path("audio/nemo-report.json")
previous={x["text"]:x for x in json.loads(report_path.read_text())}
report=[]
for i,e in enumerate(entries):
    p=pathlib.Path(e["file"])
    p.parent.mkdir(parents=True,exist_ok=True)
    if e["text"] not in fixes:
        assert p.exists() and p.stat().st_size>500
        report.append(previous[e["text"]])
        continue
    input_text,expected=fixes[e["text"]]
    q=json.loads(api("/audio_query",{"text":input_text,"speaker":e["id"]},post=True))
    actual="".join(m["text"] for phrase in q["accent_phrases"] for m in phrase["moras"])
    assert expected in actual, (e["text"],expected,actual)
    print(f"Corrected reading: {e['text']} -> {actual}",flush=True)
    q["speedScale"]=0.95
    # Keep engine lexical accent; do not force every question upwards.
    question=e["text"].endswith(("？","?"))
    interrogative=bool(q.get("accent_phrases") and q["accent_phrases"][-1].get("is_interrogative"))
    wav=p.with_suffix(".wav")
    wav.write_bytes(api("/synthesis",{"speaker":e["id"],"enable_interrogative_upspeak":"true" if interrogative else "false"},q,True))
    subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-y","-i",str(wav),"-af","loudnorm=I=-19:TP=-2:LRA=7","-ac","1","-b:a","64k",str(p)],check=True)
    wav.unlink()
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(p)]))
    assert duration>0.15 and p.stat().st_size>500
    report.append({**e,"synthesis_text":input_text,"expected_reading":expected,"kana_engine":q.get("kana"),"question":question,"interrogative":interrogative,"seconds":duration,"accent_phrases":q.get("accent_phrases")})
    print(f"{i+1}/{len(entries)} {p.name}",flush=True)
pathlib.Path("audio/nemo-report.json").write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
assert len(report)==len(entries)==len(list(pathlib.Path("audio/nemo").glob("*.mp3")))
print(f"Verified {len(entries)} MP3 files",flush=True)
