/* Optional shared-server transport. The v0.11.21 local presentation transport remains intact. */
(() => {
  'use strict';
  const config = window.LECTURE_LIVE_CONFIG || {};
  let apiBase = '', configError = '';
  if (config.apiBase) {
    try {
      const url = new URL(config.apiBase);
      if (url.username || url.password || url.search || url.hash || url.pathname !== '/' ||
          !(url.protocol === 'https:' || url.protocol === 'http:' && (['localhost','127.0.0.1'].includes(url.hostname) || config.portable && url.origin === location.origin))) throw Error();
      apiBase = url.origin;
    } catch { configError = '서버 주소 설정을 확인해 주세요.'; }
  }
  let teacherToken = '', testTeacher = false, studentToken = '', onlineActive = false, studentName = '';
  const testLoginAvailable = config.portable === true && config.localTeacher === true && config.testLogin === true && apiBase === location.origin;
  let statusText = apiBase ? '온라인 강의 로그인 필요' : configError || '온라인 서버 미설정 · 로컬 강의 사용 가능';
  let sendTimer=null, sendChain = Promise.resolve(), lastSent = '', streamAbort, studentRun = 0, liveInk=null, publishBusy=false, publishAgain=false, publishForce=false, lastLinksSignature=null;
  const style = document.createElement('style');
  style.textContent = `
    .live-entry{position:fixed;inset:0;overflow:auto;z-index:35;background: var(--background);padding:40px 18px;color: var(--kind-new)}
    .live-entry>div{max-width:850px;margin:0 auto}.live-entry h1{font-size:30px;margin:8px 0 14px}
    .live-entry p{line-height:1.7}.live-forms{display:grid;grid-template-columns:1fr 1fr;gap:20px;margin-top:24px}
    .live-entry form{padding:24px;border: 1px solid var(--kind-new);border-radius:12px;background: var(--surface)}
    .live-entry label{display:block;font-weight:650;margin:16px 0 6px}.live-entry input{width:100%;padding:12px;border: 1px solid var(--kind-new);border-radius:6px}
    .live-entry form button{margin-top:20px}.live-entry .live-message{min-height:24px;color: var(--kind-new);white-space:pre-line}
    .live-entry .live-error{color: var(--kind-removed)}.live-info{font-size:14px;color: var(--kind-new)}.live-toolbar{display:flex;align-items:center;gap:9px;flex-wrap:wrap}
    .live-status{font-size:13px;color: var(--kind-new)}.live-student-status{position:fixed;left:12px;top:10px;z-index:12;display:flex;gap:10px;align-items:center;background: var(--surface);color: var(--kind-new);padding:7px 10px;border-radius:6px;font-size:13px;max-width:calc(100% - 24px)}
    .live-student-status button{font-size:12px;padding:5px 8px}.live-links{position:fixed;left:14px;bottom:16px;max-width:calc(100% - 180px);display:flex;gap:8px;flex-wrap:wrap;z-index:11}
    .live-links a{background: var(--surface);color: var(--kind-new);border: 1px solid var(--kind-new);border-radius:7px;padding:10px 14px;max-width:100%;overflow-wrap:anywhere;font-weight:650;box-shadow: 0 2px 10px rgb(0 0 0 / .24)}
    @media(max-width:650px){.live-forms{grid-template-columns:1fr}.live-entry{padding:24px 14px}.live-links{max-width:calc(100% - 28px);bottom:65px}}
  `;
  document.head.appendChild(style);
  const entry = document.createElement('section');
  entry.className = 'live-entry'; entry.hidden = true;
  document.body.appendChild(entry);

  async function request(path, body, token = '') {
    const response = await fetch(apiBase + path, {
      method: body === undefined ? 'GET' : 'POST', cache: 'no-store', credentials: 'omit',
      headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body), signal: AbortSignal.timeout(12000)
    });
    const data = await response.json();
    if (!response.ok) throw Object.assign(new Error(data.error || '서버에 연결할 수 없습니다.'), { status: response.status, authToken: token });
    return data;
  }
  async function health() {
    if (!apiBase) throw Error(configError || '온라인 강의 서버가 아직 설정되지 않았습니다.');
    const data = await request('/health');
    if (!data.ready || data.service !== 'lecture-studio-live' || data.protocol !== 1) throw Error('강의 서버 설정 또는 버전을 확인해 주세요.');
  }
  const storageKeys = [...Array(7)].map((_, i) => 'physicalai-lecture-step0' + (i + 1) + '-v1').concat('physicalai-narration-view-v1');
  let saveTimer, saveChain = Promise.resolve(), savePending = false, saveGeneration = 0;
  function portableNotice(text) {
    document.querySelectorAll('[data-portable-save]').forEach(el => { el.textContent = text; });
  }
  function collectStorage() {
    return Object.fromEntries(storageKeys.flatMap(key => { const value = localStorage.getItem(key); return value === null ? [] : [[key, value]]; }));
  }
  async function restorePortableData(force = false) {
    if (!config.portable) return;
    const data = await request('/teacher-data', undefined, teacherToken);
    if (force || Object.keys(data.storage).length) {
      for (const key of storageKeys) { if (key in data.storage) localStorage.setItem(key, data.storage[key]); else localStorage.removeItem(key); }
      sessionEdits.clear(); edits = readEdits();
      window.lectureRestoreNotesMode?.(localStorage.getItem('physicalai-narration-view-v1') || 'all');
    } else await request('/teacher-data', { storage: collectStorage() }, teacherToken);
    savePending = false;
  }
  window.lecturePortableSave = function() {
    if (!config.portable || !teacherToken) return;
    const generation = ++saveGeneration;
    savePending = true; portableNotice('휴대형 data 저장 중…'); clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      const token = teacherToken, storage = collectStorage();
      saveChain = saveChain.catch(() => {}).then(() => request('/teacher-data', { storage }, token))
        .then(() => { if (generation === saveGeneration) { savePending = false; portableNotice('휴대형 data 저장됨'); if(syncDialog?.open)void refreshSyncStatus(); } })
        .catch(() => { savePending = true; portableNotice('data 저장 실패 · 브라우저에 보관됨 · 다시 저장하세요'); });
    }, 250);
  };
  addEventListener('beforeunload', event => { if (savePending) { event.preventDefault(); event.returnValue = ''; } });
  function setStatus(text) {
    statusText = text;
    document.querySelectorAll('[data-live-status]').forEach(el => { el.textContent = text; });
  }
  function showEntry(message = '') {
    $('app').hidden = true; entry.hidden = false;
    entry.innerHTML = `<div><div class="brand"><div class="logo">LS</div><strong>Lecture Studio</strong></div><h1>Physical AI 실시간 강의</h1>
      <p>학생은 이름을 입력해 강의에 참여하고, 강사가 보여 주는 현재 장면과 공유 링크를 볼 수 있습니다.</p>
      <p class="live-message" id="liveEntryMessage" role="status"></p><div class="live-forms">
      <form id="liveStudentForm"><h2>학생 접속</h2><label for="liveStudentName">학생 이름</label><input id="liveStudentName" autocomplete="name" maxlength="40" required><button class="primary" type="submit">강의 참여</button><p class="live-info">이름은 서버 메모리에 최대 12시간 보관되며, 나가기를 누르면 삭제됩니다.</p></form>
      ${isRemoteStudent ? '' : '<form id="liveTeacherForm"><h2>강사 접속</h2><label for="liveTeacherId">강사 아이디</label><input id="liveTeacherId" autocomplete="username" maxlength="100" required><label for="liveTeacherPassword">비밀번호</label><input id="liveTeacherPassword" type="password" autocomplete="current-password" maxlength="256" required><button class="primary" type="submit">강사 로그인</button>' + (testLoginAvailable ? '<button id="liveTestLogin" type="button">테스트 로그인 (계정 없이)</button><p class="live-info">테스트 기간에는 계정 입력 없이 강사 화면을 사용합니다. 이 PC의 기존 대본과 설정을 사용하며 GitHub 동기화 설정 변경은 정식 로그인에서만 가능합니다.</p>' : '<p class="live-info">계정은 강의 서버에서 확인합니다. 휴대형 버전은 실행 프로그램에서 최초 계정을 생성하세요.</p>') + '</form>'}
      </div>${!apiBase && !isRemoteStudent ? '<p><button id="liveBackLocal">로컬 강의로 돌아가기</button></p>' : ''}</div>`;
    if (isRemoteStudent) entry.querySelector('.live-forms').style.gridTemplateColumns = '1fr';
    $('liveEntryMessage').textContent = message || (apiBase ? '접속할 유형을 선택해 주세요.' : configError || '온라인 서버 미설정 · 서버와 강사 계정을 설정한 후 참여할 수 있습니다.');
    entry.querySelectorAll('input,button[type="submit"]').forEach(el => { el.disabled = !apiBase; });
    $('liveStudentName').value = studentName;
    if ($('liveBackLocal')) $('liveBackLocal').onclick = () => { entry.hidden = true; $('app').hidden = false; };
    $('liveStudentForm').onsubmit = async event => {
      event.preventDefault(); const name = $('liveStudentName').value.trim(); if (!name) return;
      if (!isRemoteStudent) {
        try { sessionStorage.setItem('lecture-live-pending-name', name); } catch {}
        const url = new URL(location.href); url.hash = ''; url.searchParams.set('student','live'); location.assign(url.href); return;
      }
      studentName = name; await joinStudent();
    };
    let loginBusy = false;
    async function loginTeacher(test = false) {
      if (loginBusy || (test && !testLoginAvailable)) return;
      loginBusy = true; const buttons = $('liveTeacherForm').querySelectorAll('button'); buttons.forEach(b => { b.disabled = true; });
      const id = $('liveTeacherId').value, password = $('liveTeacherPassword').value;
      try {
        await health(); const data = test ? await request('/teacher-test-sessions', {}) : await request('/teacher-sessions', { id, password });
        onlineActive = false; clearTimeout(sendTimer); sendTimer=null; publishForce=false; publishAgain=false; liveInk=null; if (view === 'teacher') end(); view = 'home';
        teacherToken = data.token; testTeacher = data.test === true; syncState=undefined; if(syncDialog?.open)syncDialog.close(); await restorePortableData(); lastSent = ''; setStatus(testTeacher ? '테스트 로그인됨 · 강의 시작 대기' : '강사 인증됨 · 강의 시작 대기');
        entry.hidden = true; $('app').hidden = false; renderHome();
      } catch (error) { $('liveEntryMessage').textContent = error.message; $('liveEntryMessage').classList.add('live-error'); }
      finally { if ($('liveTeacherPassword')) $('liveTeacherPassword').value = ''; buttons.forEach(b => { b.disabled = !apiBase; }); loginBusy = false; }
    }
    if ($('liveTeacherForm')) $('liveTeacherForm').onsubmit = event => { event.preventDefault(); void loginTeacher(); };
    if ($('liveTestLogin')) $('liveTestLogin').onclick = () => void loginTeacher(true);
    if (apiBase) health().catch(error => { if (!entry.hidden) $('liveEntryMessage').textContent = '서버 연결 또는 설정 확인 필요: ' + error.message; });
  }
  function validLinks(links) {
    return (Array.isArray(links) ? links : []).slice(0,10).flatMap(link => {
      try { const url = new URL(link.url); return ['https:','http:'].includes(url.protocol) && !url.username && !url.password ? [{ label: String(link.label || url.hostname).slice(0,100), url: url.href }] : []; } catch { return []; }
    });
  }
  function renderLinks(links) {
    let bar = $('liveLinks');
    if (!bar) { bar = document.createElement('nav'); bar.id = 'liveLinks'; bar.className = 'live-links'; bar.setAttribute('aria-label','현재 장면의 공유 링크'); document.body.appendChild(bar); }
    const safe=validLinks(links),signature=JSON.stringify(safe);if(lastLinksSignature===signature)return;lastLinksSignature=signature;
    bar.replaceChildren();
    for (const link of safe) {
      const anchor = document.createElement('a'); anchor.href = link.url; anchor.textContent = link.label;
      anchor.target = '_blank'; anchor.rel = 'noopener noreferrer'; bar.appendChild(anchor);
    }
  }
  const originalStudentRender = renderStudentPayload;
  renderStudentPayload = function(packet) {
    const result = originalStudentRender(packet);
    if (result) renderLinks(packet.blackout ? [] : packet.links || packet.slide?.links);
    return result;
  };
  function clearStudent(message) {
    studentInk?.reset(); remoteRenderSignature='';
    observer.unobserve($('studentPreview')); $('studentPreview').removeAttribute('data-blackout');
    $('studentPreview').style.removeProperty('background'); document.body.classList.remove('student-blackout');
    $('studentPreview').replaceChildren(); const wait = document.createElement('div'); wait.className = 'student-wait'; wait.textContent = message;
    $('studentPreview').appendChild(wait); renderLinks([]);
  }
  async function joinStudent() {
    const button = $('liveStudentForm')?.querySelector('button'); if (button) button.disabled = true;
    try {
      await health(); const data = await request('/student-sessions', { name: studentName });
      studentToken = data.token; entry.hidden = true; $('app').hidden = false;
      let bar = $('liveStudentStatus');
      if (!bar) {
        bar = document.createElement('div'); bar.id = 'liveStudentStatus'; bar.className = 'live-student-status';
        const text = document.createElement('span'); text.dataset.liveStatus = ''; const exit = document.createElement('button'); exit.textContent = '나가기';
        exit.onclick = async () => {
          studentRun++; streamAbort?.abort(); const token = studentToken; studentToken = '';
          clearStudent('강의에서 나갔습니다.'); bar.remove(); showEntry();
          if (token) request('/logout', {}, token).catch(() => {});
        };
        bar.append(text, exit); document.body.appendChild(bar);
      }
      setStatus(studentName + ' · 강의 연결 중'); clearStudent('강의 연결 중');
      readEvents(++studentRun);
    } catch (error) { if ($('liveEntryMessage')) $('liveEntryMessage').textContent = error.message; }
    finally { if (button) button.disabled = false; }
  }
  async function readEvents(run) {
    let delay = 1000;
    while (run === studentRun && studentToken) {
      let reader, watchdog;
      try {
        const abort = new AbortController(); streamAbort = abort; let lastRead = Date.now();
        watchdog = setInterval(() => { if (Date.now() - lastRead > 35000) abort.abort(); }, 5000);
        const response = await fetch(apiBase + '/events', { headers: { Authorization: 'Bearer ' + studentToken }, signal: abort.signal, credentials: 'omit', cache: 'no-store' });
        if (response.status === 401) { studentToken = (await request('/student-sessions', { name: studentName })).token; continue; }
        if (!response.ok || !response.headers.get('content-type')?.includes('text/event-stream')) throw Error('실시간 연결 실패');
        reader = response.body.getReader(); const decoder = new TextDecoder(); let buffer = ''; lastStudentRevision = 0; delay = 1000;
        while (run === studentRun) {
          const { value, done } = await reader.read(); if (done) break;
          if (run !== studentRun) return;
          lastRead = Date.now(); buffer += decoder.decode(value, { stream: true });
          if (buffer.length > 512 * 1024) throw Error('수신 데이터 용량 초과');
          let boundary;
          while ((boundary = buffer.indexOf('\n\n')) >= 0) {
            const frame = buffer.slice(0,boundary); buffer = buffer.slice(boundary+2);
            const line = frame.split('\n').find(item => item.startsWith('data: ')); if (!line) continue;
            const data = JSON.parse(line.slice(6));
            if (data.active && data.packet) {
              if (!renderStudentPayload({ ...data.packet, revision: data.revision })) throw Error('장면 형식 오류');
              setStatus(studentName + ' · 실시간 연결 · 강사 화면 보기');
            } else { lastStudentRevision = 0; clearStudent('강의 시작 대기 중'); setStatus(studentName + ' · 연결됨 · 강의 대기'); }
          }
        }
      } catch { /* All disconnects clear the stale scene and retry below. */ }
      finally { clearInterval(watchdog); if (reader) await reader.cancel().catch(() => {}); }
      if (run !== studentRun || !studentToken) return;
      clearStudent('연결이 끊겼습니다. 다시 연결 중입니다.'); setStatus(studentName + ' · 재연결 중');
      await new Promise(resolve => setTimeout(resolve,delay)); delay = Math.min(delay*2,10000);
    }
  }
  function teacherError(error) {
    if (error.authToken && error.authToken !== teacherToken) return;
    lastSent = ''; setStatus(error.status === 401 ? '강사 인증 만료 · 다시 로그인 필요' : '온라인 연결 끊김 · 학생에게 미전송');
    if (error.status === 401) { teacherToken = ''; testTeacher = false; onlineActive = false; liveInk=null; }
  }
  function enqueue(work) { sendChain = sendChain.then(work).catch(teacherError); return sendChain; }
  // Throttle stroke snapshots without starving state updates or piling up queued requests.
  function queuePublish(force = false) {
    if (!teacherToken || !onlineActive || view !== 'teacher') return;
    publishForce ||= force;
    if (publishBusy) { publishAgain = true; return; }
    if (sendTimer !== null) return;
    sendTimer = setTimeout(() => {
      sendTimer=null; publishBusy=true; publishAgain=false;
      enqueue(async () => {
        if (!teacherToken || !onlineActive || view !== 'teacher') return;
        const packet = currentStudentPacket(); packet.links = packet.blackout ? [] : (getSlide(idx).links || []);
        const scene = studentInkScene(packet,packet.blackout);
        if (liveInk?.epoch !== packet.inkEpoch || liveInk?.scene !== scene) liveInk=null;
        packet.ink=liveInk || {epoch:packet.inkEpoch,scene,strokes:[]};
        const forced=publishForce;publishForce=false;
        const signature=JSON.stringify(packet); if(!forced && signature===lastSent)return;
        const token=teacherToken,data=await request('/state',packet,token);
        if(token!==teacherToken||!onlineActive)return;
        lastSent=signature;setStatus(`온라인 강의 중 · 학생 ${data.students}명 연결`);
      }).finally(()=>{publishBusy=false;if(publishAgain||publishForce)queuePublish()});
    },160);
  }
  window.lectureLiveInk=function(ink){
    if(!teacherToken||!onlineActive||view!=='teacher')return false;
    const packet=currentStudentPacket(),scene=studentInkScene(packet,packet.blackout);
    try{liveInk=normalizeInkSnapshot(ink,packet.inkEpoch,scene)}catch{return false}
    queuePublish();return true
  };

  let syncDialog, syncState, syncBusy=false;
  function showSyncState(value) {
    syncState=value;
    const status=$('notesSyncStatus');
    if(status)status.textContent=value.message+(value.lastSyncedAt?' · '+new Date(value.lastSyncedAt).toLocaleString('ko-KR'):'');
    const btn=$('notesSyncButton');if(btn)btn.textContent='GitHub 동기화 · '+({disabled:'꺼짐',pending:'대기',syncing:'저장 중',synced:'완료',conflict:'충돌',error:'확인 필요'}[value.phase]||'설정');
    if(syncDialog?.open){$('notesSyncNow').disabled=syncBusy||!value.enabled;$('notesSyncRestore').disabled=syncBusy||!value.enabled;$('notesSyncDisable').disabled=syncBusy||!value.enabled;}
  }
  async function refreshSyncStatus() {
    if(!config.portable||!teacherToken||testTeacher||isStudent||syncBusy)return;
    try{const token=teacherToken,value=await request('/teacher-notes-sync',undefined,token);if(token===teacherToken)showSyncState(value);}catch{}
  }
  function openNotesSync() {
    if(!config.portable||!teacherToken||testTeacher||isStudent)return;
    if(!syncDialog){
      syncDialog=document.createElement('dialog');syncDialog.id='notesSyncDialog';
      syncDialog.style.cssText='width:min(540px,92vw);max-height:85vh;overflow:auto;padding:24px;border:1px solid var(--ring);border-radius:14px;background:var(--surface);color:var(--foreground)';
      syncDialog.innerHTML='<form id="notesSyncForm"><h2>GitHub 강의 데이터 동기화</h2><p>대본·제목·부제·핵심 내용·참고 이미지·단계별 수강생 화면 설정·대본 보기 모드를 비공개 저장소에 자동 저장합니다. 같은 PC의 새 버전은 공용 로컬 data를 사용합니다. 계정·토큰·포트는 GitHub에 저장하지 않습니다.</p><p><a href="https://github.com/new" target="_blank" rel="noopener noreferrer">비공개 저장소 만들기</a> (Private · README로 초기화) · <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener noreferrer">Fine-grained 토큰 생성</a> (해당 저장소만 · Contents 읽기/쓰기)</p><label for="notesSyncRepo">비공개 저장소 (owner/repository)</label><input id="notesSyncRepo" type="text" autocomplete="off" placeholder="kimhoyul/lecture-studio-notes" required style="width:100%;margin:6px 0 14px"><label for="notesSyncToken">Fine-grained PAT (최초 연결/변경 시)</label><input id="notesSyncToken" type="password" autocomplete="off" required style="width:100%;margin:6px 0 14px"><p style="font-size:13px">토큰은 Windows 사용자 계정으로 암호화하여 data에 보관합니다. 다른 PC의 원격 수정은 자동 덮어쓰지 않습니다.</p><p id="notesSyncStatus" aria-live="polite" style="white-space:pre-wrap"></p><div style="display:flex;flex-wrap:wrap;gap:8px"><button class="primary" id="notesSyncConnect" type="submit">연결 및 자동 동기화</button><button id="notesSyncNow" type="button" disabled>지금 동기화</button><button id="notesSyncRestore" type="button" disabled>GitHub에서 복원</button><button id="notesSyncDisable" type="button" disabled>연결 해제</button><button id="notesSyncClose" type="button">닫기</button></div></form>';
      document.body.appendChild(syncDialog);
      syncDialog.addEventListener('close',()=>{$('notesSyncToken').value=''});
      syncDialog.addEventListener('keydown',e=>e.stopPropagation());
      $('notesSyncClose').onclick=()=>syncDialog.close();
      async function act(action,extra={}){
        if(syncBusy)return;
        const msg=$('notesSyncStatus'),button=$('notesSyncConnect'),token=teacherToken;syncBusy=true;button.disabled=true;$('notesSyncNow').disabled=$('notesSyncRestore').disabled=$('notesSyncDisable').disabled=true;
        try{
          if(action==='restore'){
            clearTimeout(saveTimer);await saveChain.catch(()=>{});
            if(savePending){await request('/teacher-data',{storage:collectStorage()},token);savePending=false;}
          }
          const value=await request('/teacher-notes-sync',{action,...extra},token);
          if(token===teacherToken){
            if(action==='restore'){await restorePortableData(true);if(view==='teacher'){renderSlide();send()}else renderHome();}
            showSyncState(value);
          }
        }catch(error){msg.textContent=error.message}
        finally{syncBusy=false;button.disabled=false;$('notesSyncToken').value='';if(syncState){$('notesSyncNow').disabled=$('notesSyncRestore').disabled=$('notesSyncDisable').disabled=!syncState.enabled;}}
      }
      $('notesSyncForm').onsubmit=e=>{e.preventDefault();const token=$('notesSyncToken').value.trim(),repo=$('notesSyncRepo').value.trim();$('notesSyncToken').value='';void act('configure',{repo,token})};
      $('notesSyncNow').onclick=()=>void act('sync');
      $('notesSyncRestore').onclick=()=>{if(confirm('GitHub 백업의 강의 데이터로 복원할까요? 기존 로컬 데이터는 별도 파일로 보존하고, 백업에 없는 수정 대본·화면 설정은 기본값으로 돌아갑니다. 계정·토큰·포트는 변경되지 않습니다.'))void act('restore')};
      $('notesSyncDisable').onclick=()=>{if(confirm('GitHub 자동 동기화를 끄고 저장된 인증 정보를 제거할까요? 로컬 및 GitHub 대본은 유지됩니다.'))void act('disable')};
    }
    $('notesSyncRepo').value=syncState?.repo||'kimhoyul/lecture-studio-notes';
    $('notesSyncToken').value='';syncDialog.showModal();
    if(syncState)showSyncState(syncState);else $('notesSyncStatus').textContent='설정 확인 중…';
    void refreshSyncStatus();
  }
  // Poll only while the authenticated teacher is actively viewing the sync settings.
  setInterval(()=>{if(config.portable&&teacherToken&&!isStudent&&syncDialog?.open)void refreshSyncStatus()},3000);

  function decorateTeacher() {
    const actions = document.querySelector('.head-actions'); if (!actions || $('liveTeacherTools')) return;
    const tools = document.createElement('div'); tools.id = 'liveTeacherTools'; tools.className = 'live-toolbar';
    const status = document.createElement('span'); status.dataset.liveStatus = ''; status.className = 'live-status'; status.textContent = statusText;
    const button = document.createElement('button'); button.textContent = teacherToken ? '온라인 로그아웃' : '온라인 접속';
    button.onclick = async () => {
      if (!teacherToken) { showEntry(); return; }
      if (config.portable && savePending) {
        clearTimeout(saveTimer);
        try { await saveChain.catch(() => {}); await request('/teacher-data', { storage: collectStorage() }, teacherToken); savePending = false; }
        catch { notify('data 저장 실패 · 내용 내보내기로 백업한 후 다시 로그아웃하세요.'); return; }
      }
      onlineActive = false; clearTimeout(sendTimer); sendTimer=null; publishForce=false; publishAgain=false; liveInk=null; const token = teacherToken;
      if(syncDialog?.open)syncDialog.close(); syncState=undefined; await enqueue(() => request('/logout', {}, token)); teacherToken = ''; testTeacher = false; lastSent = '';
      if (view === 'teacher') end(); setStatus('온라인 강의 로그아웃됨'); showEntry();
    };
    tools.append(status,button);
    if (!config.portable) {
      const download = document.createElement('a'); download.textContent = 'Windows 휴대형 다운로드';
      download.href = 'https://github.com/kimhoyul/kimhoyul.github.io/releases/tag/physical-ai-v0.15.38';
      download.target = '_blank'; download.rel = 'noopener noreferrer'; tools.append(download);
    }
    if (config.portable && teacherToken) {
      const saved = document.createElement('span'); saved.dataset.portableSave = ''; saved.className = 'live-status';
      saved.textContent = savePending ? '휴대형 data 저장 확인 필요' : '휴대형 data 저장됨'; tools.append(saved);
      const roster = document.createElement('button'); roster.textContent = '접속 학생';
      roster.onclick = async () => { try { const data = await request('/students', undefined, teacherToken); window.lectureShowRoster ? window.lectureShowRoster(data.students) : alert('접속 학생 ' + data.students.length + '명\n' + data.students.map(row => row.name).join('\n')); } catch (error) { notify(error.message); } };
      tools.append(roster);
      if (testTeacher) { const badge = document.createElement('span'); badge.id = 'testTeacherMode'; badge.className = 'live-status'; badge.textContent = '테스트 모드'; tools.append(badge); }
      else { const sync=document.createElement('button');sync.id='notesSyncButton';sync.textContent='GitHub 동기화';sync.onclick=openNotesSync;tools.append(sync);if(syncState)showSyncState(syncState); }
    } actions.appendChild(tools);
  }
  if (!isStudent) {
    const originalHome = renderHome, originalTeacher = renderTeacher, originalSend = send, originalStart = start, originalEnd = end, originalOpenEdit = openEdit;
    renderHome = function() { originalHome(); decorateTeacher(); };
    renderTeacher = function() { originalTeacher(); decorateTeacher(); };
    send = function() { originalSend(); queuePublish(); };
    start = function() { onlineActive = !!teacherToken; lastSent = ''; liveInk=null; originalStart(); queuePublish(true); };
    end = function() {
      const wasOnline = onlineActive, token = teacherToken; onlineActive = false; clearTimeout(sendTimer); sendTimer=null; publishForce=false; publishAgain=false; liveInk=null; lastSent = '';
      if (wasOnline && token) enqueue(async () => { await request('/end', {}, token); if (!onlineActive) setStatus('강사 인증됨 · 강의 시작 대기'); });
      originalEnd(); if (token) setStatus('강사 인증됨 · 강의 시작 대기');
    };
    const field = document.createElement('div'); field.innerHTML = '<label for="liveSceneLinks">학생에게 공유할 링크 (장면당 최대 10개)</label><textarea id="liveSceneLinks" rows="3" style="min-height:90px" placeholder="표시 이름 | https://example.com"></textarea><p class="hint">한 줄에 하나씩 입력하세요. 학생은 새 창에서 링크를 열 수 있습니다.</p>';
    $('editNotes').after(field);
    openEdit = function() { originalOpenEdit(); $('liveSceneLinks').value = validLinks(getSlide(idx).links).map(link => link.label + ' | ' + link.url).join('\n'); };
    $('saveEdit').addEventListener('click', event => {
      if (!$('editTitle').value.trim()) return;
      try {
        const lines = $('liveSceneLinks').value.split('\n').map(line => line.trim()).filter(Boolean);
        if (lines.length > 10) throw Error('링크는 장면마다 최대 10개입니다.');
        const links = lines.map(line => {
          const split = line.indexOf('|'), label = split < 0 ? '' : line.slice(0,split).trim(), value = (split < 0 ? line : line.slice(split+1)).trim();
          const url = new URL(value);
          if (!['https:','http:'].includes(url.protocol) || url.username || url.password || url.href.length > 2048) throw Error('HTTP/HTTPS 링크를 입력하세요.');
          return { label: (label || url.hostname).slice(0,100), url: url.href };
        });
        edits[idx] = { ...(edits[idx] || {}), links };
      } catch (error) { event.preventDefault(); event.stopImmediatePropagation(); notify(error.message); }
    }, true);
    setInterval(() => {
      if (!teacherToken || !onlineActive) return;
      enqueue(async () => {
        if (!teacherToken || !onlineActive) return;
        const token = teacherToken, data = await request('/heartbeat', {}, token);
        if (token !== teacherToken || !onlineActive) return;
        if (!data.active || !lastSent) queuePublish(true);
        else setStatus(`온라인 강의 중 · 학생 ${data.students}명 연결`);
      });
    },10000);
    renderHome(); if (apiBase || configError) showEntry();
  } else if (isRemoteStudent) {
    showEntry();
    try { studentName = sessionStorage.getItem('lecture-live-pending-name') || ''; sessionStorage.removeItem('lecture-live-pending-name'); } catch {}
    if (studentName && apiBase) { $('liveStudentName').value = studentName; joinStudent(); }
  }
})();
