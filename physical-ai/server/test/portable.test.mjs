import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
import { request as httpRequest } from 'node:http';
import { createLectureServer } from '../server.mjs';
import { checkPortableRequest, createPortableStore, lanInterfaces, validateStorage } from '../portable-support.mjs';
import { verifyPassword } from '../password.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const password = 'isolated-test-password-only';
const key = randomBytes(32).toString('hex');
const sample = { index: 7, blackout: true, slide: { kind: 'lessonHero', step: '01', title: '8페이지', notes: 'secret-notes' }, state: { demo: { phase: 2 } }, links: [{ label: '실습', url: 'http://192.168.1.10:8787/' }] };
async function setup(t, configured = true, testLogin = false) {
  const dir = await mkdtemp(join(tmpdir(), 'lecture-portable-test-'));
  t.after(async () => { assert.ok(resolve(dir).startsWith(resolve(tmpdir()) + '\\') || resolve(dir).startsWith(resolve(tmpdir()) + '/')); await rm(dir, { recursive: true, force: true }); });
  const store = await createPortableStore(dir);
  if (configured) await store.setup('강사', password);
  const interfaces = [{ name: 'test-lan', address: '192.168.50.10', netmask: '255.255.255.0' }];
  const app = createLectureServer({ portable: { store, staticRoot: root, controlKey: key, interfaces: () => interfaces, testLogin } });
  await new Promise(resolve => app.server.listen(0, '127.0.0.1', resolve));
  t.after(() => app.close());
  const port = app.server.address().port, base = `http://127.0.0.1:${port}`;
  async function req(path, { body, token, lan = false, headers = {} } = {}) {
    return await new Promise((resolve, reject) => {
      const request = httpRequest(base + path, { method: body === undefined ? 'GET' : 'POST', headers: {
        ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...(lan ? { Host: `192.168.50.10:${port}` } : {}), ...headers
      } }, response => {
        const chunks = []; response.on('data', chunk => chunks.push(chunk)); response.on('end', () => {
          const text = Buffer.concat(chunks).toString('utf8'); let data; try { data = JSON.parse(text); } catch { data = text; }
          resolve({ status: response.statusCode, data, headers: new Headers(response.headers) });
        });
      });
      request.on('error', reject); request.end(body === undefined ? undefined : JSON.stringify(body));
    });
  }
  const teacher = async () => (await req('/teacher-sessions', { body: { id: '강사', password } })).data.token;
  const student = async () => (await req('/student-sessions', { body: { name: '테스트 학생' }, lan: true })).data.token;
  const admin = (path, body) => req(path, { body, headers: { 'X-Portable-Key': key } });
  return { req, teacher, student, admin, base, port, dir, store };
}
test('first account needs local launcher key; no defaults; exclusive creation; restart persists hash only', async t => {
  const { req, admin, dir } = await setup(t, false);
  assert.equal((await req('/health')).status, 503);
  assert.equal((await req('/portable/setup', { body: { id: '강사', password } })).status, 403);
  assert.equal((await req('/portable/setup', { body: { id: '강사', password }, lan: true, headers: { 'X-Portable-Key': key } })).status, 403);
  assert.equal((await admin('/portable/setup', { id: '강사', password: 'short' })).status, 400);
  const results = await Promise.all([admin('/portable/setup', { id: '강사', password }), admin('/portable/setup', { id: '강사', password })]);
  assert.deepEqual(results.map(row => row.status).sort(), [201, 409]);
  assert.equal((await req('/health')).status, 200);
  const file = await readFile(join(dir, 'account.json'), 'utf8'); assert.ok(!file.includes(password));
  const next = await createPortableStore(dir); assert.equal(await verifyPassword(password, next.credentials.passwordHash), true);
  assert.equal((await admin('/portable/setup', { id: 'other', password })).status, 409);
});
test('Host, Origin, DNS rebinding, cross-site and subnet gates fail closed', async t => {
  const { req, port } = await setup(t);
  for (const headers of [{ Host: `attacker.example:${port}` }, { Origin: 'https://attacker.example' }, { Origin: 'null' },
    { Origin: `http://localhost:${port}` }, { 'Sec-Fetch-Site': 'cross-site' }]) assert.equal((await req('/health', { headers })).status, 403);
  assert.equal((await req('/', { headers: { 'Sec-Fetch-Site': 'cross-site', 'Sec-Fetch-Mode': 'navigate', 'Sec-Fetch-Dest': 'document' } })).status, 200);
  const fake = (ip, host = `192.168.50.10:${port}`) => ({ socket: { remoteAddress: ip, localPort: port }, headers: { host } });
  const nets = [{ address: '192.168.50.10', netmask: '255.255.255.0' }];
  assert.equal(checkPortableRequest(fake('192.168.50.20'), nets).allowed, true);
  for (const ip of ['192.168.51.20', '8.8.8.8', '169.254.1.2']) assert.equal(checkPortableRequest(fake(ip), nets).allowed, false);
  assert.equal((await req('/health', { lan: true, headers: { Origin: `http://192.168.50.10:${port}` } })).status, 200);
  assert.equal((await req('/health', { lan: true, headers: { Origin: `http://localhost:${port}` } })).status, 403);
});
test('LAN teacher login and every stolen teacher capability are denied; forwarded headers cannot elevate', async t => {
  const { req, teacher } = await setup(t);
  assert.equal((await req('/teacher-sessions', { body: { id: '강사', password }, lan: true,
    headers: { 'X-Forwarded-For': '127.0.0.1', 'X-Forwarded-Host': 'localhost' } })).status, 403);
  const token = await teacher();
  for (const path of ['/state', '/heartbeat', '/end', '/logout', '/teacher-data'])
    assert.equal((await req(path, { body: sample, token, lan: true })).status, 403);
  for (const path of ['/students', '/teacher-data']) assert.equal((await req(path, { token, lan: true })).status, 403);
  assert.equal((await req('/state', { token, body: sample })).status, 200);
});
test('only whitelisted local assets are served; LAN defaults to read-only even with app or hash address', async t => {
  const { req } = await setup(t);
  const page = await req('/'); assert.equal(page.status, 200); assert.ok(page.data.includes('const COURSES'));
  assert.equal(page.headers.get('x-frame-options'), 'DENY');
  const redirect = await req('/?student=app', { lan: true }); assert.equal(redirect.status, 302); assert.equal(redirect.headers.get('location'), '/?student=live');
  assert.equal((await req('/?student=live', { lan: true })).status, 200);
  const config = await req('/live-config.js', { lan: true }); assert.ok(config.data.includes('"localTeacher":false')); assert.ok(config.data.includes('"portable":true'));
  assert.ok((await req('/live-config.js')).data.includes('"localTeacher":true'));
  for (const [path, type] of [['/assets/glass.js', 'text/javascript'], ['/assets/studio-shell.js', 'text/javascript'],
    ['/assets/m01-02-01-preview.png', 'image/png'], ['/assets/studio.css', 'text/css'], ['/assets/THIRD-PARTY-NOTICES.txt', 'text/plain']]) {
    const asset = await req(path, { lan: true });
    assert.equal(asset.status, 200, path);
    assert.ok(asset.headers.get('content-type').startsWith(type), path);
    assert.ok(asset.data.length > 100, path);
  }
  for (const path of ['/ui/src/glass.tsx', '/ui/vendor/liquid-glass/engine.ts', '/assets/../server/server.mjs'])
    assert.ok(![200, 302].includes((await req(path)).status));
  for (const path of ['/server/server.mjs', '/data/account.json', '/.env', '/..%2fdata%2faccount.json', '/portable/../account.json'])
    assert.ok(![200, 302].includes((await req(path)).status));
});
test('roster is teacher/launcher only, unique connected students; SSE has scene, demo, blackout and links without notes or roster', async t => {
  const { req, admin, student, teacher, base } = await setup(t); const token = await student(), control = await teacher();
  assert.equal((await req('/students', { token, lan: true })).status, 403);
  assert.equal((await req('/portable/status', { token, lan: true })).status, 403);
  await req('/state', { token: control, body: sample });
  const abort = new AbortController(); t.after(() => abort.abort());
  const response = await fetch(base + '/events', { headers: { Authorization: 'Bearer ' + token }, signal: abort.signal });
  const reader = response.body.getReader(); const frame = new TextDecoder().decode((await reader.read()).value);
  assert.ok(frame.includes('"blackout":true')); assert.ok(frame.includes('"phase":2')); assert.ok(frame.includes('http://192.168.1.10:8787/'));
  assert.ok(!frame.includes('secret-notes')); assert.ok(!frame.includes('테스트 학생'));
  assert.deepEqual((await req('/students', { token: control })).data.students, [{ name: '테스트 학생', connected: true }]);
  assert.equal((await admin('/portable/status')).data.students.length, 1);
  await req('/logout', { body: {}, token, lan: true });
  assert.equal((await req('/students', { token: control })).data.students.length, 0);
  await reader.cancel();
});
test('portable edits/notes persist independently of app, never exposed to students; invalid storage rejected', async t => {
  const { req, teacher, student, dir } = await setup(t); const control = await teacher(), token = await student();
  const storage = { 'physicalai-lecture-step01-v1': JSON.stringify({ 7: { notes: 'private draft', title: '개정', noteReferences:[{id:'private-ref',phase:0,start:0,quote:'private draft',title:'private reference',image:'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0mvifAQaYGJAAbg4AWBsBypcTCsAAAAAASUVORK5CYII='}] } }), 'physicalai-narration-view-v1': 'next' };
  assert.equal((await req('/teacher-data', { token, body: { storage } })).status, 403);
  assert.equal((await req('/teacher-data', { token: control, body: { storage } })).status, 200);
  assert.equal((await req('/teacher-data', { token })).status, 403);
  assert.deepEqual((await req('/teacher-data', { token: control })).data.storage, storage);
  assert.deepEqual((await createPortableStore(dir)).readStorage(), storage);
  assert.throws(() => validateStorage({ account: 'secret' }));
  assert.throws(() => validateStorage({'physicalai-lecture-step01-v1':JSON.stringify({7:{noteReferences:[{id:'x',phase:0,start:0,quote:'x',title:'x',image:'javascript:alert(1)'}]}})}));
  assert.equal((await req('/teacher-data', { token: control, body: { storage: { 'physicalai-lecture-step01-v1': '[]' } } })).status, 400);
});
test('actual private LAN socket cannot log in as teacher, while loopback can', async t => {
  const interfaces = lanInterfaces(); if (!interfaces.length) { t.skip('no private LAN interface on test host'); return; }
  const dir = await mkdtemp(join(tmpdir(), 'lecture-portable-lan-'));
  const store = await createPortableStore(dir); await store.setup('강사', password);
  const app = createLectureServer({ portable: { store, staticRoot: root, controlKey: key, interfaces: lanInterfaces } });
  await new Promise(resolve => app.server.listen(0, '::', resolve));
  t.after(async () => { await app.close(); assert.ok(dir.startsWith(tmpdir())); await rm(dir, { recursive: true, force: true }); });
  const base = `http://${interfaces[0].address}:${app.server.address().port}`;
  assert.equal((await fetch(base + '/health')).status, 200);
  assert.equal((await fetch(base + '/teacher-sessions', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: '강사', password }) })).status, 403);
});


test('GitHub sync settings are localhost teacher-only and disabled by default',async t=>{
 const {req,teacher,student}=await setup(t);const control=await teacher(),token=await student();
 assert.equal((await req('/teacher-notes-sync')).status,401);
 for(const body of [undefined,{action:'sync'}]){assert.equal((await req('/teacher-notes-sync',{token,body})).status,403);assert.equal((await req('/teacher-notes-sync',{token:control,lan:true,body})).status,403);}
 const status=await req('/teacher-notes-sync',{token:control});assert.equal(status.status,200);assert.equal(status.data.enabled,false);assert.ok(!('secret' in status.data));assert.ok(!('token' in status.data));
 assert.equal((await req('/teacher-notes-sync',{token:control,body:{action:'configure',repo:'bad',token:'bad'}})).status,400);
 assert.equal((await req('/data/notes-sync.json')).status,401);
});

 test('Student visibility is accepted as private teacher data only in boolean or null phase arrays',()=>{const key='physicalai-lecture-step04-v1',valid={[key]:JSON.stringify({13:{phaseStudentVisible:[true,false,null]}})};assert.deepEqual(validateStorage(valid),valid);assert.throws(()=>validateStorage({[key]:JSON.stringify({13:{phaseStudentVisible:['true']}})}));});

test('local test login without account, normal teacher capabilities including sync, and LAN denial', async t => {
  const { req, admin, student, teacher, base, port, dir, store } = await setup(t, false, true);
  assert.equal((await admin('/portable/status')).data.ready, false);
  assert.equal((await admin('/portable/status')).data.testLogin, true);
  assert.equal((await req('/health')).status, 200);
  assert.ok((await req('/live-config.js')).data.includes('"testLogin":true'));
  assert.ok((await req('/live-config.js', { lan: true })).data.includes('"testLogin":false'));
  assert.equal((await req('/teacher-sessions', { body: { id: '강사', password } })).status, 503);
  assert.equal((await req('/teacher-test-sessions', { body: {} })).status, 403);
  assert.equal((await req('/teacher-test-sessions', { body: {}, headers: { Origin: 'https://attacker.example' } })).status, 403);
  assert.equal((await req('/teacher-test-sessions', { body: {}, headers: { Origin: base, 'Sec-Fetch-Site': 'cross-site' } })).status, 403);
  assert.equal((await req('/teacher-test-sessions', { body: {}, lan: true, headers: { Origin: `http://192.168.50.10:${port}`, 'X-Forwarded-For': '127.0.0.1' } })).status, 403);
  assert.equal((await req('/teacher-test-sessions', { body: { id: 'fake' }, headers: { Origin: base } })).status, 400);
  const signed = await req('/teacher-test-sessions', { body: {}, headers: { Origin: base } });
  assert.equal(signed.status, 201); assert.equal(signed.data.role, 'teacher'); assert.equal(signed.data.test, true);
  const token = signed.data.token;
  assert.equal(store.credentials, null); await assert.rejects(readFile(join(dir, 'account.json')), { code: 'ENOENT' });
  const storage = { 'physicalai-narration-view-v1': 'all' };
  assert.equal((await req('/teacher-data', { token, body: { storage } })).status, 200);
  assert.deepEqual((await req('/teacher-data', { token })).data.storage, storage);
  assert.equal((await req('/state', { token, body: sample })).status, 200);
  assert.equal((await req('/students', { token })).status, 200);
  const syncStatus = await req('/teacher-notes-sync', { token }); assert.equal(syncStatus.status, 200); assert.equal(syncStatus.data.enabled, false);
  assert.equal((await req('/teacher-notes-sync', { token, body: { action: 'configure', repo: 'bad', token: 'bad' } })).status, 400);
  assert.equal((await req('/teacher-notes-sync', { token, body: { action: 'restore' } })).status, 400);
  assert.equal((await req('/teacher-notes-sync', { token, body: { action: 'sync' } })).status, 200);
  assert.equal((await req('/teacher-notes-sync', { token, body: { action: 'disable' } })).status, 200);
  assert.equal((await req('/teacher-notes-sync', { token, lan: true })).status, 403);
  for (const action of ['configure', 'restore', 'disable', 'sync']) assert.equal((await req('/teacher-notes-sync', { token, lan: true, body: { action } })).status, 403);
  assert.equal((await req('/portable/setup', { token, body: { id: 'fake', password } })).status, 403);
  assert.equal((await req('/teacher-data', { token, lan: true })).status, 403);
  assert.equal((await req('/state', { token, lan: true, body: sample })).status, 403);
  const studentToken = await student(); assert.ok(studentToken);
  assert.equal((await req('/teacher-data', { token: studentToken })).status, 403);
  assert.equal((await req('/logout', { token, body: {} })).status, 200);
  assert.equal((await req('/teacher-data', { token })).status, 401);
  assert.equal((await admin('/portable/setup', { id: '강사', password })).status, 201);
  const normalToken = await teacher(); assert.ok(normalToken);
  assert.equal((await req('/teacher-notes-sync', { token: normalToken })).status, 200);
  assert.deepEqual((await req('/teacher-data', { token: normalToken })).data.storage, storage);
  const accountBefore = await readFile(join(dir, 'account.json'), 'utf8');
  const again = await req('/teacher-test-sessions', { body: {}, headers: { Origin: base } });
  assert.equal(again.status, 201); assert.equal((await req('/teacher-data', { token: normalToken })).status, 401);
  assert.equal(await readFile(join(dir, 'account.json'), 'utf8'), accountBefore);
});
test('test login feature disabled by default and normal authentication unchanged', async t => {
  const { req, admin, base, teacher } = await setup(t);
  assert.equal((await admin('/portable/status')).data.testLogin, false);
  assert.ok((await req('/live-config.js')).data.includes('"testLogin":false'));
  assert.equal((await req('/teacher-test-sessions', { body: {}, headers: { Origin: base } })).status, 403);
  assert.ok(await teacher());
});

test('valid visual element settings accepted, malformed or duplicate selectors rejected',()=>{const key='physicalai-lecture-step07-v1',id='v1-12345678-card-12345678-0',valid={[key]:JSON.stringify({10:{hiddenVisuals:[id]}})};assert.deepEqual(validateStorage(valid),valid);for(const hiddenVisuals of [['.stage'],[id,id],null,[123]])assert.throws(()=>validateStorage({[key]:JSON.stringify({10:{hiddenVisuals}})}),/시연 요소/);});

test('STEP 08 portable storage accepts course edits but rejects unimplemented course keys',()=>{const row=JSON.stringify({0:{phaseNotes:['new'],phaseStudentVisible:[false],hiddenVisuals:['v1-12345678-card-12345678-0']}}),data={'physicalai-lecture-step08-v1':row};assert.deepEqual(validateStorage(data),data);assert.throws(()=>validateStorage({'physicalai-lecture-step09-v1':row}),/저장 범위/);});

test('M01 local storage is allowed without enabling unimplemented M02',()=>{const value=JSON.stringify({0:{phaseNotes:['lab'],phaseStudentVisible:[true]}}),data={'physicalai-lecture-stepM01-v1':value};assert.deepEqual(validateStorage(data),data);assert.throws(()=>validateStorage({'physicalai-lecture-stepM02-v1':value}),/저장 범위/);});


test('portable data accepts visual text edits and rejects oversized, malformed or duplicate entries',()=>{const key='physicalai-lecture-stepM01-v1',id='t1-12345678-87654321-0',valid={[key]:JSON.stringify({126:{visualTextOverrides:[{id,text:'새 문구'}]}})};assert.deepEqual(validateStorage(valid),valid);for(const bad of [null,[{id:'bad',text:'x'}],[{id,text:'x'.repeat(1001)}],[{id,text:'a'},{id,text:'b'}]])assert.throws(()=>validateStorage({[key]:JSON.stringify({126:{visualTextOverrides:bad}})}),/시연 문구/);});
