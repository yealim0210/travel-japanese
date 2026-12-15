import json, pathlib, urllib.request, urllib.parse, unicodedata, subprocess
out=pathlib.Path("nemo-samples")
out.mkdir(exist_ok=True)
base="http://127.0.0.1:50121"
def api(path,params=None,body=None,post=False):
    url=base+path+("?" + urllib.parse.urlencode(params) if params else "")
    req=urllib.request.Request(url,data=json.dumps(body,ensure_ascii=False).encode() if body is not None else (b"" if post else None),headers={"Content-Type":"application/json"},method="POST" if post else "GET")
    with urllib.request.urlopen(req,timeout=120) as res:return res.read()
voices=json.loads(api("/speakers"))
(out/"speakers.json").write_text(json.dumps(voices,ensure_ascii=False,indent=2),encoding="utf-8")
print(json.dumps(voices,ensure_ascii=False),flush=True)
def norm(s):return "".join(unicodedata.normalize("NFKC",s).split())
names=["亜咲比 凛","藤田昌代","レナード・ジン","待ち人"]
samples=[{"text":"すみません。","ko":"실례합니다."},{"text":"ありがとうございます。","ko":"감사합니다."},{"text":"おすすめは何ですか？","ko":"추천 메뉴가 뭔가요?"},{"text":"これを一つと、これを二つお願いします。","ko":"이것 하나와 이것 두 개 주세요."},{"text":"お会計をお願いします。","ko":"계산 부탁드립니다."},{"text":"この電車は三宮に行きますか？","ko":"이 전철은 산노미야에 가나요?"},{"text":"どの出口から出ればいいですか？","ko":"어느 출구로 나가면 되나요?"},{"text":"袋は要りません。","ko":"봉투는 필요 없어요."},{"text":"お弁当は温めますか？","ko":"도시락 데워 드릴까요?"},{"text":"ご注文はお決まりですか？","ko":"주문 정하셨나요?"}]
selected=[]
# Official Nemo CV mapping: https://voicevox.hiroshiba.jp/nemo/
aliases=dict(zip(names,["女声1","女声6","男声1","男声3"]))
for name in names:
    matches=[(v,st) for v in voices for st in v["styles"] if norm(v["name"]) in (norm(name),norm(aliases[name])) and st.get("type","talk")=="talk"]
    if len(matches)!=1:raise RuntimeError(f"Unambiguous voice required: {name}: {matches}")
    v,st=matches[0];selected.append({"name":name,"speaker":v["name"],"style":st["name"],"id":st["id"]})
(out/"selection.json").write_text(json.dumps(selected,ensure_ascii=False,indent=2),encoding="utf-8")
import html
rows=[]
for i,s in enumerate(samples,1):
    cells=[]
    for j,v in enumerate(selected,1):
        q=json.loads(api("/audio_query",{"text":s["text"],"speaker":v["id"]},post=True))
        q["speedScale"]=1.0
        wav=out/f"{i:02d}-{j}.wav"; mp3=wav.with_suffix(".mp3")
        wav.write_bytes(api("/synthesis",{"speaker":v["id"]},q,True))
        subprocess.run(["ffmpeg","-nostdin","-loglevel","error","-y","-i",str(wav),"-ac","1","-b:a","64k",str(mp3)],check=True)
        wav.unlink()
        cells.append(f'<p>{html.escape(v["name"])} <audio controls preload="none" src="{mp3.name}"></audio></p>')
    rows.append(f'<section><h2>{i}. {html.escape(s["text"])}</h2><p>{html.escape(s["ko"])}</p>{"".join(cells)}</section>')
(out/"index.html").write_text('<!doctype html><html lang="ko"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>TABI NOTE 음성 비교</title><style>body{font:16px system-ui;max-width:680px;margin:auto;padding:16px;background:#f2f4f6;color:#191f28}section{background:white;border-radius:16px;padding:16px;margin:12px 0}h2{font-size:18px}audio{display:block;width:100%;margin:6px 0}</style><h1>일본어 음성 비교</h1><p>VOICEVOX Nemo · 합성 음성</p>'+"".join(rows)+'</html>',encoding="utf-8")
assert len(list(out.glob("*.mp3")))==40
print("40 sample files generated",flush=True)
