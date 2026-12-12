import { networkInterfaces } from 'node:os';
import { readFile, writeFile, mkdir, rename } from 'node:fs/promises';
import { join } from 'node:path';
import { timingSafeEqual } from 'node:crypto';
import { hashPassword, validHash } from './password.mjs';
import { createNotesSync, checkedHiddenVisuals, checkedVisualTextOverrides } from './notes-sync.mjs';

export const VERSION = '0.15.77';
export const isLoopback = ip => ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(ip);
const ipv4 = ip => ip?.replace(/^::ffff:/, '');
const number = ip => ip.split('.').reduce((n, part) => (n * 256 + Number(part)) >>> 0, 0);
export const isPrivate = ip => /^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip || '');
export function lanInterfaces() {
  return Object.entries(networkInterfaces()).flatMap(([name, entries]) => entries
    .filter(row => !row.internal && row.family === 'IPv4' && isPrivate(row.address))
    .map(row => ({ name, address: row.address, netmask: row.netmask })))
    .sort((a, b) => Number(/virtual|vpn|vethernet|wsl|docker/i.test(a.name)) - Number(/virtual|vpn|vethernet|wsl|docker/i.test(b.name)));
}
export function checkPortableRequest(request, interfaces = lanInterfaces()) {
  const port = request.socket.localPort;
  const host = request.headers.host;
  const localHosts = [`localhost:${port}`, `127.0.0.1:${port}`, `[::1]:${port}`];
  const hosts = [...localHosts, ...interfaces.map(row => `${row.address}:${port}`)];
  const ip = ipv4(request.socket.remoteAddress);
  const permittedPeer = isLoopback(ip) || isPrivate(ip) && interfaces.some(row =>
    (number(ip) & number(row.netmask)) === (number(row.address) & number(row.netmask)));
  const origin = `http://${host}`;
  return {
    allowed: permittedPeer && hosts.includes(host) && (!request.headers.origin || request.headers.origin === origin) &&
      (request.headers['sec-fetch-site'] !== 'cross-site' || request.method === 'GET' &&
        request.headers['sec-fetch-mode'] === 'navigate' && request.headers['sec-fetch-dest'] === 'document'),
    teacherLocal: isLoopback(ip) && localHosts.includes(host), origin
  };
}
export function safeEqual(a, b) {
  return typeof a === 'string' && typeof b === 'string' && Buffer.byteLength(a) === Buffer.byteLength(b) &&
    timingSafeEqual(Buffer.from(a), Buffer.from(b));
}
export const allowedStorageKey = key => /^physicalai-lecture-step(?:0[1-8]|M01)-v1$/.test(key) || key === 'physicalai-narration-view-v1';

function validateStoredReferences(value) {
  if (!Array.isArray(value)||value.length>24||JSON.stringify(value).length>340000) throw Error('참고자료 저장 용량 또는 형식 오류');
  const ids=new Set();
  for(const r of value){
    if(!r||typeof r!=='object'||typeof r.id!=='string'||!/^[a-zA-Z0-9_-]{1,80}$/.test(r.id)||ids.has(r.id)||!Number.isInteger(r.phase)||r.phase<0||r.phase>=200||!Number.isInteger(r.start)||r.start<0||r.start>1000000||typeof r.quote!=='string'||!r.quote.trim()||r.quote.length>16000||typeof r.title!=='string'||r.title.length>120||typeof r.image!=='string'||r.image.length>200000) throw Error('참고자료 저장 형식 오류');
    ids.add(r.id);
    if(!r.image)continue;
    const match=/^data:image\/(png|jpeg|webp);base64,([A-Za-z0-9+/]+={0,2})$/.exec(r.image);
    if(!match||match[2].length%4!==0) throw Error('참고자료 이미지 형식 오류');
    const bytes=Buffer.from(match[2].slice(0,24),'base64');
    const valid=match[1]==='png'?bytes.subarray(0,8).equals(Buffer.from([137,80,78,71,13,10,26,10])):match[1]==='jpeg'?bytes.subarray(0,3).equals(Buffer.from([255,216,255])):bytes.toString('ascii',0,4)==='RIFF'&&bytes.toString('ascii',8,12)==='WEBP';
    if(!valid)throw Error('참고자료 이미지 형식 오류');
  }
}

export function validateStorage(storage) {
  if (!storage || typeof storage !== 'object' || Array.isArray(storage)) throw Error('저장 형식 오류');
  const entries = Object.entries(storage);
  if (entries.some(([key, value]) => !allowedStorageKey(key) || typeof value !== 'string' || value.length > 400000)) throw Error('저장 범위 오류');
  for (const [key, value] of entries) {
    if (key === 'physicalai-narration-view-v1') { if (!['all', 'current', 'next'].includes(value)) throw Error('설정 오류'); }
    else { const data = JSON.parse(value); if (!data || typeof data !== 'object' || Array.isArray(data)) throw Error('편집 데이터 오류'); for(const row of Object.values(data)){if(row&&typeof row==='object'){if(Object.hasOwn(row,'noteReferences'))validateStoredReferences(row.noteReferences);if(Object.hasOwn(row,'hiddenVisuals'))checkedHiddenVisuals(row.hiddenVisuals);if(Object.hasOwn(row,'visualTextOverrides'))checkedVisualTextOverrides(row.visualTextOverrides);if(Object.hasOwn(row,'phaseStudentVisible')&&(!Array.isArray(row.phaseStudentVisible)||row.phaseStudentVisible.length>200||!row.phaseStudentVisible.every(v=>v===null||typeof v==='boolean')))throw Error('수강생 화면 설정 형식 오류')}} }
  }
  if (Buffer.byteLength(JSON.stringify({ storage })) > 4 * 1024 * 1024) throw Error('대본 및 참고자료 저장 용량 초과');
  return Object.fromEntries(entries);
}
export async function createPortableStore(dataDir, options = {}) {
  await mkdir(dataDir, { recursive: true, mode: 0o700 });
  async function read(name, fallback) {
    try { return JSON.parse(await readFile(join(dataDir, name), 'utf8')); }
    catch (error) { if (error.code === 'ENOENT') return fallback; throw Error(`${name} 파일을 읽을 수 없습니다. 원본을 보존하고 백업을 확인하세요.`); }
  }
  const credentials = await read('account.json', null);
  if (credentials && (typeof credentials.id !== 'string' || !credentials.id || !validHash(credentials.passwordHash))) throw Error('로컬 계정 파일 오류');
  let storage = validateStorage(await read('teacher-data.json', {})), setupBusy = false, writes = Promise.resolve();
  async function atomic(name, value) {
    const file = join(dataDir, name), temp = file + '.tmp';
    await writeFile(temp, JSON.stringify(value, null, 2), { mode: 0o600 });
    await rename(temp, file);
  }
  async function applyRestore(value,snapshot,authorized) {
    const next=validateStorage(value);
    const task=writes.catch(()=>{}).then(async()=>{
      if(!authorized())throw Object.assign(Error('다시 로그인하세요.'),{status:401});
      if(JSON.stringify(storage)!==JSON.stringify(snapshot))throw Object.assign(Error('복원 중 로컬 데이터가 변경되었습니다. 다시 시도하세요.'),{status:409});
      const stamp=new Date().toISOString().replace(/[:.]/g,'-');
      await writeFile(join(dataDir,'teacher-data.before-github-restore-'+stamp+'.json'),JSON.stringify(storage,null,2),{flag:'wx',mode:0o600});
      await atomic('teacher-data.json',next);storage=next;
    });
    writes=task;await task;
  }
  const notesSync = await createNotesSync(dataDir, () => storage, {...options.notesSync,applyRestore});
  const store = {
    credentials, notesSync,
    async setup(id, password) {
      if (store.credentials || setupBusy) throw Object.assign(Error('이미 계정이 생성되어 있습니다.'), { status: 409 });
      if (typeof id !== 'string' || !id.trim() || id.length > 100 || /[\p{Cc}\p{Cf}]/u.test(id)) throw Error('아이디는 1~100자로 입력하세요.');
      setupBusy = true;
      try {
        const next = { id: id.trim(), passwordHash: await hashPassword(password) };
        // Exclusive creation also protects against two processes racing on first setup.
        await writeFile(join(dataDir, 'account.json'), JSON.stringify(next), { flag: 'wx', mode: 0o600 });
        store.credentials = next;
      } finally { setupBusy = false; }
    },
    readStorage: () => ({ ...storage }),
    async saveStorage(value) {
      const next = validateStorage(value);
      const task = writes.catch(() => {}).then(async () => { await atomic('teacher-data.json', next); storage = next; });
      writes = task; await task; notesSync.schedule();
    }
  };
  return store;
}

export async function servePortableStatic(request, response, root, access) {
  const url = new URL(request.url, access.origin);
  const files = { '/': ['index.html', 'text/html'], '/index.html': ['index.html', 'text/html'],
    '/live-client.js': ['live-client.js', 'text/javascript'],
    '/assets/m01-02-01-preview.png': ['assets/m01-02-01-preview.png', 'image/png'],
    '/assets/studio.css': ['assets/studio.css', 'text/css'],
    '/assets/utilities.css': ['assets/utilities.css', 'text/css'],
    '/assets/studio-shell.js': ['assets/studio-shell.js', 'text/javascript'],
    '/assets/glass.js': ['assets/glass.js', 'text/javascript'],
    '/assets/glass.js.LEGAL.txt': ['assets/glass.js.LEGAL.txt', 'text/plain'],
    '/assets/THIRD-PARTY-NOTICES.txt': ['assets/THIRD-PARTY-NOTICES.txt', 'text/plain'] };
  if (url.pathname === '/live-config.js') {
    response.writeHead(200, { 'Content-Type': 'text/javascript; charset=utf-8' });
    response.end(`window.LECTURE_LIVE_CONFIG=Object.freeze(${JSON.stringify({ apiBase: access.origin, portable: true, localTeacher: access.teacherLocal, testLogin: access.testLogin === true })});`);
    return true;
  }
  const file = files[url.pathname];
  if (!file) return false;
  if (!access.teacherLocal && ['/', '/index.html'].includes(url.pathname) && url.searchParams.get('student') !== 'live') {
    response.writeHead(302, { Location: '/?student=live' }); response.end(); return true;
  }
  const bytes = await readFile(join(root, file[0]));
  response.writeHead(200, { 'Content-Type': file[1].startsWith('image/') ? file[1] : file[1] + '; charset=utf-8', 'Content-Length': bytes.length });
  response.end(request.method === 'HEAD' ? undefined : bytes); return true;
}
