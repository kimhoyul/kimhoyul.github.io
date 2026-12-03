import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const page = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
const runtimeAnalogy = "우리가 평소에 사용하는 ChatGPT를 생각해 보면 이해하기 쉬울 거예요.\n\n여러분이 ChatGPT 앱에서 질문을 입력하면 답변이 나오죠? 그런데 ChatGPT 앱 자체가 AI 모델인 것은 아니에요. GPT라는 AI 모델이 따로 있고, 서버에서는 그 모델을 실행해서 답변을 생성하는 시스템이 동작하고 있는 거예요.\n\nChatGPT 앱은 우리가 질문을 전달하고 그 결과를 받아 볼 수 있도록 만들어 놓은 프로그램인 거죠.\n\n우리도 마찬가지예요. 언리얼에서 작성한 C++ 코드가 NNE를 통해 AI 모델의 실행을 요청하면, Runtime이 실제로 모델에 정의된 연산을 수행하고 그 결과를 반환해 주는 거예요.";
const runtimeAnalogyEncoded = JSON.stringify(runtimeAnalogy).slice(1,-1);

test('all six courses, 86 scenes and embedded images are unchanged except the approved Runtime analogy', () => {
  const courses = /const COURSES = (.*);/.exec(page)[1], images = /const IMAGES = (.*);/.exec(page)[1];
  const hash = text => createHash('sha256').update(text).digest('hex');
  assert.equal(courses.split(runtimeAnalogyEncoded).length, 2);
  assert.equal(page.split(runtimeAnalogyEncoded).length, 3);
  assert.equal(hash(courses.replace('\\n\\n'+runtimeAnalogyEncoded, '')), '2db9f14fbcbea850b7e4856ed1212b763089f62f446b0990c4311c51e3bdde52');
  assert.equal(hash(images), '5cd53f7a8a1fe05bbd63224ce62c403ff72814f80742d569bdfcc5606320432c');
  const data = JSON.parse(courses); assert.equal(data.length, 6); assert.equal(data.reduce((sum, row) => sum + row.slides.length, 0), 86);
});
test('lecture rendering has no external script, font, stylesheet or image dependencies', () => {
  assert.deepEqual([...page.matchAll(/<script\s+(?:defer\s+)?src="([^"]+)"/g)].map(row => row[1]), ['live-config.js', 'live-client.js', 'assets/studio-shell.js', 'assets/glass.js']);
  assert.equal(/<(?:img|script|link)\b[^>]*(?:src|href)=["']https?:/i.test(page), false);
  assert.equal(/@import|@font-face/.test(page), false);
});

test('local presentation opens a normal popup directly and does not require app mode', () => {
  assert.equal(/--app=|studentAppModal|showStudentAppDialog|BroadcastChannel\('physicalai-student-app-v1'\)/.test(page), false);
  const fn = name => page.split('\n').find(line => line.startsWith('function ' + name + '('));
  const check = new Function(fn('openStudent') + '\n' + fn('start') + '\n' + fn('end') + '\n' + "\nlet teacherInkScene='',view='home',startedAt=0,studentWindow=null,popupAck=0,popupStudentProtocol=0,popupWarned=false,connected=false;\nconst STUDENT_PROTOCOL=6,STUDENT_VERSION='0.14.1',location={href:'http://localhost:8787/'};\nlet opens=0,focus=0,closed=0,sent=0,upgraded=0,blocked=false,messages=[];\nconst window={open(url,name,features){opens++;if(blocked)return null;if(!url.endsWith('?v=0.14.1#student')||!features.includes('popup=yes'))throw Error('popup URL or features');return {closed:false,focus(){focus++},close(){this.closed=true;closed++}}}};\nfunction renderTeacher(){} function renderHome(){} function tick(){} function updateStatus(){} function notify(m){messages.push(m)} function send(){sent++} function updatePopupStudent(){upgraded++}\nstart();if(opens!==1||view!=='teacher')throw Error('start');\nopenStudent();if(opens!==1||focus!==1||sent!==1)throw Error('reuse');\nconnected=true;openStudent();if(upgraded!==1)throw Error('upgrade');\nend();if(closed!==1||studentWindow!==null||view!=='home')throw Error('end');\nblocked=true;start();if(opens!==2||studentWindow!==null||!messages[0].includes('팝업이 차단'))throw Error('blocked');\nreturn true;" );
  assert.equal(check(), true);
});

test('page changes stop the pen and discard pending ink while demo phases keep the pen enabled', () => {
  const start = page.indexOf('function initStudentInk(');
  const end = page.indexOf('function validStudentPayload(', start);
  const createInk = new Function('document', 'window', 'setTimeout', 'clearTimeout', `
    const esc = text => text;
    const INK_MAX_STROKES = 10, INK_MAX_POINTS = 100;
    ${page.slice(start, end)}
    return { ink: initStudentInk(), pageKey: studentInkPage, sceneKey: studentInkScene };
  `);
  const toggle = Object.assign(new EventTarget(), { setAttribute() {} });
  const bounds = { left: 0, top: 0, width: 1280, height: 720 };
  let clears = 0, captured = false;
  const canvas = Object.assign(new EventTarget(), {
    setAttribute() {},
    getContext: () => ({ setTransform() {}, clearRect() { clears++; }, beginPath() {}, arc() {}, fill() {} }),
    getBoundingClientRect: () => bounds,
    setPointerCapture() { captured = true; },
    hasPointerCapture: () => captured,
    releasePointerCapture() { captured = false; }
  });
  const label = {};
  const menu = {
    hidden: true, style: {}, setAttribute() {},
    querySelector: selector => selector === '[data-pen-toggle]' ? toggle : label,
    querySelectorAll: () => [],
    getBoundingClientRect: () => ({ width: 200, height: 200 })
  };
  const classes = new Set();
  const document = Object.assign(new EventTarget(), {
    createElement: tag => tag === 'canvas' ? canvas : menu,
    documentElement: { clientWidth: 1280, clientHeight: 720 },
    body: { append() {}, classList: { toggle(name, enabled) { if (enabled) classes.add(name); else classes.delete(name); } } }
  });
  const pending = new Set();
  const enqueue = fn => { pending.add(fn); return fn; };
  const { ink, pageKey, sceneKey } = createInk(document, new EventTarget(), enqueue, timer => pending.delete(timer));
  const show = (step, index, phase, epoch, blackout = false) => {
    const packet = { slide: { step }, index, state: { demo: { phase } } };
    ink.setScene(pageKey(packet), sceneKey(packet, blackout), blackout, epoch);
  };
  const rightClick = () => document.dispatchEvent(Object.assign(new Event('contextmenu'), { clientX: 20, clientY: 20 }));
  const clickPen = () => toggle.dispatchEvent(new Event('click'));

  show('01', 0, 0, 1);
  rightClick();
  clickPen();
  show('01', 0, 1, 2);
  assert.equal(ink.isEnabled(), true);
  assert.equal(toggle.textContent, '펜 종료');

  const clearsBeforeTurn = clears;
  canvas.dispatchEvent(Object.assign(new Event('pointerdown'), { button: 0, pointerId: 1, clientX: 30, clientY: 30 }));
  assert.equal(captured, true);
  assert.equal(pending.size, 1);
  show('01', 1, 0, 3, true);
  assert.equal(ink.isEnabled(), false);
  assert.equal(classes.has('student-pen-on'), false);
  assert.equal(captured, false);
  assert.equal(pending.size, 0);
  assert.ok(clears > clearsBeforeTurn);
  rightClick();
  assert.equal(menu.hidden, false);
  assert.equal(toggle.textContent, '펜 사용');
  clickPen();
  show('01', 1, 1, 3, true);
  assert.equal(ink.isEnabled(), true);

  rightClick();
  assert.equal(menu.hidden, false);
  show('02', 1, 0, 4);
  assert.equal(ink.isEnabled(), false);
  assert.equal(menu.hidden, true);
  rightClick();
  assert.equal(toggle.textContent, '펜 사용');
});


test('reference dark theme is not the legacy pastel theme', async () => {
  const css = await readFile(new URL('../../assets/studio.css', import.meta.url), 'utf8');
  assert.match(page, /<html lang="ko" data-theme="dark">/);
  assert.match(css, /--background:\s*#08090a/);
  assert.match(css, /--surface:\s*#0d0e10/);
  assert.match(css, /--stage:\s*#121315/);
  assert.match(css, /--foreground:\s*#f4f4f5/);
  assert.doesNotMatch(css, /color-scheme:\s*light|#f4f2f7|#7050bf|#cce8df|#ded2fb/i);
});


test('teacher home opens directly at the functional course list without promotional content', () => {
  assert.doesNotMatch(page, /가르치는 흐름에|온전히 집중하세요|좋은 수업에 필요한 모든 것을|id="glassSummary"|id="glassHelp"|class="welcome-hero"/);
  assert.match(page, /<main class="welcome"><section class="course-section"><div class="section-heading"><h2>강의 목록<\/h2>/);
});


test('STEP 01 uses explicitly dark illustration palettes without changing source image data', async () => {
  const css = await readFile(new URL('../../assets/studio.css', import.meta.url), 'utf8');
  assert.match(css, /\.stage\[data-step="01"\] svg:not\(svg svg\)\s*\{\s*background:\s*transparent/);
  assert.match(page, /const nc=\{ink:'#f4f4f5',muted:'#8e8f98',blue:'#7cb0ff',green:'#4fd6a0'/);
  assert.match(page, /raw===1\?\(kind==='combined'\?'#4fd6a0':'#7cb0ff'\):'#131416'/);
  assert.match(page, /data-feature-grid=/);
});
