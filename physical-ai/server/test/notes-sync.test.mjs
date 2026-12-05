import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { createPortableStore } from '../portable-support.mjs';
import { createNotesSync, makeNotesBackup, protectWindowsToken } from '../notes-sync.mjs';

const PAT='github_pat_'+'x'.repeat(40), repo='example/lecture-notes';
const hash=bytes=>createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex');
const secret=async(v,decrypt)=>decrypt?Buffer.from(v.slice(4),'base64').toString('utf8'):'ENC:'+Buffer.from(v).toString('base64');
const reference={id:'ref',phase:0,start:0,quote:'hello',title:'Private reference',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0mvifAQaYGJAAbg4AWBsBypcTCsAAAAAASUVORK5CYII='};
const storage=value=>({'physicalai-lecture-step03-v1':JSON.stringify({3:{phaseNotes:[value,null,null,null],phaseStudentVisible:[true,null,false],noteReferences:[reference],title:'do not sync',links:[{url:'https://example.com'}]}}),'physicalai-narration-view-v1':'all'});
function mockGitHub(){
  let remote=null,visibility='private',offline=false,puts=0,content=null;
  const json=(obj,status=200)=>new Response(JSON.stringify(obj),{status,headers:{'Content-Type':'application/json'}});
  return {setVisibility:v=>visibility=v,setOffline:v=>offline=v,changeRemote:()=>{remote={sha:'a'.repeat(40),type:'file'}},get puts(){return puts},get content(){return content},
    fetch:async(url,options)=>{
      assert.ok(url.startsWith('https://api.github.com/repos/'+repo));assert.equal(options.redirect,'error');assert.equal(options.headers.Authorization,'Bearer '+PAT);
      if(offline)throw Error('offline');
      if(url==='https://api.github.com/repos/'+repo)return json({full_name:repo,private:visibility==='private',visibility,default_branch:'main'});
      assert.ok(url.includes('/contents/PhysicalAI_Notes_Backup.json'));
      if(options.method==='GET')return remote?json(remote):json({},404);
      assert.equal(visibility,'private');
      const body=JSON.parse(options.body);assert.equal(body.branch,'main');assert.equal(body.sha??null,remote?.sha??null);
      const bytes=Buffer.from(body.content,'base64');content=JSON.parse(bytes.toString('utf8'));remote={type:'file',sha:hash(bytes)};puts++;return json({content:{sha:remote.sha}},201);
    }};
}
test('notes export only includes stable narration and references, not account or classroom settings',()=>{
  const backup=makeNotesBackup({...storage('new text'),password:'never','account.json':'never'});
  assert.deepEqual(backup,{format:'physicalai-lecture-notes',version:2,courses:{'03':{3:{phaseNotes:['new text',null,null,null],phaseStudentVisible:[true,null,false],noteReferences:[reference]}}}});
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
test('Windows DPAPI protects tokens for the current account', {skip:process.platform!=='win32'}, async()=>{
  const ciphertext=await protectWindowsToken(PAT);assert.ok(ciphertext&&!ciphertext.includes(PAT));assert.equal(await protectWindowsToken(ciphertext,true),PAT);
});
