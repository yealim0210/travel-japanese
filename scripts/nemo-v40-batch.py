"""One-off Nemo production batch; never overwrite mapped audio."""
import json, pathlib, urllib.request, urllib.parse, subprocess, re, unicodedata, hashlib
ROOT=pathlib.Path(__file__).resolve().parents[1]
base="http://127.0.0.1:50121"
def api(path,params=None,body=None,post=False):
    url=base+path+("?" + urllib.parse.urlencode(params) if params else "")
    req=urllib.request.Request(url,data=json.dumps(body,ensure_ascii=False).encode() if body is not None else (b"" if post else None),headers={"Content-Type":"application/json"},method="POST" if post else "GET")
    with urllib.request.urlopen(req,timeout=120) as res:return res.read()
def norm(s):
    s=unicodedata.normalize("NFKC",s)
    s="".join(chr(ord(c)+96) if "ぁ"<=c<="ゖ" else c for c in s if not unicodedata.category(c).startswith(("P","Z")))
    # Normalize only conventional long-vowel spellings, not short/long contrasts.
    return re.sub("[オコゴソゾトドノホボポモヨロヲョ]ウ",lambda m:m[0][0]+"ー",re.sub("[エケゲセゼテデネヘベペメレ]イ",lambda m:m[0][0]+"ー",s))
def mora_key(s):
    s=norm(s)
    out=""
    vowels={c:v for v,chars in zip("アイウエオ",["アカガサザタダナハバパマヤラワァャ","イキギシジチヂニヒビピミリヰィ","ウクグスズツヅヌフブプムユルヴゥュ","エケゲセゼテデネヘベペメレヱェ","オコゴソゾトドノホボポモヨロヲォョ"]) for c in chars}
    for c in s:
        if c=="ー" and out:out+=vowels.get(out[-1],"ー")
        else:out+=c
    return out
def digest(p):return hashlib.sha256(p.read_bytes()).hexdigest()
catalog=json.loads((ROOT/"content/catalog.generated.js").read_text().split("const catalog40=",1)[1].strip().removesuffix(";"))
old=json.loads((ROOT/"audio/nemo-report.json").read_text())
original={r["file"]:digest(ROOT/r["file"]) for r in old}
assert len(original)==203
refs={r["file"]:r for r in json.loads((ROOT/"qa/audio-reading-reference.json").read_text())["entries"]}
targets=[r for r in json.loads((ROOT/"qa/audio-robustness-evidence.json").read_text())["entries"] if r["status"]=="unresolved"]
assert len(targets)==10
words=catalog["kanjiWords"]
assert len(words)==154 and len({r["jp"] for r in words})==154
voices={st["id"]:v["name"] for v in json.loads(api("/speakers")) for st in v["styles"]}
assert all(voices.get(i)==n for i,n in {10005:"女声1",10006:"女声6",10001:"男声1",10002:"男声3"}.items())
out=ROOT/"audio/nemo-batch"
out.mkdir(exist_ok=True)
entries=[]
for i,w in enumerate(words):
    entries.append(dict(kind="kanji",key=w["id"],text=w["jp"],reading=w["kana"],speaker=10005,file=f"audio/nemo-batch/{204+i:03}.mp3"))
for t in targets:
    r=next(r for r in old if r["file"]==t["file"])
    assert original[r["file"]]==t["sha256"]
    entries.append(dict(kind="candidate",key=r["file"],text=r["text"],reading=refs[r["file"]]["reading"],speaker=10006 if r["id"]!=10006 else 10005,file=f"audio/nemo-batch/candidate-{pathlib.Path(r['file']).name}"))
# Sign readings: explicit numeric expansions and particles, independently from engine.
sign_readings=["ざいこぎれじかいにゅうかみてい","おひとりさまいってんまで","せいりけんおおもちのかたのみにゅうじょうかのう","ほんじつかんばい","ぜいこみせんきゅうひゃくはちじゅうえん","ただいままんせきです","ほんじつりんじきゅうぎょう","はんがく","ようれいぞうじゅうどいか","つぎのえきでのりかえ","とっきゅうけんがひつようです","うんてんみあわせ","てにもつあずかり","とうじょうぐちへんこう","ただいまうんえいきゅうしちゅう","さつえいきんし"]
assert len(catalog["kanjiSigns"])==len(sign_readings)==16
for i,w in enumerate(catalog["kanjiSigns"]):
    assert w["id"]==f"S{i}"
    entries.append(dict(kind="sign",key=w["id"],text=w["jp"],reading=sign_readings[i],speaker=10005,file=f"audio/nemo-batch/{358+i:03}.mp3"))
previous=json.loads((out/"report.json").read_text())
assert len(previous)==164
done={r["file"]:r for r in previous if r["status"]=="generated"}
assert len(done)==164
assert all(digest(ROOT/f)==r["sha256"] for f,r in done.items())
results=[]
# Candidate readings contain particles. Use original text for engine query;
# compare with independently reviewed, explicit phonetic strings.
candidate_keys={"043":"スーツケエスワアズケラレマスカ","051":"ゴトオチゲンテエデスカ","199":"ニホンオネガイシマス"}
for e in entries:
    p=ROOT/e["file"]
    if e["file"] in done:
        results.append(done[e["file"]])
        continue
    assert not p.exists()
    source=e["text"].replace("1,980","千九百八十").replace("10℃","十度").replace("\n","、")
    q=json.loads(api("/audio_query",{"text":source,"speaker":e["speaker"]},post=True))
    actual="".join(m["text"] for ph in q["accent_phrases"] for m in ph["moras"])
    expected=candidate_keys.get(pathlib.Path(e["key"]).stem,e["reading"]) if e["kind"]=="candidate" else e["reading"]
    # Allow kana fallback for isolated lexical readings only.
    if mora_key(actual)!=mora_key(expected) and e["kind"] in ("kanji","sign"):
        q=json.loads(api("/audio_query",{"text":e["reading"],"speaker":e["speaker"]},post=True))
        actual="".join(m["text"] for ph in q["accent_phrases"] for m in ph["moras"])
    if mora_key(actual)!=mora_key(expected):
        results.append({**e,"status":"reading_review","actual":actual,"expected":expected})
        print("READING REVIEW",e["text"],expected,actual,flush=True)
        continue
    q["speedScale"]=0.95
    question=e["text"].endswith(("？","?"))
    interrogative=bool(q["accent_phrases"][-1].get("is_interrogative"))
    assert not question or interrogative
    wav=p.with_suffix(".wav")
    wav.write_bytes(api("/synthesis",{"speaker":e["speaker"],"enable_interrogative_upspeak":"true" if interrogative else "false"},q,True))
    subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-y","-i",str(wav),"-af","loudnorm=I=-19:TP=-2:LRA=7","-ac","1","-b:a","64k",str(p)],check=True)
    wav.unlink()
    duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(p)]))
    assert 0.15<duration<30 and p.stat().st_size>500
    subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(p),"-f","null","-"],check=True)
    results.append({**e,"status":"generated","actual":actual,"expected":expected,"seconds":duration,"sha256":digest(p),"accent_phrases":q["accent_phrases"]})
    print("GENERATED",e["key"],e["text"],actual,flush=True)
assert all(digest(ROOT/f)==h for f,h in original.items())
(out/"report.json").write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding="utf-8")
assert len(results)==180 and all(r["status"]=="generated" for r in results)
print(json.dumps({"planned":len(entries),"generated":sum(r["status"]=="generated" for r in results),"reading_review":sum(r["status"]=="reading_review" for r in results),"original_hashes_preserved":len(original)}),flush=True)
