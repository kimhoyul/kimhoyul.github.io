import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createPortableStore } from '../portable-support.mjs';
import { createLectureServer } from '../server.mjs';
import { createNotesSync, makeNotesBackup, restoreBackupStorage, protectWindowsToken } from '../notes-sync.mjs';

const PAT='github_pat_'+'x'.repeat(40), repo='example/lecture-notes';
const hash=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const secret=async(v,decrypt)=>decrypt?Buffer.from(v.slice(4),'base64').toString('utf8'):'ENC:'+Buffer.from(v).toString('base64');
const reference={id:'ref',phase:0,start:0,quote:'hello',title:'Private reference',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0mvifAQaYGJAAbg4AWBsBypcTCsAAAAAASUVORK5CYII='};
const storage=value=>({'physicalai-lecture-step03-v1':JSON.stringify({3:{phaseNotes:[value,null,null,null],phaseStudentVisible:[true,null,false],noteReferences:[reference],title:'Custom scene',sub:'Custom subtitle',take:'Custom takeaway',links:[{url:'https://example.com'}]}}),'physicalai-narration-view-v1':'all'});
function mockGitHub(){
  let remote=null,visibility='private',offline=false,puts=0,content=null,remoteBytes=null;
  const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json'}});
  return {setVisibility:v=>visibility=v,setOffline:v=>offline=v,changeRemote:()=>{remote={sha:'a'.repeat(40),type:'file'}},get puts(){return puts},get content(){return content},
    fetch:async(url,options)=>{
      assert.ok(url.startsWith('https://api.github.com/repos/'+repo));assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer '+PAT);
      if(offline)throw Error('offline');
      if(url==='https://api.github.com/repos/'+repo)return json({full_name:repo,private:visibility==='private',visibility,default_branch:'main'});
      if(url.includes('/git/blobs/')){assert.equal(visibility,'private');assert.equal(url,'https://api.github.com/repos/'+repo+'/git/blobs/'+remote.sha);return json({sha:remote.sha,encoding:'base64',content:remoteBytes.toString('base64')});}
      assert.ok(url.includes('/contents/PhysicalAI_Notes_Backup.json'));
      if(options.method==='GET')return remote?json(remote):json({},404);
      assert.equal(visibility,'private');
      const body=JSON.parse(options.body);assert.equal(body.branch,'main');assert.equal(body.sha??null,remote?.sha??null);
      const bytes=Buffer.from(body.content,'base64');content=JSON.parse(bytes.toString('utf8'));remoteBytes=bytes;remote={type:'file',sha:hash(bytes)};puts++;return json({content:{sha:remote.sha}},201);
    }};
}
test('private data backup includes only supported scene edits and narration preference, never credentials or machine settings',()=>{
  const backup=makeNotesBackup({...storage('new text'),password:'never','account.json':'never'});
  assert.deepEqual(backup,{format:'physicalai-lecture-notes',version:2,courses:{'03':{3:{title:'Custom scene',sub:'Custom subtitle',take:'Custom takeaway',phaseNotes:['new text',null,null,null],phaseStudentVisible:[true,null,false],noteReferences:[reference]}}},preferences:{narrationView:'all'}});
});
test('private-only notes sync commits, retries, detects conflict, persists without plaintext credential, and disconnects',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'lecture-sync-'));let current=storage('first');
  const gh=mockGitHub(),opts={fetchImpl:gh.fetch,protect:secret,retryMs:600000};
  let sync=await createNotesSync(dir,()=>current,opts);t.after(async()=>{sync.close();await rm(dir,{recursive:true,force:true})});
  assert.equal(sync.status().enabled,false);await sync.syncNow();assert.equal(gh.puts,0);
  gh.setVisibility('public');await assert.rejects(sync.configure(repo,PAT),/비공개/);assert.equal(gh.puts,0);
  gh.setVisibility('private');await sync.configure(repo,PAT);assert.equal((await sync.syncNow()).phase,'synced');assert.equal(gh.puts,1);assert.deepEqual(gh.content,makeNotesBackup(current));
  const saved=await readFile(join(dir,'notes-sync.json'),'utf8');assert.ok(!saved.includes(PAT));assert.ok(!JSON.stringify(sync.status()).includes('ENC:'));
  await sync.syncNow();assert.equal(gh.puts,1);
  current=storage('second');gh.setOffline(true);assert.equal((await sync.syncNow()).phase,'error');assert.equal(sync.status().pending,true);assert.equal(gh.puts,1);
  sync.close();sync=await createNotesSync(dir,()=>current,opts);gh.setOffline(false);assert.equal((await sync.syncNow()).phase,'synced');assert.equal(gh.puts,2);
  current=storage('third');gh.setVisibility('public');assert.equal((await sync.syncNow()).phase,'error');assert.equal(gh.puts,2);
  gh.setVisibility('private');gh.changeRemote();assert.equal((await sync.syncNow()).phase,'conflict');assert.equal(gh.puts,2);
  await sync.disable();assert.equal(sync.status().enabled,false);assert.deepEqual(JSON.parse(await readFile(join(dir,'notes-sync.json'),'utf8')),{enabled:false});
});
test('saved local notes trigger automatic private repository commits without UI or rebuild',async t=>{
  const dir=await mkdtemp(join(tmpdir(),'lecture-sync-auto-')),gh=mockGitHub();
  const store=await createPortableStore(dir,{notesSync:{fetchImpl:gh.fetch,protect:secret,retryMs:600000}});
  t.after(async()=>{store.notesSync.close();await rm(dir,{recursive:true,force:true})});
  await store.saveStorage(storage('first'));await store.notesSync.configure(repo,PAT);await store.notesSync.syncNow();
  await store.saveStorage(storage('edited'));
  const deadline=Date.now()+5000;
  while(gh.puts<2&&Date.now()<deadline)await new Promise(r=>setTimeout(r,50));
  assert.equal(gh.puts,2);assert.equal(gh.content.courses['03'][3].phaseNotes[0],'edited');
  await store.notesSync.disable();
});
test('restore is private, explicit, checksum verified, preserves local backup and stable IDs',async t=>{
  const dirs=await Promise.all([mkdtemp(join(tmpdir(),'lecture-restore-source-')),mkdtemp(join(tmpdir(),'lecture-restore-target-'))]);
  const gh=mockGitHub(),opts={notesSync:{fetchImpl:gh.fetch,protect:secret,retryMs:600000}};
  const source=await createPortableStore(dirs[0],opts),target=await createPortableStore(dirs[1],opts);
  t.after(async()=>{source.notesSync.close();target.notesSync.close();await Promise.all(dirs.map(d=>rm(d,{recursive:true,force:true})))});
  const original={...storage('remote draft'),'physicalai-narration-view-v1':'next'};
  await source.saveStorage(original);await source.notesSync.configure(repo,PAT);await source.notesSync.syncNow();
  const local=storage('local draft');await target.saveStorage(local);await target.notesSync.configure(repo,PAT);
  assert.equal((await target.notesSync.syncNow()).phase,'conflict');
  gh.setVisibility('public');await assert.rejects(target.notesSync.restoreNow(),/비공개/);assert.deepEqual(target.readStorage(),local);
  gh.setVisibility('private');await assert.rejects(target.notesSync.restoreNow(()=>false),/로그인/);assert.deepEqual(target.readStorage(),local);
  await target.notesSync.restoreNow();
  const restored=target.readStorage();assert.deepEqual(makeNotesBackup(restored),makeNotesBackup(original));
  const copies=(await readdir(dirs[1])).filter(n=>n.startsWith('teacher-data.before-github-restore-'));
  assert.equal(copies.length,1);assert.deepEqual(JSON.parse(await readFile(join(dirs[1],copies[0]),'utf8')),local);
  assert.equal(gh.puts,1);assert.equal((await target.notesSync.syncNow()).phase,'synced');assert.equal(gh.puts,1);
  assert.throws(()=>restoreBackupStorage(local,{format:'physicalai-lecture-notes',version:2,courses:{'03':{3:{password:'x'}}}}));
  const legacy=restoreBackupStorage(local,{format:'physicalai-lecture-notes',version:2,courses:{'03':{3:{notes:'legacy'}}}});
  assert.equal(legacy['physicalai-narration-view-v1'],'all');
  assert.equal(JSON.parse(legacy['physicalai-lecture-step03-v1'])[3].notes,'legacy');
});
test('Windows DPAPI protects tokens for the current account', {skip:process.platform!=='win32'}, async()=>{
  const ciphertext=await protectWindowsToken(PAT);assert.ok(ciphertext&&!ciphertext.includes(PAT));assert.equal(await protectWindowsToken(ciphertext,true),PAT);
});

test('expanded STEP06 phase layout marker is retained in private backup and recovery',()=>{
 const row={phaseNotes:['first',null,null,null,null,'gradient',null,'direction'],phaseStudentVisible:[true,null,null,null,null,false,null,true],phaseLayout:'step06-gradient-v1'};
 const key='physicalai-lecture-step06-v1',storage={[key]:JSON.stringify({8:row})};
 const backup=makeNotesBackup(storage);assert.deepEqual(backup.courses['06'][8],row);
 assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key]),{8:row});
 assert.throws(()=>restoreBackupStorage({},{format:'physicalai-lecture-notes',version:2,courses:{'06':{8:{phaseLayout:'invalid'}}}}));
});

test('STEP 07 notes and phase visibility round trip; original course entries remain intact',()=>{
 const key='physicalai-lecture-step07-v1',old='physicalai-lecture-step03-v1';
 const value={9:{notes:'image tensor',phaseNotes:['first',null,'third'],phaseStudentVisible:[true,null,false]}};
 const stored={[key]:JSON.stringify(value),[old]:JSON.stringify({2:{notes:'original'}})};
 const backup=makeNotesBackup(stored);
 assert.deepEqual(backup.courses['07'],value);assert.deepEqual(backup.courses['03'],{2:{notes:'original'}});
 const restored=restoreBackupStorage({},backup);assert.deepEqual(JSON.parse(restored[key]),value);assert.deepEqual(JSON.parse(restored[old]),{2:{notes:'original'}});
});

test('STEP 07 normalization phase layout is preserved in private backup and limited to page five',()=>{
 const key='physicalai-lecture-step07-v1',row={phaseLayout:'step07-normalize-v1',phaseNotes:['first','reason','gradient','update','convert','divide','normalize','last'],phaseStudentVisible:[true,false,false,false,false,false,false,true]};
 const stored={[key]:JSON.stringify({4:row})},backup=makeNotesBackup(stored);assert.deepEqual(backup.courses['07'][4],row);
 assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key])[4],row);
 assert.throws(()=>restoreBackupStorage({},{format:'physicalai-lecture-notes',version:2,courses:{'07':{5:row}}}));
 assert.throws(()=>restoreBackupStorage({},{format:'physicalai-lecture-notes',version:2,courses:{'06':{8:row}}}));
});

test('STEP 07 CHW layout marker is limited to page six and round trips in private backup',()=>{
 const key='physicalai-lecture-step07-v1',row={phaseLayout:'step07-chw-v1',phaseNotes:['first',null,'axis','permute',null,null,'apply'],phaseStudentVisible:[true,true,false,true,true,true,false]};
 const stored={[key]:JSON.stringify({5:row})},backup=makeNotesBackup(stored);
 assert.deepEqual(backup.courses['07'][5],row);assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key])[5],row);
 assert.throws(()=>restoreBackupStorage({},{format:'physicalai-lecture-notes',version:2,courses:{'07':{4:row}}}));
 assert.throws(()=>restoreBackupStorage({},{format:'physicalai-lecture-notes',version:2,courses:{'06':{8:row}}}));
});

test('STEP 07 setup layout marker and retired installation check round trip in private backup',()=>{
 const key='physicalai-lecture-step07-v1',active={phaseNotes:['folder','install','create'],phaseStudentVisible:[true,false,true],phaseLayout:'step07-setup-v1'},archive={phaseNotes:['removed'],phaseStudentVisible:[false],noteReferences:[{id:'removed',phase:0,start:0,quote:'removed',title:'removed',image:''}]};
 const rows={8:active,99:archive},backup=makeNotesBackup({[key]:JSON.stringify(rows)});assert.deepEqual(backup.courses['07'],rows);assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key]),rows);
 assert.throws(()=>restoreBackupStorage({},{format:'physicalai-lecture-notes',version:2,courses:{'07':{9:active}}}));
});

test('STEP 07 intermediate execution layout marker round trips only on pages 11 and 12',()=>{
 const key='physicalai-lecture-step07-v1',active={phaseNotes:['write','run','convert',null,null,null,null],phaseStudentVisible:[true,null,false,true,null,null,true],phaseLayout:'step07-checkpoint-v1',noteReferences:[{id:'convert',phase:2,start:0,quote:'convert',title:'reference',image:''}]},end={phaseNotes:[null,null,null,null,'final output'],phaseLayout:'step07-checkpoint-v1'},rows={10:active,11:end};
 const backup=makeNotesBackup({[key]:JSON.stringify(rows)});assert.deepEqual(backup.courses['07'],rows);assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key]),rows);
 assert.throws(()=>restoreBackupStorage({},{format:'physicalai-lecture-notes',version:2,courses:{'07':{9:active}}}));
});

test('account-free local test session has full private GitHub sync and restore capabilities', async t => {
  const dirs = await Promise.all([mkdtemp(join(tmpdir(),'lecture-test-sync-source-')),mkdtemp(join(tmpdir(),'lecture-test-sync-target-'))]);
  const gh = mockGitHub(), opts = { notesSync: { fetchImpl: gh.fetch, protect: secret, retryMs: 600000 } };
  const source = await createPortableStore(dirs[0],opts), target = await createPortableStore(dirs[1],opts);
  const app = createLectureServer({ portable: { store: target, staticRoot: dirs[1], controlKey: 'a'.repeat(64), interfaces: () => [], testLogin: true } });
  t.after(async()=>{await app.close();source.notesSync.close();await Promise.all(dirs.map(d=>rm(d,{recursive:true,force:true})))});
  await new Promise(resolve=>app.server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+app.server.address().port;
  let token='';
  const req=async(path,body)=>{const r=await fetch(base+path,{method:body===undefined?'GET':'POST',headers:{Origin:base,...(token?{Authorization:'Bearer '+token}:{}),...(body===undefined?{}:{'Content-Type':'application/json'})},body:body===undefined?undefined:JSON.stringify(body)});return {status:r.status,data:await r.json()}};
  const login=await req('/teacher-test-sessions',{});assert.equal(login.status,201);assert.equal(login.data.test,true);token=login.data.token;
  assert.equal(target.credentials,null);
  const original=storage('remote test backup'),draft=storage('local test draft');
  await source.saveStorage(original);await source.notesSync.configure(repo,PAT);await source.notesSync.syncNow();source.notesSync.close();
  assert.equal((await req('/teacher-data',{storage:draft})).status,200);
  gh.setVisibility('public');assert.equal((await req('/teacher-notes-sync',{action:'configure',repo,token:PAT})).status,403);
  gh.setVisibility('private');
  const configured=await req('/teacher-notes-sync',{action:'configure',repo,token:PAT});assert.equal(configured.status,200);assert.equal(configured.data.enabled,true);assert.ok(!JSON.stringify(configured.data).includes(PAT));
  const restored=await req('/teacher-notes-sync',{action:'restore'});assert.equal(restored.status,200);assert.deepEqual(makeNotesBackup(target.readStorage()),makeNotesBackup(original));
  assert.equal((await req('/teacher-notes-sync',{action:'sync'})).status,200);
  assert.equal((await req('/teacher-data',{storage:storage('saved in test mode')})).status,200);
  const deadline=Date.now()+5000;while(gh.puts<2&&Date.now()<deadline)await new Promise(r=>setTimeout(r,50));
  assert.equal(gh.puts,2);assert.equal(gh.content.courses['03'][3].phaseNotes[0],'saved in test mode');
  assert.equal((await req('/teacher-notes-sync',{action:'disable'})).data.enabled,false);
  assert.equal(target.credentials,null);
});

test('STEP 07 pre-contiguous execution layout survives private backup and is limited to page 11',()=>{const key='physicalai-lecture-step07-v1',row={phaseLayout:'step07-before-contiguous-v1',phaseNotes:['a',null,null,null,null,null,null,'custom check',null,'custom contiguous'],phaseStudentVisible:[true,null,false,null,true,false,true,true,true,false],noteReferences:[{id:'copy',phase:9,start:0,quote:'custom contiguous',title:'ref',image:''}]},value={[key]:JSON.stringify({10:row})},backup=makeNotesBackup(value);assert.deepEqual(backup.courses['07'][10],row);assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key])[10],row);assert.throws(()=>restoreBackupStorage({},{...backup,courses:{'07':{11:row}}}),/레이아웃/);});

test('visual hidden settings round trip in private backup and are removed when restoring a snapshot without them',()=>{const key='physicalai-lecture-step07-v1',id='v1-12345678-text-87654321-0',row={phaseNotes:['custom'],hiddenVisuals:[id]},local={[key]:JSON.stringify({10:row})},backup=makeNotesBackup(local);assert.deepEqual(backup.courses['07'][10],row);assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key])[10],row);const without={...backup,courses:{'07':{10:{phaseNotes:['custom']}}}};assert.deepEqual(JSON.parse(restoreBackupStorage(local,without)[key])[10],{phaseNotes:['custom']});assert.throws(()=>restoreBackupStorage(local,{...backup,courses:{'07':{10:{hiddenVisuals:['.stage']}}}}),/시연 요소/);});

test('STEP 07 final checkpoint layout survives private backup and is limited to page 12',()=>{const key='physicalai-lecture-step07-v1',row={phaseLayout:'step07-final-checkpoint-v1',phaseNotes:['print',null,null,'assert',null,null,'result'],phaseStudentVisible:[true,null,null,false,true,null,true],hiddenVisuals:['v1-12345678-card-12345678-0'],noteReferences:[{id:'ref',phase:3,start:0,quote:'assert',title:'ref',image:''}]},value={[key]:JSON.stringify({11:row})},backup=makeNotesBackup(value);assert.deepEqual(backup.courses['07'][11],row);assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key])[11],row);assert.throws(()=>restoreBackupStorage({},{...backup,courses:{'07':{10:row}}}),/레이아웃/);});

test('STEP 08 private backup and restore retain notes, visibility, references and hidden visual elements without losing STEP 07',()=>{const key='physicalai-lecture-step08-v1',old='physicalai-lecture-step07-v1',row={phaseNotes:['custom'],phaseStudentVisible:[false],noteReferences:[{id:'ref',phase:0,start:0,quote:'custom',title:'ref',image:''}],hiddenVisuals:['v1-12345678-card-12345678-0']},previous={notes:'STEP 07 data'},storage={[key]:JSON.stringify({0:row}),[old]:JSON.stringify({11:previous})},backup=makeNotesBackup(storage);assert.deepEqual(backup.courses['08'][0],row);assert.deepEqual(backup.courses['07'][11],previous);const restored=restoreBackupStorage({},backup);assert.deepEqual(Object.keys(restored).sort(),Object.keys(storage).sort());assert.deepEqual(JSON.parse(restored[key]),JSON.parse(storage[key]));assert.deepEqual(JSON.parse(restored[old]),JSON.parse(storage[old]));assert.throws(()=>restoreBackupStorage({}, {...backup,courses:{'09':{0:row}}}),/차시 ID/);});

test('M01 is an independent private backup course with notes, references, visibility and element edits',()=>{const key='physicalai-lecture-stepM01-v1',old='physicalai-lecture-step07-v1',row={phaseNotes:['module custom'],phaseStudentVisible:[false],hiddenVisuals:['v1-12345678-card-12345678-0'],noteReferences:[{id:'r',phase:0,start:0,quote:'module',title:'ref',image:''}]},storage={[key]:JSON.stringify({0:row}),[old]:JSON.stringify({11:{notes:'old course'}})},backup=makeNotesBackup(storage);assert.deepEqual(backup.courses.M01[0],row);const restored=restoreBackupStorage({},backup);assert.deepEqual(JSON.parse(restored[key])[0],row);assert.deepEqual(JSON.parse(restored[old]),JSON.parse(storage[old]));assert.throws(()=>restoreBackupStorage({}, {...backup,courses:{M02:{0:row}}}),/차시 ID/);});


test('visual text edits survive private backup and restore with existing fields and reject malformed entries',()=>{const key='physicalai-lecture-stepM01-v1',id='t1-12345678-87654321-0',row={phaseNotes:['custom'],hiddenVisuals:['v1-12345678-card-12345678-0'],visualTextOverrides:[{id,text:'새 설명'}]},local={[key]:JSON.stringify({126:row})},backup=makeNotesBackup(local);assert.deepEqual(backup.courses.M01[126],row);assert.deepEqual(JSON.parse(restoreBackupStorage({},backup)[key])[126],row);const without={...backup,courses:{M01:{126:{phaseNotes:['custom']}}}};assert.deepEqual(JSON.parse(restoreBackupStorage(local,without)[key])[126],{phaseNotes:['custom']});assert.throws(()=>restoreBackupStorage(local,{...backup,courses:{M01:{126:{visualTextOverrides:[{id,text:5}]}}}}),/시연 문구/);});
