import { readFile, writeFile, rename } from 'node:fs/promises';
import { join, dirname } from 'node:path';
import { createHash } from 'node:crypto';
import { spawn } from 'node:child_process';

// Export whitelisted instructor data only; never accounts, machine ports, DPAPI credentials or sessions.
const SCENE_TEXT_FIELDS=['notes','title','sub','take'];
const SCENE_ARRAY_FIELDS=['phaseNotes','legacyNneApiPhaseNotes','phaseStudentVisible','noteReferences','hiddenVisuals','visualTextOverrides'];
export function checkedHiddenVisuals(value){if(!Array.isArray(value)||value.length>512||!value.every(v=>typeof v==='string'&&/^v1-[a-f0-9]{8}-[a-z]+-[a-f0-9]{8}-[0-9]{1,3}$/.test(v))||new Set(value).size!==value.length)throw Error('시연 요소 설정 형식 오류');return value.slice()}
export function checkedVisualTextOverrides(value){if(!Array.isArray(value)||value.length>256||!value.every(v=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===2&&Object.hasOwn(v,'id')&&Object.hasOwn(v,'text')&&typeof v.id==='string'&&/^t1-[a-f0-9]{8}-[a-f0-9]{8}-[0-9]{1,3}$/.test(v.id)&&typeof v.text==='string'&&v.text.length<=1000)||new Set(value.map(v=>v.id)).size!==value.length||JSON.stringify(value).length>60000)throw Error('시연 문구 설정 형식 또는 용량 오류');return value.map(v=>({id:v.id,text:v.text}))}

const SCENE_FIELDS=[...SCENE_TEXT_FIELDS,...SCENE_ARRAY_FIELDS,'phaseLayout'];
const COURSE_IDS=['01','02','03','04','05','06','07','08','M01'];
const VIEW_KEY='physicalai-narration-view-v1';
const VIEW_MODES=['all','current','next'];
const object=v=>v!==null&&typeof v==='object'&&!Array.isArray(v);
const rowId=v=>/^(0|[1-9]\d{0,3})$/.test(v);
export function makeNotesBackup(storage) {
  const courses = {};
  for (const id of COURSE_IDS) {
    const raw=JSON.parse(storage['physicalai-lecture-step'+id+'-v1']||'{}'), rows={};
    for (const [key,row] of Object.entries(raw)) {
      if (!/^(0|[1-9]\d{0,3})$/.test(key) || !row || typeof row!=='object' || Array.isArray(row)) continue;
      const next={};
      for (const k of SCENE_TEXT_FIELDS) if (typeof row[k]==='string') next[k]=row[k];
      for (const k of ['phaseNotes','legacyNneApiPhaseNotes']) if (Array.isArray(row[k])) next[k]=row[k].map(v=>typeof v==='string'?v:null);
      if (Array.isArray(row.phaseStudentVisible)&&row.phaseStudentVisible.length<=200&&row.phaseStudentVisible.some(v=>typeof v==='boolean')) next.phaseStudentVisible=row.phaseStudentVisible.map(v=>typeof v==='boolean'?v:null);
      if (Array.isArray(row.hiddenVisuals)&&row.hiddenVisuals.length) next.hiddenVisuals=checkedHiddenVisuals(row.hiddenVisuals);
      if (Array.isArray(row.visualTextOverrides)&&row.visualTextOverrides.length) next.visualTextOverrides=checkedVisualTextOverrides(row.visualTextOverrides);
      if (Array.isArray(row.noteReferences)) next.noteReferences=row.noteReferences.map(r=>({id:r.id,phase:r.phase,start:r.start,quote:r.quote,title:r.title,image:r.image}));
      if (((id==='06'&&['8','11'].includes(key)&&row.phaseLayout==='step06-gradient-v1')||(id==='07'&&key==='4'&&row.phaseLayout==='step07-normalize-v1')||(id==='07'&&key==='5'&&row.phaseLayout==='step07-chw-v1')||(id==='07'&&key==='8'&&row.phaseLayout==='step07-setup-v1')||(id==='07'&&['10','11'].includes(key)&&row.phaseLayout==='step07-checkpoint-v1')||(id==='07'&&key==='10'&&row.phaseLayout==='step07-before-contiguous-v1')||(id==='07'&&key==='11'&&row.phaseLayout==='step07-final-checkpoint-v1'))&&Object.keys(next).length) next.phaseLayout=row.phaseLayout;
      if (Object.keys(next).length) rows[key]=next;
    }
    if (Object.keys(rows).length) courses[id]=rows;
  }
  const narrationView=storage[VIEW_KEY];
  return {format:'physicalai-lecture-notes',version:2,courses,...(VIEW_MODES.includes(narrationView)?{preferences:{narrationView}}:{})};
}
// Restore the documented snapshot fields; retain unrelated legacy row properties.
export function restoreBackupStorage(storage,backup) {
  if(!object(backup)||backup.format!=='physicalai-lecture-notes'||backup.version!==2||!object(backup.courses))throw fail('지원하지 않는 GitHub 백업 형식입니다.');
  if(Object.keys(backup.courses).some(id=>!COURSE_IDS.includes(id)))throw fail('백업 차시 ID 오류');
  if(Object.hasOwn(backup,'preferences')&&(!object(backup.preferences)||Object.keys(backup.preferences).some(k=>k!=='narrationView')||!VIEW_MODES.includes(backup.preferences.narrationView)))throw fail('백업 보기 설정 오류');
  const next={...storage};
  for(const id of COURSE_IDS){
    const key='physicalai-lecture-step'+id+'-v1',remote=backup.courses[id]??{};
    if(!object(remote))throw fail('백업 차시 형식 오류');
    const rows=JSON.parse(storage[key]||'{}');
    for(const [index,row] of Object.entries(rows)){
      if(!rowId(index)||!object(row))continue;
      for(const k of SCENE_FIELDS)delete row[k];
      if(!Object.keys(row).length)delete rows[index];
    }
    for(const [index,row] of Object.entries(remote)){
      if(!rowId(index)||!object(row)||Object.keys(row).some(k=>!SCENE_FIELDS.includes(k)))throw fail('백업 장면 형식 오류');
      const target=object(rows[index])?rows[index]:{};
      for(const k of SCENE_TEXT_FIELDS)if(Object.hasOwn(row,k)){
        if(typeof row[k]!=='string')throw fail('백업 텍스트 형식 오류');
        target[k]=row[k];
      }
      for(const k of ['phaseNotes','legacyNneApiPhaseNotes','phaseStudentVisible'])if(Object.hasOwn(row,k)){
        const valid=k==='phaseStudentVisible'?v=>v===null||typeof v==='boolean':v=>v===null||typeof v==='string';
        if(!Array.isArray(row[k])||row[k].length>200||!row[k].every(valid))throw fail('백업 단계 형식 오류');
        target[k]=row[k];
      }
      if(Object.hasOwn(row,'hiddenVisuals'))target.hiddenVisuals=checkedHiddenVisuals(row.hiddenVisuals);
      if(Object.hasOwn(row,'visualTextOverrides'))target.visualTextOverrides=checkedVisualTextOverrides(row.visualTextOverrides);
      if(Object.hasOwn(row,'noteReferences')){
        if(!Array.isArray(row.noteReferences)||row.noteReferences.some(r=>!object(r)||Object.keys(r).some(k=>!['id','phase','start','quote','title','image'].includes(k))))throw fail('백업 참고자료 형식 오류');
        target.noteReferences=row.noteReferences;
      }
      if(Object.hasOwn(row,'phaseLayout')){if(!((id==='06'&&['8','11'].includes(index)&&row.phaseLayout==='step06-gradient-v1')||(id==='07'&&index==='4'&&row.phaseLayout==='step07-normalize-v1')||(id==='07'&&index==='5'&&row.phaseLayout==='step07-chw-v1')||(id==='07'&&index==='8'&&row.phaseLayout==='step07-setup-v1')||(id==='07'&&['10','11'].includes(index)&&row.phaseLayout==='step07-checkpoint-v1')||(id==='07'&&index==='10'&&row.phaseLayout==='step07-before-contiguous-v1')||(id==='07'&&index==='11'&&row.phaseLayout==='step07-final-checkpoint-v1')))throw fail('백업 단계 레이아웃 오류');target.phaseLayout=row.phaseLayout;}
      if(Object.keys(target).length)rows[index]=target;
    }
    if(Object.keys(rows).length)next[key]=JSON.stringify(rows);else delete next[key];
  }
  if(backup.preferences)next[VIEW_KEY]=backup.preferences.narrationView;
  return next;
}
const repoOK=v=>typeof v==='string'&&v.length<=200&&/^[A-Za-z0-9][A-Za-z0-9-]*\/[A-Za-z0-9_.-]+$/.test(v)&&!['.','..'].includes(v.split('/')[1]);
const tokenOK=v=>typeof v==='string'&&/^github_pat_[A-Za-z0-9_]{20,250}$/.test(v);
const shaOK=v=>typeof v==='string'&&/^[0-9a-f]{40}$/.test(v);
const fail=(message,status=400)=>Object.assign(Error(message),{status});
const blob=value=>{const bytes=Buffer.from(JSON.stringify(value,null,2)+'\n','utf8');return {bytes,sha:createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')}};
export async function protectWindowsToken(value, decrypt=false) {
  if (process.platform!=='win32') throw fail('GitHub 인증 정보의 보호 저장은 Windows에서만 지원됩니다.');
  // Bundled x64 helper calls Windows DPAPI directly. Secrets travel only through stdin/stdout.
  const exe=join(dirname(process.execPath),'LectureStudio.Secret.exe');
  return await new Promise((resolve,reject)=>{
    const child=spawn(exe,[decrypt?'unprotect':'protect'],{windowsHide:true,stdio:['pipe','pipe','ignore']});
    let output='',done=false;const finish=(error,result)=>{if(done)return;done=true;clearTimeout(timer);error?reject(error):resolve(result)};
    const timer=setTimeout(()=>{child.kill();finish(fail('Windows 인증 정보 보호에 실패했습니다.'))},10000);
    child.on('error',()=>finish(fail('Windows 인증 정보 보호에 실패했습니다.')));
    child.stdin.on('error',()=>finish(fail('Windows 인증 정보 보호에 실패했습니다.')));
    child.stdout.on('data',d=>{output+=d.toString('utf8');if(output.length>8192){child.kill();finish(fail('Windows 인증 정보 보호에 실패했습니다.'))}});
    child.on('close',code=>code===0&&output.trim()?finish(null,output.trim()):finish(fail('Windows 인증 정보 보호에 실패했습니다.')));
    child.stdin.end(value+'\n','utf8');
  });
}
export async function createNotesSync(dataDir,getStorage,{fetchImpl=globalThis.fetch,protect=protectWindowsToken,retryMs=60000,applyRestore}={}) {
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
  function status(){const pending=cfg.enabled&&currentBlob().sha!==cfg.sha;return {enabled:cfg.enabled,repo:cfg.repo||'',branch:cfg.branch||'',phase:pending&&phase==='synced'?'pending':phase,message:pending&&phase==='synced'?'새 강의 데이터 동기화 대기':message,pending,lastSyncedAt:cfg.lastSyncedAt||null}}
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
    phase='syncing';message='GitHub에 강의 데이터 저장 중';
    try{
      const token=await protect(cfg.secret,true);if(!tokenOK(token))throw fail('Windows 인증 정보가 유효하지 않습니다. 다시 연결하세요.',403);
      const repo=await privateRepo(token,cfg.repo);
      if(repo.default_branch!==cfg.branch)throw fail('GitHub 기본 브랜치 변경 감지 · 연결을 확인하세요.',409);
      const endpoint='/repos/'+cfg.repo+'/contents/PhysicalAI_Notes_Backup.json';
      const remote=await api(token,endpoint+'?ref='+encodeURIComponent(cfg.branch),'GET',undefined,true);
      if(remote!==null&&(!shaOK(remote.sha)||remote.type!=='file'))throw fail('GitHub 파일 형식을 확인하세요.',409);
      if(remote?.sha!==local.sha){
        if((remote?.sha??null)!==cfg.sha)throw fail('GitHub에 다른 수정 대본이 있습니다. 먼저 비교 또는 가져오기하세요. 덮어쓰지 않았습니다.',409);
        const result=await api(token,endpoint,'PUT',{message:'Update Lecture Studio instructor data',content:local.bytes.toString('base64'),branch:cfg.branch,...(remote?{sha:remote.sha}:{})});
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
  // Explicit authenticated recovery; never silently replace a differing local snapshot.
  async function restoreNow(authorized=()=>true){return enqueue(async()=>{
    if(closed||!cfg.enabled||!applyRestore)throw fail('GitHub 연결을 먼저 설정하세요.');
    clearTimeout(scheduled);scheduled=null;
    const snapshot=getStorage();
    phase='syncing';message='GitHub 백업 복원 중';
    try{
      const token=await protect(cfg.secret,true);if(!tokenOK(token))throw fail('Windows 인증 정보가 유효하지 않습니다. 다시 연결하세요.',403);
      const repo=await privateRepo(token,cfg.repo);
      if(repo.default_branch!==cfg.branch)throw fail('GitHub 기본 브랜치 변경 감지 · 연결을 확인하세요.',409);
      const remote=await api(token,'/repos/'+cfg.repo+'/contents/PhysicalAI_Notes_Backup.json?ref='+encodeURIComponent(cfg.branch),'GET',undefined,true);
      if(!remote||remote.type!=='file'||!shaOK(remote.sha))throw fail('복원할 GitHub 백업 파일이 없습니다.',404);
      const data=await api(token,'/repos/'+cfg.repo+'/git/blobs/'+remote.sha);
      if(data.sha!==remote.sha||data.encoding!=='base64'||typeof data.content!=='string'||data.content.length>8*1024*1024)throw fail('GitHub 백업 파일 형식 또는 용량 오류');
      const bytes=Buffer.from(data.content,'base64');
      if(bytes.length>4*1024*1024||createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex')!==remote.sha)throw fail('GitHub 백업 체크섬 오류');
      let backup;try{backup=JSON.parse(bytes.toString('utf8'))}catch{throw fail('GitHub 백업 JSON 오류')}
      const next=restoreBackupStorage(snapshot,backup);
      if(!authorized())throw fail('다시 로그인하세요.',401);
      await applyRestore(next,snapshot,authorized);
      await persist({...cfg,sha:remote.sha,lastSyncedAt:new Date().toISOString()});
      phase='synced';message='GitHub 백업 복원 완료 · 기존 로컬 사본 보존';
      return status();
    }catch(error){
      phase=error.status===409?'conflict':'error';message=error.status?error.message:'백업 복원 실패 · 원본을 확인하세요.';
      throw error.status?error:fail(message);
    }
  })}
  async function disable(){return enqueue(async()=>{clearTimeout(scheduled);await persist({enabled:false});phase='disabled';message='자동 동기화 꺼짐';return status()})}
  const retry=setInterval(()=>{if(cfg.enabled&&status().pending&&phase!=='syncing')schedule()},retryMs);retry.unref();
  if(cfg.enabled)schedule();
  return {status,configure,disable,schedule,syncNow,restoreNow,close:()=>{closed=true;clearTimeout(scheduled);clearInterval(retry)}};
}
