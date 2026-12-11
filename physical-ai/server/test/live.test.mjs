import { test } from 'node:test';
import assert from 'node:assert/strict';
import { request as httpRequest } from 'node:http';
import { createLectureServer, normalizePacket } from '../server.mjs';
import { hashPassword, verifyPassword } from '../password.mjs';

const password = 'local-test-only-strong-passphrase';
const passwordHash = await hashPassword(password);
const origin = 'https://kimhoyul.github.io';
const sample = { index: 1, slide: { step: '01', kind: 'lessonHero', title: '실시간 장면', cards: ['기존 자료'], notes: '비공개 대본' }, state: { demo: { phase: 2 } }, links: [{ label: '실습 링크', url: 'https://example.com/practice' }] };
async function setup(t, options = {}) {
  const app = createLectureServer({ teacherId: 'instructor', passwordHash, allowedOrigin: origin, ...options });
  await new Promise(resolve => app.server.listen(0,'127.0.0.1',resolve));
  const base = `http://127.0.0.1:${app.server.address().port}`;
  t.after(() => app.close());
  const req = async (path, body, token, customOrigin = origin) => {
    const response = await fetch(base + path, { method: body === undefined ? 'GET' : 'POST', headers: {
      Origin: customOrigin, ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: 'Bearer ' + token } : {})
    }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { status: response.status, data: await response.json(), headers: response.headers };
  };
  const teacher = async () => (await req('/teacher-sessions', { id: 'instructor', password })).data.token;
  const student = async (name = '학생') => (await req('/student-sessions', { name })).data.token;
  async function events(token) {
    const abort = new AbortController(); t.after(() => abort.abort());
    const response = await fetch(base + '/events', { headers: { Origin: origin, Authorization: 'Bearer ' + token }, signal: abort.signal });
    assert.equal(response.status,200); const reader = response.body.getReader(), decoder = new TextDecoder(); let buffer = '';
    return async () => {
      for (;;) {
        const boundary = buffer.indexOf('\n\n');
        if (boundary >= 0) {
          const frame = buffer.slice(0,boundary); buffer = buffer.slice(boundary+2);
          const line = frame.split('\n').find(row => row.startsWith('data: '));
          if (line) return JSON.parse(line.slice(6));
        } else {
          const result = await reader.read(); if (result.done) return null;
          buffer += decoder.decode(result.value, { stream: true });
        }
      }
    };
  }
  return { req, teacher, student, events, base };
}

test('missing server credentials fail closed', async t => {
  const { req } = await setup(t, { passwordHash: '' });
  assert.equal((await req('/health')).status,503);
  assert.equal((await req('/student-sessions',{name:'학생'})).status,503);
  assert.equal((await req('/teacher-sessions',{id:'instructor',password})).status,503);
});
test('password verification, origin restrictions, names, and login throttling', async t => {
  const { req } = await setup(t);
  assert.equal(await verifyPassword(password,passwordHash),true);
  assert.equal(await verifyPassword('incorrect',passwordHash),false);
  assert.equal((await req('/health')).data.ready,true);
  assert.equal((await req('/health',undefined,undefined,'https://untrusted.example')).status,403);
  assert.equal((await req('/student-sessions',{name:'  '})).status,400);
  assert.equal((await req('/student-sessions',{name:'a\u0000b'})).status,400);
  for (let i=0;i<8;i++) assert.equal((await req('/teacher-sessions',{id:'instructor',password:'bad'})).status,401);
  assert.equal((await req('/teacher-sessions',{id:'instructor',password})).status,429);
});
test('student and forged sessions cannot publish, end, or send keyboard commands', async t => {
  const { req, student } = await setup(t); const token = await student();
  assert.equal((await req('/state',sample)).status,401);
  assert.equal((await req('/state',sample,'a'.repeat(43))).status,401);
  for (const path of ['/state','/end','/heartbeat']) assert.equal((await req(path,sample,token)).status,403);
  assert.equal((await req('/command',{command:'next'},token)).status,404);
});
test('live update, late join, notes removal, clickable URLs, and end notification', async t => {
  const { req, teacher, student, events } = await setup(t); const teacherToken = await teacher();
  const first = await events(await student('첫 학생')); assert.equal((await first()).active,false);
  assert.equal((await req('/state',sample,teacherToken)).status,200);
  const received = await first(); assert.equal(received.active,true); assert.equal(received.packet.index,1);
  assert.equal(received.packet.slide.notes,undefined); assert.deepEqual(received.packet.slide.cards,['기존 자료']);
  assert.equal(received.packet.state.demo.phase,2); assert.equal(received.packet.links[0].url,'https://example.com/practice');
  const late = await events(await student('나중 학생')); assert.deepEqual(await late(),received);
  assert.equal((await req('/heartbeat',{},teacherToken)).data.students,2);
  await req('/end',{},teacherToken); assert.equal((await first()).active,false); assert.equal((await late()).active,false);
});
test('unsafe links and private fields are excluded at the server boundary', () => {
  assert.throws(() => normalizePacket({...sample,links:[{url:'javascript:alert(1)'}]}));
  assert.throws(() => normalizePacket({...sample,links:[{url:'https://user:pass@example.com'}]}));
  const packet = normalizePacket({...sample,state:JSON.parse('{"demo":{"phase":1,"notes":"secret","noteReferences":[{"image":"private"}],"__proto__":{"polluted":true}}}')});
  assert.equal(packet.state.demo.notes,undefined); assert.equal(packet.state.demo.noteReferences,undefined); assert.equal(Object.hasOwn(packet.state.demo,'__proto__'),false);
  assert.equal({}.polluted,undefined);
});
test('teacher replacement revokes old tokens and stops the old scene', async t => {
  const { req, teacher, student, events } = await setup(t); const old = await teacher();
  await req('/state',sample,old); const next = await events(await student()); assert.equal((await next()).active,true);
  const current = await teacher(); assert.equal((await next()).active,false);
  assert.equal((await req('/state',sample,old)).status,401);
  assert.equal((await req('/state',sample,current)).status,200); assert.equal((await next()).active,true);
});
test('lost teacher heartbeat clears stale scenes and authentication expiry is enforced', async t => {
  let clock = Date.now(); const { req, teacher, student, events } = await setup(t,{now:()=>clock});
  const token = await teacher(); await req('/state',sample,token);
  const next = await events(await student()); assert.equal((await next()).active,true);
  clock += 46000; assert.equal((await req('/heartbeat',{},token)).data.active,false); assert.equal((await next()).active,false);
  clock += 9*60*60*1000; assert.equal((await req('/state',sample,token)).status,401);
});
test('logout revokes the token and clears the published scene', async t => {
  const { req, teacher, student, events } = await setup(t); const token = await teacher();
  await req('/state',sample,token); const next = await events(await student()); await next();
  await req('/logout',{},token); assert.equal((await next()).active,false);
  assert.equal((await req('/state',sample,token)).status,401);
});
test('a token revoked while a publish body is arriving cannot resurrect a lecture', async t => {
  const { req, teacher, student, events, base } = await setup(t); const old = await teacher();
  const body = JSON.stringify(sample);
  let started;
  const requestStarted = new Promise(resolve => { started = resolve; });
  const pending = new Promise((resolve,reject) => {
    const request = httpRequest(base + '/state', { method:'POST', headers: { Origin:origin, Authorization:'Bearer '+old, 'Content-Type':'application/json', 'Content-Length':Buffer.byteLength(body) } }, response => { response.resume(); response.on('end',()=>resolve(response.statusCode)); });
    request.on('error',reject); request.write(body.slice(0,10),()=>started(request));
  });
  const slow = await requestStarted;
  await teacher(); slow.end(body.slice(10)); assert.equal(await pending,401);
  const next = await events(await student()); assert.equal((await next()).active,false);
});

test('teacher ink is broadcast to multiple students, retained for late join, and cleared by undo or scene change', async t => {
  const {req,teacher,student,events}=await setup(t);const token=await teacher(),studentToken=await student('학생1');
  const a=await events(studentToken),b=await events(await student('학생2'));await a();await b();
  const scene='01:1:demo:2',base={...sample,inkEpoch:1,ink:{epoch:1,scene,strokes:[]}};
  assert.equal((await req('/state',base,token)).status,200);await a();await b();
  const stroke={color:'#e05252',width:4,points:[1000,2000,3000,4000]},second={color:'#2861d3',width:8,points:[5000,6000]};
  const painted={...base,ink:{epoch:1,scene,strokes:[stroke,second]}};
  assert.equal((await req('/state',painted,studentToken)).status,403);
  assert.equal((await req('/state',painted,token)).status,200);
  const frame=await a();assert.deepEqual(frame.packet.ink.strokes,[stroke,second]);assert.deepEqual(await b(),frame);
  const late=await events(await student('늦게 참여'));assert.deepEqual(await late(),frame);
  const undo={...painted,ink:{epoch:1,scene,strokes:[stroke]}};
  assert.equal((await req('/state',undo,token)).status,200);assert.deepEqual((await a()).packet.ink.strokes,[stroke]);await b();await late();
  const black={...base,index:7,blackout:true,inkEpoch:2,ink:{epoch:2,scene:'01:7:blackout',strokes:[stroke]}};
  assert.equal((await req('/state',black,token)).status,200);assert.deepEqual((await a()).packet.ink,black.ink);await b();await late();
  const next={...base,index:2,inkEpoch:3,ink:{epoch:3,scene:'01:2:demo:2',strokes:[]}};
  assert.equal((await req('/state',next,token)).status,200);assert.deepEqual((await a()).packet.ink.strokes,[]);await b();await late();
  assert.equal((await req('/state',{...next,ink:black.ink},token)).status,400);
  assert.equal((await req('/state',black,token)).status,409);
  await req('/end',{},token);assert.equal((await a()).active,false);assert.equal((await b()).active,false);
});
test('malformed and oversized ink is rejected without accepting other fields',()=>{
  const base={...sample,inkEpoch:1};const ink={epoch:1,scene:'01:1:demo:2',strokes:[{color:'#e05252',width:4,points:[0,1,2,3],notes:'secret'}]};
  assert.deepEqual(normalizePacket({...base,ink}).ink.strokes,[{color:'#e05252',width:4,points:[0,1,2,3]}]);
  for(const bad of [{...ink,epoch:2},{...ink,scene:'old'},{...ink,strokes:[{color:'red',width:4,points:[1,2]}]},{...ink,strokes:[{color:'#e05252',width:4,points:[1]}]},{...ink,strokes:[{color:'#e05252',width:4,points:[1,50001]}]},{...ink,strokes:[{color:'#e05252',width:4,points:Array(20002).fill(1)}]}]) assert.throws(()=>normalizePacket({...base,ink:bad}));
});

 test('Python practice phases survive LAN normalization without private narration',()=>{const p=normalizePacket({index:1,slide:{step:'04',kind:'lessonCode',pythonPhases:[{end:6,begin:0,visual:null,diff:{file:'CreateTestModel.py',rows:[['+','import torch']]},notes:'private'}]},state:{demo:{key:'04-13',mode:'demo',phase:0}}});assert.deepEqual(p.slide.pythonPhases,[{end:6,begin:0,visual:null,diff:{file:'CreateTestModel.py',rows:[['+','import torch']]}}]);});

test('public live server never issues passwordless test teacher sessions', async t => {
  const { req, teacher } = await setup(t);
  assert.equal((await req('/teacher-test-sessions', {})).status, 403);
  assert.ok(await teacher());
});

test('student packet preserves validated visual hidden IDs without allowing selectors or private notes',()=>{const id='v1-12345678-text-87654321-0';const packet=normalizePacket({...sample,slide:{...sample.slide,hiddenVisuals:[id]}});assert.deepEqual(packet.slide.hiddenVisuals,[id]);assert.ok(!('notes' in packet.slide));assert.throws(()=>normalizePacket({...sample,slide:{...sample.slide,hiddenVisuals:['.stage']}}),/시연 요소/);});

test('M01 student packets preserve scene identity and hide instructor notes',()=>{const packet=normalizePacket({...sample,index:3,slide:{step:'M01',kind:'lessonFlow',title:'M01 lab',notes:'private',hiddenVisuals:['v1-12345678-card-12345678-0']},state:{demo:{key:'M01-04',mode:'demo',phase:2}}});assert.equal(packet.slide.step,'M01');assert.equal(packet.state.demo.phase,2);assert.ok(!('notes' in packet.slide));assert.throws(()=>normalizePacket({...sample,slide:{...sample.slide,step:'M02'}}),/장면 형식/);});


test('student packet retains validated visual text only and rejects selector injection or duplicate IDs',()=>{const id='t1-12345678-87654321-0',visualTextOverrides=[{id,text:'<b>표시할 문구</b>'}],packet=normalizePacket({...sample,slide:{...sample.slide,notes:'private',visualTextOverrides}});assert.deepEqual(packet.slide.visualTextOverrides,visualTextOverrides);assert.ok(!('notes' in packet.slide));for(const bad of [[{id:'.stage',text:'bad'}],[{id,text:1}],[{id,text:'a'},{id,text:'b'}]])assert.throws(()=>normalizePacket({...sample,slide:{...sample.slide,visualTextOverrides:bad}}),/시연 문구/);});
