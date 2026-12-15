import json, pathlib, urllib.request, urllib.parse, subprocess, re
base="http://127.0.0.1:50121"
def api(path,params=None,body=None,post=False):
    url=base+path+("?" + urllib.parse.urlencode(params) if params else "")
    req=urllib.request.Request(url,data=json.dumps(body,ensure_ascii=False).encode() if body is not None else (b"" if post else None),headers={"Content-Type":"application/json"},method="POST" if post else "GET")
    with urllib.request.urlopen(req,timeout=120) as res:return res.read()
entries=json.loads(pathlib.Path("scripts/nemo-manifest.json").read_text())
report_path=pathlib.Path("audio/nemo-report.json")
previous={x["text"]:x for x in json.loads(report_path.read_text())}
voices={st["id"]:v["name"] for v in json.loads(api("/speakers")) for st in v["styles"]}
assert all(voices.get(i)==name for i,name in {10005:"女声1",10006:"女声6",10001:"男声1",10002:"男声3"}.items())
# Explicit kana for potentially ambiguous kanji, preserve other lexical context.
overrides={"一人一点ですか？":"ひとり一点ですか？","大阪行きは何時ですか？":"大阪ゆきはなんじですか？","また後で来ます。":"またあとで来ます。"}
expected={"はい、あります。":"ハイアリマス","いいえ、持っていません。":"イイエモッテイマセン","一人一点ですか？":"ヒトリイッテンデスカ","はい、持っています。":"ハイモッテイマス","持っていません。どこでもらえますか？":"モッテイマセンドコデモラエマスカ","免税対象の商品はありますか？":"メンゼエタイショオノショオヒンワアリマスカ","大阪行きは何時ですか？":"オオサカユキワナンジデスカ","また後で来ます。":"マタアトデキマス"}
report=[]
for e in entries:
    p=pathlib.Path(e["file"])
    if e["text"] in previous:
        assert p.exists() and p.stat().st_size>500
        report.append(previous[e["text"]])
        continue
    p.parent.mkdir(parents=True,exist_ok=True)
    source=overrides.get(e["text"],e["text"])
    q=json.loads(api("/audio_query",{"text":source,"speaker":e["id"]},post=True))
    actual="".join(m["text"] for ph in q["accent_phrases"] for m in ph["moras"])
    assert actual==expected[e["text"]], (e["text"],expected[e["text"]],actual)
    q["speedScale"]=0.95
    question=e["text"].endswith(("？","?"))
    interrogative=bool(q["accent_phrases"][-1].get("is_interrogative"))
    assert not question or interrogative
    wav=p.with_suffix(".wav")
    wav.write_bytes(api("/synthesis",{"speaker":e["id"],"enable_interrogative_upspeak":"true" if interrogative else "false"},q,True))
    subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-y","-i",str(wav),"-af","loudnorm=I=-19:TP=-2:LRA=7","-ac","1","-b:a","64k",str(p)],check=True)
    wav.unlink()
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(p)]))
    assert duration>0.15 and p.stat().st_size>500
    report.append({**e,"synthesis_text":source,"expected_reading":expected[e["text"]],"kana_engine":q.get("kana"),"question":question,"interrogative":interrogative,"seconds":duration,"accent_phrases":q["accent_phrases"]})
    print(f"Verified reading: {e['text']} -> {actual}",flush=True)
report_path.write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding="utf-8")
assert len(report)==len(entries)==len(list(pathlib.Path("audio/nemo").glob("*.mp3")))==145
print("Verified 145 MP3 files (137 reused, 8 added)",flush=True)
