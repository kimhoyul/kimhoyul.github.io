import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import { validHash, verifyPassword } from './password.mjs';
import { checkPortableRequest, servePortableStatic, safeEqual, VERSION } from './portable-support.mjs';
import { checkedHiddenVisuals, checkedVisualTextOverrides } from './notes-sync.mjs';

const MAX_BODY = 256 * 1024;
const TEACHER_TTL = 8 * 60 * 60 * 1000, STUDENT_TTL = 12 * 60 * 60 * 1000;
const SLIDE_KEYS = new Set(['section','title','sub','kind','main','caption','take','img','code','step','count',
  'cards','heads','rows','phases','pythonPhases','label','points','formula','left','right','leftLabel','rightLabel','hiddenVisuals','visualTextOverrides']);
const PRIVATE_KEYS = new Set(['notes','phaseNotes','legacyNneApiPhaseNotes','noteReferences','phaseStudentVisible','password','token','__proto__','constructor','prototype']);

function clean(value, depth = 0, budget = { remaining: 16000 }) {
  if (--budget.remaining < 0 || depth > 12) throw new Error('장면 데이터가 너무 큽니다.');
  if (value === null || typeof value === 'boolean') return value;
  if (typeof value === 'number') { if (!Number.isFinite(value)) throw new Error('숫자 형식 오류'); return value; }
  if (typeof value === 'string') { if (value.length > 65536) throw new Error('문자열 길이 오류'); return value; }
  if (Array.isArray(value)) return value.map(item => clean(item, depth + 1, budget));
  if (!value || typeof value !== 'object') throw new Error('장면 형식 오류');
  return Object.fromEntries(Object.entries(value).filter(([key]) => !PRIVATE_KEYS.has(key))
    .map(([key, item]) => [key, clean(item, depth + 1, budget)]));
}
const INK_COLORS=new Set(['#e05252','#2861d3','#12816f','#f3c84b','#18233b','#ffffff']);
const INK_WIDTHS=new Set([2,4,8,12]);
const INK_MAX_STROKES=200,INK_MAX_POINTS=10000;
export function normalizeInkSnapshot(value,epoch,scene){
 if(!value||value.epoch!==epoch||value.scene!==scene||!Number.isSafeInteger(epoch)||epoch<1||!Array.isArray(value.strokes)||value.strokes.length>INK_MAX_STROKES)throw Error('필기 형식 오류');
 let count=0;
 const strokes=value.strokes.map(stroke=>{
  if(!stroke||!INK_COLORS.has(stroke.color)||!INK_WIDTHS.has(stroke.width)||!Array.isArray(stroke.points)||!stroke.points.length||stroke.points.length%2)throw Error('필기 획 오류');
  count+=stroke.points.length/2;if(count>INK_MAX_POINTS)throw Error('필기 용량 초과');
  if(stroke.points.some(v=>!Number.isInteger(v)||v< -40000||v>50000))throw Error('필기 좌표 오류');
  return {color:stroke.color,width:stroke.width,points:stroke.points.slice()}
 });
 return {epoch,scene,strokes}
}
function inkSceneFor(packet){const step=packet.slide.step;if(packet.blackout===true)return step+':'+packet.index+':blackout';const d=packet.state?.demo;return step+':'+packet.index+':'+(d?.mode??'demo')+':'+(d?.phase??packet.state?.loop??0)}
export function normalizePacket(packet) {
  if (!packet || !Number.isInteger(packet.index) || packet.index < 0 || packet.index > 999)
    throw new Error('장면 번호 오류');
  if (!packet.slide || typeof packet.slide !== 'object' || Array.isArray(packet.slide) ||
      typeof packet.slide.kind !== 'string' || !/^(?:\d{2}|M01)$/.test(packet.slide.step || '') ||
      !packet.state || typeof packet.state !== 'object' || Array.isArray(packet.state)) throw new Error('장면 형식 오류');
  const slide = Object.fromEntries(Object.entries(packet.slide).filter(([key]) => SLIDE_KEYS.has(key)));
  if (Object.hasOwn(slide,'hiddenVisuals')) slide.hiddenVisuals=checkedHiddenVisuals(slide.hiddenVisuals);
  if (Object.hasOwn(slide,'visualTextOverrides')) slide.visualTextOverrides=checkedVisualTextOverrides(slide.visualTextOverrides);
  const links = (Array.isArray(packet.links) ? packet.links : []).slice(0, 10).map(link => {
    const url = new URL(link.url);
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.href.length > 2048)
      throw new Error('링크는 HTTP/HTTPS 주소만 사용할 수 있습니다.');
    return { label: String(link.label || url.hostname).slice(0, 100), url: url.href };
  });
  // The server owns revisions and only retains the currently published scene.
  const result=clean({ index: packet.index, blackout: packet.blackout === true, slide, state: packet.state,
    protocol: 8, version: VERSION, links });
  if (packet.inkEpoch!==undefined) {
    if (!Number.isSafeInteger(packet.inkEpoch)||packet.inkEpoch<1) throw Error('필기 장면 번호 오류');
    result.inkEpoch=packet.inkEpoch;
    result.ink=normalizeInkSnapshot(packet.ink??{epoch:result.inkEpoch,scene:inkSceneFor(result),strokes:[]},result.inkEpoch,inkSceneFor(result));
  } else if (packet.ink!==undefined) throw Error('필기 장면 번호가 필요합니다.');
  return result;
}

export function createLectureServer(config = {}) {
  const teacherId = config.teacherId ?? process.env.TEACHER_ID ?? '';
  const passwordHash = config.passwordHash ?? process.env.TEACHER_PASSWORD_HASH ?? '';
  const allowedOrigin = config.allowedOrigin ?? process.env.ALLOWED_ORIGIN ?? '';
  const now = config.now ?? Date.now;
  const leaseMs = config.leaseMs ?? 45000;
  let validOrigin = false;
  try { const u = new URL(allowedOrigin); validOrigin = u.origin === allowedOrigin &&
    (u.protocol === 'https:' || u.protocol === 'http:' && ['localhost','127.0.0.1'].includes(u.hostname)); } catch {}
  const portable = config.portable;
  const testLoginEnabled = portable?.testLogin === true;
  const isReady = () => isConfigured() || testLoginEnabled;
  const isConfigured = () => portable ? !!portable.store.credentials : configured;
  const configured = teacherId.length > 0 && teacherId.length <= 100 && validHash(passwordHash) && validOrigin;
  const sessions = new Map(), streams = new Map(), buckets = new Map();
  let revision = 0, current = null, publisher = null, lastHeartbeat = 0;
  const envelope = () => ({ revision, active: current !== null, packet: current });
  function sendEvent(response, data) {
    if (response.destroyed || response.writableEnded) { streams.delete(response); return; }
    if (response.writableLength > MAX_BODY * 2) { response.destroy(); return; }
    response.write(`event: state\ndata: ${JSON.stringify(data)}\n\n`);
  }
  function broadcast() { for (const response of streams.keys()) sendEvent(response, envelope()); }
  function stopLecture() { if (current || publisher) { current = null; publisher = null; revision++; broadcast(); } }
  function dropSession(token) {
    if (publisher === token) stopLecture();
    sessions.delete(token);
    for (const [response, owner] of streams) if (owner === token) { response.end(); streams.delete(response); }
  }
  function sweep() {
    for (const [token, session] of sessions) if (session.expiresAt <= now()) dropSession(token);
    if (publisher && now() - lastHeartbeat > leaseMs) stopLecture();
    for (const [key, bucket] of buckets) if (bucket.until <= now()) buckets.delete(key);
  }
  function limited(key, max, duration = 60000) {
    let bucket = buckets.get(key);
    if (!bucket || bucket.until <= now()) { bucket = { count: 0, until: now() + duration }; buckets.set(key, bucket); }
    return ++bucket.count > max;
  }
  function roster() {
    const connected = new Set(streams.values());
    return [...connected].map(token => ({ name: sessions.get(token)?.name || '', connected: true }));
  }
  function sessionFor(request) {
    const token = /^Bearer ([A-Za-z0-9_-]{43})$/.exec(request.headers.authorization || '')?.[1];
    return token && sessions.has(token) ? { token, ...sessions.get(token) } : null;
  }
  function issue(role, name, test = false) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = now() + (role === 'teacher' ? TEACHER_TTL : STUDENT_TTL);
    sessions.set(token, { role, name, expiresAt, test });
    return { token, role, expiresAt, ...(test ? { test: true } : {}) };
  }
  async function readJson(request, limit = MAX_BODY) {
    if (!/^application\/json(?:;|$)/i.test(request.headers['content-type'] || ''))
      throw Object.assign(new Error('JSON 요청이 필요합니다.'), { status: 415 });
    let size = 0, chunks = [];
    for await (const chunk of request) { size += chunk.length; if (size > limit)
      throw Object.assign(new Error('요청 용량 초과'), { status: 413 }); chunks.push(chunk); }
    try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); }
    catch { throw Object.assign(new Error('JSON 형식 오류'), { status: 400 }); }
  }
  const server = createServer(async (request, response) => {
    const origin = request.headers.origin;
    response.setHeader('Cache-Control', 'no-store');
    response.setHeader('X-Content-Type-Options', 'nosniff');
    response.setHeader('Vary', 'Origin');
    function reply(status, data) { response.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' }); response.end(JSON.stringify(data)); }
    response.setHeader('Referrer-Policy', 'no-referrer');
    response.setHeader('X-Frame-Options', 'DENY');
    const access = portable ? checkPortableRequest(request, portable.interfaces?.()) : null;
    if (portable && !access.allowed) { reply(403, { error: '학원 내부망의 같은 주소에서 접속하세요.' }); return; }
    if (!portable && origin && origin !== allowedOrigin) { reply(403, { error: '허용되지 않은 사이트입니다.' }); return; }
    if (!portable && origin) {
      response.setHeader('Access-Control-Allow-Origin', origin);
      response.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
      response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    }
    if (request.method === 'OPTIONS') { response.writeHead(204); response.end(); return; }
    const route = new URL(request.url, 'http://localhost').pathname;
    if (portable) {
      try {
        if (route.startsWith('/portable/')) {
          if (!access.teacherLocal || !safeEqual(request.headers['x-portable-key'], portable.controlKey)) { reply(403, { error: '실행 프로그램에서만 사용할 수 있습니다.' }); return; }
          sweep();
          if (route === '/portable/status' && request.method === 'GET') {
            reply(200, { ready: isConfigured(), testLogin: testLoginEnabled, version: VERSION, students: roster(), active: !!current,
              scene: current ? { step: current.slide.step, index: current.index, title: current.slide.title } : null,
              studentUrls: portable.interfaces().map(row => ({ name: row.name, url: `http://${row.address}:${request.socket.localPort}/?student=live` })) }); return;
          }
          if (route === '/portable/setup' && request.method === 'POST') {
            const body = await readJson(request); await portable.store.setup(body.id, body.password); reply(201, { ok: true }); return;
          }
          if (route === '/portable/shutdown' && request.method === 'POST') {
            await readJson(request); reply(200, { ok: true }); setImmediate(() => portable.shutdown?.()); return;
          }
          reply(404, { error: '지원하지 않는 요청입니다.' }); return;
        }
        if (['GET', 'HEAD'].includes(request.method) && await servePortableStatic(request, response, portable.staticRoot, { ...access, testLogin: testLoginEnabled && access.teacherLocal })) return;
      } catch (error) { reply(error.status || 400, { error: error.message }); return; }
    }
    if (request.method === 'GET' && route === '/health') {
      reply(isReady() ? 200 : 503, { ready: isReady(), service: 'lecture-studio-live', protocol: 1 }); return;
    }
    if (route === '/teacher-test-sessions' && (!testLoginEnabled || !access?.teacherLocal || origin !== access.origin)) { reply(403, { error: '테스트 로그인은 강사 PC의 로컬 테스트 모드에서만 가능합니다.' }); return; }
    if (!isReady()) { reply(503, { error: '강사 계정과 서버 접속 설정이 필요합니다.' }); return; }
    sweep();
    try {
      // Never trust a client-supplied X-Forwarded-For. The private reverse proxy is also rate limited.
      const ip = request.socket.remoteAddress;
      if (request.method === 'POST' && route === '/teacher-test-sessions') {
        if (limited('test-login:' + ip, 8, 300000)) { reply(429, { error: '로그인 시도가 많습니다. 5분 후 다시 시도하세요.' }); return; }
        const body = await readJson(request, 1024);
        if (!body || typeof body !== 'object' || Array.isArray(body) || Object.keys(body).length) { reply(400, { error: '테스트 로그인 요청을 확인하세요.' }); return; }
        for (const [token, session] of sessions) if (session.role === 'teacher') dropSession(token);
        reply(201, issue('teacher', '테스트 강사', true)); return;
      }
      if (request.method === 'POST' && route === '/teacher-sessions') {
        if (portable && !access.teacherLocal) { reply(403, { error: '강사 로그인은 서버 PC의 localhost에서만 가능합니다.' }); return; }
        if (limited('login:' + ip, 8, 300000) || limited('login-global', 30, 300000)) {
          reply(429, { error: '로그인 시도가 많습니다. 5분 후 다시 시도하세요.' }); return;
        }
        const body = await readJson(request);
        const account = portable ? portable.store.credentials : { id: teacherId, passwordHash };
        if (!account) { reply(503, { error: '정식 로그인용 계정은 실행 프로그램에서 생성하세요. 테스트 로그인은 계정 없이 가능합니다.' }); return; }
        const correct = await verifyPassword(body.password, account.passwordHash);
        if (!correct || body.id !== account.id) { reply(401, { error: '아이디 또는 비밀번호가 올바르지 않습니다.' }); return; }
        for (const [token, session] of sessions) if (session.role === 'teacher') dropSession(token);
        reply(201, issue('teacher', account.id)); return;
      }
      if (request.method === 'POST' && route === '/student-sessions') {
        if (sessions.size >= 1000 || limited('join:' + ip, 300)) { reply(429, { error: '잠시 후 다시 참여해 주세요.' }); return; }
        const body = await readJson(request);
        const name = typeof body.name === 'string' ? body.name.trim() : '';
        if (!name || [...name].length > 40 || /[\p{Cc}\p{Cf}]/u.test(name)) { reply(400, { error: '이름은 1~40자로 입력하세요.' }); return; }
        reply(201, issue('student', name)); return;
      }
      const session = sessionFor(request);
      if (!session) { reply(401, { error: '다시 접속해 주세요.' }); return; }
      if (portable && session.role === 'teacher' && !access.teacherLocal) { reply(403, { error: '강사 제어는 localhost에서만 가능합니다.' }); return; }
      if (portable && ['/teacher-data', '/students', '/teacher-notes-sync'].includes(route)) {
        if (session.role !== 'teacher') { reply(403, { error: '강사만 확인할 수 있습니다.' }); return; }
        if (route === '/teacher-notes-sync' && request.method === 'GET') { reply(200, portable.store.notesSync.status()); return; }
        if (route === '/teacher-notes-sync' && request.method === 'POST') {
          const body=await readJson(request,8192);
          if (!sessions.has(session.token) || sessions.get(session.token).expiresAt <= now()) { reply(401,{error:'다시 로그인하세요.'});return; }
          const sync=portable.store.notesSync;
          if(body?.action==='configure'){reply(200,await sync.configure(body.repo,body.token));return;}
          if(body?.action==='disable'){reply(200,await sync.disable());return;}
          if(body?.action==='sync'){sync.schedule(true);reply(200,sync.status());return;}
          if(body?.action==='restore'){reply(200,await sync.restoreNow(()=>sessions.has(session.token)&&sessions.get(session.token).expiresAt>now()));return;}
          reply(400,{error:'동기화 설정 요청을 확인하세요.'});return;
        }
        if (route === '/students' && request.method === 'GET') { reply(200, { students: roster() }); return; }
        if (route === '/teacher-data' && request.method === 'GET') { reply(200, { storage: portable.store.readStorage() }); return; }
        if (route === '/teacher-data' && request.method === 'POST') {
          const body = await readJson(request, 4 * 1024 * 1024);
          if (!sessions.has(session.token) || sessions.get(session.token).expiresAt <= now()) { reply(401, { error: '다시 로그인하세요.' }); return; }
          await portable.store.saveStorage(body.storage); reply(200, { ok: true }); return;
        }
      }
      if (request.method === 'POST' && route === '/logout') { dropSession(session.token); reply(200, { ok: true }); return; }
      if (request.method === 'GET' && route === '/events') {
        if (session.role !== 'student') { reply(403, { error: '학생 접속이 필요합니다.' }); return; }
        const owned = [...streams.values()].filter(token => token === session.token).length;
        if (streams.size >= 500 || owned >= 2) { reply(429, { error: '접속 가능한 화면 수를 초과했습니다.' }); return; }
        response.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'X-Accel-Buffering': 'no', 'Connection': 'keep-alive' });
        response.flushHeaders(); streams.set(response, session.token); sendEvent(response, envelope());
        response.on('close', () => streams.delete(response)); return;
      }
      if (request.method === 'POST' && ['/state','/heartbeat','/end'].includes(route)) {
        if (session.role !== 'teacher') { reply(403, { error: '강사만 강의를 조작할 수 있습니다.' }); return; }
        if (limited('publish:' + session.token, 400)) { reply(429, { error: '전송 속도를 낮춰 주세요.' }); return; }
        if (route === '/end') { stopLecture(); reply(200, { ok: true }); return; }
        if (route === '/state') {
          const packet = normalizePacket(await readJson(request));
          // A login/logout can revoke the token while the request body is arriving.
          const liveSession = sessions.get(session.token);
          if (liveSession?.role !== 'teacher' || liveSession.expiresAt <= now()) { reply(401, { error: '다시 접속해 주세요.' }); return; }
          if (publisher === session.token && current?.inkEpoch && packet.inkEpoch && packet.inkEpoch < current.inkEpoch) { reply(409, { error: '이전 장면의 필기입니다.' }); return; }
          const changed = JSON.stringify(packet) !== JSON.stringify(current) || publisher !== session.token;
          current = packet; publisher = session.token; lastHeartbeat = now();
          if (changed) { revision++; broadcast(); }
        } else if (publisher === session.token) lastHeartbeat = now();
        reply(200, { ok: true, active: !!current, revision, students: new Set(streams.values()).size }); return;
      }
      reply(404, { error: '지원하지 않는 요청입니다.' });
    } catch (error) {
      if (!response.headersSent) reply(error.status || 400, { error: error.status ? error.message : '요청 데이터를 확인해 주세요.' });
      else response.end();
    }
  });
  server.requestTimeout = 15000; server.headersTimeout = 10000;
  const timer = setInterval(() => { sweep(); for (const response of streams.keys()) response.write(': heartbeat\n\n'); }, 10000);
  timer.unref();
  return { server, get configured() { return isConfigured(); }, close: async () => {
    clearInterval(timer); portable?.store.notesSync?.close(); for (const response of streams.keys()) response.end();
    server.closeAllConnections(); await new Promise(resolve => server.close(resolve));
  } };
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const live = createLectureServer();
  if (!live.configured) console.error('미설정: TEACHER_ID, TEACHER_PASSWORD_HASH, ALLOWED_ORIGIN을 서버에 설정하세요. 접속은 차단됩니다.');
  live.server.listen(Number(process.env.PORT || 8787), process.env.HOST || '127.0.0.1', () => {
    console.log('Lecture Studio live server listening; ready=' + live.configured);
  });
  for (const signal of ['SIGINT','SIGTERM']) process.on(signal, () => live.close().then(() => process.exit()));
}
