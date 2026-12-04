import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const page = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
const onnxIntro = "자, 여기서 이 ORT는 ONNX Runtime을 의미해요.\n\nONNX는 Open Neural Network Exchange의 약자로, AI 모델의 연산 구조와 학습된 값 등을 서로 다른 환경에서도 사용할 수 있도록 표현하는 공개 표준 형식이에요. 그러니까 ONNX Runtime은 ONNX 형식으로 저장된 모델을 읽어서 실행해 주는 시스템이라고 이해하면 됩니다.\n\n그런데 AI 모델을 저장하는 형식이 ONNX만 있는 건 아니에요. 우리가 앞으로 사용할 PyTorch에서는 보통 .pt나 .pth라는 확장자를 사용해서 모델의 가중치나 학습 상태를 저장할 수 있어요. 예를 들어 가중치만 저장했다면 다시 모델 구조를 코드로 만든 다음 그 가중치를 불러와야겠죠?\n\nTensorFlow에는 SavedModel이라는 형식도 있어요. 모델의 연산과 학습된 값을 폴더 형태로 저장하고 TensorFlow 환경에서 실행하거나 배포할 때 사용할 수 있어요.\n\nTensorFlow Lite, 지금은 LiteRT라고 부르는 실행 환경에서는 .tflite 형식을 사용해요. 스마트폰이나 소형 장치처럼 기기 자체에서 모델을 효율적으로 실행하려는 목적에 많이 쓰이는 형식이에요.\n\n이렇게 저장 형식마다 주로 사용하는 실행 환경과 목적이 조금씩 다른데요. ONNX는 특정 학습 프레임워크에 종속되지 않고 지원되는 다른 실행 환경으로 모델을 전달하는 데 초점을 둔 형식이에요. 물론 파일 이름의 확장자만 바꾸는 게 아니라 모델을 변환해야 하고, 실행 환경에서도 그 모델의 연산을 지원해야 합니다.\n\n우리도 Python에서 PyTorch로 학습한 모델을 ONNX 형식으로 내보낸 다음 언리얼에서 NNE와 NNERuntimeORT를 이용해 실행할 거예요. 그래서 지금 이 플러그인을 사용할 겁니다.";
const onnxPhase = {"title":"ORT와 AI 모델 형식","place":"ONNX Runtime · 모델 저장 형식 비교","code":"","visual":"onnxintro"};

test('all six courses, 86 scenes and embedded images retain their approved source snapshot', () => {
  const courses = /const COURSES = (.*);/.exec(page)[1], images = /const IMAGES = (.*);/.exec(page)[1];
  const hash = text => createHash('sha256').update(text).digest('hex');
  assert.equal(hash(courses), '59747274d003b0818b482a53b712c42ffd7cae4b35dbda293913c226d6a776f7');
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

test('author-edited notes and the revised ORT introduction are preserved in the phase templates and complete narration', () => {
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
      0:'170e25f1e7f7d3b9c5c774e1495ec9389dcb64ec506b2b6b6cbadecb695751bd',
      1:'ead06d44e988de4a08ae9c66be7284d968cf7d502e656e7683264d58eea90ba0'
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
  const check = new Function(fn('openStudent') + '\n' + fn('start') + '\n' + fn('end') + '\n' + "\nlet teacherInkScene='',view='home',startedAt=0,studentWindow=null,popupAck=0,popupStudentProtocol=0,popupWarned=false,connected=false;\nconst STUDENT_PROTOCOL=7,STUDENT_VERSION='0.14.10',location={href:'http://localhost:8787/'};\nlet opens=0,focus=0,closed=0,sent=0,upgraded=0,blocked=false,messages=[];\nconst window={open(url,name,features){opens++;if(blocked)return null;if(!url.endsWith('?v=0.14.10#student')||!features.includes('popup=yes'))throw Error('popup URL or features');return {closed:false,focus(){focus++},close(){this.closed=true;closed++}}}};\nfunction renderTeacher(){} function renderHome(){} function tick(){} function updateStatus(){} function notify(m){messages.push(m)} function send(){sent++} function updatePopupStudent(){upgraded++}\nstart();if(opens!==1||view!=='teacher')throw Error('start');\nopenStudent();if(opens!==1||focus!==1||sent!==1)throw Error('reuse');\nconnected=true;openStudent();if(upgraded!==1)throw Error('upgrade');\nend();if(closed!==1||studentWindow!==null||view!=='home')throw Error('end');\nblocked=true;start();if(opens!==2||studentWindow!==null||!messages[0].includes('팝업이 차단'))throw Error('blocked');\nreturn true;" );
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
  const load = new Function('COURSES','disk', 'const isStudent=false,sessionEdits=new Map(),storeKey="step01",storageFor=step=>"step"+step,sourceSceneIndex=(step,i)=>[0,2,11,12,13,14,15,16,8,9,10,6][i],storedEditObject=()=>disk;\n'+fn('expandProjectSetupPhaseNotes')+'\n'+fn('refreshProjectSetupPhaseNotes')+'\n'+fn('expandCppPracticePhaseNotes')+'\n'+fn('refreshCppPracticeEntry')+'\n'+fn('readEdits')+'\nreturn readEdits("step01");');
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


test('7-1 and 7-2 refresh only the exact superseded notes and preserve distinct instructor edits', () => {
  const fn = name => page.split(/\r?\n/).find(line => line.startsWith('function ' + name + '('));
  const refresh = new Function(fn('refreshProjectSetupPhaseNotes') + '\nreturn refreshProjectSetupPhaseNotes;')();
  const previous = ["우리가 만든 프로젝트에서도 NNE를 사용할 수 있도록 설정해 볼건데, 먼저 언리얼 에디터 상단의 Edit 메뉴에서 Plugins를 열어 주세요.\n\n플러그인 창이 열리면 검색창에 NNE를 입력해 볼게요.","플러그인에서 NNE를 검색하면 NNERuntimeORT라는 이름이 나올 거예요. 여기서 ORT는 ONNX Runtime을 의미하는데요. 활성화하기 전에 먼저 ONNX가 무엇인지 알아볼게요.\n\nONNX는 Open Neural Network Exchange의 약자로, AI 모델을 서로 다른 환경에서 사용할 수 있도록 표현하는 공개 표준 형식이에요.\n\n앞으로 우리는 Python에서 PyTorch를 사용해서 AI 모델을 학습시킬 건데요. PyTorch에서 학습한 모델을 그대로 언리얼 C++ 코드에서 실행할 수 있는 것은 아니에요. 그래서 학습된 모델을 ONNX 형식으로 내보내는 거예요.\n\n예를 들어 학습이 끝난 모델을 Model.onnx라는 파일로 만들면, 그 파일에는 모델이 어떤 연산을 수행하는지에 대한 구조와 학습된 가중치 같은 값들이 들어 있어요. 이렇게 저장한 모델을 지원하는 다른 실행 환경으로 가져갈 수 있는 거죠.\n\n그런데 ONNX 파일 자체가 계산하는 것은 아니에요. ONNX Runtime처럼 ONNX 형식을 지원하는 실행 시스템이 그 파일을 읽고 실제로 연산을 수행하는 거예요.\n\n언리얼에서는 NNE의 인터페이스를 통해 ONNX Runtime 기반의 실행 환경을 이용할 수 있도록 NNERuntimeORT 플러그인을 제공해요. 그래서 이제 그 플러그인을 활성화해 보도록 할게요."];
  const custom = ['different opening', 'different ORT', null, null, 'custom Build.cs', null, null];
  assert.deepEqual(refresh([...previous, 'custom plugin', null, null, null, null]), [null,null,'custom plugin',null,null,null,null]);
  assert.deepEqual(refresh(custom), custom);
  const data = JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
  const current = data[0].slides[6].notes;
  assert.ok(current.startsWith("우리가 만든 프로젝트에서도 NNE를 사용할 수 있도록 설정해 볼건데, 먼저 언리얼 에디터 상단의 Edit 메뉴에서 Plugins를 열어 주세요.\n\n플러그인 창이 열리면 검색창에 NNE를 입력해 볼게요.\n\n그리고 그중에 NNERuntimeORT라는 이름이 보이죠? 요걸 사용해 볼건데요."));
  assert.ok(current.includes(onnxIntro));
  for (const item of ['.pt / .pth','SavedModel','.tflite','.onnx','NNERuntimeORT','ONNX Runtime']) assert.ok(page.includes(item));
});

test('STEP 01 8-7 is a buildable runtime-name checkpoint and temporary code is removed in subsequent phases', () => {
  const data = JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
  const s = data[0].slides[7], p = s.phases;
  assert.equal(p.length, 23);
  assert.equal(p[6].visual, 'runtimelistcheck');
  const after = f => f.diff.rows.filter(r => r[0] !== '-').map(r => r[1]);
  const before = f => f.diff.rows.filter(r => r[0] !== '+').map(r => r[1]);
  assert.deepEqual(after(p[5]),before(p[7]));
  assert.deepEqual(after(p[7]),before(p[8]));
  const intermediate = after(p[5]).join('\n');
  assert.match(intermediate,/GetAllRuntimeNames<INNERuntimeCPU>\(\)/);
  assert.match(intermediate,/return false; \/\/ 중간 빌드용 임시 반환/);
  assert.match(intermediate,/bool ANNERuntimeTest::RunInference\(\)\n\{\n    return false; \/\/ 중간 빌드용 임시 구현\n\}/);
  assert.doesNotMatch(after(p[7]).join('\n'),/중간 빌드용 임시 반환/);
  assert.match(after(p[7]).join('\n'),/GetRuntime<INNERuntimeCPU>\(TEXT\("NNERuntimeORTCpu"\)\)/);
  assert.doesNotMatch(after(p[8]).join('\n'),/중간 빌드용/);
  const final = data[0].codeFiles.find(f=>f.name==='NNERuntimeTest.cpp').text;
  assert.doesNotMatch(final,/중간 빌드용/);
});
test('runtime checkpoint alone sends a visible code-free student packet; old 22-phase notes migrate once', () => {
  const fn = name => page.split('\n').find(line=>line.startsWith('function '+name+'('));
  const data=JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
  const payload=page.slice(page.indexOf('function studentPayload(){'),page.indexOf('function currentStudentPacket(){'));
  const make = new Function('COURSES','phase','const sourceSceneIndex=(step,i)=>[0,2,11,12,13,14,15,16,8,9,10,6][i];const DATA=COURSES[0],idx=7,slideCount=DATA.slides.length,state={demo:{key:"01-17",mode:"demo",phase}};const getSlide=i=>({...DATA.slides[i],step:DATA.step,count:slideCount});\n'+fn('isCodePracticePage')+'\n'+fn('isRuntimeListCheckpoint')+'\n'+fn('isCodePracticeBlackout')+'\n'+payload+'\nreturn studentPayload();');
  for(let i=0;i<23;i++) {
    const packet=make(data,i);
    assert.equal(packet.blackout,i!==6);
    assert.doesNotMatch(JSON.stringify(packet),/GetAllRuntimeNames|GetRuntime<|phaseNotes|\bnotes\b|\bdiff\b/);
    if(i===6){assert.equal(packet.state.demo.phase,6);assert.equal(packet.slide.phases[6].visual,'runtimelistcheck');assert.equal(packet.slide.phases.filter(Boolean).length,1);}
  }
  const migrate=new Function(fn('expandCppPracticePhaseNotes')+'\nreturn expandCppPracticePhaseNotes;')();
  const legacy=Array.from({length:22},(_,i)=>'custom '+i);
  const expected=[...legacy.slice(0,6),null,...legacy.slice(6)];
  assert.deepEqual(migrate(legacy),expected);
  assert.deepEqual(migrate(expected),expected);
  assert.deepEqual(migrate(legacy,'custom checkpoint'),[...legacy.slice(0,6),'custom checkpoint',...legacy.slice(6)]);
  assert.equal(legacy.length,22);
  const load=new Function('COURSES','disk','const isStudent=false,sessionEdits=new Map(),storeKey="step01",storageFor=step=>"step"+step,sourceSceneIndex=(step,i)=>[0,2,11,12,13,14,15,16,8,9,10,6][i],storedEditObject=()=>disk;\n'+fn('expandProjectSetupPhaseNotes')+'\n'+fn('refreshProjectSetupPhaseNotes')+'\n'+fn('expandCppPracticePhaseNotes')+'\n'+fn('refreshCppPracticeEntry')+'\n'+fn('readEdits')+'\nreturn readEdits("step01");');
  assert.deepEqual(load(data,{16:{phaseNotes:legacy}})[7].phaseNotes,expected);
});

test('STEP 01 checks ModelData only inside RunInference and the cumulative code and narration agree', () => {
  const data=JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
  const course=data[0], scene=course.slides[7], phases=scene.phases;
  const final=course.codeFiles.find(f=>f.name==='NNERuntimeTest.cpp').text;
  const cond='if (CheckRuntime() && IsValid(ModelData.Get()))';
  const count=text=>(text.match(/IsValid\(ModelData\.Get\(\)\)/g)||[]).length;
  assert.ok(!final.includes(cond));
  assert.match(final,/void ANNERuntimeTest::BeginPlay\(\)\s*\{\s*Super::BeginPlay\(\);\s*if \(CheckRuntime\(\)\)\s*\{\s*RunInference\(\);/);
  assert.equal(count(final),1);
  assert.match(final,/bool ANNERuntimeTest::RunInference\(\)\s*\{[\s\S]*?if \(!IsValid\(ModelData\.Get\(\)\)\)[\s\S]*?ModelData is not assigned[\s\S]*?return false;/);
  assert.ok(!scene.code.includes(cond));
  for(const phase of phases) {
    assert.ok(!JSON.stringify(phase).includes(cond));
    if(phase.diff?.file==='NNERuntimeTest.cpp') {
      const code=phase.diff.rows.filter(r=>r[0]!=='-').map(r=>r[1]).join('\n');
      if(code.includes('CheckRuntime()')&&code.includes('void ANNERuntimeTest::BeginPlay()')) assert.ok(code.includes('if (CheckRuntime())'));
    }
  }
  const prefix=' cppPractice:pairs(';
  const line=page.split(/\r?\n/).find(v=>v.startsWith(prefix)).trimEnd();
  const [titles,notes]=JSON.parse('['+line.slice(prefix.length,-2)+']');
  assert.equal(titles.length,23);
  assert.equal(notes.join('\n\n'),scene.notes);
  const expected={"4":"6d1024f3f9face92ad789555d7340c5a1b09d2da449d9f917ebb7532c691113c","5":"710357ecaa54a231fb5d867b732539e9a65ac40040cd2bb1d81917200e597697","6":"e9eed9a4365bcf5876efe9fd95a3d5d14cbd1c9e525ae3dd3b5e2d4d9615b76f","7":"95adb3dcf4a912bb30f0067dc0bf23b6ba0d82eeb3078de987d46bb119157dc9","8":"c1c440ed7516054d4937ae5bfd63e3d02f0fc76b7387e1bd84fae17ed7612f7a","22":"21703678b50ccd102d7438e46502d8ac6bda8e696cdfbe0c0c9c8426330a0091"};
  for(const [i,digest] of Object.entries(expected)) assert.equal(createHash('sha256').update(notes[Number(i)]).digest('hex'),digest);
  assert.match(notes[22],/ModelData is not assigned/);
  assert.doesNotMatch(notes[22],/RunInference는 호출되지 않아야/);
  assert.ok(page.includes('LogTemp: Error: [NNE] ModelData is not assigned'));
});
test('superseded saved 22/23-phase narration follows revised guard while distinct edits remain', () => {
  const fn=name=>page.split('\n').find(line=>line.startsWith('function '+name+'('));
  const refresh=new Function(fn('expandCppPracticePhaseNotes')+'\n'+fn('refreshCppPracticeEntry')+'\nreturn refreshCppPracticeEntry;')();
  const old5="자, 그다음에 헤더에서 Tick 선언을 제거했었죠? \ncpp 파일에서도 자동으로 생성된 Tick 함수의 구현 전체를 지워 주세요.\n\n그리고 매 프레임마다 실행할 필요가 없기 때문에 생성자에 있는 PrimaryActorTick.bCanEverTick의 값을 false로 변경하겠습니다.\n\n그 다음엔 BeginPlay 에서. 기존 Super::BeginPlay(); 는 그대로 두고 그 아래에 \nRuntime을 정상적으로 가져왔고 ModelData도 유효한지 확인하기위한 코드를 넣어줄건데,\nif (CheckRuntime() && IsValid(ModelData.Get()))\n    {\n        RunInference();\n    }", old23="자, 이렇게 해서 코드를 작성했으니까 빌드해 볼게요. 에디터를 다시 실행하고 아까 배치해 둔 NNERuntimeTest Actor가 레벨에 있는지 확인해 주세요. 없다면 다시 배치한 다음 Play를 눌러 주세요.\n\n지금은 모델 에셋을 지정하지 않았기 때문에 CheckRuntime까지만 실행되고, RunInference는 호출되지 않아야 합니다. Output Log에 Runtime: NNERuntimeORTCpu와 [NNE] CPU Runtime Success가 출력되는지 확인해 보세요.\n\n추론 결과까지 확인하려면 아직 AI 모델이 필요하겠죠? 앞으로 Python에서 테스트용 ONNX 모델을 만들고 언리얼에 임포트한 후, 이 Actor의 ModelData에 연결해 실제로 실행해 볼게요.";
  const latest9="자 그다음에, 아까 중간 빌드를 위해 RunInference 함수를 임시로 구현해 두었죠? 이제 그 함수에서 임시로 작성했던 return false;를 지우고 실제 추론을 처리할 코드를 작성해 볼게요.\n\n먼저 우리가 사용할 AI 모델 에셋이 지정되어 있는지 확인해야합니다. \nModelData가 유효하지 않다면 모델을 만들 수 없으니까 false를 반환하도록 할거고.";
  const values=Array(23).fill(null);values[4]=old5;values[8]=latest9;values[10]='custom untouched';values[22]=old23;
  const migrated=refresh({phaseNotes:values,notes:'custom intro\n'+old5+'\n'+old23});
  assert.equal(migrated.phaseNotes[4],null);
  assert.equal(migrated.phaseNotes[8],null);
  assert.equal(migrated.phaseNotes[22],null);
  assert.equal(migrated.phaseNotes[10],'custom untouched');
  assert.match(migrated.notes,/custom intro/);
  assert.ok(!migrated.notes.includes('if (CheckRuntime() && IsValid(ModelData.Get()))'));
  assert.ok(migrated.notes.includes('ModelData is not assigned'));
  assert.deepEqual(refresh(migrated),migrated);
  const old22=[...values.slice(0,6),...values.slice(7)];
  assert.equal(refresh({phaseNotes:old22}).phaseNotes.length,23);
  assert.equal(values[4],old5);
});

test('single-statement formatting preserves code tokens, cumulative diffs and the original generic code phase count', () => {
  const courses=JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
  const original=[[{"name":"PhysicalAI.Build.cs","sha":"ea4971904be21ea60aa363c28733d40768725abf27e33922ac90216fb1fefe13"},{"name":"NNERuntimeTest.h","sha":"2ae3929ecd85643501a1d839f97a0395b090c90f3ecb624bd3e7f52fe98dc9df"},{"name":"NNERuntimeTest.cpp","sha":"7e133c09c921c010f1c12b37b11df86074cf0428e123f067c937a3a8a8f5d2db"}],[{"name":"NNERuntimeTest.h","sha":"cd139f460b1a2709a6cef963a452b39a1c77cb604b995abc28fc49ab3b956f20"},{"name":"NNERuntimeTest.cpp","sha":"0f6b171eaf401736ab32f39ed0d81ecd98cca583af1e65bb91090633abcba46a"}],[{"name":"PowerShell — Python 3.14 환경 설정 명령어","sha":"c1ffa3181ed166423f2b87610e90b997a7bd660e066f31ac45f94bd650eae592"}],[{"name":"CreateTestModel.py","sha":"e85f3850f6822cce2866cb73c9a1cebd30e11b7d8ccff979543d68b9586f9c03"}],[{"name":"NNERuntimeTest.h","sha":"2ae3929ecd85643501a1d839f97a0395b090c90f3ecb624bd3e7f52fe98dc9df"},{"name":"NNERuntimeTest.cpp","sha":"7e133c09c921c010f1c12b37b11df86074cf0428e123f067c937a3a8a8f5d2db"}],[{"name":"TrainTestModel.py","sha":"14e1a274c0f57c5ba6129c04b592dbc0da4b5c04df070bcba028a4ef4556ba3f"}]];
  for(let i=0;i<courses.length;i++) for(let j=0;j<courses[i].codeFiles.length;j++){
    const f=courses[i].codeFiles[j], expected=original[i][j];
    assert.equal(f.name,expected.name);
    assert.equal(createHash('sha256').update(f.text.replace(/\s/g,'')).digest('hex'),expected.sha);
    if(f.name.endsWith('.cpp')) assert.doesNotMatch(f.text,/(?:=|&&|\|\||,)\n\s+(?:UE::NNE|Runtime->|Model->|FMath::|OutputDescs|InputData\[|OutputData\[)|\n\s+!= UE::NNE::EResultStatus/);
  }
  const s=courses[0].slides[7], phases=s.phases;
  const snapshot=(p,skip)=>p.diff.rows.filter(r=>r[0]!==skip).map(r=>r[1]).join('\n');
  for(let i=5;i<22;i++){if(i===6)continue;assert.equal(snapshot(phases[i===7?5:i-1],'-'),snapshot(phases[i],'+'));}
  assert.equal(snapshot(phases[21],'-').trim(),courses[0].codeFiles.find(f=>f.name==='NNERuntimeTest.cpp').text.trim());
  const runtime='TWeakInterfacePtr<INNERuntimeCPU> Runtime = UE::NNE::GetRuntime<INNERuntimeCPU>(TEXT("NNERuntimeORTCpu"));';
  assert.ok(phases[7].code.includes(runtime));
  assert.ok(phases[7].diff.rows.some(([mark,line])=>mark==='+'&&line.trim()===runtime));
  const fn=name=>page.split('\n').find(line=>line.startsWith('function '+name+'('));
  const groups=new Function(fn('codeLines')+'\n'+fn('codePhases')+'\nreturn codePhases;')();
  for(const [step,index,count] of [["05",5,5],["06",19,6]]) {
    const slide=courses.find(c=>c.step===step).slides[index], ranges=groups(slide);
    assert.equal(ranges.length,count);
    const lines=(slide.code??[slide.left,slide.right].filter(Boolean).join('\n\n')).split('\n');
    for(const [a,b] of ranges)assert.ok(a>=0&&b>a&&b<=lines.length);
  }
  const python=courses[5].codeFiles.find(f=>f.name.endsWith('.py')).text;
  assert.match(python,/train_inputs = torch.tensor\(\[\n    \[-1.0, -1.0, -1.0\],/);
  assert.match(python,/torch.onnx.export\(model, test_input, str\(model_path\), input_names=/);
});
test('latest 8-9 author narration is verbatim, replacing the exact previous default', () => {
  const prefix=' cppPractice:pairs(';
  const line=page.split('\n').find(v=>v.startsWith(prefix)).trimEnd();
  const [,notes]=JSON.parse('['+line.slice(prefix.length,-2)+']');
  const latest="자 그다음에, 아까 중간 빌드를 위해 RunInference 함수를 임시로 구현해 두었죠? 이제 그 함수에서 임시로 작성했던 return false;를 지우고 실제 추론을 처리할 코드를 작성해 볼게요.\n\n먼저 우리가 사용할 AI 모델 에셋이 지정되어 있는지 확인해야합니다. \nModelData가 유효하지 않다면 모델을 만들 수 없으니까 오류 로그를 출력하고 false를 반환하도록 할게요.";
  assert.equal(notes[8],latest);
  const fn=name=>page.split('\n').find(line=>line.startsWith('function '+name+'('));
  const refresh=new Function(fn('expandCppPracticePhaseNotes')+'\n'+fn('refreshCppPracticeEntry')+'\nreturn refreshCppPracticeEntry;')();
  const values=Array(23).fill(null);values[8]="자 그다음에, 아까 중간 빌드를 위해 RunInference 함수를 임시로 구현해 두었죠? 이제 그 함수에서 임시로 작성했던 return false;를 지우고 실제 추론을 처리할 코드를 작성해 볼게요.\n\n먼저 우리가 사용할 AI 모델 에셋이 지정되어 있는지 확인해야합니다. \nModelData가 유효하지 않다면 모델을 만들 수 없으니까 오류 로그를 출력하고 false를 반환하도록 할게요.\n\n아까 BeginPlay에서는 모델 에셋을 따로 검사하지 않았죠? RunInference는 BlueprintCallable로 선언해 두었기 때문에 BeginPlay를 거치지 않고 블루프린트에서도 직접 호출할 수 있어요. 그래서 어떤 곳에서 이 함수를 호출하더라도 모델 에셋이 지정되어 있는지 여기서 확인하도록 하는 겁니다.";
  assert.equal(refresh({phaseNotes:values}).phaseNotes[8],null);
  values[8]=latest;assert.equal(refresh({phaseNotes:values}).phaseNotes[8],latest);
});

test('latest 8-10 through 8-12 narration and instructor-only reference anchor are exact', () => {
  const data=JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
  const prefix=' cppPractice:pairs(';
  const line=page.split('\n').find(v=>v.startsWith(prefix)).trimEnd();
  const [,notes]=JSON.parse('['+line.slice(prefix.length,-2)+']');
  for(const [i,digest] of Object.entries({"9":"456c2c7ad6f38eb0fd2b4fa310226947dfa1a9ec3bba5cd4e5272ad964b42c28","10":"a12908d0fcc97349309414f34074667bb8c257a18df8105a57c0c2b3c916f3ae","11":"646afc0ce90ce953608d74cb49372f8b6ace2b2e78c7744623360e17976e1724"}))assert.equal(createHash('sha256').update(notes[Number(i)]).digest('hex'),digest);
  assert.equal(data[0].slides[7].notes,notes.join('\n\n'));
  const fn=name=>page.split('\n').find(l=>l.startsWith('function '+name+'('));
  const refs=new Function('sourceSceneIndex',fn('defaultNoteReferences')+'\nreturn defaultNoteReferences;')((step,i)=>[0,2,11,12,13,14,15,16,8,9,10,6][i])('01',7);
  assert.equal(refs[0].phase,11);
  assert.equal(notes[11].slice(refs[0].start,refs[0].start+refs[0].quote.length),refs[0].quote);
  const validate=new Function(fn('validNoteReferenceImage')+'\n'+fn('checkedNoteReferences')+'\nreturn checkedNoteReferences;')();
  assert.deepEqual(validate(refs,23),refs);
  assert.throws(()=>validate([{...refs[0],image:'javascript:alert(1)'}],23));
  assert.throws(()=>validate([{...refs[0],image:'data:image/svg+xml;base64,PHN2Zz4='}],23));
  assert.throws(()=>validate([refs[0],refs[0]],23));
  const render=new Function('esc',fn('noteReferenceMarkup')+'\nreturn noteReferenceMarkup;')(v=>String(v).replace(/</g,'&lt;'));
  assert.match(render(notes[11],refs),/data-note-reference="nne-model-instances"/);
  assert.match(render('변경한 문장',refs),/문장 위치 변경됨/);
  assert.ok(page.includes('legacyNneApiPhaseNotes,noteReferences,...slide'));
});

test('clipboard extraction accepts raster image files without intercepting ordinary text',()=>{
  const line=page.split('\n').find(v=>v.trimStart().startsWith('function clipboardImageFile('));
  assert.ok(line);
  const extract=new Function(line+'\nreturn clipboardImageFile;')();
  const png={type:'image/png',name:'clipboard.png'};
  const svg={type:'image/svg+xml'};
  assert.deepEqual(extract(null),{file:null,hasImage:false});
  assert.deepEqual(extract({items:[{kind:'string',type:'text/plain'}],files:[]}),{file:null,hasImage:false});
  assert.deepEqual(extract({items:[{kind:'file',type:'image/png',getAsFile:()=>png}],files:[]}),{file:png,hasImage:true});
  assert.deepEqual(extract({items:[],files:[png]}),{file:png,hasImage:true});
  assert.deepEqual(extract({items:[{kind:'file',type:'image/svg+xml',getAsFile:()=>svg}],files:[]}),{file:null,hasImage:true});
  assert.ok(page.includes('data-ref-action="clipboard"'));
  assert.ok(page.includes("draft.addEventListener('paste'"));
});
