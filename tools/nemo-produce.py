"""Prepare missing content audio in a separate output directory. Only --integrate updates reviewed content; existing MP3s are never overwritten.
Run from any directory: python tools/nemo-produce.py --out /tmp/tabi-audio [--generate | --integrate].
Without --generate, produce a plan without contacting an engine.
"""
import argparse, json, pathlib, urllib.request, urllib.parse, subprocess, re, unicodedata, hashlib, tempfile
ROOT=pathlib.Path(__file__).resolve().parents[1]
BASE="http://127.0.0.1:50121"
def api(path,params=None,body=None,post=False):
    url=BASE+path+("?" + urllib.parse.urlencode(params) if params else "")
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

def read(p):return json.loads(p.read_text(encoding="utf-8"))
def write(p,value):
    tmp=p.with_suffix(".tmp")
    tmp.write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    tmp.replace(p)
def plan():
    content=ROOT/"content"
    cfg=read(content/"curriculum.json")
    items=[]
    for p in sorted(content.glob("*.json")):
        if p.name=="curriculum.json":continue
        for x in read(p)["items"]:
            items.append(x)
            items.extend(x.get("replies",[]))
    items.extend(x for x in cfg["patterns"]+cfg["extras"] if x.get("audio") or x.get("audioReading"))
    mapped={}
    for x in items:
        if x.get("audio"):
            path=(ROOT/x["audio"]).resolve()
            assert path.is_relative_to(ROOT/"audio") and path.is_file(),x["audio"]
            assert mapped.setdefault(x["jp"],x["audio"])==x["audio"],x["jp"]
    pending={}
    reuse={}
    for x in items:
        if x.get("audio"):continue
        text=x["jp"]
        if text in mapped:
            reuse[text]=mapped[text]
            continue
        reading=x.get("audioReading") or x.get("kana","")
        if not re.fullmatch("[ぁ-ゖァ-ヺー、。！？?！\\s]+",reading):
            raise ValueError("Explicit phonetic audioReading required: "+text)
        entry=dict(text=text,reading=reading,source=x.get("audioSource",text.replace("\n","、")),speaker=x.get("audioSpeaker",10005),file="audio/nemo-generated/"+hashlib.sha256(text.encode()).hexdigest()[:24]+".mp3")
        assert pending.setdefault(text,entry)==entry,"Conflicting reading or voice: "+text
    return list(pending.values()),reuse
def synth(entry,target):
    def query(source):
        q=json.loads(api("/audio_query",{"text":source,"speaker":entry["speaker"]},post=True))
        actual="".join(m["text"] for ph in q["accent_phrases"] for m in ph["moras"])
        return q,actual
    q,actual=query(entry["source"])
    if mora_key(actual)!=mora_key(entry["reading"]):
        q,actual=query(entry["reading"])
    if mora_key(actual)!=mora_key(entry["reading"]):
        raise ValueError("Reading mismatch: "+entry["text"]+" / "+actual)
    interrogative=bool(q["accent_phrases"][-1].get("is_interrogative"))
    assert not entry["text"].endswith(("？","?")) or interrogative
    q["speedScale"]=0.95
    with tempfile.TemporaryDirectory(dir=target.parent) as work:
        wav=pathlib.Path(work)/"voice.wav"
        mp3=pathlib.Path(work)/"voice.mp3"
        wav.write_bytes(api("/synthesis",{"speaker":entry["speaker"],"enable_interrogative_upspeak":str(interrogative).lower()},q,True))
        subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-i",str(wav),"-af","loudnorm=I=-19:TP=-2:LRA=7","-ac","1","-b:a","64k",str(mp3)],check=True)
        duration=float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","default=noprint_wrappers=1:nokey=1",str(mp3)]))
        assert 0.15<duration<30 and mp3.stat().st_size>500
        subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(mp3),"-f","null","-"],check=True)
        # Exclusive creation prevents replacement even if another process races.
        with target.open("xb") as f:f.write(mp3.read_bytes())
    return {**entry,"status":"generated","actual":actual,"seconds":duration,"sha256":digest(target),"accent_phrases":q["accent_phrases"]}
def integrate(out):
    """Import a reviewed batch, after complete preflight; do not commit or deploy."""
    entries,reuse=plan()
    if not entries and not reuse:
        print("Nothing to integrate")
        return
    assert read(out/"plan.json")=={"pending":entries,"reuse":reuse},"Stale plan: regenerate before integration"
    report=read(out/"report.json") if entries else []
    records={r["file"]:r for r in report}
    assert len(records)==len(report),"Duplicate staged evidence"
    dest=ROOT/"audio/nemo-generated"
    manifest=dest/"report.json"
    old=read(manifest) if manifest.exists() else []
    evidence={r["file"]:r for r in old}
    assert len(evidence)==len(old),"Duplicate existing evidence"
    links=dict(reuse)
    copies={}
    for e in entries:
        r=records[e["file"]]
        assert all(r.get(k)==v for k,v in e.items()) and r.get("status")=="generated","Stale evidence"
        assert mora_key(r["actual"])==mora_key(e["reading"]),"Reading mismatch"
        source=out/pathlib.Path(e["file"]).name
        target=ROOT/e["file"]
        assert target.resolve().is_relative_to(dest.resolve()) and not target.exists(),"Existing audio must not be overwritten"
        assert e["file"] not in evidence and digest(source)==r["sha256"],"Evidence or hash mismatch"
        subprocess.run(["ffmpeg","-nostdin","-v","error","-xerror","-i",str(source),"-f","null","-"],check=True)
        copies[target]=source.read_bytes()
        evidence[e["file"]]=r
        links[e["text"]]=e["file"]
    content=ROOT/"content"
    cfg=read(content/"curriculum.json")
    packs=[]
    updates={}
    def link(x):
        if not x.get("audio") and x["jp"] in links:
            x["audio"]=links[x["jp"]]
            return True
        return False
    for p in sorted(content.glob("*.json")):
        if p.name=="curriculum.json":continue
        pack=read(p)
        changed=False
        for item in pack["items"]:
            for x in [item,*item.get("replies",[])]:
                changed=link(x) or changed
        if changed:updates[p]=pack
        packs.append(pack)
    changed=False
    for x in cfg["patterns"]+cfg["extras"]:
        if x.get("audioReading"):changed=link(x) or changed
    if changed:updates[content/"curriculum.json"]=cfg
    # Reuse the real catalog builder to preflight, without touching live assets.
    builder=pathlib.Path(__file__).resolve().with_name("build-content.cjs")
    js="const fs=require('node:fs'),{build,output}=require(process.argv[1]);const x=JSON.parse(fs.readFileSync(0,'utf8'));process.stdout.write(output(build(x.packs,x.cfg,{checkAudio:false})));"
    generated=subprocess.check_output(["node","-e",js,str(builder)],input=json.dumps({"packs":packs,"cfg":cfg},ensure_ascii=False).encode())
    updates_bytes={p:(json.dumps(v,ensure_ascii=False,indent=2)+"\\n").encode() for p,v in updates.items()}
    if entries:updates_bytes[manifest]=(json.dumps(list(evidence.values()),ensure_ascii=False,indent=2)+"\\n").encode()
    updates_bytes[content/"catalog.generated.js"]=generated
    # Keep originals in memory; rollback on an ordinary write or validation failure.
    originals={p:p.read_bytes() if p.exists() else None for p in updates_bytes}
    created=[]
    touched=[]
    try:
        if copies:dest.mkdir(parents=True,exist_ok=True)
        for p,data in copies.items():
            with p.open("xb") as f:
                created.append(p)
                f.write(data)
        for p,data in updates_bytes.items():
            touched.append(p)
            with tempfile.NamedTemporaryFile(dir=p.parent,delete=False) as f:
                temporary=pathlib.Path(f.name)
                try:f.write(data)
                except BaseException:
                    temporary.unlink(missing_ok=True)
                    raise
            try:temporary.replace(p)
            finally:temporary.unlink(missing_ok=True)
        assert plan()==([],{}),"Unlinked audio after integration"
        if ROOT==pathlib.Path(__file__).resolve().parents[1]:
            subprocess.run(["node",str(builder),"--check"],check=True)
    except BaseException:
        for p in reversed(touched):
            if originals[p] is None:p.unlink(missing_ok=True)
            else:p.write_bytes(originals[p])
        for p in created:p.unlink(missing_ok=True)
        raise
    print(json.dumps({"integrated":len(entries),"reused":len(reuse),"updated_content_files":len(updates)}))
def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out",type=pathlib.Path,required=True)
    mode=parser.add_mutually_exclusive_group()
    mode.add_argument("--generate",action="store_true")
    mode.add_argument("--integrate",action="store_true")
    args=parser.parse_args()
    out=args.out.resolve()
    if out.is_relative_to(ROOT):raise ValueError("Output must be outside repository")
    if args.integrate:
        integrate(out)
        return
    entries,reuse=plan()
    out.mkdir(parents=True,exist_ok=True)
    write(out/"plan.json",{"pending":entries,"reuse":reuse})
    if not args.generate or not entries:
        print(json.dumps({"pending":len(entries),"reuse":len(reuse)}))
        return
    voices={st["id"]:v["name"] for v in json.loads(api("/speakers")) for st in v["styles"]}
    assert voices.get(10005)=="女声1"
    assert all(e["speaker"] in voices for e in entries),"Unknown Nemo speaker"
    report=out/"report.json"
    done={r["file"]:r for r in read(report)} if report.exists() else {}
    for entry in entries:
        target=out/pathlib.Path(entry["file"]).name
        if target.exists():
            prior=done.get(entry["file"],{})
            assert prior.get("sha256")==digest(target) and all(prior.get(k)==v for k,v in entry.items()),"Unverified existing output: "+str(target)
            continue
        done[entry["file"]]=synth(entry,target)
        write(report,list(done.values()))
    print(json.dumps({"planned":len(entries),"verified":len(entries)}))
if __name__=="__main__":main()
