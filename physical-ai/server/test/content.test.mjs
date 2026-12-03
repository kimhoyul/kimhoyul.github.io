import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const page = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
const onnxIntro = "플러그인에서 NNE를 검색하면 NNERuntimeORT라는 이름이 나올 거예요. 여기서 ORT는 ONNX Runtime을 의미하는데요. 활성화하기 전에 먼저 ONNX가 무엇인지 알아볼게요.\n\nONNX는 Open Neural Network Exchange의 약자로, AI 모델을 서로 다른 환경에서 사용할 수 있도록 표현하는 공개 표준 형식이에요.\n\n앞으로 우리는 Python에서 PyTorch를 사용해서 AI 모델을 학습시킬 건데요. PyTorch에서 학습한 모델을 그대로 언리얼 C++ 코드에서 실행할 수 있는 것은 아니에요. 그래서 학습된 모델을 ONNX 형식으로 내보내는 거예요.\n\n예를 들어 학습이 끝난 모델을 Model.onnx라는 파일로 만들면, 그 파일에는 모델이 어떤 연산을 수행하는지에 대한 구조와 학습된 가중치 같은 값들이 들어 있어요. 이렇게 저장한 모델을 지원하는 다른 실행 환경으로 가져갈 수 있는 거죠.\n\n그런데 ONNX 파일 자체가 계산하는 것은 아니에요. ONNX Runtime처럼 ONNX 형식을 지원하는 실행 시스템이 그 파일을 읽고 실제로 연산을 수행하는 거예요.\n\n언리얼에서는 NNE의 인터페이스를 통해 ONNX Runtime 기반의 실행 환경을 이용할 수 있도록 NNERuntimeORT 플러그인을 제공해요. 그래서 이제 그 플러그인을 활성화해 보도록 할게요.";
const onnxPhase = {"title":"ONNX란 무엇인가?","place":"Open Neural Network Exchange · 모델 교환 형식","code":"","visual":"onnxintro"};

test('all six courses, 86 scenes and embedded images retain their approved source snapshot', () => {
  const courses = /const COURSES = (.*);/.exec(page)[1], images = /const IMAGES = (.*);/.exec(page)[1];
  const hash = text => createHash('sha256').update(text).digest('hex');
  assert.equal(hash(courses), '9b8cad24018eff15faa8e627cc0e7860c91bfbbb6d8a51b316760da6d5da64ba');
  assert.equal(hash(images), '5cd53f7a8a1fe05bbd63224ce62c403ff72814f80742d569bdfcc5606320432c');
  const data = JSON.parse(courses);
  assert.equal(data.length, 6);
  assert.equal(data.reduce((sum, row) => sum + row.slides.length, 0), 86);
  const setup = data[0].slides[6];
  assert.equal(setup.phases.length, 7);
  assert.deepEqual(setup.phases[1], onnxPhase);
  assert.equal(setup.phases[2].visual, 'enable');
  assert.equal(setup.notes.split(onnxIntro).length, 2);
});

test('the eight author-edited notes are preserved verbatim in the phase templates and complete narration', () => {
  const hash = text => createHash('sha256').update(text).digest('hex');
  const data = JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
  const snapshots = [
    ['opening', 0, {
      0:'d4d17fbe3c4ca35ff05aa67da7825ecec53531d244f8e1433566de4c99c73426',
      1:'0c7b3e3e44490a3a4988388a296eb7948fd3d52d1629781d97ef711d5c4841b0',
      2:'c6547fc19747b9facb7b97d52f03bfa2058a2986f5cc3d40f3ee8317d1c8adf0',
      3:'f49145d923590b56bcadd88c708da6dde39c5d705a8e50e1bb5106fc85b9a40e',
      4:'1f5221dada38a6ec1db7e389fe9f94035866ef9d0cb7cc24ee03d8ad14d25d08'
    }],
    ['runtimeConcept', 4, {
      0:'2603e44b32293dc7b3194b35d91bce10d952dccfd8835f245ad1dae7936bd7ca',
      2:'a21d4edf44ebdc34469fe5540ac4c53f70de1b54b633ebd0f4c4ad00838d7c8e'
    }],
    ['projectSetup', 6, {
      0:'d75163e6aa8cccae88a028d5b2f4ac8c36ab44efbf5b29980742947219f1a5ad'
    }]
  ];
  for (const [name,index,expected] of snapshots) {
    const line = page.split(/\r?\n/).find(v => v.startsWith(' '+name+':pairs('))?.trimEnd();
    assert.ok(line);
    const [titles,notes] = JSON.parse('['+line.slice((' '+name+':pairs(').length,-2)+']');
    assert.equal(titles.length,notes.length);
    for (const [phase,digest] of Object.entries(expected)) assert.equal(hash(notes[Number(phase)]),digest);
    assert.equal(data[0].slides[index].notes,notes.join('\n\n'));
  }
});
test('lecture rendering has no external script, font, stylesheet or image dependencies', () => {
  assert.deepEqual([...page.matchAll(/<script\s+(?:defer\s+)?src="([^"]+)"/g)].map(row => row[1]), ['live-config.js', 'live-client.js', 'assets/studio-shell.js', 'assets/glass.js']);
  assert.equal(/<(?:img|script|link)\b[^>]*(?:src|href)=["']https?:/i.test(page), false);
  assert.equal(/@import|@font-face/.test(page), false);
});

test('local presentation opens a normal popup directly and does not require app mode', () => {
  assert.equal(/--app=|studentAppModal|showStudentAppDialog|BroadcastChannel\('physicalai-student-app-v1'\)/.test(page), false);
  const fn = name => page.split('\n').find(line => line.startsWith('function ' + name + '('));
  const check = new Function(fn('openStudent') + '\n' + fn('start') + '\n' + fn('end') + '\n' + "\nlet teacherInkScene='',view='home',startedAt=0,studentWindow=null,popupAck=0,popupStudentProtocol=0,popupWarned=false,connected=false;\nconst STUDENT_PROTOCOL=6,STUDENT_VERSION='0.14.3',location={href:'http://localhost:8787/'};\nlet opens=0,focus=0,closed=0,sent=0,upgraded=0,blocked=false,messages=[];\nconst window={open(url,name,features){opens++;if(blocked)return null;if(!url.endsWith('?v=0.14.3#student')||!features.includes('popup=yes'))throw Error('popup URL or features');return {closed:false,focus(){focus++},close(){this.closed=true;closed++}}}};\nfunction renderTeacher(){} function renderHome(){} function tick(){} function updateStatus(){} function notify(m){messages.push(m)} function send(){sent++} function updatePopupStudent(){upgraded++}\nstart();if(opens!==1||view!=='teacher')throw Error('start');\nopenStudent();if(opens!==1||focus!==1||sent!==1)throw Error('reuse');\nconnected=true;openStudent();if(upgraded!==1)throw Error('upgrade');\nend();if(closed!==1||studentWindow!==null||view!=='home')throw Error('end');\nblocked=true;start();if(opens!==2||studentWindow!==null||!messages[0].includes('팝업이 차단'))throw Error('blocked');\nreturn true;" );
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


test('STEP 01 page 7 inserts ONNX before enabling the plugin and migrates six-phase notes without shifting their meaning', () => {
  const fn = name => page.split('\n').find(line => line.startsWith('function ' + name + '('));
  const migrate = new Function(fn('expandProjectSetupPhaseNotes') + '\nreturn expandProjectSetupPhaseNotes;')();
  const legacy = ['open', 'enable', 'restart', null, 'dependencies', 'build'];
  assert.deepEqual(migrate(legacy), ['open', null, 'enable', 'restart', null, 'dependencies', 'build']);
  assert.deepEqual(migrate(legacy, 'custom ONNX'), ['open', 'custom ONNX', 'enable', 'restart', null, 'dependencies', 'build']);
  assert.deepEqual(legacy, ['open', 'enable', 'restart', null, 'dependencies', 'build']);
  const current = migrate(legacy);
  assert.deepEqual(migrate(current), current);
  const data = JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
  const load = new Function('COURSES','disk', 'const isStudent=false,sessionEdits=new Map(),storeKey="step01",storageFor=step=>"step"+step,sourceSceneIndex=(step,i)=>[0,2,11,12,13,14,15,16,8,9,10,6][i],storedEditObject=()=>disk;\n'+fn('expandProjectSetupPhaseNotes')+'\n'+fn('readEdits')+'\nreturn readEdits("step01");');
  const oldRow = {title:'custom title', notes:'custom whole notes', phaseNotes:legacy};
  const rows = load(data, {15:oldRow, 16:{phaseNotes:['other page']}});
  assert.deepEqual(rows[6], {...oldRow,phaseNotes:current});
  assert.deepEqual(rows[7], {phaseNotes:['other page']});
  assert.equal(oldRow.phaseNotes.length, 6);
  assert.match(page, /sourceSceneIndex\(c\.step,i\)===15&&n===7&&value\.phaseNotes\.length===6/);
  assert.match(page, /if\(f\.visual==='onnxintro'\)/);
});


test('student slide headers omit numeric phase counters and preserve their phase tracks', () => {
  const source = page.split(/\r?\n/).find(line => line.startsWith('const head='));
  assert.ok(source);
  const render = new Function('esc', source + '\nreturn head;')(value => value);
  for (const total of [1,4,7,16,22]) {
    for (let phase=0; phase<total; phase++) {
      const html = render(phase,total,'시연');
      assert.doesNotMatch(html, /<span>\d+\s*\/\s*\d+\s*단계<\/span>/);
      assert.match(html, /class="demo-track"/);
      if (phase < 16) assert.match(html, /<i class="on">/);
    }
  }
  assert.ok(page.includes('<span class="dctl-live">${d.phase+1} / ${total}</span>'));
});
