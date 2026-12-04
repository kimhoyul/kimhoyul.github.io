import { readFile, writeFile, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';

// Export only instructor note data; never accounts, settings, session data or student links.
export function makeNotesBackup(storage) {
  const courses = {};
  for (let step=1; step<=6; step++) {
    const id='0'+step, raw=JSON.parse(storage['physicalai-lecture-step'+id+'-v1']||'{}'), rows={};
    for (const [key,row] of Object.entries(raw)) {
      if (!/^(0|[1-9]\d{0,3})$/.test(key) || !row || typeof row!=='object' || Array.isArray(row)) continue;
      const next={};
      if (typeof row.notes==='string') next.notes=row.notes;
      for (const k of ['phaseNotes','legacyNneApiPhaseNotes']) if (Array.isArray(row[k])) next[k]=row[k].map(v=>typeof v==='string'?v:null);
      if (Array.isArray(row.noteReferences)) next.noteReferences=row.noteReferences.map(r=>({id:r.id,phase:r.phase,start:r.start,quote:r.quote,title:r.title,image:r.image}));
      if (Object.keys(next).length) rows[key]=next;
    }
    if (Object.keys(rows).length) courses[id]=rows;
  }
  return {format:'physicalai-lecture-notes',version:2,courses};
}
const repoOK=v=>typeof v==='string'&&v.length<=200&&/^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/.test(v)&&!['.','..'].includes(v.split('/')[1]);
const tokenOK=v=>typeof v==='string'&&/^github_pat_[A-Za-z0-9_]{20,250}$/.test(v);
const shaOK=v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v);
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const blob=value=>{const bytes=Buffer.from(JSON.stringify(value,null,2)+'\n','utf8');return {bytes,sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}};
export async function protectWindowsToken(value, decrypt=false) {
  if (process.platform!=='win32') throw fail('GitHub 인증 정보의 보호 저장은 Windows에서만 지원됩니다.');
  const command=decrypt?
    'Add-Type -AssemblyName System.Security;$v=[Convert]::FromBase64String([Console]::In.ReadToEnd());$r=[Security.Cryptography.ProtectedData]::Unprotect($v,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser);[Console]::Write([Text.Encoding]::UTF8.GetString($r))':
    'Add-Type -AssemblyName System.Security;$v=[Text.Encoding]::UTF8.GetBytes([Console]::In.ReadToEnd());$r=[Security.Cryptography.ProtectedData]::Protect($v,$null,[Security.Cryptography.DataProtectionScope]::CurrentUser);[Console]::Write([Convert]::ToBase64String($r))';
  const exe=join(process.env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  return await new Promise((resolve,reject)=>{
    const child=spawn(exe,['-NoLogo','-NoProfile','-NonInteractive','-Command',command],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    let output='',done=false;const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);error?reject(error):resolve(result)};
    const timer=setTimeout(()=>{child.kill();finish(fail('Windows 인증 정보 보호에 실패했습니다.'))},10000);
    child.on('error',()=>finish(fail('Windows 인증 정보 보호에 실패했습니다.')));
    child.stdin.on('error',()=>finish(fail('Windows 인증 정보 보호에 실패했습니다.')));
    child.stdout.on('data',d=>{output+=d.toString('utf8');if(output.length>8192){child.kill();finish(fail('Windows 인증 정보 보호에 실패했습니다.'))}});
    child.on('close',code=>code===0&&output.trim()?finish(null,output.trim()):finish(fail('Windows 인증 정보 보호에 실패했습니다.')));
    child.stdin.end(value,'utf8');
  });
}
export async function createNotesSync(dataDir,getStorage,{fetchImpl=globalThis.fetch,protect=protectWindowsToken,retryMs=60000}={}) {
  const path=join(dataDir,'notes-sync.json');
  let cfg={enabled:false},phase='disabled',message='자동 동기화 꺼짐',closed=false,scheduled,serial=Promise.resolve();
  try {
    const saved=JSON.parse(await readFile(path,'utf8'));
    if(saved.enabled===true){
      if(!repoOK(saved.repo)||typeof saved.secret!=='string'||!saved.secret||typeof saved.branch!=='string'||!saved.branch||!(saved.sha===null||shaOK(saved.sha)))throw Error();
      cfg={enabled:true,repo:saved.repo,branch:saved.branch,secret:saved.secret,sha:saved.sha,lastSyncedAt:typeof saved.lastSyncedAt==='string'?saved.lastSyncedAt:null};
      phase='pending';message='저장된 설정으로 동기화 준비';
    }
  } catch(error) { if(error.code!=='ENOENT'){phase='error';message='동기화 설정을 읽을 수 없습니다. 다시 연결하세요.'} }
  const currentBlob=()=>blob(makeNotesBackup(getStorage()));
  function status(){const pending=cfg.enabled&&currentBlob().sha!==cfg.sha;return {enabled:cfg.enabled,repo:cfg.repo||'',branch:cfg.branch||'',phase:pending&&phase==='synced'?'pending':phase,message:pending&&phase==='synced'?'새 수정 대본 동기화 대기':message,pending,lastSyncedAt:cfg.lastSyncedAt||null}}
  async function persist(next){const temp=path+'.tmp';await writeFile(temp,JSON.stringify(next,null,2),{mode:0o600});await rename(temp,path);cfg=next}
  function enqueue(fn){const task=serial.catch(()=>{}).then(fn);serial=task;return task}
  async function api(token,endpoint,method='GET',body,allowMissing=false){
    let response;
    try { response=await fetchImpl('https://api.github.com'+endpoint,{method,redirect:'error',cache:'no-store',headers:{Accept:method==='GET'&&endpoint.includes('/contents/')?'application/vnd.github.object+json':'application/vnd.github+json',Authorization:'Bearer '+token,'User-Agent':'LectureStudio-NotesSync','X-GitHub-Api-Version':'2022-11-28',...(body?{'Content-Type':'application/json'}:{})},body:body?JSON.stringify(body):undefined,signal:AbortSignal.timeout(8000)}); }
    catch { throw fail('GitHub 연결 실패 · 로컬 대본은 유지됩니다.',502) }
    if(response.status===404&&allowMissing)return null;
    if(response.status===401||response.status===403||response.status===404)throw fail('GitHub 저장소 또는 토큰 권한을 확인하세요.',403);
    if(response.status===409||response.status===422)throw fail('GitHub 파일 충돌 또는 저장소 초기화 필요 · 덮어쓰지 않았습니다.',409);
    if(!response.ok)throw fail('GitHub 동기화 오류 ('+response.status+') · 로컬 대본은 유지됩니다.',502);
    try{return await response.json()}catch{throw fail('GitHub 응답을 확인할 수 없습니다.',502)}
  }
  async function privateRepo(token,repo){
    const info=await api(token,'/repos/'+repo);
    if(info.private!==true||info.visibility&&info.visibility!=='private'||typeof info.full_name!=='string'||info.full_name.toLowerCase()!==repo.toLowerCase()||typeof info.default_branch!=='string'||!info.default_branch)throw fail('대본과 참고 이미지는 비공개 저장소에만 저장할 수 있습니다.',403);
    return info;
  }
  async function syncNow(force=false){return enqueue(async()=>{
    if(closed||!cfg.enabled)return status();
    const local=currentBlob();
    if(!force&&local.sha===cfg.sha){phase='synced';message='GitHub 동기화 완료';return status()}
    phase='syncing';message='GitHub에 수정 대본 저장 중';
    try{
      const token=await protect(cfg.secret,true);if(!tokenOK(token))throw fail('Windows 인증 정보가 유효하지 않습니다. 다시 연결하세요.',403);
      const repo=await privateRepo(token,cfg.repo);
      if(repo.default_branch!==cfg.branch)throw fail('GitHub 기본 브랜치 변경 감지 · 연결을 확인하세요.',409);
      const endpoint='/repos/'+cfg.repo+'/contents/PhysicalAI_Notes_Backup.json';
      const remote=await api(token,endpoint+'?ref='+encodeURIComponent(cfg.branch),'GET',undefined,true);
      if(remote!==null&&(!shaOK(remote.sha)||remote.type!=='file'))throw fail('GitHub 파일 형식을 확인하세요.',409);
      if(remote?.sha!==local.sha){
        if((remote?.sha??null)!==cfg.sha)throw fail('GitHub에 다른 수정 대본이 있습니다. 먼저 비교 또는 가져오기하세요. 덮어쓰지 않았습니다.',409);
        const result=await api(token,endpoint,'PUT',{message:'Update Lecture Studio instructor notes',content:local.bytes.toString('base64'),branch:cfg.branch,...(remote?{sha:remote.sha}:{})});
        if(result.content?.sha!==local.sha)throw fail('GitHub 저장 결과 확인 실패 · 다음 동기화에서 재확인합니다.',502);
      }
      await persist({...cfg,sha:local.sha,lastSyncedAt:new Date().toISOString()});
      phase='synced';message='GitHub 동기화 완료';
    } catch(error){phase=error.status===409?'conflict':'error';message=error.status?error.message:'동기화 실패 · 로컬 대본은 유지됩니다.'}
    return status();
  })}
  function schedule(force=false){if(closed||!cfg.enabled)return;clearTimeout(scheduled);scheduled=setTimeout(()=>{scheduled=null;void syncNow(force).catch(()=>{})},500);scheduled.unref()}
  async function configure(repo,token){return enqueue(async()=>{
    if(closed)throw fail('서버가 종료되었습니다.');
    if(!repoOK(repo)||!tokenOK(token))throw fail('owner/repository 형식과 Fine-grained PAT를 확인하세요.');
    const info=await privateRepo(token,repo);
    const secret=await protect(token,false);
    if(!secret||secret===token)throw fail('인증 정보 암호화 실패');
    const same=cfg.repo?.toLowerCase()===repo.toLowerCase()&&cfg.branch===info.default_branch;
    await persist({enabled:true,repo:info.full_name,branch:info.default_branch,secret,sha:same?cfg.sha:null,lastSyncedAt:same?cfg.lastSyncedAt:null});
    phase='pending';message='자동 동기화 연결됨 · 첫 저장 대기';schedule(true);return status();
  })}
  async function disable(){return enqueue(async()=>{clearTimeout(scheduled);await persist({enabled:false});phase='disabled';message='자동 동기화 꺼짐';return status()})}
  const retry=setInterval(()=>{if(cfg.enabled&&status().pending&&phase!=='syncing')schedule()},retryMs);retry.unref();
  if(cfg.enabled)schedule();
  return {status,configure,disable,schedule,syncNow,close:()=>{closed=true;clearTimeout(scheduled);clearInterval(retry)}};
}
