const {load}=require('../tools/build-content.cjs');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),catalog=load(),report=JSON.parse(fs.readFileSync(path.join(root,'audio/nemo-report.json'),'utf8'));
const batch=JSON.parse(fs.readFileSync(path.join(root,'audio/nemo-batch/report.json'),'utf8'));
const files=[...new Set(Object.values(catalog.nemoFiles29))];
const mapped=new Set(files);
const mappedBatch=batch.filter(x=>mapped.has(x.file));
assert(mappedBatch.every(x=>x.status==='generated'));
const manifest=new Map([...report,...mappedBatch].map(x=>[x.file,x]));
assert.equal(manifest.size,report.length+mappedBatch.length);assert.equal(files.length,manifest.size);
assert(catalog.kanjiWords.concat(catalog.kanjiSigns).every(x=>Object.hasOwn(catalog.nemoFiles29,x.jp)));
const run=(command,args)=>{const r=spawnSync(command,args,{encoding:'utf8',maxBuffer:4*1024*1024});assert.equal(r.status,0,command+' '+args.join(' ')+' '+r.stderr);return r.stdout};
const result=[];
for(const file of files){
 const target=path.join(root,file),entry=manifest.get(file);assert(entry,'missing generation report '+file);
 const texts=Object.entries(catalog.nemoFiles29).filter(([,v])=>v===file).map(([k])=>k);assert(texts.includes(entry.text),'report text mismatch '+file);
 if(entry.sha256)assert.equal(require('node:crypto').createHash('sha256').update(fs.readFileSync(target)).digest('hex'),entry.sha256,'audio hash '+file);
 const p=JSON.parse(run('ffprobe',['-v','error','-show_streams','-show_format','-of','json',target]));
 const stream=p.streams.find(x=>x.codec_type==='audio'),seconds=Number(p.format.duration);
 assert(stream&&stream.codec_name==='mp3','invalid MP3 '+file);assert(Number.isFinite(seconds)&&seconds>0&&seconds<30,'duration '+file);
 run('ffmpeg',['-nostdin','-v','error','-xerror','-i',target,'-f','null','-']);
 result.push({file,seconds,channels:stream.channels,sampleRate:Number(stream.sample_rate),bytes:fs.statSync(target).size});
}
fs.mkdirSync(path.join(__dirname,'test-results'),{recursive:true});
fs.writeFileSync(path.join(__dirname,'test-results/audio-audit.json'),JSON.stringify(result,null,2));
console.log('Actual MP3 decode: '+result.length+'/'+files.length+' passed; '+result.reduce((n,x)=>n+x.bytes,0)+' bytes');
