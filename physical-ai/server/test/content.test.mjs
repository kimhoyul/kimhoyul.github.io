import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const page = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
const onnxIntro = "자, 여기서 이 ORT는 ONNX Runtime을 의미해요.\n\nONNX는 Open Neural Network Exchange의 약자로, AI 모델의 연산 구조와 학습된 값 등을 서로 다른 환경에서도 사용할 수 있도록 표현하는 공개 표준 형식이에요. 그러니까 ONNX Runtime은 ONNX 형식으로 저장된 모델을 읽어서 실행해 주는 시스템이라고 이해하면 됩니다.\n\n그런데 AI 모델을 저장하는 형식이 ONNX만 있는 건 아니에요. 우리가 앞으로 사용할 PyTorch에서는 보통 .pt나 .pth라는 확장자를 사용해서 모델의 가중치나 학습 상태를 저장할 수 있어요. 예를 들어 가중치만 저장했다면 다시 모델 구조를 코드로 만든 다음 그 가중치를 불러와야겠죠?\n\nTensorFlow에는 SavedModel이라는 형식도 있어요. 모델의 연산과 학습된 값을 폴더 형태로 저장하고 TensorFlow 환경에서 실행하거나 배포할 때 사용할 수 있어요.\n\nTensorFlow Lite, 지금은 LiteRT라고 부르는 실행 환경에서는 .tflite 형식을 사용해요. 스마트폰이나 소형 장치처럼 기기 자체에서 모델을 효율적으로 실행하려는 목적에 많이 쓰이는 형식이에요.\n\n이렇게 저장 형식마다 주로 사용하는 실행 환경과 목적이 조금씩 다른데요. ONNX는 특정 학습 프레임워크에 종속되지 않고 지원되는 다른 실행 환경으로 모델을 전달하는 데 초점을 둔 형식이에요. 물론 파일 이름의 확장자만 바꾸는 게 아니라 모델을 변환해야 하고, 실행 환경에서도 그 모델의 연산을 지원해야 합니다.\n\n우리도 Python에서 PyTorch로 학습한 모델을 ONNX 형식으로 내보낸 다음 언리얼에서 NNE와 NNERuntimeORT를 이용해 실행할 거예요. 그래서 지금 이 플러그인을 사용할 겁니다.";
const onnxPhase = {"title":"ORT와 AI 모델 형식","place":"ONNX Runtime · 모델 저장 형식 비교","code":"","visual":"onnxintro"};

const lessonData=()=>JSON.parse(/const COURSES = (.*);/.exec(page)[1]);
const lessonFn=name=>page.split('\n').find(line=>line.startsWith('function '+name+'('));
const lessonIds=()=>page.split('\n').filter(l=>l.startsWith('const STEP01_SOURCE_IDS')||l.startsWith('const STEP02_SOURCE_IDS')||l.startsWith('const STEP03_SOURCE_IDS')||l.startsWith('const STEP04_SOURCE_IDS')||l.startsWith('const STEP05_SOURCE_IDS')||l.startsWith('const sourceSceneIndex')).join('\n');
const narration=name=>{const prefix=' '+name+':pairs(';const line=page.split(/\r?\n/).find(l=>l.startsWith(prefix)).trimEnd();return JSON.parse('['+line.slice(prefix.length,-2)+']')};
const editHarness=(disk)=>{
  const funcs=['validNoteReferenceImage','checkedNoteReferences','expandProjectSetupPhaseNotes','refreshProjectSetupPhaseNotes','expandCppPracticePhaseNotes','refreshCppPracticeEntry','retiredLayoutIds','splitPracticeSource','splitReferencePhase','refreshStep02NarrationEntry','refreshStep03NarrationEntry','expandStep04LinearNotes','refreshStep04NarrationEntry','refreshStep05NarrationEntry','refreshStep06GradientEntry','splitStep07NormalizeNote','refreshStep07NormalizeEntry','refreshStep07ChwEntry','refreshStep07SetupEntry','refreshStep07PracticeNarrationEntry','refreshStep07CheckpointEntry','refreshStep07SecondRunEntry','refreshStep07PreContiguousEntry','refreshStep07FinalCheckpointEntry','splitLegacyPractice','upgradeSplitBackup','migrateM01Intro','migrateM01Page2','migrateM01Page3','migrateM01Page4','readEdits','persistEdits','checkedHiddenVisuals','checkedVisualTextOverrides','backupNoteRow','buildNotesBackupData','backupRowFromValue'];
  return new Function('COURSES','disk','const isStudent=false,sessionEdits=new Map(),storageFor=step=>"step"+step,storeKey="step01";const localStorage={setItem:(key,v)=>{disk[key]=JSON.parse(v)}};const window={};const storedEditObject=key=>JSON.parse(JSON.stringify(disk[key]||{}));\n'+lessonIds()+'\nconst STEP04_ORIGINAL_SLIDES=COURSES[3].slides;\n'+page.split('\n').find(l=>l.startsWith('const M01_LESSON = '))+'\n'+page.split('\n').find(l=>l.startsWith('const STEP04_NEW_SLIDES='))+'\n'+lessonFn('configureStep04')+'\nconfigureStep04(COURSES[3]);\n'+page.split('\n').find(l=>l.startsWith('const STEP05_LESSON_UPDATES='))+'\n'+lessonFn('configureStep05')+'\nconfigureStep05(COURSES[4]);\n'+funcs.map(lessonFn).join('\n')+'\nreturn {readEdits,persistEdits,splitLegacyPractice,upgradeSplitBackup,buildNotesBackupData,backupRowFromValue};')(lessonData(),disk);
};

test('original six courses and embedded images retain their snapshot; STEP 07 and 08 add 13 and 8 active scenes', () => {
  const courses = /const COURSES = (.*);/.exec(page)[1], images = /const IMAGES = (.*);/.exec(page)[1];
  const hash = text => createHash('sha256').update(text).digest('hex');
  const raw = JSON.parse(courses).slice(0,6); raw[3].slides[2].notes = "우리가 원하는 모델은 숫자 3개를 받아서 숫자 3개를 반환하는 모델이죠? PyTorch에는 이런 계층을 만들 수 있는 nn.Linear라는 클래스가 있습니다. nn.Linear(3, 3)이라고 작성하면 첫 번째 인자는 입력 개수, 두 번째 인자는 출력 개수를 나타냅니다.\n\n그런데 nn.Linear는 앞에서 본 것처럼 한 입력이 한 출력에만 연결되는 계층은 아니에요. 화면처럼 세 입력이 세 출력에 모두 연결되는 완전연결 계층입니다. 연결 하나마다 가중치가 있기 때문에 총 3 × 3, 즉 9개의 Weight가 필요하겠죠?\n\n이번에는 출력 쪽을 보세요. 하나의 출력은 세 입력값에 각각 가중치를 곱하고 그 결과들을 모두 더한 뒤 자신의 Bias를 더합니다. 그러니까 출력마다 편향 하나씩, 총 3개가 필요해요. 가중치 9개와 편향 3개를 합하면 총 12개의 파라미터가 되는 겁니다.\n\n이제 선택한 출력의 수식을 확인해 보세요. 각 출력은 자신에게 연결된 세 가중치와 편향을 사용해서 계산됩니다. 그렇다면 이 완전연결 계층에서 앞에서 정한 y = 2x + 1을 구현하려면 어떤 가중치와 편향을 지정해야 할까요? 다음 장면에서 직접 설정해 보겠습니다.";
  assert.equal(hash(JSON.stringify(raw)), '74fa94cce9b7e27eee1929f2c14a2fb986b7f336ac54421c4b189cbe12056e88');
  assert.equal(hash(images), '5cd53f7a8a1fe05bbd63224ce62c403ff72814f80742d569bdfcc5606320432c');
  const data = JSON.parse(courses);
  assert.equal(data.length, 9);
  const active = new Function(lessonIds()+'\nreturn STEP04_SOURCE_IDS;')();
  assert.deepEqual(active,[0,12,13,14,15,16,5,6,7,8,9,10,11]);
  assert.equal(data.reduce((sum, row) => sum + row.slides.length, 0)-data[3].slides.length+active.length-1, 115);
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
  const check = new Function(fn('openStudent') + '\n' + fn('start') + '\n' + fn('end') + '\n' + "\nlet studentScreenMode='auto',teacherInkScene='',view='home',startedAt=0,studentWindow=null,popupAck=0,popupStudentProtocol=0,popupWarned=false,connected=false;\nconst STUDENT_PROTOCOL=8,STUDENT_VERSION='0.15.22',location={href:'http://localhost:8787/'};\nlet opens=0,focus=0,closed=0,sent=0,upgraded=0,blocked=false,messages=[];\nconst window={open(url,name,features){opens++;if(blocked)return null;if(!url.endsWith('?v=0.15.22#student')||!features.includes('popup=yes'))throw Error('popup URL or features');return {closed:false,focus(){focus++},close(){this.closed=true;closed++}}}};\nfunction renderTeacher(){} function renderHome(){} function tick(){} function updateStatus(){} function notify(m){messages.push(m)} function send(){sent++} function updatePopupStudent(){upgraded++}\nstart();if(opens!==1||view!=='teacher')throw Error('start');\nopenStudent();if(opens!==1||focus!==1||sent!==1)throw Error('reuse');\nconnected=true;openStudent();if(upgraded!==1)throw Error('upgrade');\nend();if(closed!==1||studentWindow!==null||view!=='home')throw Error('end');\nblocked=true;start();if(opens!==2||studentWindow!==null||!messages[0].includes('팝업이 차단'))throw Error('blocked');\nreturn true;" );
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


test('STEP 01 page 7 keeps the six-phase migration and the retired practice row is archived',()=>{
  const migrate=new Function(lessonFn('expandProjectSetupPhaseNotes')+'\nreturn expandProjectSetupPhaseNotes;')();
  const legacy=['open','enable','restart',null,'dependencies','build'];
  const current=['open',null,'enable','restart',null,'dependencies','build'];
  assert.deepEqual(migrate(legacy),current);
  assert.deepEqual(migrate(legacy,'custom ONNX'),['open','custom ONNX','enable','restart',null,'dependencies','build']);
  assert.deepEqual(migrate(current),current);
  const oldRow={title:'custom title',notes:'custom whole notes',phaseNotes:legacy};
  const retired={phaseNotes:['other page']};
  const rows=editHarness({step01:{15:oldRow,16:retired}}).readEdits('step01');
  assert.deepEqual(rows[6],{...oldRow,phaseNotes:current});
  assert.deepEqual(rows.retiredLayout16,retired);
  assert.equal(rows[7],undefined);
  assert.equal(oldRow.phaseNotes.length,6);
  assert.match(page,/if\(f\.visual==='onnxintro'\)/);
});

test('student slide headers omit generic demo labels and numeric phase counters but retain phase tracks and specific practice titles', () => {
  const source = page.split(/\r?\n/).find(line => line.startsWith('const head='));
  assert.ok(source);
  const render = new Function('esc', source + '\nreturn head;')(value => value);
  for (const total of [1,2,4,7,9,16,18,22]) {
    for (let phase=0; phase<total; phase++) {
      const html = render(phase,total,'');
      assert.doesNotMatch(html, /<strong>|시연/);
      assert.doesNotMatch(html, /<span>\d+\s*\/\s*\d+\s*단계<\/span>/);
      assert.match(html, /class="demo-track"/);
      const markers=[...html.matchAll(/<i class="([^"]*)">/g)].map(m=>m[1]);
      assert.deepEqual(markers,Array.from({length:total},(_,i)=>i<phase?'done':i===phase?'on':''));
    }
  }
  assert.match(render(0,7,'프로젝트 설정'), /<strong>프로젝트 설정<\/strong>/);
  assert.match(render(0,7,'C\+\+ 코드 작성'), /<strong>C\+\+ 코드 작성<\/strong>/);
  assert.match(lessonFn('renderDemo'), /return wrap\(p,total,'',html\)/);
  assert.doesNotMatch(lessonFn('renderDemo'), /시연 ·/);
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

test('STEP 02 ends at CPU Runtime validation with a buildable intermediate checkpoint',()=>{
  const data=lessonData(),course=data[1],p=course.slides[2].phases;
  assert.equal(p.length,9);
  assert.equal(p[6].visual,'runtimelistcheck');
  assert.equal(p[8].visual,'runtimecheck');
  const snapshot=(f,skip)=>f.diff.rows.filter(r=>r[0]!==skip).map(r=>r[1]).join('\n');
  assert.equal(snapshot(p[1],'-'),snapshot(p[2],'+'));
  assert.equal(snapshot(p[3],'-'),snapshot(p[4],'+'));
  assert.equal(snapshot(p[4],'-'),snapshot(p[5],'+'));
  assert.equal(snapshot(p[5],'-'),snapshot(p[7],'+'));
  const intermediate=snapshot(p[5],'-');
  assert.match(intermediate,/GetAllRuntimeNames<INNERuntimeCPU>\(\)/);
  assert.match(intermediate,/return false; \/\/ 중간 빌드용 임시 반환/);
  assert.doesNotMatch(intermediate,/RunInference|ModelData/);
  const final=course.codeFiles.find(f=>f.name==='NNERuntimeTest.cpp').text;
  assert.equal(snapshot(p[7],'-'),final);
  assert.doesNotMatch(final,/중간 빌드용|RunInference|ModelData/);
  assert.match(final,/Super::BeginPlay\(\);\s*CheckRuntime\(\);/);
  assert.match(final,/GetRuntime<INNERuntimeCPU>\(TEXT\("NNERuntimeORTCpu"\)\)/);
  assert.equal(snapshot(p[2],'-'),course.codeFiles.find(f=>f.name==='NNERuntimeTest.h').text);
  assert.deepEqual(data[0].codeFiles.map(f=>f.name),['PhysicalAI.Build.cs']);
  assert.ok(!data[0].slides.some(s=>s.phases?.some(f=>f.diff?.file?.includes('NNERuntimeTest'))));
  assert.equal(data[0].slides.at(-1).rows.length,4);
  assert.doesNotMatch(data[0].slides.at(-1).notes,/CPU Runtime Success|ModelData is not assigned/);
  const [titles,notes]=narration('runtimePractice');
  assert.deepEqual(titles,p.map(f=>f.title));
  assert.equal(notes.join('\n\n'),course.slides[2].notes);
  assert.doesNotMatch(notes[5],/RunInference/);
});

test('only the two STEP 02 build checkpoints send code-free visuals; all STEP 05 coding phases are blacked out',()=>{
  const payload=page.slice(page.indexOf('function studentPayload(){'),page.indexOf('function currentStudentPacket(){'));
  const make=new Function('COURSES','step','idx','phase','visibility','overrides',lessonIds()+'\nconst DATA=COURSES.find(c=>c.step===step),slideCount=DATA.slides.length,state={demo:{key:step==="02"?"02-11":"05-18",mode:"demo",phase}},edits={[idx]:{phaseStudentVisible:visibility,visualTextOverrides:overrides}};const getSlide=i=>({...DATA.slides[i],...edits[i],step:DATA.step,count:slideCount});\n'+page.split('\n').find(l=>l.startsWith('const key='))+'\n'+['getD','checkedVisualTextOverrides','visualHash','visualScope','isCodePracticePage','isRuntimeListCheckpoint','isCodePracticeBlackout','studentScreenPhase','shouldHideStudentScreen'].map(name=>page.split('\n').find(l=>l.trimStart().startsWith('function '+name+'('))).join('\n')+'\n'+page.split('\n').find(l=>l.startsWith('let visualTextOverridesFor='))+'\n(()=>{'+page.split('\n').find(l=>l.trimStart().startsWith('function scopedVisualTextOverridesFor('))+'\n'+page.split('\n').find(l=>l.trim()==='visualTextOverridesFor=scopedVisualTextOverridesFor;')+'\n})();\n'+payload+'\nreturn studentPayload();');
  for(const [step,index,count] of [['02',2,9],['05',4,18]])for(let phase=0;phase<count;phase++){
    const packet=make(lessonData(),step,index,phase,undefined),visible=step==='02'&&[6,8].includes(phase);
    assert.equal(packet.blackout,!visible);
    assert.doesNotMatch(JSON.stringify(packet),/GetAllRuntimeNames|GetRuntime<|phaseNotes|noteReferences|\bnotes\b|\bdiff\b/);
    if(visible){assert.equal(packet.state.demo.phase,phase);assert.equal(packet.slide.phases[phase].visual,phase===6?'runtimelistcheck':'runtimecheck');assert.equal(packet.slide.phases.filter(Boolean).length,1);}
  }
  const hash=value=>{let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0')};
  const editFor=(phase,text)=>({id:'t1-'+hash('02-11:phase:'+phase)+'-12345678-0',text});
  const edits=[editFor(6,'checkpoint six'),editFor(8,'checkpoint eight'),editFor(5,'private coding phase')];
  for(const phase of [6,8]){
    const packet=make(lessonData(),'02',2,phase,undefined,edits);
    assert.equal(packet.blackout,false);
    assert.deepEqual(packet.slide.visualTextOverrides,[editFor(phase,phase===6?'checkpoint six':'checkpoint eight')]);
    assert.doesNotMatch(JSON.stringify(packet),/private coding phase|phaseNotes|noteReferences|GetAllRuntimeNames|GetRuntime<|\bnotes\b|\bdiff\b/);
  }
  for(const [step,index,phase] of [['02',2,5],['05',4,7]]){
    const packet=make(lessonData(),step,index,phase,undefined,edits);
    assert.equal(packet.blackout,true);
    assert.doesNotMatch(JSON.stringify(packet),/visualTextOverrides|private coding phase|checkpoint six|checkpoint eight/);
  }
});

test('STEP 05 extends the exact STEP 02 files and retains the completed inference implementation',()=>{
  const data=lessonData(),runtime=data[1],inference=data[4],p=inference.slides[5].phases;
  const file=(c,name)=>c.codeFiles.find(f=>f.name===name).text;
  const snap=(f,skip)=>f.diff.rows.filter(r=>r[0]!==skip).map(r=>r[1]).join('\n');
  assert.equal(p.length,18);
  assert.equal(snap(p[0],'+'),file(runtime,'NNERuntimeTest.h'));
  assert.equal(snap(p[2],'+'),file(runtime,'NNERuntimeTest.cpp'));
  assert.equal(snap(p[0],'-'),snap(p[1],'+'));
  assert.equal(snap(p[1],'-'),file(inference,'NNERuntimeTest.h'));
  for(let i=3;i<p.length;i++)assert.equal(snap(p[i-1],'-'),snap(p[i],'+'));
  const final=file(inference,'NNERuntimeTest.cpp');
  assert.equal(snap(p.at(-1),'-'),final);
  assert.match(final,/Super::BeginPlay\(\);\s*if \(CheckRuntime\(\)\)\s*\{\s*RunInference\(\);/);
  assert.equal((final.match(/IsValid\(ModelData\.Get\(\)\)/g)||[]).length,1);
  assert.match(final,/bool ANNERuntimeTest::RunInference\(\)\s*\{[\s\S]*?if \(!IsValid\(ModelData\.Get\(\)\)\)[\s\S]*?ModelData is not assigned[\s\S]*?return false;/);
  assert.doesNotMatch(final,/중간 빌드용|if \(CheckRuntime\(\) && IsValid/);
  const [titles,notes]=narration('inferencePractice');
  assert.deepEqual(titles,p.map(f=>f.title));
  assert.equal(notes.join('\n\n'),inference.slides[5].notes);
  assert.doesNotMatch(notes[4],/중간 빌드/);
  assert.match(notes[17],/STEP 04에서 만든 테스트 모델/);
  assert.match(inference.slides[6].notes,/TestModel/);
  assert.match(inference.slides[6].notes,/Inference Test PASS/);
});

test('v0.14.x practice notes and image references migrate to stable STEP 02/05 locations without deleting the original',()=>{
  const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0mvifAQaYGJAAbg4AWBsBypcTCsAAAAAASUVORK5CYII=';
  const ref={id:'nne-model-instances',phase:11,start:400,quote:'로봇',title:'robot',image};
  const legacy={notes:'legacy whole',phaseNotes:Array.from({length:23},(_,i)=>'custom '+i),noteReferences:[ref]};
  const disk={step01:{16:legacy},step02:{5:{notes:'old actor'}},step05:{6:{notes:'old model'}}};
  const h=editHarness(disk),r=h.readEdits('step02'),m=h.readEdits('step05');
  assert.deepEqual(r[2].phaseNotes,['custom 0',null,null,null,null,null,'custom 6','custom 7',null]);
  assert.equal(m[4].phaseNotes[7],'custom 11');
  assert.deepEqual(m[4].noteReferences,[{...ref,phase:7}]);
  assert.equal(r.retiredLayout5.notes,'old actor');
  assert.equal(m.retiredLayout6.notes,'old model');
  const exported=h.buildNotesBackupData();
  assert.deepEqual(exported.courses['01'][16],legacy);
  assert.deepEqual(exported.courses['05'][17].noteReferences,[{...ref,phase:7}]);
  assert.equal(exported.courses['02'][5].notes,'old actor');
  assert.equal(exported.courses['05'][6].notes,'old model');
  const upgraded=h.upgradeSplitBackup({version:2,courses:{'01':{16:legacy}}});
  assert.deepEqual(upgraded.courses['05'][17].noteReferences,[{...ref,phase:7}]);
  const existing={phaseNotes:Array(18).fill('new edit'),noteReferences:[]};
  const mixed=h.upgradeSplitBackup({version:2,courses:{'01':{16:legacy},'05':{17:existing}}});
  assert.deepEqual(mixed.courses['05'][17],existing);
  assert.deepEqual(editHarness({...disk,step05:{...disk.step05,17:existing}}).readEdits('step05')[4],existing);
  const old22=Array.from({length:22},(_,i)=>'custom '+i);
  const expand=new Function(lessonFn('expandCppPracticePhaseNotes')+'\nreturn expandCppPracticePhaseNotes;')();
  assert.deepEqual(expand(old22),[...old22.slice(0,6),null,...old22.slice(6)]);
  assert.deepEqual(expand(expand(old22)),expand(old22));
  assert.equal(h.splitLegacyPractice({phaseNotes:old22},'05').phaseNotes[7],'custom 10');
  delete m[4];assert.ok(h.persistEdits('step05',m));
  assert.deepEqual(disk.step05[17],{});
  assert.equal(disk.step05[6].notes,'old model');
  assert.deepEqual(editHarness(disk).readEdits('step05')[4],{});
  assert.deepEqual(disk.step01[16],legacy);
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


test('single-statement code formatting and unchanged final files are pinned to the approved split curriculum',()=>{
  const data=lessonData(),expected=[[{"name":"PhysicalAI.Build.cs","sha":"ea4971904be21ea60aa363c28733d40768725abf27e33922ac90216fb1fefe13"}],[{"name":"NNERuntimeTest.h","sha":"cd139f460b1a2709a6cef963a452b39a1c77cb604b995abc28fc49ab3b956f20"},{"name":"NNERuntimeTest.cpp","sha":"c4586abd8d97f0f47a3e1e54213ac72e50891aee271ca638cc1454261c0b5138"}],[{"name":"PowerShell — Python 3.14 환경 설정 명령어","sha":"ad5ecc1301914f071f4dc14957f1f3c9abfbae068e74f555f403db3b54779790"}],[{"name":"CreateTestModel.py","sha":"e85f3850f6822cce2866cb73c9a1cebd30e11b7d8ccff979543d68b9586f9c03"}],[{"name":"NNERuntimeTest.h","sha":"2ae3929ecd85643501a1d839f97a0395b090c90f3ecb624bd3e7f52fe98dc9df"},{"name":"NNERuntimeTest.cpp","sha":"7e133c09c921c010f1c12b37b11df86074cf0428e123f067c937a3a8a8f5d2db"}],[{"name":"TrainTestModel.py","sha":"14e1a274c0f57c5ba6129c04b592dbc0da4b5c04df070bcba028a4ef4556ba3f"}]];
  for(let i=0;i<expected.length;i++){
    assert.equal(data[i].codeFiles.length,expected[i].length);
    for(let j=0;j<data[i].codeFiles.length;j++){
      const f=data[i].codeFiles[j];assert.equal(f.name,expected[i][j].name);
      assert.equal(createHash('sha256').update(f.text.replace(/\s/g,'')).digest('hex'),expected[i][j].sha);
      if(f.name.endsWith('.cpp'))assert.doesNotMatch(f.text,/(?:=|&&|\|\||,)\n\s+(?:UE::NNE|Runtime->|Model->|FMath::|OutputDescs|InputData\[|OutputData\[)|\n\s+!= UE::NNE::EResultStatus/);
    }
  }
  const runtime='TWeakInterfacePtr<INNERuntimeCPU> Runtime = UE::NNE::GetRuntime<INNERuntimeCPU>(TEXT("NNERuntimeORTCpu"));';
  assert.ok(data[1].slides[2].phases[7].diff.rows.some(([mark,line])=>mark==='+'&&line.trim()===runtime));
  assert.ok(data[4].slides[5].phases[5].code.includes(runtime));
  const groups=new Function(lessonFn('codeLines')+'\n'+lessonFn('codePhases')+'\nreturn codePhases;')();
  assert.equal(groups(data[5].slides[19]).length,6);
  const python=data[5].codeFiles.find(f=>f.name.endsWith('.py')).text;
  assert.match(python,/train_inputs = torch.tensor\(\[\n    \[-1.0, -1.0, -1.0\],/);
  assert.match(python,/torch.onnx.export\(model, test_input, str\(model_path\), input_names=/);
});
test('author narration and original robot example reference remain linked at STEP 05 phase 5-8',()=>{
  const [,runtimeNotes]=narration('runtimePractice'),[,notes]=narration('inferencePractice');
  for(const [i,digest] of Object.entries({"0":"a744b2e173ad323addd126e57577747336343f7006645a52ee6dac96963303f3","6":"928cbb364e572ac5562618d02e9b19f1fac59cc2a3c6ffa578e000043e89ce5d","7":"2b2b2ac606811770a01fb7d68bf91846e2219d4a0ceff8c47c7c1a27f2fbbde9"}))assert.equal(createHash('sha256').update(runtimeNotes[Number(i)]).digest('hex'),digest);
  for(const [i,digest] of Object.entries({"5":"1076b862b5d37d57511b8159d6cf427b13f672083510eae9d828835304135ccf","6":"a12908d0fcc97349309414f34074667bb8c257a18df8105a57c0c2b3c916f3ae","7":"646afc0ce90ce953608d74cb49372f8b6ace2b2e78c7744623360e17976e1724","11":"eab3d1bb98d0de51f8f10c69d4a4a1cd49d341d4e08a19d0042feb761e5ee30c","12":"757d209d34c38ffc0fdc6f394e5478a1e36ed7a11ab2178bdebac35f76b7551f","13":"f7f3ab9d67eb506c917709794b5ec962995e58a630604a020ba4da9903f080a6","14":"63c8799e67f429358d39ef7e2053664765bd0c14fddb8245942af0a5b0b903cc","15":"4b44d41feffd63971f86887f8d4f2315dae8932255d52594edddea43847f84ab","16":"89a58531ded0fc1622d30599d6e4a943cad0c7a1a5bdce1be31789448048fe96"}))assert.equal(createHash('sha256').update(notes[Number(i)]).digest('hex'),digest);
  assert.equal(createHash('sha256').update(notes[6]).digest('hex'),'a12908d0fcc97349309414f34074667bb8c257a18df8105a57c0c2b3c916f3ae');
  assert.equal(createHash('sha256').update(notes[7]).digest('hex'),'646afc0ce90ce953608d74cb49372f8b6ace2b2e78c7744623360e17976e1724');
  const refs=new Function(lessonIds()+'\n'+lessonFn('defaultNoteReferences')+'\nreturn defaultNoteReferences;')();
  assert.deepEqual(refs('01',7),[]);
  const moved=refs('05',4);
  assert.equal(moved[0].phase,7);
  assert.equal(notes[7].slice(moved[0].start,moved[0].start+moved[0].quote.length),moved[0].quote);
  const validate=new Function(lessonFn('validNoteReferenceImage')+'\n'+lessonFn('checkedNoteReferences')+'\nreturn checkedNoteReferences;')();
  assert.deepEqual(validate(moved,18),moved);
  assert.throws(()=>validate([{...moved[0],image:'javascript:alert(1)'}],18));
  assert.throws(()=>validate([{...moved[0],image:'data:image/svg+xml;base64,PHN2Zz4='}],18));
  assert.throws(()=>validate([moved[0],moved[0]],18));
  const render=new Function('esc',lessonFn('noteReferenceMarkup')+'\nreturn noteReferenceMarkup;')(v=>String(v).replace(/</g,'&lt;'));
  assert.match(render(notes[7],moved),/data-note-reference="nne-model-instances"/);
  assert.match(render('변경한 문장',moved),/문장 위치 변경됨/);
  assert.ok(page.includes('legacyNneApiPhaseNotes,noteReferences,pythonPhases,phaseStudentVisible,visualTextOverrides,...slide'));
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

test('STEP 02 narration connects purpose, interface selection and runtime-only practice without changing saved custom notes',()=>{
  const course=lessonData()[1];
  assert.equal(course.slides[1].title,'NNE Runtime 인터페이스의 종류');
  const sceneLine=key=>page.split(/\r?\n/).find(l=>l.startsWith(" '"+key+"':")).trimEnd();
  const sceneNotes=key=>JSON.parse(sceneLine(key).slice(sceneLine(key).indexOf(':')+1,-1));
  const p1=sceneNotes('02-01'),p2=sceneNotes('02-03'),[,practice]=narration('runtimePractice');
  assert.equal(p1.length,2);assert.equal(p2.length,4);assert.equal(practice.length,9);
  assert.equal(course.slides[0].notes,p1.join('\n\n'));assert.equal(course.slides[1].notes,p2.join('\n\n'));assert.equal(course.slides[2].notes,practice.join('\n\n'));
  assert.match(p1[1],/실제로 가져올 수 있는지/);assert.match(p2[3],/INNERuntimeRDG/);assert.match(p2[3],/INNERuntimeCPU/);assert.doesNotMatch(p2[3],/어떤 것들이 있는지|목록을/);assert.match(practice[0],/Runtime을 정상적으로 가져올 수 있는지/);assert.doesNotMatch(practice[0],/실제로 AI 모델을 실행할 코드/);assert.match(practice[5],/INNERuntimeCPU 인터페이스를 구현한 Runtime들의 이름/);assert.doesNotMatch(practice[5],/인터페이스들의 이름|다음 단계에서 실제 검증/);assert.match(practice[5],/로그에서 이름을 확인한 다음/);assert.match(practice[7],/TWeakInterfacePtr/);assert.match(practice[8],/Python 개발 환경부터/);
  const old=[["앞에서 NNE 플러그인을 활성화하고 Build.cs에도 모듈을 추가했었죠? 이제 공통 API를 통해 사용할 수 있는 Runtime이 실제로 등록되어 있는지 확인하겠습니다.","모델을 만들기 전에 CPU 실행 환경부터 확인하면 이후 모델 형식 문제와 Runtime 문제를 구분하기 쉬워집니다. 이번에는 ORT CPU를 사용할 거예요."],["INNERuntime은 런타임에 대한 공통 인터페이스입니다.","INNERuntimeCPU는 CPU 기반 추론에 사용하는 인터페이스예요. 학원 PC 환경을 고려해 이번 실습은 CPU에 집중하겠습니다.","INNERuntimeGPU는 GPU 기반 실행을 위한 인터페이스입니다. 모든 Runtime이 모든 인터페이스를 구현하는 것은 아니에요.","INNERuntimeRDG는 렌더링 그래프와 연결된 실행 방식입니다. GPU나 RDG는 이번 기본 실습에서는 다루지 않습니다."],["자, 이제 언리얼 프로젝트에서 실제로 AI 모델을 실행할 코드를 작성해 보도록 할건데. \n우리가 작성한 기능을 바로 레벨에 배치해서 실행해 볼 수 있으면 좋겠죠?\n\n그래서 C++ 클래스를 새로 생성해 주겠습니다. 부모 클래스로 Actor를 선택하고 이름은 NNERuntimeTest로 지정해 주세요. \n생성이 완료되면 Visual Studio에서 NNERuntimeTest.h와 NNERuntimeTest.cpp를 확인할 수 있을 거예요."]],custom='직접 작성한 별도 대본',ref={id:'own-ref',phase:1,quote:custom,start:0,title:'보존',image:''};
  const disk={step02:{0:{notes:"자, 앞에서 플러그인을 활성화하고 Build.cs에도 NNE를 추가했었죠? 이제 실제로 NNE를 사용할 준비가 되었는지 확인해 볼 거예요.\nAI 모델이 제대로 실행되지 않을 때는 모델의 형식이 문제인지 실행 환경이 문제인지 구분할 필요가 있습니다. 그래서 모델을 만들기 전에 CPU Runtime이 정상적으로 등록되었는지 검사하겠습니다.",phaseNotes:[old[0][0],custom],noteReferences:[ref]},2:{phaseNotes:old[1]},10:{phaseNotes:[old[2][0],custom,null,null,null,null,null,null,null]}}};
  const rows=editHarness(disk).readEdits('step02');
  assert.equal(rows[0].notes,course.slides[0].notes);assert.deepEqual(rows[0].phaseNotes,[p1[0],custom]);assert.deepEqual(rows[0].noteReferences,[ref]);assert.deepEqual(rows[1].phaseNotes,p2);assert.equal(rows[2].phaseNotes[0],practice[0]);assert.equal(rows[2].phaseNotes[1],custom);
  assert.equal(disk.step02[0].phaseNotes[0],old[0][0]);
  const legacy={phaseNotes:[old[2][0],...Array(22).fill(null)]};assert.equal(editHarness({step01:{16:legacy}}).readEdits('step02')[2].phaseNotes[0],practice[0]);
  const previous=[["자, 앞에서 NNE 플러그인을 활성화하고 Build.cs에도 NNE 모듈을 추가했었죠?\n\n그런데 이렇게 설정을 마쳤다고 해서 우리가 사용할 Runtime이 정상적으로 준비되었는지는 아직 확인하지 않았어요.","AI 모델이 제대로 실행되지 않을 때 모델의 문제인지 실행 환경의 문제인지 구분할 수 있도록, 이번에는 C++ 코드를 작성해서 우리가 사용할 Runtime을 실제로 가져올 수 있는지 확인해 보도록 하겠습니다.\n\n그 전에 NNE에서 Runtime을 가져올 때 어떤 인터페이스를 사용해야 하는지 먼저 알아볼게요."],["앞에서 Runtime은 CPU나 GPU를 이용해서 AI 모델을 실행한다고 설명했었죠?\n\nNNE에서는 이러한 실행 방식에 따라 서로 다른 인터페이스를 제공하고 있어요. 먼저 INNERuntime은 Runtime에 대한 공통 인터페이스예요.","INNERuntimeCPU는 CPU를 이용해 AI 모델을 실행할 때 사용하는 인터페이스예요. 우리가 이번에 사용할 인터페이스가 바로 이거예요.","INNERuntimeGPU는 GPU를 이용해 AI 모델을 실행할 때 사용하는 인터페이스예요. 모든 Runtime이 모든 인터페이스를 지원하는 것은 아니에요.","그리고 INNERuntimeRDG는 언리얼의 렌더링 그래프와 연결해서 사용하는 인터페이스예요. 이번에는 작은 모델부터 검증할 거니까 GPU나 RDG는 사용하지 않고 CPU 방식으로 진행하겠습니다.\n\n그러면 이제 INNERuntimeCPU 인터페이스를 이용해서 우리가 사용할 수 있는 CPU Runtime에는 어떤 것들이 있는지 직접 확인해 보도록 하겠습니다."],["자, 이제 CPU Runtime을 확인하기 위한 코드를 작성해 보도록 할게요.\n\n우리가 작성한 기능을 바로 레벨에 배치해서 실행해 볼 수 있으면 좋겠죠?\n\n그래서 C++ 클래스를 새로 생성해 주겠습니다. 부모 클래스로 Actor를 선택하고 이름은 NNERuntimeTest로 지정해 주세요.\n\n생성이 완료되면 Visual Studio에서 NNERuntimeTest.h와 NNERuntimeTest.cpp를 확인할 수 있을 거예요.","자, 이제 Actor 클래스가 만들어졌으니까 NNERuntimeTest.h 파일을 열어 볼게요.\n\nActor를 부모로 선택해서 만들었기 때문에 상단의 include 문과 UCLASS, GENERATED_BODY, 생성자, BeginPlay는 이미 작성되어 있을 거예요. 이 부분들은 그대로 유지하고,\n\n이번에는 게임이 시작될 때만 Runtime을 검사할 거니까 Tick은 필요가 없어요. 헤더에 자동으로 생성된 virtual void Tick(float DeltaTime) override; 선언을 지워 주세요. Tick 선언만 있던 public:도 제거하고 생성자와 BeginPlay는 남겨 둡니다.","이제 Runtime이 정상적으로 등록되어 있는지 확인할 함수가 필요하겠죠? BeginPlay 선언 아래에 public:을 추가하고 UFUNCTION 매크로를 넣고 BlueprintCallable, Category = \"NNE\"를 작성한 다음 bool CheckRuntime();을 선언해 주세요. BlueprintCallable은 C++에서 작성한 함수를 블루프린트에서도 호출할 수 있게 해 주는 지정자예요. Category는 앞에서 사용했던 것처럼 NNE라는 카테고리로 분류하기 위한 것이고요. Runtime을 정상적으로 가져왔다면 true, 실패했다면 false를 반환하도록 만들 거니까 반환 타입은 bool로 지정하겠습니다.\n\n모델 에셋과 RunInference는 실제 ONNX 모델을 준비한 뒤 STEP 05에서 추가할 거예요.","이제 cpp 파일을 열어 주세요. Runtime을 조회하려면 관련 선언이 들어 있는 헤더 파일이 필요하겠죠?\n\n기존 NNERuntimeTest.h는 그대로 두고, NNE.h와 NNERuntimeCPU.h를 추가해 주겠습니다.\n#include \"NNE.h\"\n#include \"NNERuntimeCPU.h\"","자, 그다음에 헤더에서 Tick 선언을 제거했었죠?\ncpp 파일에서도 자동으로 생성된 Tick 함수의 구현 전체를 지워 주세요.\n\n그리고 매 프레임마다 실행할 필요가 없기 때문에 생성자에 있는 PrimaryActorTick.bCanEverTick의 값을 false로 변경하겠습니다.\n\n그다음 BeginPlay에서 기존 Super::BeginPlay();는 그대로 두고 아래에 CheckRuntime();을 호출해 주세요. 이번에는 게임이 시작될 때 Runtime이 정상적으로 등록되어 있는지만 확인할 거예요.","그다음엔 CheckRuntime 함수를 구현해 볼게요.\n\n이 함수에서는 우리가 사용하려는 Runtime이 실제로 NNE에 등록되어 있는지 확인할 겁니다.\n\n먼저 런타임이 제대로 지금 있는지 궁금하니까 UE::NNE::GetAllRuntimeNames 함수를 호출하고, 템플릿 인자로 <INNERuntimeCPU>를 전달해 줄게요. 이렇게 하면 CPU에서 AI 모델을 실행하는 인터페이스들의 이름을 가져다 줄겁니다. \n\n그리고 그게 배열로 들어올테니까, 그걸 잠시 담아주기 위해서, const TArray<FString> RuntimeNames = 를 써주고 그걸 바로 이제 레인지드 for문을 이용해서 Runtime의 이름을 하나씩 Output Log에 출력하도록 하겠습니다.\n\n자, 여기까지만 작성해서 실제로 Runtime 이름을 확인해 볼 건데요. CheckRuntime의 반환 타입이 bool이니까 아직 반환값을 작성하지 않은 상태로는 정상적인 함수가 완성되지 않았겠죠? 마지막에 임시로 return false;를 넣어 주겠습니다. 다음 단계에서 실제 검증 코드로 바꿀 거예요.","자, 지금까지 작성한 코드로 실제로 Runtime이 등록되어 있는지 확인해 볼게요.\n\n먼저 파일을 저장하고 언리얼 에디터가 열려 있다면 종료해 주세요. Visual Studio에서 Development Editor, Win64 구성으로 PhysicalAI 프로젝트를 빌드하겠습니다.\n\n빌드가 완료되면 프로젝트를 다시 열고 NNERuntimeTest Actor를 레벨에 배치해 주세요. 레벨도 저장해 두겠습니다. 이제 Play를 누르고 Output Log를 열어 Runtime:으로 검색해 주세요.\n\nCPU 인터페이스를 지원하는 Runtime의 이름이 하나씩 출력될 거예요. \n\n보면, NNERuntimeORTCpu 라는 이름이 나오죠? 이게 이제 우리가 사용할 Runtime의 이름이라고 생각해 주시면 되겠습니다.","자 그러면, Output Log에서 우리가 사용하려는 Runtime의 이름을 확인했죠? NNERuntimeORTCpu라는 이름이 출력됐는데. 이제 Play를 종료하고 Visual Studio로 돌아와서 코드작업을 이어서 해보도록 하겠습니다.\n\n이번엔 우리가 사용할 Runtime을 실제로 가져와볼거고, 아까 CheckRuntime에 임시로 넣었던 return false;는 지워 주고 그자리에\n이번엔 UE::NNE::GetRuntime 함수를 호출하고 아까처럼 탬플릿엔 INNERuntimeCPU 를 전달하고 함수의 인자로, 방금 로그에서 확인한 \"NNERuntimeORTCpu\"라는 이름을 전달해 주겠습니다. 이렇게하면 실제로 CPU를 사용하는 런타임 객체를 가져올 수 있어요.\n\n반환되는 값을 TWeakInterfacePtr 로 전달 받을거고,\n\n그녀석이 유효한지 IsValid로 검사합니다. 가져오지 못했다면 false를 리턴 시켜 버리고, \n성공했다면 로그를 출력한 뒤 true를 반환하도록 만들게요.","자, 이렇게 해서 CheckRuntime 함수를 완성했으니까 다시 빌드해 볼게요. Play를 종료하고 에디터를 닫은 뒤 Visual Studio에서 Development Editor, Win64로 빌드해 주세요.\n\n에디터를 다시 열고 아까 배치한 NNERuntimeTest Actor가 레벨에 있는지 확인한 뒤 Play를 눌러 주세요. Output Log에 Runtime: NNERuntimeORTCpu와 [NNE] CPU Runtime Success가 출력되는지 확인하면 됩니다.\n\n이번에는 모델을 실행하는 코드가 아니라 Runtime이 정상적으로 준비되었는지를 확인하는 코드까지만 만들었어요. Failed가 나온다면 플러그인 활성화와 Build.cs 설정을 확인해 주세요.\n\n이제 Python에서 AI 모델을 만들고 ONNX로 저장한 뒤, STEP 05에서 이 Actor에 실제 추론 기능을 추가할 겁니다."]],previousWhole=["자, 앞에서 NNE 플러그인을 활성화하고 Build.cs에도 NNE 모듈을 추가했었죠?\n\n그런데 이렇게 설정을 마쳤다고 해서 우리가 사용할 Runtime이 정상적으로 준비되었는지는 아직 확인하지 않았어요.\n\nAI 모델이 제대로 실행되지 않을 때 모델의 문제인지 실행 환경의 문제인지 구분할 수 있도록, 이번에는 C++ 코드를 작성해서 우리가 사용할 Runtime을 실제로 가져올 수 있는지 확인해 보도록 하겠습니다.\n\n그 전에 NNE에서 Runtime을 가져올 때 어떤 인터페이스를 사용해야 하는지 먼저 알아볼게요.","앞에서 Runtime은 CPU나 GPU를 이용해서 AI 모델을 실행한다고 설명했었죠?\n\nNNE에서는 이러한 실행 방식에 따라 서로 다른 인터페이스를 제공하고 있어요. 먼저 INNERuntime은 Runtime에 대한 공통 인터페이스예요.\n\nINNERuntimeCPU는 CPU를 이용해 AI 모델을 실행할 때 사용하는 인터페이스예요. 우리가 이번에 사용할 인터페이스가 바로 이거예요.\n\nINNERuntimeGPU는 GPU를 이용해 AI 모델을 실행할 때 사용하는 인터페이스예요. 모든 Runtime이 모든 인터페이스를 지원하는 것은 아니에요.\n\n그리고 INNERuntimeRDG는 언리얼의 렌더링 그래프와 연결해서 사용하는 인터페이스예요. 이번에는 작은 모델부터 검증할 거니까 GPU나 RDG는 사용하지 않고 CPU 방식으로 진행하겠습니다.\n\n그러면 이제 INNERuntimeCPU 인터페이스를 이용해서 우리가 사용할 수 있는 CPU Runtime에는 어떤 것들이 있는지 직접 확인해 보도록 하겠습니다.","자, 이제 CPU Runtime을 확인하기 위한 코드를 작성해 보도록 할게요.\n\n우리가 작성한 기능을 바로 레벨에 배치해서 실행해 볼 수 있으면 좋겠죠?\n\n그래서 C++ 클래스를 새로 생성해 주겠습니다. 부모 클래스로 Actor를 선택하고 이름은 NNERuntimeTest로 지정해 주세요.\n\n생성이 완료되면 Visual Studio에서 NNERuntimeTest.h와 NNERuntimeTest.cpp를 확인할 수 있을 거예요.\n\n자, 이제 Actor 클래스가 만들어졌으니까 NNERuntimeTest.h 파일을 열어 볼게요.\n\nActor를 부모로 선택해서 만들었기 때문에 상단의 include 문과 UCLASS, GENERATED_BODY, 생성자, BeginPlay는 이미 작성되어 있을 거예요. 이 부분들은 그대로 유지하고,\n\n이번에는 게임이 시작될 때만 Runtime을 검사할 거니까 Tick은 필요가 없어요. 헤더에 자동으로 생성된 virtual void Tick(float DeltaTime) override; 선언을 지워 주세요. Tick 선언만 있던 public:도 제거하고 생성자와 BeginPlay는 남겨 둡니다.\n\n이제 Runtime이 정상적으로 등록되어 있는지 확인할 함수가 필요하겠죠? BeginPlay 선언 아래에 public:을 추가하고 UFUNCTION 매크로를 넣고 BlueprintCallable, Category = \"NNE\"를 작성한 다음 bool CheckRuntime();을 선언해 주세요. BlueprintCallable은 C++에서 작성한 함수를 블루프린트에서도 호출할 수 있게 해 주는 지정자예요. Category는 앞에서 사용했던 것처럼 NNE라는 카테고리로 분류하기 위한 것이고요. Runtime을 정상적으로 가져왔다면 true, 실패했다면 false를 반환하도록 만들 거니까 반환 타입은 bool로 지정하겠습니다.\n\n모델 에셋과 RunInference는 실제 ONNX 모델을 준비한 뒤 STEP 05에서 추가할 거예요.\n\n이제 cpp 파일을 열어 주세요. Runtime을 조회하려면 관련 선언이 들어 있는 헤더 파일이 필요하겠죠?\n\n기존 NNERuntimeTest.h는 그대로 두고, NNE.h와 NNERuntimeCPU.h를 추가해 주겠습니다.\n#include \"NNE.h\"\n#include \"NNERuntimeCPU.h\"\n\n자, 그다음에 헤더에서 Tick 선언을 제거했었죠?\ncpp 파일에서도 자동으로 생성된 Tick 함수의 구현 전체를 지워 주세요.\n\n그리고 매 프레임마다 실행할 필요가 없기 때문에 생성자에 있는 PrimaryActorTick.bCanEverTick의 값을 false로 변경하겠습니다.\n\n그다음 BeginPlay에서 기존 Super::BeginPlay();는 그대로 두고 아래에 CheckRuntime();을 호출해 주세요. 이번에는 게임이 시작될 때 Runtime이 정상적으로 등록되어 있는지만 확인할 거예요.\n\n그다음엔 CheckRuntime 함수를 구현해 볼게요.\n\n이 함수에서는 우리가 사용하려는 Runtime이 실제로 NNE에 등록되어 있는지 확인할 겁니다.\n\n먼저 런타임이 제대로 지금 있는지 궁금하니까 UE::NNE::GetAllRuntimeNames 함수를 호출하고, 템플릿 인자로 <INNERuntimeCPU>를 전달해 줄게요. 이렇게 하면 CPU에서 AI 모델을 실행하는 인터페이스들의 이름을 가져다 줄겁니다. \n\n그리고 그게 배열로 들어올테니까, 그걸 잠시 담아주기 위해서, const TArray<FString> RuntimeNames = 를 써주고 그걸 바로 이제 레인지드 for문을 이용해서 Runtime의 이름을 하나씩 Output Log에 출력하도록 하겠습니다.\n\n자, 여기까지만 작성해서 실제로 Runtime 이름을 확인해 볼 건데요. CheckRuntime의 반환 타입이 bool이니까 아직 반환값을 작성하지 않은 상태로는 정상적인 함수가 완성되지 않았겠죠? 마지막에 임시로 return false;를 넣어 주겠습니다. 다음 단계에서 실제 검증 코드로 바꿀 거예요.\n\n자, 지금까지 작성한 코드로 실제로 Runtime이 등록되어 있는지 확인해 볼게요.\n\n먼저 파일을 저장하고 언리얼 에디터가 열려 있다면 종료해 주세요. Visual Studio에서 Development Editor, Win64 구성으로 PhysicalAI 프로젝트를 빌드하겠습니다.\n\n빌드가 완료되면 프로젝트를 다시 열고 NNERuntimeTest Actor를 레벨에 배치해 주세요. 레벨도 저장해 두겠습니다. 이제 Play를 누르고 Output Log를 열어 Runtime:으로 검색해 주세요.\n\nCPU 인터페이스를 지원하는 Runtime의 이름이 하나씩 출력될 거예요. \n\n보면, NNERuntimeORTCpu 라는 이름이 나오죠? 이게 이제 우리가 사용할 Runtime의 이름이라고 생각해 주시면 되겠습니다.\n\n자 그러면, Output Log에서 우리가 사용하려는 Runtime의 이름을 확인했죠? NNERuntimeORTCpu라는 이름이 출력됐는데. 이제 Play를 종료하고 Visual Studio로 돌아와서 코드작업을 이어서 해보도록 하겠습니다.\n\n이번엔 우리가 사용할 Runtime을 실제로 가져와볼거고, 아까 CheckRuntime에 임시로 넣었던 return false;는 지워 주고 그자리에\n이번엔 UE::NNE::GetRuntime 함수를 호출하고 아까처럼 탬플릿엔 INNERuntimeCPU 를 전달하고 함수의 인자로, 방금 로그에서 확인한 \"NNERuntimeORTCpu\"라는 이름을 전달해 주겠습니다. 이렇게하면 실제로 CPU를 사용하는 런타임 객체를 가져올 수 있어요.\n\n반환되는 값을 TWeakInterfacePtr 로 전달 받을거고,\n\n그녀석이 유효한지 IsValid로 검사합니다. 가져오지 못했다면 false를 리턴 시켜 버리고, \n성공했다면 로그를 출력한 뒤 true를 반환하도록 만들게요.\n\n자, 이렇게 해서 CheckRuntime 함수를 완성했으니까 다시 빌드해 볼게요. Play를 종료하고 에디터를 닫은 뒤 Visual Studio에서 Development Editor, Win64로 빌드해 주세요.\n\n에디터를 다시 열고 아까 배치한 NNERuntimeTest Actor가 레벨에 있는지 확인한 뒤 Play를 눌러 주세요. Output Log에 Runtime: NNERuntimeORTCpu와 [NNE] CPU Runtime Success가 출력되는지 확인하면 됩니다.\n\n이번에는 모델을 실행하는 코드가 아니라 Runtime이 정상적으로 준비되었는지를 확인하는 코드까지만 만들었어요. Failed가 나온다면 플러그인 활성화와 Build.cs 설정을 확인해 주세요.\n\n이제 Python에서 AI 모델을 만들고 ONNX로 저장한 뒤, STEP 05에서 이 Actor에 실제 추론 기능을 추가할 겁니다."];
  const latestDisk={step02:{0:{notes:previousWhole[0],phaseNotes:previous[0]},2:{notes:previousWhole[1],phaseNotes:previous[1],noteReferences:[ref]},10:{notes:previousWhole[2],phaseNotes:previous[2].map((v,i)=>i===1?custom:v)}}};
  const latestRows=editHarness(latestDisk).readEdits('step02');
  assert.deepEqual(latestRows[0].phaseNotes,p1);assert.deepEqual(latestRows[1].phaseNotes,p2);assert.deepEqual(latestRows[1].noteReferences,[ref]);assert.deepEqual(latestRows[2].phaseNotes,practice.map((v,i)=>i===1?custom:v));
  for(let i=0;i<3;i++)assert.equal(latestRows[i].notes,course.slides[i].notes);
  assert.equal(latestDisk.step02[2].phaseNotes[3],previous[1][3]);
});

test('STEP 03 installs Python to C drive before version and venv setup, preserving existing stable note IDs',()=>{
  const course=lessonData()[2], source=new Function(lessonIds()+'\nreturn i=>sourceSceneIndex("03",i);')();
  const root="C:\\Python314", oldRoot="C:\\Dev\\Python314";
  assert.equal(course.slides.length,8);
  assert.deepEqual(Array.from({length:8},(_,i)=>source(i)),[0,9,2,3,5,6,7,8]);
  assert.equal(course.slides[1].title,'Python 3.14 설치');
  assert.equal(course.slides[1].rows.length,5);
  const phase=JSON.parse(page.split(/\r?\n/).find(l=>l.startsWith(" '03-10':")).trimEnd().slice(" '03-10':".length,-1));
  assert.equal(phase.length,5);
  assert.equal(course.slides[1].notes,phase.join('\n\n'));
  assert.match(phase[0],/Windows installer \(64-bit\)/);assert.match(phase[1],/Customize installation/);assert.match(phase[2],/pip/);
  assert.ok(phase[3].includes(root));assert.match(phase[4],/Setup was successful/);
  assert.equal(course.slides[2].code,root+'\\python.exe --version');
  assert.ok(course.slides[3].code.includes(root+'\\python.exe -m venv .venv'));
  assert.ok(course.codeFiles[0].text.includes(root+'\\python.exe --version'));assert.ok(course.codeFiles[0].text.includes(root+'\\python.exe -m venv .venv'));
  assert.ok(!JSON.stringify(course).includes(JSON.stringify(oldRoot).slice(1,-1)));
  assert.ok(lessonFn('venv').includes(JSON.stringify(root).slice(1,-1)));
  const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0mvifAQaYGJAAbg4AWBsBypcTCsAAAAAASUVORK5CYII=';
  const ref={id:'step03-ref',phase:0,quote:'custom',start:0,title:'custom',image};
  const disk={step03:{0:{notes:"앞에서 언리얼에서 CPU Runtime을 가져오는 데 성공했다면 이제 실행할 모델이 필요하겠죠? AI 모델은 Python과 PyTorch를 사용해서 제작하고 ONNX라는 형식으로 저장할 거예요.\n이번에는 이미 설치해 둔 C:\\Dev\\Python314를 사용하겠습니다. 처음 안내했던 Python 3.11용 패키지 버전이 아니라 Python 3.14 환경에 맞춰 설치한 실습 구성을 기준으로 할게요.",phaseNotes:["언리얼에서 CPU Runtime을 준비했다면 이제 실행할 모델이 필요하겠죠? 이미 설치한 C:\\Dev\\Python314의 Python 3.14 환경을 사용하겠습니다.","Python과 PyTorch를 이용해 모델을 만들고 학습할 거예요. 이번에는 CPU용 작은 테스트 모델부터 제작하고 ONNX 형식으로 저장합니다."]},2:{notes:'custom version note',noteReferences:[ref]},3:{phaseNotes:["왼쪽은 기존에 설치된 C:\\Dev\\Python314입니다. 모든 프로젝트에서 같은 공간에 패키지를 설치하면 의존성이 충돌할 수 있겠죠?","프로젝트 폴더에서 AI 폴더를 만들고 해당 위치로 이동한 뒤 C:\\Dev\\Python314\\python.exe -m venv .venv를 실행해 주세요. 이미 AI 폴더가 있으면 mkdir은 생략합니다.",null,null]},8:{notes:'custom last slide'}}};
  const archived={notes:'custom removed page',phaseNotes:['role intro',null,'role outro'],noteReferences:[ref]};disk.step03[1]=archived;
  const h=editHarness(disk),rows=h.readEdits('step03');
  assert.equal(rows[0].notes,course.slides[0].notes);assert.deepEqual(rows[0].phaseNotes,["앞에서 언리얼에서 CPU Runtime을 가져오는 데 성공했죠? 그러면 이제 이 Runtime에서 실행할 AI 모델이 필요하겠죠? \n","그래서 Python을 설치하고 PyTorch를 이용해서 CPU용 테스트 모델을 만들고 ONNX 형식으로 저장까지 한번 해보도록 하곘습니다. \n"]);
  assert.equal(rows[1],undefined);assert.deepEqual(rows.retiredLayout1,archived);assert.equal(rows[2].notes,'custom version note');assert.deepEqual(rows[2].noteReferences,[ref]);
  assert.equal(rows[3].phaseNotes[0],"자, 그다음에 모든 프로젝트에서 같은 공간에 패키지를 설치하면 의존성이 충돌할 수 있겠죠?\n\n예를 들어 우리가 A라는 프로젝트에서는 PyTorch 2.5 버전을 사용하고 있고, B라는 프로젝트에서는 PyTorch 2.11 버전을 사용해야 한다고 생각해 볼게요.\n\n그런데 두 프로젝트가 동일한 Python 환경을 사용하고 있다면, B 프로젝트를 개발하기 위해 PyTorch를 2.11 버전으로 업데이트했을 때 A 프로젝트에서도 2.11 버전을 사용하게 되겠죠?\n\n만약 A 프로젝트에서 사용했던 기능이 새로운 버전에서 변경되거나 제거되었다면, 기존에는 정상적으로 실행되던 A 프로젝트에서 오류가 발생할 수도 있어요.\n\n반대로 A 프로젝트를 정상적으로 실행하기 위해 다시 2.5 버전으로 낮추면 이번에는 B 프로젝트에서 문제가 발생할 수도 있겠죠?\n\n그래서 이런 문제를 방지하기 위해 프로젝트마다 독립적인 Python 실행 환경을 만들어 줄 건데, 이걸 가상환경이라고 합니다.\n\nA 프로젝트와 B 프로젝트가 각각의 가상환경을 사용하게 되면, 서로 다른 버전의 패키지를 설치하더라도 다른 프로젝트에 영향을 주지 않게 되는 거예요.\n\n그래서 우리도 PhysicalAI 프로젝트에서 사용할 가상환경을 하나 만들어 보도록 하겠습니다.");assert.equal(rows[3].phaseNotes[1],"자, 먼저 앞에서 만들었던 언리얼 프로젝트인 PhysicalAI의 폴더를 열어 주세요.\n그리고 파일 탐색기 상단의 주소 표시줄에 powershell 이라고 입력하고 Enter를 눌러 주세요. \n그러면 현재 폴더를 작업 경로로 하는 PowerShell이 실행될 겁니다.\n\n이제 AI 모델을 제작할 파일들을 관리하기 위해 AI라는 폴더를 하나 만들어 주도록 하겠습니다.");
  assert.equal(rows[7].notes,'custom last slide');
  rows[1]={phaseNotes:['custom installation',null,null,null,null]};assert.ok(h.persistEdits('step03',rows));
  assert.equal(disk.step03[9].phaseNotes[0],'custom installation');assert.equal(disk.step03[2].notes,'custom version note');
  const backup=h.buildNotesBackupData();assert.equal(backup.courses['03'][9].phaseNotes[0],'custom installation');assert.equal(backup.courses['03'][8].notes,'custom last slide');assert.deepEqual(backup.courses['03'][2].noteReferences,[ref]);assert.deepEqual(backup.courses['03'][1],archived);assert.deepEqual(disk.step03[1],archived);
  const current=editHarness({step03:{0:{notes:"앞에서 언리얼에서 CPU Runtime을 가져오는 데 성공했죠? 그러면 이제 이 Runtime에서 실행할 AI 모델이 필요하겠죠? 이번 차시에는 AI 모델을 제작할 수 있도록 Python을 설치하고 개발 환경을 준비해 보도록 하겠습니다.\n\nPython과 PyTorch를 이용해서 CPU용 테스트 모델을 만들고 ONNX 형식으로 저장할 거예요. 그러기 위해 Python 3.14부터 설치할 건데, 먼저 Python에서 모델을 제작하고 언리얼에서 실행하는 방식이 어떻게 연결되는지 알아볼게요.",phaseNotes:["앞에서 언리얼에서 CPU Runtime을 가져오는 데 성공했죠? 그러면 이제 이 Runtime에서 실행할 AI 모델이 필요하겠죠? 이번 차시에는 AI 모델을 제작할 수 있도록 Python을 설치하고 개발 환경을 준비해 보도록 하겠습니다.","Python과 PyTorch를 이용해서 CPU용 테스트 모델을 만들고 ONNX 형식으로 저장할 거예요. 그러기 위해 Python 3.14부터 설치할 건데, 먼저 Python에서 모델을 제작하고 언리얼에서 실행하는 방식이 어떻게 연결되는지 알아볼게요."]}}}).readEdits('step03');assert.equal(current[0].notes,course.slides[0].notes);assert.deepEqual(current[0].phaseNotes,["앞에서 언리얼에서 CPU Runtime을 가져오는 데 성공했죠? 그러면 이제 이 Runtime에서 실행할 AI 모델이 필요하겠죠? \n","그래서 Python을 설치하고 PyTorch를 이용해서 CPU용 테스트 모델을 만들고 ONNX 형식으로 저장까지 한번 해보도록 하곘습니다. \n"]);
  assert.ok(!course.slides.some(s=>s.title==='Python과 Unreal의 역할'));
  assert.equal(course.slides[0].notes,"앞에서 언리얼에서 CPU Runtime을 가져오는 데 성공했죠? 그러면 이제 이 Runtime에서 실행할 AI 모델이 필요하겠죠? \n\n\n그래서 Python을 설치하고 PyTorch를 이용해서 CPU용 테스트 모델을 만들고 ONNX 형식으로 저장까지 한번 해보도록 하곘습니다. \n");
});


test('Python installation resource is an explicit safe hyperlink in both lecture modes',()=>{
  const lines=page.split(/\r?\n/),decl=prefix=>lines.find(l=>l.startsWith(prefix));
  const render=new Function([decl('const $=id=>'),lessonFn('lectureResourceText'),decl('const table='),decl('const info='),lessonFn('tableFocus'),lessonFn('genericTable'),'return {lectureResourceText,table,genericTable};'].join('\n'))();
  const install=lessonData()[2].slides[1],url="https://www.python.org/downloads/release/python-31410/",label="python.org/downloads/release/python-31410/";
  const anchor='<a class="lesson-resource-link" href="'+url+'" target="_blank" rel="noopener noreferrer" title="새 탭 또는 창에서 열기">'+label+'</a>';
  const first=render.genericTable(install,0),later=render.genericTable(install,1),base=render.table(install.heads,install.rows,false,render.lectureResourceText);
  assert.equal(first.split(anchor).length-1,2);
  assert.equal(later.split(anchor).length-1,1);
  assert.equal(base.split(anchor).length-1,1);
  assert.ok(first.includes(anchor+' · Windows installer (64-bit)'));
  assert.equal(render.lectureResourceText('<img src=x onerror=alert(1)>'),'&lt;img src=x onerror=alert(1)&gt;');
  assert.equal(render.lectureResourceText('javascript:alert(1)'),'javascript:alert(1)');
  assert.equal(render.lectureResourceText(label+' · <script>bad</script>'),anchor+' · &lt;script&gt;bad&lt;/script&gt;');
  assert.ok(!render.lectureResourceText('evil.example/'+label).includes('<a '));
  assert.ok(page.includes('table(s.heads,s.rows,s.rows.length>5,lectureResourceText)'));
});


test('All 17 non-null author backup phases match exact uploaded text digests',()=>{
 const hash=v=>createHash('sha256').update(v).digest('hex');
 const expected={"opening":["d4d17fbe3c4ca35ff05aa67da7825ecec53531d244f8e1433566de4c99c73426","0c7b3e3e44490a3a4988388a296eb7948fd3d52d1629781d97ef711d5c4841b0","c6547fc19747b9facb7b97d52f03bfa2058a2986f5cc3d40f3ee8317d1c8adf0","f49145d923590b56bcadd88c708da6dde39c5d705a8e50e1bb5106fc85b9a40e","1f5221dada38a6ec1db7e389fe9f94035866ef9d0cb7cc24ee03d8ad14d25d08"],"runtimeConcept":{"0":"2603e44b32293dc7b3194b35d91bce10d952dccfd8835f245ad1dae7936bd7ca","2":"a21d4edf44ebdc34469fe5540ac4c53f70de1b54b633ebd0f4c4ad00838d7c8e"},"projectSetup":{"2":"39e5464895d9f75dfe1b4cc3f615fe2004ab86a6e6ae9613f82cb6908579bb07","3":"7f26afcb63f5cf49aa9bcf3fb1ebede418bcd576b3f91b5df7ca2aad8fdd8432","4":"c24571f31453c1f6b052eaef226651e6d77edc51d01aeef082f17392839e9ca9","5":"fb249cd89582a909f559ceb8869a09aaa1f3c585143abb68529c5d202028cc65"}};
 for(const [name,rows] of Object.entries(expected)){const [,notes]=narration(name);for(const [i,digest] of Object.entries(rows))assert.equal(hash(notes[Number(i)]),digest);}
 const scene=key=>{const l=page.split(/\r?\n/).find(l=>l.startsWith(" '"+key+"':")&&(l.startsWith(" '"+key+"':[")||l.startsWith(" '"+key+"':{")));return JSON.parse(l.trimEnd().slice(l.indexOf(':')+1,-1));};
 const current=[...scene('02-01'),narration('runtimePractice')[1][6],...scene('03-01'),scene('03-04')[0]];
 assert.deepEqual(current.map(hash),["ff2e5bbe1406c2d36100cc16d251120a0ec12c1a8c3e8fab3af179ffaa5a7fd2","22559c4b555ae8ba4be96531153b6963175c0e531be38c16f86fd25d8e7c2480","928cbb364e572ac5562618d02e9b19f1fac59cc2a3c6ffa578e000043e89ce5d","37c934300e8f111422eeea6b885d7c6b1bc239e29bd6351f0f0de6325e19454d","8dbbbc02ac054a488fa2d428ed3d8676212db6e2c0ae5ce2f019797e4a5994f2","becd1e23205942382168f6c2b1e758447a89b86bc1651f3dc2815f0dff16a380"]);
 const data=lessonData();assert.equal(data[1].slides[0].notes,scene('02-01').join('\n\n'));assert.equal(data[2].slides[0].notes,scene('03-01').join('\n\n'));
 const disk={step02:{0:{notes:"자, 앞에서 NNE 플러그인을 활성화하고 Build.cs에도 NNE 모듈을 추가했었죠?\n\n그런데 이렇게 설정을 마쳤다고 해서 우리가 사용할 Runtime이 정상적으로 준비되었는지는 아직 확인하지 않았어요.\n\n우리가 앞으로 언리얼에서 AI 모델을 실행하려면 Runtime을 가져올 수 있어야겠죠?\n\n그래서 이번에는 우리가 사용할 Runtime이 NNE에 정상적으로 등록되어 있는지 확인하고, 실제로 가져올 수 있는지까지 검사해 보도록 하겠습니다.\n\n그전에 Runtime을 가져올 때 필요한 인터페이스에 대해 간단하게 알아볼게요.",phaseNotes:["자, 앞에서 NNE 플러그인을 활성화하고 Build.cs에도 NNE 모듈을 추가했었죠?\n\n그런데 이렇게 설정을 마쳤다고 해서 우리가 사용할 Runtime이 정상적으로 준비되었는지는 아직 확인하지 않았어요.","우리가 앞으로 언리얼에서 AI 모델을 실행하려면 Runtime을 가져올 수 있어야겠죠?\n\n그래서 이번에는 우리가 사용할 Runtime이 NNE에 정상적으로 등록되어 있는지 확인하고, 실제로 가져올 수 있는지까지 검사해 보도록 하겠습니다.\n\n그전에 Runtime을 가져올 때 필요한 인터페이스에 대해 간단하게 알아볼게요."]},10:{phaseNotes:["자, 그러면 이제 우리가 사용할 Runtime을 정상적으로 가져올 수 있는지 확인해 볼 건데요.\n\n우리가 작성한 코드를 언리얼에서 바로 실행해 볼 수 있으면 좋겠죠?\n\n그래서 C++ 클래스를 하나 생성해 보도록 할게요. 언리얼 에디터에서 Tools 메뉴의 New C++ Class를 선택해 주세요. 부모 클래스는 Actor를 선택하고 이름은 NNERuntimeTest로 지정해 주겠습니다.\n\n생성이 완료되면 Visual Studio에서 NNERuntimeTest.h와 NNERuntimeTest.cpp를 확인할 수 있을 거예요.","자, 이제 Actor 클래스가 만들어졌으니까 NNERuntimeTest.h 파일을 열어 볼게요.\n\nActor를 부모로 선택해서 만들었기 때문에 상단의 include 문과 UCLASS, GENERATED_BODY, 생성자, BeginPlay는 이미 작성되어 있을 거예요. 이 부분들은 그대로 유지하고,\n\n이번에는 게임이 시작될 때만 Runtime을 검사할 거니까 Tick은 필요가 없어요. 헤더에 자동으로 생성된 virtual void Tick(float DeltaTime) override; 선언을 지워 주세요. Tick 선언만 있던 public:도 제거하고 생성자와 BeginPlay는 남겨 둡니다.","이제 Runtime을 정상적으로 가져올 수 있는지 확인할 함수가 필요하겠죠?\n\nBeginPlay 선언 아래에 public:을 추가하고 UFUNCTION 매크로를 작성해 주세요. 괄호 안에는 BlueprintCallable과 Category = \"NNE\"를 넣어 주겠습니다.\n\nBlueprintCallable은 C++에서 작성한 함수를 블루프린트에서도 호출할 수 있게 해 주는 지정자예요. Category는 블루프린트에서 이 함수를 NNE라는 카테고리로 분류하기 위한 것이고요.\n\nRuntime을 정상적으로 가져왔다면 true, 실패했다면 false를 반환하도록 만들 거니까 반환 타입은 bool로 지정하고 CheckRuntime 함수를 선언해 주겠습니다.","이제 cpp 파일을 열어 주세요.\n\nNNE의 Runtime 조회 기능을 사용하기 위해서 NNE.h를 추가해 주고, 우리가 사용할 CPU Runtime 인터페이스가 선언되어 있는 NNERuntimeCPU.h도 추가해 주도록 하겠습니다.\n\n기존 NNERuntimeTest.h는 그대로 두시면 됩니다.\n#include \"NNE.h\"\n#include \"NNERuntimeCPU.h\"","자, 그다음에 헤더에서 Tick 선언을 제거했었죠?\ncpp 파일에서도 자동으로 생성된 Tick 함수의 구현 전체를 지워 주세요.\n\n그리고 매 프레임마다 실행할 필요가 없기 때문에 생성자에 있는 PrimaryActorTick.bCanEverTick의 값을 false로 변경하겠습니다.\n\n그다음 BeginPlay에서 기존 Super::BeginPlay();는 그대로 두고 아래에 CheckRuntime();을 호출해 주세요. 이렇게 하면 게임이 시작될 때 Runtime을 검사하는 함수가 한 번 호출되겠죠?","그다음엔 CheckRuntime 함수를 구현해 볼게요.\n\n우리가 Runtime을 가져오려면 해당 Runtime이 어떤 이름으로 등록되어 있는지 알아야겠죠?\n\n그래서 먼저 UE::NNE::GetAllRuntimeNames 함수를 호출해 보도록 하겠습니다. 이때 템플릿 인자로 INNERuntimeCPU를 전달해 주면, NNE에 등록된 Runtime 중에서 INNERuntimeCPU 인터페이스를 구현한 Runtime들의 이름만 가져올 수 있어요.\n\n그리고 그 이름들이 배열로 들어오니까, const TArray<FString> RuntimeNames에 담아 주고 레인지드 for문을 이용해서 Runtime의 이름을 하나씩 Output Log에 출력하도록 하겠습니다.\n\n자, 여기까지만 작성해서 실제로 Runtime 이름을 확인해 볼 건데요. CheckRuntime의 반환 타입이 bool이니까 마지막에 임시로 return false;를 넣어 주겠습니다. 이건 중간 빌드를 위한 임시 반환값이고, 로그에서 이름을 확인한 다음 실제로 Runtime을 가져와서 검사하는 코드로 바꿔 줄 거예요.","자, 지금까지 작성한 코드로 등록된 CPU Runtime의 이름을 확인해 볼게요.\n\n먼저 파일을 저장하고 언리얼 에디터가 열려 있다면 종료해 주세요. Visual Studio에서 Development Editor, Win64 구성으로 PhysicalAI 프로젝트를 빌드하겠습니다.\n\n빌드가 완료되면 프로젝트를 다시 열고 NNERuntimeTest Actor를 레벨에 배치해 주세요. 레벨도 저장해 두겠습니다. 이제 Play를 누르고 Output Log를 열어 Runtime:으로 검색해 주세요.\n\nCPU 인터페이스를 지원하는 Runtime의 이름이 출력될 거예요. 여기에서 우리가 사용하려는 NNERuntimeORTCpu라는 이름이 있는지 확인해 주세요.\n\n이 이름이 출력됐다면 해당 Runtime이 등록되어 있다는 것을 확인한 거예요. 이 이름을 이용해서 실제로 Runtime을 가져오는 코드도 작성해 보겠습니다.","자, 방금 Output Log를 통해서 우리가 사용할 Runtime이 NNERuntimeORTCpu라는 이름으로 등록되어 있는 것을 확인했죠? 이제 Play를 종료하고 Visual Studio로 돌아와서 코드 작업을 이어서 해보도록 하겠습니다.\n\n이번에는 이름만 확인하는 것이 아니라 해당 Runtime을 실제로 가져와 보도록 할게요. 아까 CheckRuntime 함수의 마지막에 임시로 작성했던 return false;를 지워 주세요.\n\n그 자리에 UE::NNE::GetRuntime 함수를 호출하고, 템플릿 인자로 INNERuntimeCPU를 전달해 주겠습니다. 그리고 함수의 인자로는 방금 로그에서 확인했던 \"NNERuntimeORTCpu\"라는 이름을 전달해 주세요.\n\n반환값은 TWeakInterfacePtr<INNERuntimeCPU> Runtime으로 받아 주겠습니다. TWeakInterfacePtr는 인터페이스에 대한 약한 참조를 보관하는 타입이에요. 이 참조가 실제로 유효한지는 IsValid 함수를 통해 확인할 수 있습니다.\n\nRuntime을 가져오지 못했다면 실패 로그를 출력하고 false를 반환하고, 정상적으로 가져왔다면 성공 로그를 출력하고 true를 반환하도록 만들어 주겠습니다.","자, 이렇게 해서 CheckRuntime 함수를 완성했으니까 다시 빌드해 볼게요. 파일을 저장하고 에디터를 닫은 뒤 Visual Studio에서 Development Editor, Win64로 빌드해 주세요.\n\n에디터를 다시 열고 아까 배치한 NNERuntimeTest Actor가 레벨에 있는지 확인한 뒤 Play를 눌러 주세요. Output Log에 Runtime: NNERuntimeORTCpu와 [NNE] CPU Runtime Success가 출력되는지 확인하면 됩니다. Failed가 나온다면 Runtime 이름과 플러그인 활성화 여부, Build.cs 설정을 확인해 주세요.\n\n자, 성공 로그가 출력됐다면 우리가 사용할 Runtime이 정상적으로 등록되어 있고 C++ 코드에서도 가져올 수 있다는 것을 확인한 거예요. 아직 AI 모델을 실행한 건 아니에요.\n\n그러면 이제 이 Runtime에서 실행할 AI 모델이 필요하겠죠? 다음 시간에는 AI 모델을 제작하기 위해 Python 개발 환경부터 준비해 보도록 하겠습니다."]}},step03:{0:{notes:"앞에서 언리얼에서 CPU Runtime을 가져오는 데 성공했죠? 그러면 이제 이 Runtime에서 실행할 AI 모델이 필요하겠죠? 이번 차시에는 AI 모델을 제작할 수 있도록 Python을 설치하고 개발 환경을 준비해 보도록 하겠습니다.\n\nPython과 PyTorch를 이용해서 CPU용 테스트 모델을 만들고 ONNX 형식으로 저장할 거예요. 그러기 위해 먼저 Python 3.14부터 설치해 보도록 하겠습니다.",phaseNotes:["앞에서 언리얼에서 CPU Runtime을 가져오는 데 성공했죠? 그러면 이제 이 Runtime에서 실행할 AI 모델이 필요하겠죠? 이번 차시에는 AI 모델을 제작할 수 있도록 Python을 설치하고 개발 환경을 준비해 보도록 하겠습니다.","Python과 PyTorch를 이용해서 CPU용 테스트 모델을 만들고 ONNX 형식으로 저장할 거예요. 그러기 위해 먼저 Python 3.14부터 설치해 보도록 하겠습니다."]},3:{phaseNotes:["왼쪽은 앞에서 설치한 C:\\Python314입니다. 모든 프로젝트에서 같은 공간에 패키지를 설치하면 의존성이 충돌할 수 있겠죠?",null,null,null]}}};
 const h=editHarness(disk),a=h.readEdits('step02'),b=h.readEdits('step03');
 assert.deepEqual(a[0].phaseNotes,scene('02-01'));assert.equal(a[2].phaseNotes[6],current[2]);assert.deepEqual(b[0].phaseNotes,scene('03-01'));assert.equal(b[3].phaseNotes[0],current[5]);
});


test('STEP 03 removes only the folder-structure scene, preserves saved notes and leads directly to pip and PyTorch installation',()=>{
 const getScene=key=>{const l=page.split(/\r?\n/).find(l=>l.startsWith(" '"+key+"':{"));return JSON.parse(l.trimEnd().slice(l.indexOf(':')+1,-1));};
 const course=lessonData()[2],setup=getScene('03-04'),pip=getScene('03-06');
 assert.equal(course.slides.length,8);assert.equal(course.slides[4].title,'pip 업데이트와 PyTorch 설치');assert.ok(!course.slides.some(s=>s.title==='가상환경의 폴더 구조'));
 assert.equal(course.slides[3].notes,Object.values(setup).join('\n\n'));assert.equal(course.slides[4].notes,Object.values(pip).join('\n\n'));
 assert.equal(setup[1],"자, 먼저 앞에서 만들었던 언리얼 프로젝트인 PhysicalAI의 폴더를 열어 주세요.\n그리고 파일 탐색기 상단의 주소 표시줄에 powershell 이라고 입력하고 Enter를 눌러 주세요. \n그러면 현재 폴더를 작업 경로로 하는 PowerShell이 실행될 겁니다.\n\n이제 AI 모델을 제작할 파일들을 관리하기 위해 AI라는 폴더를 하나 만들어 주도록 하겠습니다.");assert.ok(setup[2].endsWith("자 근데 이렇게 가상환경을 만들었다고 해서 앞으로 설치하는 라이브러리가 자동으로 이 가상환경에 설치되는 건 아닙니다.\n어떤 Python을 이용해서 pip를 실행하느냐에 따라 라이브러리가 설치되는 위치가 달라지기 때문인데요.\n그래서 앞으로 우리 실습에서는 방금 만든 가상환경 내부의 Python 실행 파일을 사용하도록 하겠습니다."));assert.doesNotMatch(setup[3],/import|설치가 끝나면/);
 assert.match(pip[1],/install --upgrade pip/);assert.match(pip[2],/torch==2\.11\.0/);
 const image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0mvifAQaYGJAAbg4AWBsBypcTCsAAAAAASUVORK5CYII=';
 const archived={notes:'retired folder notes',phaseNotes:['old phase',null,null,null],noteReferences:[{id:'retired-ref',phase:0,quote:'old',start:0,title:'old',image}]};
 const disk={step03:{3:{notes:"자, 그다음에 모든 프로젝트에서 같은 공간에 패키지를 설치하면 의존성이 충돌할 수 있겠죠?\n\n예를 들어 우리가 A라는 프로젝트에서는 PyTorch 2.5 버전을 사용하고 있고, B라는 프로젝트에서는 PyTorch 2.11 버전을 사용해야 한다고 생각해 볼게요.\n\n그런데 두 프로젝트가 동일한 Python 환경을 사용하고 있다면, B 프로젝트를 개발하기 위해 PyTorch를 2.11 버전으로 업데이트했을 때 A 프로젝트에서도 2.11 버전을 사용하게 되겠죠?\n\n만약 A 프로젝트에서 사용했던 기능이 새로운 버전에서 변경되거나 제거되었다면, 기존에는 정상적으로 실행되던 A 프로젝트에서 오류가 발생할 수도 있어요.\n\n반대로 A 프로젝트를 정상적으로 실행하기 위해 다시 2.5 버전으로 낮추면 이번에는 B 프로젝트에서 문제가 발생할 수도 있겠죠?\n\n그래서 이런 문제를 방지하기 위해 프로젝트마다 독립적인 Python 실행 환경을 만들어 줄 건데, 이걸 가상환경이라고 합니다.\n\nA 프로젝트와 B 프로젝트가 각각의 가상환경을 사용하게 되면, 서로 다른 버전의 패키지를 설치하더라도 다른 프로젝트에 영향을 주지 않게 되는 거예요.\n\n그래서 우리도 PhysicalAI 프로젝트에서 사용할 가상환경을 하나 만들어 보도록 하겠습니다.\n\n프로젝트 폴더에서 AI 폴더를 만들고 해당 위치로 이동한 뒤 C:\\Python314\\python.exe -m venv .venv를 실행해 주세요. 이미 AI 폴더가 있으면 mkdir은 생략합니다.\n\n자, 이렇게 해서 PhysicalAI 프로젝트 안에 가상환경을 만들었죠?\n\n그런데 가상환경을 만들었다고 해서 앞으로 설치하는 라이브러리가 자동으로 그 안에 들어가는 건 아니에요. pip를 어떤 Python으로 실행하느냐에 따라 패키지가 설치되는 위치가 달라지거든요.\n\n지금 화면을 보시면 전역 Python으로 pip를 실행했을 때는 왼쪽에, 방금 만든 가상환경의 Python으로 실행했을 때는 오른쪽에 패키지가 설치되죠? 지금은 설치 위치를 비교해 보는 예시고, 아직 실제로 패키지를 설치한 건 아니에요.\n\n그래서 앞으로 우리 실습에서는 방금 만든 .venv 안에 있는 Python을 이용해서 필요한 패키지를 설치할 거예요.\n\n설치가 끝나면 같은 Python 실행 파일로 import를 확인합니다. 다른 환경에 설치된 패키지가 자동으로 사용할 수 있게 되는 것은 아니에요. 실제 설치와 import 결과는 PowerShell에서 확인합니다.",phaseNotes:[null,"프로젝트 폴더에서 AI 폴더를 만들고 해당 위치로 이동한 뒤 C:\\Python314\\python.exe -m venv .venv를 실행해 주세요. 이미 AI 폴더가 있으면 mkdir은 생략합니다.","자, 이렇게 해서 PhysicalAI 프로젝트 안에 가상환경을 만들었죠?\n\n그런데 가상환경을 만들었다고 해서 앞으로 설치하는 라이브러리가 자동으로 그 안에 들어가는 건 아니에요. pip를 어떤 Python으로 실행하느냐에 따라 패키지가 설치되는 위치가 달라지거든요.\n\n지금 화면을 보시면 전역 Python으로 pip를 실행했을 때는 왼쪽에, 방금 만든 가상환경의 Python으로 실행했을 때는 오른쪽에 패키지가 설치되죠? 지금은 설치 위치를 비교해 보는 예시고, 아직 실제로 패키지를 설치한 건 아니에요.\n\n그래서 앞으로 우리 실습에서는 방금 만든 .venv 안에 있는 Python을 이용해서 필요한 패키지를 설치할 거예요.","설치가 끝나면 같은 Python 실행 파일로 import를 확인합니다. 다른 환경에 설치된 패키지가 자동으로 사용할 수 있게 되는 것은 아니에요. 실제 설치와 import 결과는 PowerShell에서 확인합니다."]},4:archived,5:{notes:"먼저 Python 패키지 설치 도구인 pip를 업데이트하겠습니다. 그다음 PyTorch를 설치할 거예요. PyTorch는 Tensor 연산과 신경망 모델 제작 및 학습을 위한 라이브러리입니다.\n이번 실습은 CPU에서 실행되는 작은 모델을 만들기 때문에 CPU 전용 패키지 인덱스를 사용합니다. 기존 실습에서 안내한 2.11.0 버전을 기준으로 하고, 학원 PC에서 설치할 때는 실제 패키지 지원 여부를 확인해야 해요.",phaseNotes:[null,'custom 5-2',"먼저 .venv의 Python으로 pip를 업데이트하고 CPU 전용 PyTorch 패키지를 설치합니다. 이전 실습에서 지정한 torch==2.11.0 및 CPU 패키지 인덱스는 전체 코드에서 확인하세요. 실제 설치 환경에서 패키지 지원 여부도 확인합니다.",null]},8:{notes:'custom last slide'}}};
 const h=editHarness(disk),rows=h.readEdits('step03');assert.deepEqual(rows[3].phaseNotes,[null,setup[1],setup[2],setup[3]]);assert.equal(rows[3].notes,course.slides[3].notes);assert.equal(rows[4].notes,course.slides[4].notes);assert.deepEqual(rows[4].phaseNotes,[null,'custom 5-2',pip[2],null]);assert.deepEqual(rows.retiredLayout4,archived);assert.equal(rows[7].notes,'custom last slide');
 assert.ok(h.persistEdits('step03',rows));assert.deepEqual(h.buildNotesBackupData().courses['03'][4],archived);assert.deepEqual(disk.step03[4],archived);assert.equal(disk.step03[5].phaseNotes[1],'custom 5-2');
 const custom=editHarness({step03:{3:{notes:'custom whole',phaseNotes:[null,'custom 4-2','custom 4-3','custom 4-4']}}}).readEdits('step03')[3];assert.equal(custom.notes,'custom whole');assert.deepEqual(custom.phaseNotes,[null,'custom 4-2','custom 4-3','custom 4-4']);
 const render=new Function('code','info','grid','box','venv',lessonFn('venvConflictVisual')+'\n'+lessonFn('venvFolderVisual')+'\n'+lessonFn('venvSetup')+'\n'+lessonFn('pipInstall')+'\nreturn {venvSetup,pipInstall};')((v)=>v,v=>v,v=>v,(title,html)=>title+html,()=> 'comparison');
 assert.match(render.venvSetup(course.slides[3],{},1),/mkdir AI/);assert.match(render.venvSetup(course.slides[3],{},2),/python\.exe -m venv \.venv/);assert.doesNotMatch(render.venvSetup(course.slides[3],{},3),/import/);
 assert.ok(render.pipInstall(course.slides[4],1).includes(course.slides[4].code.split('\n\n')[0]));assert.ok(render.pipInstall(course.slides[4],2).includes(course.slides[4].code.split('\n\n')[1]));
});


test('venv visuals show package names only when selected, without placeholder labels',()=>{
 const render=new Function('box','grid','info',lessonFn('venv')+'\nreturn venv;')((title,html)=>'<section><h3>'+title+'</h3>'+html+'</section>',html=>html,a=>a);
 for(const env of ['global','venv'])for(let p=0;p<4;p++){
   const html=render({env},p),sections=html.split('</section>');
   assert.doesNotMatch(html,/실습 패키지 미설치|\(예시\)/);
   assert.ok(html.includes('C:\\Python314'));assert.ok(html.includes('AI\\.venv\\Scripts\\python.exe'));
   for(const name of ['torch','numpy','onnx','onnxruntime']){
      assert.equal(sections[0].includes('<span>'+name+'</span>'),p>=2&&env==='global');
      assert.equal(sections[1].includes('<span>'+name+'</span>'),p>=2&&env==='venv');
   }
 }
});

test('student stage copy omits targeted redundant example and presentation labels',()=>{
 const renderSource=page.split('\n').slice(220,1009).join('\n');
 for(const label of ["<div class=\"small-text\">실습 패키지 미설치(예시)</div>","등록 목록 · 예시","AI 분류 예시","CPU 추론 예시","방향별 경계 좌표 예시","예시 1 · Actor 생성","예시 2 · AI 모델 실행","모델 출력 점수 (예시)","예측 결과 (예시)","숫자 3개를 1묶음으로 받는 예시","모델 생성 가능 예시","일반 GPU 인터페이스 예시: CPU↔GPU 데이터 이동 필요","모델에 포함되는 정보 (예시)","실행 결과 예시","조회 성공 예시","조회 실패 예시","허용 오차 예시","엔진 시작: 아직 등록된 CPU Runtime이 없다고 가정한다."])assert.ok(!renderSource.includes(label),label);
 const slides=lessonData().flatMap(c=>c.slides);
 for(const slide of slides)for(const value of [slide.sub,slide.take,...(slide.cards||[]).flat()])assert.ok(!["실습에서 사용할 실제 프로젝트명은 PhysicalAI.","기존 실습의 변환 설정을 그대로 유지한다.","기존 실습에서 실제 확인한 결과를 기준으로 한다.","기존 실습 확인: Python에서 모델 변환과 추론 결과 일치.","강사 화면에서 Weight와 Bias를 조절해 보자.","이 그림은 1입력·1출력 교육용 모델의 계산 예시다.","강사 화면에서 1회 또는 50회 학습을 눌러 예측선의 변화를 확인하자.","간단한 연산을 이용한 실행 시연"].includes(value),value);
});


test('all lecture phase tracks share the original STEP 01 palette and size',async()=>{
 const css=await readFile(new URL('../../assets/studio.css',import.meta.url),'utf8');
 assert.ok(page.includes(".stage .demo-track i{display:block;width:24px;height:5px;border-radius:6px;background:#292c31}.stage .demo-track i.done{background:#4fd6a0}.stage .demo-track i.on{background:#3291ff}"));
 assert.doesNotMatch(css,/\.stage\[data-step="01"\][^\n]*\.demo-track/);
});


test('STEP 03 installation commands fit their panels and all later phases use their own narration, preserving custom edits',()=>{
 const getScene=key=>{const l=page.split(/\r?\n/).find(l=>l.startsWith(" '"+key+"':{"));return JSON.parse(l.trimEnd().slice(l.indexOf(':')+1,-1));};
 const slides=lessonData()[2].slides,scene5=getScene('03-06'),scene6=getScene('03-07'),scene7=getScene('03-08'),scene8=getScene('03-09');
 for(const [i,scene] of [[4,scene5],[5,scene6],[6,scene7],[7,scene8]]){assert.equal(Object.keys(scene).length,4);assert.equal(slides[i].notes,Object.values(scene).join('\n\n'));assert.doesNotMatch(slides[i].notes,/왼쪽은 앞에서 설치한|모든 프로젝트에서 같은 공간/);}
 assert.match(scene6[0],/PyTorch 설치까지 완료/);assert.ok(scene6[1].includes(slides[5].code));assert.ok(scene8[1].includes(slides[7].code));
 const stale=["왼쪽은 앞에서 설치한 C:\\Python314입니다. 모든 프로젝트에서 같은 공간에 패키지를 설치하면 의존성이 충돌할 수 있겠죠?","그래서 프로젝트 AI 폴더에 .venv를 생성합니다. 이후에는 AI\\.venv\\Scripts\\python.exe를 이용해 실습 환경을 명확하게 지정할 거예요.","pip가 어느 Python에서 실행되는지에 따라 설치되는 위치가 달라집니다. 선택 메뉴로 전역 환경과 가상환경을 바꿔 보면서 패키지가 어느 곳에 표시되는지 확인해 주세요.","설치가 끝나면 같은 Python 실행 파일로 import를 확인합니다. 다른 환경에 설치된 패키지가 자동으로 사용할 수 있게 되는 것은 아니에요. 실제 설치와 import 결과는 PowerShell에서 확인합니다."],old6="같은 가상환경에서 numpy, onnx, onnxruntime을 추가 설치합니다. numpy는 수치 배열, onnx는 모델 형식 처리와 검사, onnxruntime은 실제 모델 추론에 사용합니다.",old7="torch는 모델 제작과 학습, numpy는 수치 배열, onnx는 모델 구조 검사, onnxruntime은 모델 실행을 담당합니다. 네 라이브러리 모두 같은 실습 가상환경에 설치하도록 할 거예요.",old8="전체 실습 코드에 있는 Python 명령을 실행해서 torch, numpy, onnx, onnxruntime을 import하고 각각의 버전을 출력해 주세요. ModuleNotFoundError가 나오면 설치에 사용한 Python 경로부터 확인합니다.";
 const disk={step03:{5:{phaseNotes:[stale[0]+' \n','custom 5-2',null,null]},6:{notes:"PyTorch만 있으면 신경망을 만들 수 있지만, 언리얼에 전달하기 전에 ONNX 파일을 저장하고 실행해 봐야 하겠죠? 그래서 numpy, onnx, onnxruntime 세 가지를 추가로 설치하겠습니다.\nNumPy는 수치 배열을 관리하고, onnx는 모델 형식을 다루며, onnxruntime은 ONNX 모델을 실제로 실행하는 라이브러리예요. Python에서 먼저 실행 결과를 검증하면 이후 언리얼에서 문제가 발생했을 때 원인을 구분하기 쉬워집니다.",phaseNotes:[stale[0],stale[1],old6,stale[3]]},7:{notes:'custom whole',phaseNotes:[stale[0],'custom 7-2',old7,null]},8:{phaseNotes:[stale[0],null,stale[2],old8]}}};
 const rows=editHarness(disk).readEdits('step03');assert.equal(rows[4].phaseNotes[0],scene5[0]);assert.equal(rows[4].phaseNotes[1],'custom 5-2');assert.deepEqual(rows[5].phaseNotes,Object.values(scene6));assert.equal(rows[5].notes,slides[5].notes);assert.equal(rows[6].notes,'custom whole');assert.deepEqual(rows[6].phaseNotes,[scene7[0],'custom 7-2',scene7[2],null]);assert.equal(rows[7].phaseNotes[0],scene8[0]);assert.equal(rows[7].phaseNotes[3],scene8[3]);
 const render=new Function('code','info','grid','box',lessonFn('pipInstall')+'\n'+lessonFn('onnxInstall')+'\n'+lessonFn('importCheck')+'\nreturn {pipInstall,onnxInstall,importCheck};')((v)=>'<div class="codebox"><pre>'+v+'</pre></div>',v=>v,v=>v,(title,html)=>title+html);
 for(const p of [2,3]){const html=render.pipInstall(slides[4],p);assert.match(html,/step03-long-command/);assert.ok(html.includes(slides[4].code.split('\n\n')[1]));}assert.ok(render.onnxInstall(slides[5],1).includes(slides[5].code));assert.ok(render.importCheck(slides[7],1).includes(slides[7].code));assert.match(page,/step03-long-command pre\{font-size:17px/);
});


test('STEP 03 4-1 compares shared and isolated PyTorch versions; 4-2 shows Explorer to PowerShell to AI folder',()=>{
 const render=new Function('code','info','venv',lessonFn('venvConflictVisual')+'\n'+lessonFn('venvFolderVisual')+'\n'+lessonFn('venvSetup')+'\nreturn venvSetup;')(v=>v,v=>v,()=> 'existing comparison');
 const dependencies=render({}, {},0),folder=render({}, {},1);
 for(const text of ["프로젝트 A","프로젝트 B","PyTorch 2.5","PyTorch 2.11","C:\\Python314","A/.venv","B/.venv","불일치","독립적인 패키지 버전 유지"])assert.ok(dependencies.includes(text),text);
 for(const text of ["파일 탐색기","powershell","Enter","PowerShell","PS …\\PhysicalAI&gt;","mkdir AI","venv-created-folder","PhysicalAI.uproject"])assert.ok(folder.includes(text),text);
 assert.doesNotMatch(folder,/-m venv|cd AI/);assert.match(render({}, {},2),/python\.exe -m venv \.venv/);assert.match(render({}, {},3),/Scripts/);
});


test('STEP 04 1-1 illustrates the reason for the small test model; 1-2 shows exact arithmetic and a shared expected output',()=>{
 const render=new Function(lessonFn('testModelIntro')+'\nreturn testModelIntro;')();
 const first=render(0),second=render(1);
 for(const text of ["이미지 인식 모델","작은 테스트 모델","이미지 입력","신경망","입력 3개","출력 3개","Unreal 연결 확인"])assert.ok(first.includes(text),text);
 for(const text of ["y = 2x + 1","1 × 2 + 1","2 × 2 + 1","3 × 2 + 1","검증 기준  [3, 5, 7]","PyTorch","ONNX Runtime","Unreal NNE"])assert.ok(second.includes(text),text);
 assert.doesNotMatch(first,/검증 기준  \[3, 5, 7\]/);assert.match(lessonFn('renderDemo'),/if\(key\(s,n\)==='04-01'\)return wrap\(p,total,'',testModelIntro\(p\)\)/);assert.equal(lessonData()[3].slides[0].cards.length,2);
});


test('STEP 04 2-1 onward has distinct phase visuals and continuous narration without changing the actual Python code or phase indices',()=>{
 const slides=lessonData()[3].slides,counts={"2":4,"3":4,"4":4,"5":4,"6":3,"7":5,"8":5,"9":5,"10":5,"11":4,"12":5},names=['step04Code','step04File','step04Calc','step04Network','step04Tensor','step04Visual','step04PhaseTitles'];
 const render=new Function('code','box','info','grid','flow','vector','num','esc',names.map(lessonFn).join('\n')+'\nreturn {step04Visual,step04PhaseTitles};')((v)=>'<div class="codebox"><pre>'+v+'</pre></div>',(title,html)=>title+html,v=>v,v=>v,v=>v.flat().join(' '),v=>v.join(', '),v=>String(v),v=>String(v));
 const d={x:[1,2,3],w:[2,0,0,0,2,0,0,0,2],b:[1,1,1],out:0,shape:1};
 for(let p=3;p<=12;p++){const k='04-'+String(p).padStart(2,'0'),line=page.split('\n').find(v=>v.startsWith(" '"+k+"':[")),notes=JSON.parse(line.trim().slice(k.length+3,-1));assert.equal(notes.length,counts[p]);assert.equal(slides[p-1].notes,notes.join('\n\n'));assert.equal(render.step04PhaseTitles(p-1).length,counts[p]);for(let i=0;i<counts[p];i++){const html=render.step04Visual(slides[p-1],p-1,d,i,{test:[4,2,3]});assert.ok(html.includes('data-step04-visual="'+p+'-'+(i+1)+'"'));assert.doesNotMatch(html,/undefined/);}}
 for(const [p,i,word] of [[3,1,"9개 Weight"],[4,3,"3, 5, 7"],[5,0,"import torch.nn as nn"],[5,1,"nn.Linear(3, 3)"],[5,2,"torch.eye(3) * 2.0"],[5,3,"return self.linear(x)"],[6,0,"model.eval()"],[6,1,"dtype=torch.float32"],[6,2,"output_data = model(input_data)"],[7,2,"ONNX"],[8,0,"model_path = Path(__file__).with_name(\"TestModel.onnx\")"],[8,3,"dynamo=False"],[9,1,"onnx_model = onnx.load(str(model_path))"],[9,2,"onnx.checker.check_model(onnx_model)"],[9,4,"CPUExecutionProvider"],[10,1,"result = session.run([\"output\"], {\"input\": input_data.numpy()})[0]"],[10,4,"torch.testing.assert_close(output_data, torch.from_numpy(result))"],[11,0,".\\.venv\\Scripts\\python.exe CreateTestModel.py"],[11,2,"ONNX Export Success"],[12,3,"NNE Model Data"]])assert.ok(render.step04Visual(slides[p-1],p-1,d,i,{test:[4,2,3]}).includes(word),p+'-'+(i+1)+': '+word);
 const original={"notes":"custom overall","phaseNotes":["입력값으로 [1, 2, 3]을 전달해 볼게요. 첫 번째 입력값만 4로 바꾸면 어떤 출력이 달라질지 생각해 보세요. 실제 계산은 이어지는 단계에서 확인합니다.","custom phase",null,"이제 계산이 끝났으니 출력 Tensor에 결과가 반환됩니다. 초기 입력 [1, 2, 3]이면 [3, 5, 7]이 되죠. 이 값은 교육용 수식 계산이고 실제 ONNX 실행은 별도로 검증하겠습니다."],"noteReferences":[{"id":"keep","phase":1,"quote":"custom"}]},rows=editHarness({step04:{0:{phaseNotes:['custom first','custom second']},1:original}}).readEdits('step04');assert.deepEqual(rows[0].phaseNotes,['custom first','custom second']);assert.deepEqual(rows.retiredLayout1,original);assert.equal(rows[1],undefined);
});

 test('STEP 04 cumulative Python code preserves final source and archives retired scenes',()=>{const c=lessonData()[3];const configure=new Function(lessonIds()+'\n'+page.split('\n').find(l=>l.startsWith('const STEP04_NEW_SLIDES='))+'\n'+lessonFn('configureStep04')+'\nreturn configureStep04;')();configure(c);assert.equal(c.slides.length,13);assert.match(c.slides[1].title,/import/);let prior=[];for(const slide of c.slides)for(const phase of slide.pythonPhases||[]){if(!phase.diff)continue;const rows=phase.diff.rows;assert.deepEqual(rows.filter(r=>r[0]===' ').map(r=>r[1]),prior);prior=rows.map(r=>r[1]);}assert.equal(prior.join('\n'),c.codeFiles[0].text);const archived={notes:'custom old linear'};const h=editHarness({step04:{2:archived}});assert.deepEqual(h.readEdits('step04').retiredLayout2,archived);assert.deepEqual(h.buildNotesBackupData().courses['04'][2].notes,archived.notes);});

 test('STEP04 Linear explanation is split into six synchronized phases without losing edited narration',()=>{const c=lessonData()[3];const configure=new Function(lessonIds()+'\n'+page.split('\n').find(l=>l.startsWith('const STEP04_NEW_SLIDES='))+'\n'+lessonFn('configureStep04')+'\nreturn configureStep04;')();configure(c);const phases=c.slides[3].pythonPhases;assert.equal(phases.length,7);assert.equal(phases[0].diff.rows.length,16);assert.deepEqual(phases.slice(1).map(p=>p.visual),[20,21,22,23,24,25]);assert.ok(phases.slice(1).every(p=>!p.diff));const old=phases.slice(1).map(p=>p.notes).join('\n\n');const h=editHarness({step04:{14:{phaseNotes:['custom first',old],noteReferences:[{id:'custom',phase:1,start:old.indexOf('Weight, 우리말로는 가중치'),quote:'Weight, 우리말로는 가중치',title:'ref',image:''}]}}});const row=h.readEdits('step04')[3];assert.equal(row.phaseNotes[0],'custom first');assert.equal(row.phaseNotes.slice(1).join('\n\n'),old);assert.equal(row.noteReferences[0].phase,3);});

test('Student display follows default boundaries and per-phase saved overrides',()=>{const decide=new Function(lessonIds()+'\n'+['isCodePracticePage','isRuntimeListCheckpoint','isCodePracticeBlackout','studentScreenPhase','shouldHideStudentScreen'].map(lessonFn).join('\n')+'\nreturn shouldHideStudentScreen;')();for(const [i,p,expected] of [[0,0,false],[1,0,true],[2,0,true],[2,1,true],[3,0,true],[3,1,false],[3,6,false],[4,0,false]]){const st={demo:{phase:p,mode:'demo'}},show=Array(p+1).fill(null),hide=Array(p+1).fill(null);show[p]=true;hide[p]=false;assert.equal(decide('04',i,st),expected);assert.equal(decide('04',i,st,show),false);assert.equal(decide('04',i,st,hide),true);}assert.equal(decide('03',0,{},[false]),true);assert.equal(decide('02',2,{demo:{key:'02-11',phase:0,mode:'demo'}},[true]),false);assert.equal(decide('02',2,{demo:{key:'02-11',phase:6,mode:'demo'}},[false]),false);});

 test('Per-phase student visibility is persisted by stable scene ID and included in note backups',()=>{const disk={step04:{13:{phaseNotes:['private note',null],phaseStudentVisible:[true,false]}}};const h=editHarness(disk);const rows=h.readEdits('step04');assert.deepEqual(rows[2].phaseStudentVisible,[true,false]);assert.deepEqual(rows[2].phaseNotes,['private note',null]);rows[2].phaseStudentVisible=[false,true];assert.ok(h.persistEdits('step04',rows));assert.deepEqual(disk.step04[13].phaseStudentVisible,[false,true]);assert.deepEqual(editHarness(disk).readEdits('step04')[2].phaseStudentVisible,[false,true]);const row=h.buildNotesBackupData().courses['04'][13];assert.deepEqual(row.phaseStudentVisible,[false,true]);assert.deepEqual(h.backupRowFromValue(row,2).phaseStudentVisible,[false,true]);assert.equal(h.backupRowFromValue({phaseStudentVisible:['false']},2).phaseStudentVisible,undefined);});

 test('Model-to-instance branching connector has no light diagram plate',async()=>{const css=await readFile(new URL('../../assets/studio.css',import.meta.url),'utf8');assert.match(lessonFn('model'),/class="model-instance-connector"/);assert.match(css,/\.stage svg\.model-instance-connector:not\(svg svg\)\s*\{\s*background:\s*transparent;\s*border-radius:\s*0/);});

 test('STEP05 removes duplicate page but retains stable source IDs and archived display settings',()=>{const raw=lessonData()[4],ids=new Function(lessonIds()+'\nreturn STEP05_SOURCE_IDS;')();const configure=new Function(lessonIds()+'\n'+page.split('\n').find(l=>l.startsWith('const STEP05_LESSON_UPDATES='))+'\n'+lessonFn('configureStep05')+'\nreturn configureStep05;')();const originalCode=raw.codeFiles.map(f=>f.text),practice=raw.slides[5];configure(raw);assert.deepEqual(ids,[0,1,8,11,17,15,16]);assert.equal(raw.slides.length,7);assert.deepEqual(raw.slides[4].phases,practice.phases);assert.deepEqual(raw.codeFiles.map(f=>f.text),originalCode);assert.match(raw.slides[1].notes,/RunSync/);assert.match(raw.slides[5].notes,/TestModel/);assert.match(raw.slides[6].notes,/Inference Test PASS/);const removed={notes:'custom deleted note',phaseStudentVisible:[false,true]},live={phaseNotes:['custom retained'],phaseStudentVisible:[false,true]};const h=editHarness({step05:{2:removed,8:live,17:{phaseStudentVisible:[true]}}});const rows=h.readEdits('step05');assert.deepEqual(rows.retiredLayout2,removed);assert.deepEqual(rows[2],live);assert.deepEqual(rows[4].phaseStudentVisible,[true]);assert.deepEqual(h.buildNotesBackupData().courses['05'][2],removed);assert.deepEqual(h.buildNotesBackupData().courses['05'][8],live);});

test('STEP 06 pages 3–26 contain complete aligned narration without changing phase identity',()=>{
 const match=page.match(/^const STEP06_LESSON = (\{.*\});$/m);
 assert.ok(match);const lesson=JSON.parse(match[1]);
 assert.deepEqual(Object.keys(lesson),Array.from({length:24},(_,i)=>'06-'+String(i+3).padStart(2,'0')));
 assert.deepEqual(Object.values(lesson).map(v=>v.length),[3,4,4,5,3,3,8,9,11,7,5,4,4,4,3,8,5,6,5,4,5,5,4,8]);
 assert.ok(Object.values(lesson).flat().every(v=>v.length===2&&v.every(t=>typeof t==='string'&&t.trim())));
 assert.doesNotMatch(lesson['06-03'].flat().join(' '),/선택해 보세요|선택해 주세요|클릭/);
 assert.match(lesson['06-03'][2][1],/Cylinder/);
 assert.match(lesson['06-20'][3][1],/train_targets/);
 assert.match(lesson['06-24'][4][1],/0\.001f/);
 assert.ok(page.includes("STEP06_LESSON[key(s,n)].map"));
});

test('STEP 06 Weight/Bias, MSE and training phases have consistent deterministic examples',()=>{
 const m=page.match(/^const STEP06_LINE_PHASES=Object\.freeze\((\[\[.*\]\])\);$/m);
 assert.ok(m);
 const pairs=new Function('return '+m[1])();
 assert.deepEqual(pairs,[[2,1],[.5,1],[2,3],[.5,0]]);
 assert.deepEqual(pairs.map(([w,b])=>3*w+b),[7,2.5,9,1.5]);
 const lesson=JSON.parse(page.match(/^const STEP06_LESSON = (\{.*\});$/m)[1]);
 assert.match(lesson['06-05'][1][1],/2\.5/);
 assert.match(lesson['06-05'][2][1],/9/);
 assert.match(lesson['06-05'][3][1],/1\.5/);
 assert.match(lesson['06-07'][1][1],/34\.75/);
 assert.match(lesson['06-12'][4][1],/1\.215/);
 assert.ok(page.includes("case'guidedLine':return 4;case'guidedMSE':return 3;case'guidedTrain':return 7;"));
});

test('STEP 06 gradient expansion keeps saved notes, references and per-phase visibility at the corresponding new phase',()=>{
 const disk={step06:{8:{phaseNotes:['old first','old gradient','old direction'],phaseStudentVisible:[true,false,true],noteReferences:[{id:'ref',phase:1,start:0,quote:'old gradient',title:'ref',image:''}]},11:{phaseNotes:['initial','first update','50th update'],phaseStudentVisible:[false,true,false]}}};
 const h=editHarness(disk),rows=h.readEdits('step06');
 assert.deepEqual(rows[8].phaseNotes,['old first',null,null,null,null,'old gradient',null,'old direction']);
 assert.deepEqual(rows[8].phaseStudentVisible,[true,null,null,null,null,false,null,true]);
 assert.equal(rows[8].noteReferences[0].phase,5);assert.equal(rows[8].noteReferences[0].quote,'old gradient');
 assert.deepEqual(rows[11].phaseNotes,['initial',null,null,null,'first update',null,'50th update']);
 assert.deepEqual(rows[11].phaseStudentVisible,[false,null,null,null,true,null,false]);
 assert.ok(h.persistEdits('step06',rows));const restored=editHarness(disk);
 assert.deepEqual(restored.readEdits('step06'),rows);
 const backup=restored.buildNotesBackupData().courses['06'];
 assert.equal(backup[8].phaseLayout,'step06-gradient-v1');assert.equal(backup[11].phaseLayout,'step06-gradient-v1');
 assert.equal(restored.backupRowFromValue(backup[8],2,8).phaseLayout,'step06-gradient-v1');
});
test('STEP 06 Gradient, exact derivative, learning-rate comparison and batch averaging agree numerically',()=>{
 const names=['step06SingleLoss','step06SingleGradient','step06SingleTrace','step06Changes','step06BatchRows'];
 const api=new Function(names.map(lessonFn).join('\n')+'\nreturn {step06SingleLoss,step06SingleGradient,step06SingleTrace,step06Changes,step06BatchRows};')();
 const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,String(a)+' != '+b);
 near(api.step06Changes(.5,.1).after,7.84);near(api.step06Changes(3.5,.1).after,10.24);
 near(api.step06Changes(.5,.001).rate,-11.996);near(api.step06Changes(3.5,.001).rate,12.004);
 assert.deepEqual(api.step06SingleGradient(.5),{w:-12,b:-6});assert.deepEqual(api.step06SingleGradient(3.5),{w:12,b:6});
 near(api.step06SingleTrace(.05,1).at(-1).w,1.1);near(api.step06SingleTrace(.05,1).at(-1).loss,3.24);
 near(api.step06SingleTrace(.3,1).at(-1).w,4.1);near(api.step06SingleTrace(.3,1).at(-1).loss,17.64);
 const rows=api.step06BatchRows();assert.equal(rows.reduce((a,r)=>a+r[4],0)/5,-39);assert.equal(rows.reduce((a,r)=>a+r[5],0)/5,-11);
 const l=JSON.parse(page.match(/^const STEP06_LESSON = (\{.*\});$/m)[1]);
 assert.match(l['06-09'][3][1],/-11\.996/);assert.match(l['06-09'][5][1],/-12/);assert.match(l['06-09'][6][1],/-6/);assert.match(l['06-12'][3][1],/-195/);
});

test('STEP 06 Python code-writing phases reconstruct the exact full source, and only the final Unreal tolerance phase changes C++',()=>{
 const courses=lessonData(),lesson=JSON.parse(page.match(/^const STEP06_LESSON = (\{.*\});$/m)[1]);
 const def=page.split('\n').find(l=>l.startsWith('const STEP06_CODE_ENDS = '));
 const phases=new Function(def+'\n'+lessonFn('step06PracticePhases')+'\nreturn step06PracticePhases;')();
 const original=courses[5].codeFiles.find(f=>f.name==='TrainTestModel.py').text.split('\n');
 let prior=[],count=0;
 for(let p=19;p<=23;p++){
  const rows=phases(p,courses,lesson);assert.equal(rows.length,lesson['06-'+p].length);
  for(let i=0;i<rows.length;i++){
   const phase=rows[i];
   if(p===19&&i<2){assert.equal(phase.diff,null);continue}
   const diff=phase.diff;assert.equal(diff.file,'TrainTestModel.py');assert.ok(diff.rows.some(r=>r[0]==='+'));
   assert.deepEqual(diff.rows.filter(r=>r[0]===' ').map(r=>r[1]),prior);
   assert.equal(phase.begin,prior.length);prior=diff.rows.map(r=>r[1]);
   assert.deepEqual(prior,original.slice(0,phase.end));count++;
  }
 }
 assert.equal(count,23);assert.deepEqual(prior,original);assert.equal(prior.length,100);
 const cpp=phases(24,courses,lesson);assert.equal(cpp.length,5);assert.ok(cpp.slice(0,4).every(p=>p.diff===null));
 const rows=cpp[4].diff.rows,old=courses[4].codeFiles.find(f=>f.name==='NNERuntimeTest.cpp').text;
 assert.equal(cpp[4].diff.file,'NNERuntimeTest.cpp');
 assert.equal(rows.filter(r=>r[0]!=='+' ).map(r=>r[1]).join('\n'),old);
 assert.equal(rows.filter(r=>r[0]==='-').length,1);
 assert.equal(rows.filter(r=>r[0]==='+'&&r[1].includes('0.001f')).length,3);
 assert.ok(rows.filter(r=>r[0]!=='-').map(r=>r[1]).join('\n').includes('[NNE] Inference Test PASS'));
 assert.equal(phases(18,courses,lesson),null);assert.equal(phases(25,courses,lesson),null);
});

test('STEP 07 aligned narration and cumulative Python source; previous course snapshots remain pinned',()=>{
 const courses=lessonData(),c=courses[6],lesson=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]);
 assert.equal(c.step,'07');assert.equal(c.slides.length,13);assert.equal(Object.keys(lesson).length,13);
 for(let i=0;i<c.slides.length;i++){const phases=lesson['07-'+String(i+1).padStart(2,'0')];assert.equal(phases.length,c.slides[i].cards.length);assert.equal(c.slides[i].notes,phases.map(v=>v[1]).join('\n\n'));}
 const def=page.split('\n').find(l=>l.startsWith('const STEP07_CODE_ENDS = '));
 const phases=new Function(def+'\n'+lessonFn('step07PracticePhases')+'\nreturn step07PracticePhases;')();
 const source=c.codeFiles[0].text.split('\n');let prior=[],count=0;
 const temporary=["print(\"HWC Shape:\", image_array.shape)","print(\"HWC dtype:\", image_array.dtype)","print(\"RGB at (x=16, y=48):\", image_array[48, 16].tolist())","print(\"RGB at (x=48, y=48):\", image_array[48, 48].tolist())","print(\"RGB at (x=80, y=48):\", image_array[48, 80].tolist())"];
 for(let p=10;p<=12;p++){const rows=phases(p,courses,lesson);assert.equal(rows.length,lesson['07-'+p].length);for(let i=0;i<rows.length;i++){const row=rows[i];if(!row.diff)continue;assert.equal(row.diff.file,'ImageTensorTest.py');assert.deepEqual(row.diff.rows.filter(r=>r[0]!=='+' ).map(r=>r[1]),prior);prior=row.diff.rows.filter(r=>r[0]!=='-').map(r=>r[1]);assert.deepEqual(prior,p===11&&i===0?source.slice(0,21).concat(temporary):source.slice(0,row.end));assert.deepEqual(row.diff.rows.filter(r=>r[0]==='-').map(r=>r[1]),p===11&&i===2?temporary:[]);count++;}}
 assert.equal(count,14);assert.deepEqual(prior,source);
 assert.match(c.codeFiles[0].text,/permute\(2, 0, 1\)/);assert.match(c.codeFiles[0].text,/unsqueeze\(0\)/);assert.match(c.codeFiles[0].text,/contiguous\(\)/);assert.match(c.codeFiles[0].text,/110592/);assert.match(c.codeFiles[0].text,/Image Tensor Test PASS/);
});

test('STEP 07 normalization splits the explanation into eight aligned phases and calculates exact example values',()=>{
 const c=lessonData()[6],l=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]),phases=l['07-05'];
 assert.equal(phases.length,8);assert.equal(c.slides[4].notes,phases.map(v=>v[1]).join('\n\n'));assert.equal(c.slides[4].cards.length,8);
 assert.equal(Object.values(l).reduce((n,p)=>n+p.length,0),63);
 const values=new Function(lessonFn('step07NormalizationExample')+'\nreturn step07NormalizationExample();')();
 assert.deepEqual(values.map(v=>[v.x,v.pred,v.loss,v.gradient,v.change,v.next]),[[255,255,65025,130050,13005,-13004],[1,1,1,2,.2,.8]]);
 assert.match(phases[2][1],/130,050/);assert.match(phases[3][1],/-13,004/);assert.match(phases[5][1],/0\.502/);
 assert.match(page,/case 5:html=step07NormalizationVisual\(p\);break;/);
});
test('STEP 07 legacy edited normalization narration, references, and visibility follow the expanded layout',()=>{
 const long='왜냐면, 신경망을 학습시킬 때는 입력값의 범위를 일정하게 맞춰 주는 것이 안정적인 학습에 도움이 되기 때문이에요.\n\n앞에서 신경망은 입력값에 Weight를 곱해서 연산하고, 학습 과정에서는 Gradient를 이용해 Weight를 수정한다고 했었죠? 그런데 입력값의 크기가 너무 크면 연산 결과뿐만 아니라 Gradient의 크기도 커질 수 있어요. 그러면 Weight가 한 번에 너무 많이 수정되면서 Loss가 안정적으로 감소하지 않을 수 있습니다.\n\n그래서 입력값의 범위를 적절하게 조절해 이러한 문제를 줄여 주는 거예요.\n\n먼저 픽셀 데이터의 자료형을 float32로 변환하고, 각각의 값을 최댓값인 255로 나누어 줄 겁니다.\n\n이렇게 하면 0은 0.0이 되고, 255는 1.0이 되겠죠? 그리고 중간 밝기에 해당하는 128은 약 0.502가 됩니다.\n\n이렇게 데이터가 나타내는 상대적인 밝기는 유지하면서 값의 범위를 일정하게 맞춰 주는 과정을 정규화라고 합니다.';
 const ref=(id,phase,txt,quote)=>({id,phase,start:txt.indexOf(quote),quote,title:id,image:''});
 const tail='custom last note',refs=[ref('g',1,long,'Gradient의 크기도 커질 수 있어요.'),ref('v',1,long,'128은 약 0.502가 됩니다.'),ref('last',2,tail,'last note')];
 const row={notes:'custom overall',title:'custom title',phaseNotes:['custom first',long,tail],phaseStudentVisible:[true,false,true],noteReferences:refs},other={phaseNotes:['other lesson'],phaseStudentVisible:[true]},disk={step07:{4:row,6:other}};
 const h=editHarness(disk),m=h.readEdits('step07')[4];
 assert.equal(m.phaseLayout,'step07-normalize-v1');assert.equal(m.phaseNotes[0],'custom first');assert.equal(m.phaseNotes[7],tail);
 assert.equal(m.phaseNotes.slice(1,7).join(' ').replace(/\s+/g,' '),long.replace(/\s+/g,' '));assert.ok(m.phaseNotes.slice(1,7).every(v=>typeof v==='string'&&v.length));
 assert.deepEqual(m.phaseStudentVisible,[true,false,false,false,false,false,false,true]);
 assert.deepEqual(m.noteReferences.map(r=>r.phase),[2,5,7]);for(const r of m.noteReferences)assert.equal(m.phaseNotes[r.phase].slice(r.start,r.start+r.quote.length),r.quote);
 assert.equal(m.notes,row.notes);assert.equal(m.title,row.title);assert.deepEqual(h.readEdits('step07')[6],other);
 assert.equal(h.persistEdits('step07',h.readEdits('step07')),true);
 const again=editHarness(disk),saved=again.readEdits('step07')[4];assert.deepEqual(saved,m);
 const backup=again.buildNotesBackupData().courses['07'][4];assert.equal(backup.phaseLayout,'step07-normalize-v1');assert.deepEqual(backup.phaseNotes,m.phaseNotes);
 assert.deepEqual(again.backupRowFromValue(backup,2,8).noteReferences,m.noteReferences);
 const unknown='custom note with unknown structure, kept verbatim';const fallback=editHarness({step07:{4:{phaseNotes:[null,unknown,null]}}}).readEdits('step07')[4];assert.equal(fallback.phaseNotes[1],unknown);assert.equal(fallback.phaseNotes.length,8);
 const crossing='소개. 그런데 입력값의 크기가 너무 크면 문제가 생깁니다.';const cross=ref('cross',1,crossing,'소개. 그런데 입력값의 크기가');const safe=editHarness({step07:{4:{phaseNotes:[null,crossing,null],noteReferences:[cross]}}}).readEdits('step07')[4];assert.equal(safe.phaseNotes[1],crossing);assert.equal(safe.noteReferences[0].phase,1);
});

test('STEP 07 CHW demonstrates model input convention, axis identity, data and index equivalence across seven phases',()=>{
 const c=lessonData()[6],l=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]),phases=l['07-06'];
 assert.equal(phases.length,7);assert.equal(c.slides[5].notes,phases.map(v=>v[1]).join('\n\n'));assert.equal(c.slides[5].cards.length,7);
 assert.match(phases[1][1],/Conv2d/);assert.match(phases[1][1],/NCHW/);assert.match(phases[1][1],/HWC가 잘못된 구조인 것은 아니/);
 assert.match(phases[3][1],/permute\(2, 0, 1\)/);assert.match(phases[6][1],/Batch/);
 const convert=new Function(lessonFn('step07ChwData')+'\nreturn step07ChwData;')(),data=convert([[255,0,0],[0,255,0],[0,0,255],[0,255,255],[255,0,255],[255,255,0]]);
 assert.deepEqual(data.hwc,[[[1,0,0],[0,1,0],[0,0,1]],[[0,1,1],[1,0,1],[1,1,0]]]);
 assert.deepEqual(data.chw,[[[1,0,0],[0,1,1]],[[0,1,0],[1,0,1]],[[0,0,1],[1,1,0]]]);
 for(let y=0;y<2;y++)for(let x=0;x<3;x++)for(let c=0;c<3;c++)assert.equal(data.hwc[y][x][c],data.chw[c][y][x]);
 assert.equal(data.hwc[1][0][2],1);assert.equal(data.chw[2][1][0],1);
 assert.match(page,/case 6:html=step07ChwVisual\(p\);break;/);assert.doesNotMatch(lessonFn('step07AxisRow'),/demo-node|class="on"|class="done"/);
});
test('STEP 07 CHW layout expands safely without losing legacy edited notes, references, or screen settings',()=>{
 const first="자 이번에도 96짜리로 하면 계산이 어려워지니까 좀 작은 이미지로 예시를 들어볼게요. 이 작은 이미지의 Shape는 [2, 3, 3]입니다. 각 픽셀에 RGB 값이 묶여 있는 순서였죠?";
 const row={notes:'whole',title:'title',phaseNotes:[first,'custom axis','custom permute','custom apply'],phaseStudentVisible:[true,false,true,false],noteReferences:[{id:'axis',phase:1,start:7,quote:'axis',title:'ref',image:''}]},disk={step07:{5:row,6:{phaseNotes:['next']}}};
 const h=editHarness(disk),m=h.readEdits('step07')[5];assert.equal(m.phaseLayout,'step07-chw-v1');assert.equal(m.phaseNotes.length,7);
 assert.ok(m.phaseNotes[0].startsWith(first));assert.match(m.phaseNotes[0],/정규화/);
 assert.deepEqual(m.phaseNotes.slice(1),[null,'custom axis','custom permute',null,null,'custom apply']);
 assert.deepEqual(m.phaseStudentVisible,[true,true,false,true,true,true,false]);assert.equal(m.noteReferences[0].phase,2);assert.equal(m.noteReferences[0].start,7);assert.equal(m.phaseNotes[2].slice(7,11),'axis');
 assert.equal(m.notes,'whole');assert.equal(m.title,'title');assert.deepEqual(h.readEdits('step07')[6],{phaseNotes:['next']});
 assert.equal(h.persistEdits('step07',h.readEdits('step07')),true);const again=editHarness(disk);assert.deepEqual(again.readEdits('step07')[5],m);
 const backup=again.buildNotesBackupData().courses['07'][5];assert.equal(backup.phaseLayout,'step07-chw-v1');assert.deepEqual(again.backupRowFromValue(backup,2,7).phaseNotes,m.phaseNotes);
 const old=["앞에서 본 작은 이미지의 Shape는 [2, 3, 3]입니다. 각 픽셀에 RGB 값이 묶여 있는 순서였죠?","HWC에서 0번 축이 높이, 1번 축이 너비, 2번 축이 채널입니다. 채널을 맨 앞으로 옮기려면 기존 2번, 0번, 1번 축 순서로 배치하면 됩니다.","PyTorch의 permute(2, 0, 1)은 축의 순서를 바꿉니다. [2, 3, 3]이 [3, 2, 3]으로 바뀌고, 채널별로 전체 픽셀 값을 볼 수 있게 되죠. RGB 값 자체가 바뀌는 것은 아닙니다.","실습 이미지에서는 [96, 96, 3]이 [3, 96, 96]으로 바뀝니다. 이제 첫 번째 인덱스 0은 Red, 1은 Green, 2는 Blue 채널을 의미합니다."];
 const defaults=editHarness({step07:{5:{phaseNotes:old}}}).readEdits('step07')[5];assert.deepEqual(defaults.phaseNotes,Array(7).fill(null));
 const custom=editHarness({step07:{5:{phaseNotes:['unknown text']}}}).readEdits('step07')[5];assert.equal(custom.phaseNotes[0],'unknown text');
});

test('STEP 07 page eight distinguishes CHW logical reads from contiguous storage with two pixels',()=>{
 const sample=new Function(lessonFn('step07MemoryExample')+'\nreturn step07MemoryExample();')();
 assert.deepEqual(sample.stored,['R0','G0','B0','R1','G1','B1']);
 assert.deepEqual(sample.readSlots,[0,3,1,4,2,5]);
 assert.deepEqual(sample.logical,['R0','R1','G0','G1','B0','B1']);
 assert.deepEqual(sample.packed,sample.logical);assert.notEqual(sample.packed,sample.stored);
 assert.deepEqual(sample.packedReadSlots,[0,1,2,3,4,5]);
 for(let i=0;i<6;i++){assert.equal(sample.logical[i],sample.stored[sample.readSlots[i]]);assert.equal(sample.logical[i],sample.packed[sample.packedReadSlots[i]]);}
 const render=new Function(['step07MemoryExample','step07MemoryRow','step07MemoryVisual'].map(lessonFn).join('\n')+'\nconst esc=s=>String(s);return step07MemoryVisual;')();
 const before=render(1),after=render(2);
 assert.match(before,/data-memory-phase="read"/);assert.match(before,/data-memory-row="original"/);assert.match(before,/data-memory-row="logical"/);assert.doesNotMatch(before,/data-memory-row="packed"/);
 assert.match(after,/data-memory-phase="pack"/);assert.match(after,/data-memory-row="original"/);assert.match(after,/data-memory-row="packed"/);assert.match(after,/필요한 경우 실제 재배치/);
 assert.match(page,/step07MemoryVisual\(1\),step07MemoryVisual\(2\)/);
 const c=lessonData()[6],l=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]);assert.equal(l['07-08'].length,4);assert.equal(c.slides[7].notes,l['07-08'].map(v=>v[1]).join('\n\n'));
});

test('STEP 07 page nine removes installation verification only; active source and saved data migrate',()=>{
 const course=lessonData()[6],lesson=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]),phases=lesson['07-09'];
 assert.deepEqual(phases.map(v=>v[0]),['기존 AI 폴더 열기','Pillow 설치','새 파일 생성']);assert.equal(course.slides[8].cards.length,3);assert.equal(course.slides[8].notes,phases.map(v=>v[1]).join('\n\n'));
 const visual=page.split('\n').find(l=>l.startsWith("case 9:html=[code('PhysicalAI/"));assert.ok(visual.includes('pip install pillow'));assert.ok(visual.includes('ImageTensorTest.py'));assert.doesNotMatch(visual,/PIL.__version__|설치 확인/);
 const ref=(id,phase,quote)=>({id,phase,start:0,quote,title:id,image:''}),row={phaseNotes:['folder','install','removed','create'],phaseStudentVisible:[true,false,true,false],noteReferences:[ref('removed',2,'removed'),ref('create',3,'create')]},other={phaseNotes:['next unchanged']};
 const disk={step07:{8:row,9:other}},h=editHarness(disk),active=h.readEdits('step07')[8],archive=h.readEdits('step07').retiredLayout99;
 assert.equal(active.phaseLayout,'step07-setup-v1');assert.deepEqual(active.phaseNotes,['folder','install','create']);assert.deepEqual(active.phaseStudentVisible,[true,false,false]);assert.deepEqual(active.noteReferences,[ref('create',2,'create')]);assert.deepEqual(archive,{phaseNotes:['removed'],phaseStudentVisible:[true],noteReferences:[ref('removed',0,'removed')]});assert.deepEqual(h.readEdits('step07')[9],other);
 assert.equal(h.persistEdits('step07',h.readEdits('step07')),true);const restored=editHarness(disk);assert.deepEqual(restored.readEdits('step07')[8],active);assert.deepEqual(restored.readEdits('step07').retiredLayout99,archive);
 const backup=restored.buildNotesBackupData().courses['07'];assert.deepEqual(backup[8],active);assert.deepEqual(backup[99],archive);assert.deepEqual(restored.backupRowFromValue(backup[8],2,3),active);
 const legacy=editHarness({step07:{8:{phaseStudentVisible:[null,null,null,true]}}}).readEdits('step07')[8];assert.deepEqual(legacy.phaseStudentVisible,[null,null,true]);
 assert.match(page,/source===8&&value\?\.phaseLayout!=='step07-setup-v1'\?4:n/);
});

test('STEP 07 writes temporary image prints, executes, then replaces them with Tensor conversion; later phases match final source',()=>{
 const c=lessonData(),course=c[6],lesson=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]);
 const def=page.split('\n').find(l=>l.startsWith('const STEP07_CODE_ENDS = ')),phases=new Function(def+'\n'+lessonFn('step07PracticePhases')+'\nreturn step07PracticePhases;')();
 const expected={
  11:[[[22,23,24,25,26],['image_array.shape','image_array.dtype','image_array[48, 16]','tolist()','16, 48, 80']],[[],['PowerShell','HWC Shape','HWC dtype','[255, 0, 0]','TestImage.png','다음 단계']],[[22],['print문 다섯 줄','지워 주세요','torch.from_numpy(image_array)','torch.uint8']],[[23],['to(torch.float32)','255.0']],[[25,26],['permute(2, 0, 1)','list(image_tensor.shape)','[3, 96, 96]']],[[28,29,30],['unsqueeze(0)','NCHW Shape','is_contiguous()','False']],[[],['PowerShell','ImageTensorTest.py','아직 contiguous()는 작성하지 않은 상태']],[[],['CHW Shape','NCHW Shape','Before Contiguous','False','is_contiguous()']],[[],['RGB','RRR, GGG, BBB','R0','R1','False']],[ [32],['image_tensor.contiguous()','[1, 3, 96, 96]','True','다음 페이지']]],
  12:[[[34,35,36,37],['image_tensor.dtype','is_contiguous()','numel()','element_size()','110,592','이미 출력']],[[],['PowerShell','ImageTensorTest.py','일곱 개','아직 assert']],[[],['Before Contiguous','False','Is Contiguous','True','27648','110592','assert']],[[39,40,41,42,43,44],['image_array','np.uint8','image_tensor','torch.float32','is_contiguous()','110592','AssertionError']],[[46,47,48,50],['image_tensor[0, :, 48, 16]','콜론(:)','torch.equal()','[0.0, 1.0, 0.0]','[0.0, 0.0, 1.0]','Image Tensor Test PASS']],[[],['PowerShell','.venv','TestImage.png']],[[],['다시 출력되지 않아요','CHW Shape','NCHW Shape','Before Contiguous','Is Contiguous','Elements','Tensor Bytes','Image Tensor Test PASS']]]};
 for(const [pageNumber,items] of Object.entries(expected)){const n=Number(pageNumber),rows=phases(n,c,lesson);assert.equal(rows.length,items.length);for(let p=0;p<rows.length;p++){const f=rows[p],note=lesson['07-'+n][p][1];let newLine=0;const lines=f.diff?f.diff.rows.flatMap(([mark,line])=>{if(mark==='-')return [];newLine++;return mark==='+'&&line.trim()?[newLine]:[]}):[];assert.deepEqual(lines,items[p][0],n+'-'+(p+1));for(const term of items[p][1])assert.ok(note.includes(term),n+'-'+(p+1)+' missing narration '+term);}}
 const rows=phases(11,c,lesson),temp=rows[0].diff.rows.filter(r=>r[0]==='+').map(r=>r[1]);assert.equal(temp.length,5);assert.equal(rows[1].diff,null);assert.deepEqual(rows[2].diff.rows.filter(r=>r[0]==='-').map(r=>r[1]),temp);assert.deepEqual(rows[2].diff.rows.filter(r=>r[0]==='+').map(r=>r[1]),['image_tensor = torch.from_numpy(image_array)']);assert.ok(temp.every(l=>!course.codeFiles[0].text.includes(l)));assert.equal(course.codeFiles[0].text.split('\n').length,50);
 const out=new Function(lessonFn('step07PracticeExpectedOutput')+'\nreturn step07PracticeExpectedOutput();')();
 const initial=out.hwc.map(([k,v])=>k+': '+v),final=[...out.chw,...out.nchw,...out.tensor].map(([k,v])=>k+': '+v).concat(out.pass);
 assert.deepEqual(initial,['HWC Shape: (96, 96, 3)','HWC dtype: uint8','RGB at (x=16, y=48): [255, 0, 0]','RGB at (x=48, y=48): [0, 255, 0]','RGB at (x=80, y=48): [0, 0, 255]']);
 assert.deepEqual(final,['CHW Shape: [3, 96, 96]','NCHW Shape: [1, 3, 96, 96]','Before Contiguous: False','Tensor dtype: torch.float32','Is Contiguous: True','Elements: 27648','Tensor Bytes: 110592','Image Tensor Test PASS']);
 assert.match(page,/case 11:html=step07PracticeVisual\(11,p\);break;/);assert.match(page,/case 12:html=step07PracticeVisual\(12,p\);break;/);
 assert.match(lesson['07-13'][0][1],/contiguous\(\)/);assert.match(lesson['07-13'][1][1],/합성곱 신경망/);
});

test('STEP 07 updated practice notes replace only exact legacy defaults; custom notes, references, visibility, and earlier lessons stay intact',()=>{
 const old={"10":["배열의 shape와 dtype을 출력해 주세요. 그다음 빨강, 초록, 파랑 영역에 해당하는 x=16, 48, 80 위치를 각각 y=48에서 확인하겠습니다. 배열에서는 y를 먼저 적는다는 점에 주의하세요.","torch.from_numpy에 NumPy 배열을 전달하면 PyTorch의 Tensor로 사용할 수 있습니다. 아직 값의 범위와 축의 순서는 원래 이미지 배열과 같아요.","to(torch.float32)로 실수 자료형을 지정하고 255.0으로 나눕니다. 픽셀의 RGB 값은 이제 0~1 범위에 들어가게 됩니다.","permute(2, 0, 1)을 호출해 채널 축을 맨 앞으로 옮깁니다. 변환된 Shape를 출력하면 [3, 96, 96]이 나와야 해요.","unsqueeze(0)으로 맨 앞에 크기 1인 축을 추가합니다. 최종 입력 Shape인 [1, 3, 96, 96]이 만들어집니다. 아직 메모리가 연속적이지 않은 상태인지 is_contiguous()로 확인해 볼게요.","contiguous()를 호출해 현재 Tensor의 축 순서에 맞게 메모리 배치를 정리해 주세요. Shape와 값은 유지되며, 이어서 검증 코드에서 이 상태를 확인하겠습니다."],"11":["최종 Tensor의 Shape, dtype, 연속성, 원소 개수와 원소 데이터 크기를 출력해 볼게요. numel()은 원소 개수이고 element_size()는 원소 하나의 바이트 크기입니다.","assert는 지정한 조건이 참인지 확인하는 Python 구문입니다. 조건이 맞지 않으면 실행을 중단하고 오류가 발생해요. Shape와 자료형, 연속성과 원소 데이터 크기가 예상한 값인지 검사해 주세요.","빨강, 초록, 파랑 위치의 Tensor 값을 각각 [1,0,0], [0,1,0], [0,0,1]과 비교하겠습니다. NCHW이므로 배치 0, 모든 채널, y, x 순으로 인덱스를 지정해야 합니다. 모든 assert를 통과하면 마지막 PASS가 출력됩니다.","AI 폴더의 PowerShell에서 기존 .venv의 Python으로 ImageTensorTest.py를 실행해 주세요. TestImage.png가 만들어지는지 확인합니다.","화면에 표시된 예상 Shape와 픽셀 값, 최종 Image Tensor Test PASS를 실제 터미널 출력과 비교하세요. 이 화면은 예상 결과이며 PASS는 직접 실행했을 때 확인해야 합니다."],"12":["오늘은 이미지의 픽셀을 RGB 숫자로 읽고, HWC에서 CHW로 축을 바꾸고, 배치 차원을 추가해서 NCHW Tensor를 만들었습니다. 값은 float32의 0~1 범위로 맞췄습니다.","다음 차시에서는 이 형태의 이미지 Tensor를 CNN에 입력해서 이미지의 지역적인 특징을 계산하는 방법을 살펴보겠습니다. 오늘의 테스트 이미지는 전처리 검증용이므로 아직 물체 분류 모델을 학습한 것은 아니에요.","이후 큐브, 원통, 구체를 분류하는 모델을 학습하고 ONNX로 변환해서 Unreal NNE에서 실행할 겁니다. 지금 만든 전처리와 나중에 Unreal에서 사용할 전처리의 규칙을 동일하게 맞추는 것이 중요합니다."]};
 const ref={id:'linked',phase:3,start:0,quote:'permute',title:'ref',image:''},row={notes:old[10].join('\n\n'),phaseNotes:[old[10][0],'custom narration',null,old[10][3],null,null],phaseStudentVisible:[true,false,null,true,false,true],noteReferences:[ref]},other={phaseNotes:['page ten custom'],phaseStudentVisible:[false]};
 const disk={step07:{9:other,10:row,11:{phaseNotes:old[11]},12:{phaseNotes:['own summary']}}},h=editHarness(disk),edits=h.readEdits('step07'),updated=lessonData()[6].slides[10].notes;
 assert.equal(edits[10].notes,updated);assert.deepEqual(edits[10].phaseNotes,[null,null,"자, 이미지가 의도한 대로 만들어진 것을 확인했으니까, 방금 작성했던 확인용 print문 다섯 줄은 모두 지워 주세요.\n\n"+'custom narration',null,old[10][3],null,null,null,null,null]);assert.deepEqual(edits[10].phaseStudentVisible,[true,null,false,null,true,false,null,null,null,true]);assert.deepEqual(edits[10].noteReferences,[{...ref,phase:4}]);assert.deepEqual(edits[11].phaseNotes,Array(7).fill(null));assert.deepEqual(edits[12].phaseNotes,['own summary']);assert.deepEqual(edits[9],other);
 assert.equal(h.persistEdits('step07',edits),true);assert.deepEqual(editHarness(disk).readEdits('step07'),edits);
});

test('STEP 07 checkpoint insertion migrates v0.15.34 notes, reference offsets, visibility, and final-output defaults exactly once',()=>{
 const previous={"10":["자, 앞에서 이미지 파일을 읽어서 image_array라는 NumPy 배열을 만들었죠? 먼저 이미지 데이터가 제대로 들어왔는지 출력해서 확인할 수 있도록 코드를 작성해 볼게요.\n\n첫 번째 print문에서는 image_array.shape를 출력합니다. 가로와 세로가 각각 96이고 RGB 값이 세 개니까 (96, 96, 3)이 나오겠죠? 두 번째 print문에서는 image_array.dtype을 출력해서 앞에서 지정한 uint8 자료형인지 확인할 겁니다.\n\n그다음 세 개의 print문에서는 우리가 빨강, 초록, 파랑으로 채웠던 각 영역의 픽셀을 하나씩 읽어 볼 거예요. 세로 좌표는 모두 48이고, 가로 좌표만 각각 16, 48, 80으로 지정합니다. HWC 배열이니까 image_array[48, 16]처럼 y를 먼저 적고 x를 그 뒤에 적어야겠죠? 마지막의 tolist()는 가져온 RGB 값 세 개를 일반 Python 리스트로 바꿔 주는 함수예요.\n\n나중에 이 코드를 실행했을 때 각각 [255, 0, 0], [0, 255, 0], [0, 0, 255]가 출력되는지 확인할 겁니다.","자, 이렇게 NumPy 배열에 이미지가 제대로 들어왔는지 확인할 코드를 작성했는데요. 이제 이 데이터를 PyTorch에서 사용할 수 있는 Tensor로 바꿔 보겠습니다.\n\nimage_tensor = torch.from_numpy(image_array)를 작성해 주세요. from_numpy()에 방금 만든 NumPy 배열을 전달하면 PyTorch Tensor를 얻을 수 있어요. 아직 자료형은 torch.uint8이고, Shape도 [96, 96, 3] 그대로입니다. 지금은 데이터를 Tensor로 읽을 수 있게 만든 것이지, 값의 범위나 축 순서를 바꾼 것은 아니에요.","그다음에는 앞에서 설명했던 정규화를 해 보도록 하겠습니다. image_tensor.to(torch.float32)로 픽셀 값의 자료형을 실수로 바꾸고, 이어서 255.0으로 나눠 주세요.\n\n이 연산은 Tensor에 들어 있는 모든 값에 적용됩니다. 그래서 빨간색 픽셀의 [255, 0, 0]은 [1.0, 0.0, 0.0]으로 변환되겠죠? 이제 값의 범위는 0부터 1 사이이고, 자료형은 float32가 됩니다. 하지만 아직 배열의 축 순서는 HWC 그대로예요.","자, 그럼 축의 순서도 바꿔 보겠습니다. image_tensor.permute(2, 0, 1)을 작성해 주세요. 앞에서 HWC의 기존 2번 축이 채널이고, 0번과 1번 축이 높이와 너비였죠? 이 순서대로 재배치하면 CHW가 됩니다.\n\n그 아래 print문에서는 list(image_tensor.shape)를 출력해 볼 거예요. PyTorch의 Shape를 일반 리스트로 바꿔 출력하기 위한 거예요. 원래 [96, 96, 3]이었던 Shape가 [3, 96, 96]으로 바뀌는지 확인할 수 있도록 코드를 작성해 주세요.","이제 CHW 구조의 맨 앞에 이미지의 개수를 나타내는 Batch 차원을 추가하겠습니다. image_tensor.unsqueeze(0)을 호출하면 0번 위치에 크기가 1인 축이 생겨요.\n\n그 아래 print문에서 NCHW Shape를 출력하도록 작성해 주세요. 이미지가 한 장이니까 [1, 3, 96, 96]이 되겠죠?\n\n마지막 print문에서는 image_tensor.is_contiguous()를 호출합니다. 앞에서 permute로 축 순서를 바꿨을 때 실제 메모리 순서는 그대로일 수 있다고 했었죠? 이 함수는 현재 Tensor가 기본 메모리 배치에서 연속적으로 저장되어 있는지를 확인합니다. 이번 실습에서는 아직 CHW 순서대로 연속 배치되지 않았으므로 False가 나올 거예요.","자, 이제 image_tensor = image_tensor.contiguous()를 작성해 주세요. 앞에서 살펴봤던 것처럼 현재 축의 순서에 맞게 데이터를 메모리에 연속적으로 배치하기 위한 함수입니다.\n\n이번에는 CHW 순서에 맞춰 실제 데이터가 연속적으로 저장되도록 만들 거예요. Shape는 [1, 3, 96, 96]이고 각 픽셀 값도 그대로 유지됩니다. 이제 Tensor 변환 자체는 끝났으니까, 다음 페이지에서는 자료형과 메모리 배치, 데이터의 개수와 크기를 확인하는 코드를 작성해 보겠습니다."],"11":["자, 이제 우리가 만든 Tensor가 신경망에 전달할 수 있는 형식으로 제대로 변환됐는지 확인해 보겠습니다. Shape는 바로 앞에서 이미 출력하도록 작성했으니까, 이번에는 나머지 네 가지 정보를 출력해 볼게요.\n\n첫 번째 print문은 image_tensor.dtype을 출력해서 자료형이 torch.float32인지 확인하는 거예요. 두 번째 print문은 is_contiguous()를 다시 호출해서 앞에서 contiguous()를 적용한 후 True가 나오는지 확인합니다.\n\n세 번째 print문에서는 numel()을 사용합니다. Tensor에 들어 있는 전체 숫자의 개수를 알려 주는 함수예요. 마지막 print문에서는 numel()에 element_size()를 곱해 주세요. element_size()는 값 하나가 몇 바이트를 차지하는지 알려 주는 함수이기 때문에, 전체 값의 개수에 이 값을 곱하면 원소 데이터의 크기를 구할 수 있겠죠?\n\n이번 Tensor는 값이 27,648개이고 float32는 하나당 4바이트니까 110,592바이트가 나올 겁니다.","지금까지는 우리가 값을 출력해서 직접 확인하도록 코드를 작성했는데요. 이번에는 결과가 우리가 예상한 값과 일치하는지 코드에서 자동으로 검사하도록 만들어 볼게요.\n\nassert는 뒤에 작성한 조건이 참인지 검사하는 Python 구문입니다. 조건이 참이면 다음 코드로 넘어가고, 거짓이면 AssertionError가 발생하면서 실행이 중단돼요.\n\n먼저 첫 번째와 두 번째 assert문에서 원래 이미지 배열인 image_array의 Shape가 (96, 96, 3)인지, 자료형이 np.uint8인지 확인합니다. 그다음 두 개의 assert문에서는 변환된 image_tensor의 Shape가 (1, 3, 96, 96)인지, 자료형이 torch.float32인지 확인해 주세요.\n\n그리고 is_contiguous()로 연속적인 메모리 배치인지 검사하고, 마지막으로 전체 원소 데이터 크기가 110592바이트인지 검사하도록 작성하겠습니다.","그런데 Shape나 자료형이 맞더라도 픽셀 값이 올바르게 변환됐는지는 아직 알 수 없겠죠? 그래서 이번에는 RGB 값도 직접 비교해 볼 겁니다.\n\n우리가 확인할 첫 번째 값은 image_tensor[0, :, 48, 16]입니다. NCHW 구조이기 때문에 첫 번째 0은 이미지 한 장 중 0번 이미지, 그다음 콜론(:)은 모든 채널을 가져온다는 의미예요. 마지막의 48과 16은 각각 y와 x 좌표입니다.\n\n이렇게 가져온 Tensor를 torch.tensor([1.0, 0.0, 0.0], dtype=torch.float32)로 만든 정답 Tensor와 torch.equal()을 사용해서 비교해 주세요. torch.equal()은 두 Tensor의 크기와 각 값이 같은지 확인하는 함수예요.\n\n같은 방식으로 x가 48인 초록색 영역은 [0.0, 1.0, 0.0]과, x가 80인 파란색 영역은 [0.0, 0.0, 1.0]과 비교합니다.\n\n마지막 줄에는 print(\"Image Tensor Test PASS\")를 작성해 주세요. 앞에 작성했던 assert문이 모두 통과해야 이 문장이 실행되겠죠? 이렇게 해서 검증 코드까지 모두 작성했습니다.","자, 이제 작성한 Python 파일을 저장해 주세요. AI 폴더에서 PowerShell을 열고, 화면에 보이는 명령어를 입력하겠습니다. 앞에서 사용했던 .venv 안의 Python 실행 파일로 ImageTensorTest.py를 실행하는 거예요.\n\n코드를 실행하면 AI 폴더에 TestImage.png가 생성되고, 그 이미지를 다시 읽어서 Tensor로 변환한 다음 우리가 작성한 출력문과 검증 코드가 순서대로 실행됩니다. 오류가 없는지 확인해 볼게요.","자, 실행 결과를 확인해 보도록 하겠습니다. 먼저 HWC Shape가 (96, 96, 3)이고 HWC dtype이 uint8인지, 세 영역의 RGB 값도 예상대로 출력됐는지 확인해 주세요.\n\n그다음 CHW Shape는 [3, 96, 96], NCHW Shape는 [1, 3, 96, 96]이 나와야 합니다. Before Contiguous는 False이고, 변환 후 Tensor dtype은 torch.float32, Is Contiguous는 True가 되어야겠죠? Elements는 27648, Tensor Bytes는 110592인지 확인합니다.\n\n그리고 마지막에 Image Tensor Test PASS가 출력됐는지 확인해 주세요. 화면에 보이는 것은 예상 출력이니까 실제 여러분의 터미널 결과와 비교해야 합니다. 마지막 메시지까지 정상적으로 나왔다면 이미지 전처리와 모든 검증을 통과한 거예요."]},prefix="자, 이미지가 의도한 대로 만들어진 것을 확인했으니까, 방금 작성했던 확인용 print문 다섯 줄은 모두 지워 주세요.\n\n";
 const ref={id:'custom-convert',phase:1,start:4,quote:'convert',title:'ref',image:''},late={id:'later',phase:5,start:0,quote:'contiguous',title:'ref',image:''},row={notes:previous[10].join('\n\n'),phaseNotes:['my own first','my convert note',null,null,null,'contiguous explanation'],phaseStudentVisible:[true,false,true,false,null,true],noteReferences:[ref,late]},last={phaseNotes:[null,null,null,null,previous[11][4]]},earlier={phaseNotes:['preserved']};
 const disk={step07:{9:earlier,10:row,11:last}},h=editHarness(disk),entries=h.readEdits('step07'),active=entries[10];
 assert.equal(active.phaseLayout,'step07-before-contiguous-v1');assert.deepEqual(active.phaseNotes,['my own first',null,prefix+'my convert note',null,null,null,null,null,null,'contiguous explanation']);assert.deepEqual(active.phaseStudentVisible,[true,null,false,true,false,null,null,null,null,true]);assert.deepEqual(active.noteReferences,[{...ref,phase:2,start:ref.start+prefix.length},{...late,phase:9}]);assert.equal(active.notes,lessonData()[6].slides[10].notes);assert.equal(entries[11].phaseNotes[6],null);assert.deepEqual(entries[9],earlier);
 assert.equal(h.persistEdits('step07',entries),true);assert.deepEqual(editHarness(disk).readEdits('step07'),entries);
 const defaults=editHarness({step07:{10:{phaseNotes:previous[10]}}}).readEdits('step07')[10];assert.deepEqual(defaults.phaseNotes,Array(10).fill(null));
 const visible=editHarness({step07:{10:{phaseStudentVisible:[null,true,false,true,false,null]}}}).readEdits('step07')[10];assert.deepEqual(visible.phaseStudentVisible,[null,null,true,false,true,false,null,null,null,null]);
});

test('STEP 07 runs after the three print calls and before writing contiguous, then adds exactly the original line',()=>{
 const courses=lessonData(),c=courses[6],lesson=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]),def=page.split('\n').find(l=>l.startsWith('const STEP07_CODE_ENDS = ')),phases=new Function(def+'\n'+lessonFn('step07PracticePhases')+'\nreturn step07PracticePhases;')();
 const rows=phases(11,courses,lesson),source=c.codeFiles[0].text.split('\n'),beforeCheck=rows[5].diff.rows.filter(r=>r[0]!=='-').map(r=>r[1]);
 assert.equal(rows.length,10);assert.deepEqual(rows.slice(6,9).map(r=>r.diff),[null,null,null]);assert.equal(rows[6].title,'Python 파일 저장 및 중간 실행');assert.equal(rows[7].title,'Tensor 변환 결과 확인');assert.equal(rows[8].title,'False가 출력되는 이유');assert.deepEqual(beforeCheck,source.slice(0,31));assert.equal(beforeCheck.filter(l=>l.startsWith('print(')).length,3);assert.ok(!beforeCheck.some(l=>l.includes('image_tensor.contiguous()')||l.startsWith('assert ')));assert.equal(rows[9].title,'연속적인 메모리로 변환');assert.deepEqual(rows[9].diff.rows.filter(r=>r[0]==='+'&&r[1].trim()).map(r=>r[1]),['image_tensor = image_tensor.contiguous()']);assert.deepEqual(rows[9].diff.rows.filter(r=>r[0]!=='-').map(r=>r[1]),source.slice(0,33));
 const output=new Function(lessonFn('step07PracticeExpectedOutput')+'\nreturn step07PracticeExpectedOutput();')();assert.deepEqual([...output.chw,...output.nchw].map(([k,v])=>k+': '+v),['CHW Shape: [3, 96, 96]','NCHW Shape: [1, 3, 96, 96]','Before Contiguous: False']);
 assert.match(lesson['07-11'][6][1],/아직 contiguous\(\)는 작성하지 않은 상태/);assert.match(lesson['07-11'][7][1],/아직 contiguous\(\)를 작성하지 않은 상태/);assert.match(lesson['07-11'][9][1],/False가 나오는 것을 확인/);assert.match(lesson['07-12'][0][1],/이미 출력해서 확인/);
});
test('STEP 07 appending second checkpoint preserves all seven existing phases, reference positions, and visibility',()=>{
 const old={"10":["자, 앞에서 이미지 파일을 읽어서 image_array라는 NumPy 배열을 만들었죠? 먼저 이미지 데이터가 제대로 들어왔는지 출력해서 확인할 수 있도록 코드를 작성해 볼게요.\n\n첫 번째 print문에서는 image_array.shape를 출력합니다. 가로와 세로가 각각 96이고 RGB 값이 세 개니까 (96, 96, 3)이 나오겠죠? 두 번째 print문에서는 image_array.dtype을 출력해서 앞에서 지정한 uint8 자료형인지 확인할 겁니다.\n\n그다음 세 개의 print문에서는 우리가 빨강, 초록, 파랑으로 채웠던 각 영역의 픽셀을 하나씩 읽어 볼 거예요. 세로 좌표는 모두 48이고, 가로 좌표만 각각 16, 48, 80으로 지정합니다. HWC 배열이니까 image_array[48, 16]처럼 y를 먼저 적고 x를 그 뒤에 적어야겠죠? 마지막의 tolist()는 가져온 RGB 값 세 개를 일반 Python 리스트로 바꿔 주는 함수예요.\n\n바로 다음 단계에서 이 코드를 실행했을 때 각각 [255, 0, 0], [0, 255, 0], [0, 0, 255]가 출력되는지 확인할 겁니다.","자, 여기까지 작성했으면 일단 이미지 데이터가 제대로 들어왔는지 먼저 확인해 보겠습니다. ImageTensorTest.py를 저장하고, AI 폴더의 PowerShell에서 화면에 보이는 명령어를 실행해 주세요.\n\nHWC Shape는 (96, 96, 3), HWC dtype은 uint8이 나와야겠죠? 그리고 빨강, 초록, 파랑 영역의 픽셀 값이 각각 [255, 0, 0], [0, 255, 0], [0, 0, 255]인지 확인해 주세요. AI 폴더에 TestImage.png도 생성되어 있을 거예요.\n\n자, 이렇게 이미지가 정상적으로 만들어지고 NumPy 배열로 제대로 읽힌 것까지 확인했습니다. 아직 Tensor로 변환하지는 않았어요. 다음 단계에서 확인용 출력문을 지우고 Tensor로 변환해 보겠습니다.","자, 이미지가 의도한 대로 만들어진 것을 확인했으니까, 방금 작성했던 확인용 print문 다섯 줄은 모두 지워 주세요.\n\n이제 이 데이터를 PyTorch에서 사용할 수 있는 Tensor로 바꿔 보겠습니다.\n\nimage_tensor = torch.from_numpy(image_array)를 작성해 주세요. from_numpy()에 방금 만든 NumPy 배열을 전달하면 PyTorch Tensor를 얻을 수 있어요. 아직 자료형은 torch.uint8이고, Shape도 [96, 96, 3] 그대로입니다. 지금은 데이터를 Tensor로 읽을 수 있게 만든 것이지, 값의 범위나 축 순서를 바꾼 것은 아니에요.","그다음에는 앞에서 설명했던 정규화를 해 보도록 하겠습니다. image_tensor.to(torch.float32)로 픽셀 값의 자료형을 실수로 바꾸고, 이어서 255.0으로 나눠 주세요.\n\n이 연산은 Tensor에 들어 있는 모든 값에 적용됩니다. 그래서 빨간색 픽셀의 [255, 0, 0]은 [1.0, 0.0, 0.0]으로 변환되겠죠? 이제 값의 범위는 0부터 1 사이이고, 자료형은 float32가 됩니다. 하지만 아직 배열의 축 순서는 HWC 그대로예요.","자, 그럼 축의 순서도 바꿔 보겠습니다. image_tensor.permute(2, 0, 1)을 작성해 주세요. 앞에서 HWC의 기존 2번 축이 채널이고, 0번과 1번 축이 높이와 너비였죠? 이 순서대로 재배치하면 CHW가 됩니다.\n\n그 아래 print문에서는 list(image_tensor.shape)를 출력해 볼 거예요. PyTorch의 Shape를 일반 리스트로 바꿔 출력하기 위한 거예요. 원래 [96, 96, 3]이었던 Shape가 [3, 96, 96]으로 바뀌는지 확인할 수 있도록 코드를 작성해 주세요.","이제 CHW 구조의 맨 앞에 이미지의 개수를 나타내는 Batch 차원을 추가하겠습니다. image_tensor.unsqueeze(0)을 호출하면 0번 위치에 크기가 1인 축이 생겨요.\n\n그 아래 print문에서 NCHW Shape를 출력하도록 작성해 주세요. 이미지가 한 장이니까 [1, 3, 96, 96]이 되겠죠?\n\n마지막 print문에서는 image_tensor.is_contiguous()를 호출합니다. 앞에서 permute로 축 순서를 바꿨을 때 실제 메모리 순서는 그대로일 수 있다고 했었죠? 이 함수는 현재 Tensor가 기본 메모리 배치에서 연속적으로 저장되어 있는지를 확인합니다. 이번 실습에서는 아직 CHW 순서대로 연속 배치되지 않았으므로 False가 나올 거예요.","자, 이제 image_tensor = image_tensor.contiguous()를 작성해 주세요. 앞에서 살펴봤던 것처럼 현재 축의 순서에 맞게 데이터를 메모리에 연속적으로 배치하기 위한 함수입니다.\n\n이번에는 CHW 순서에 맞춰 실제 데이터가 연속적으로 저장되도록 만들 거예요. Shape는 [1, 3, 96, 96]이고 각 픽셀 값도 그대로 유지됩니다. 이제 Tensor 변환 자체는 끝났으니까, 다음 페이지에서는 자료형과 메모리 배치, 데이터의 개수와 크기를 확인하는 코드를 작성해 보겠습니다."],"11":["자, 이제 우리가 만든 Tensor가 신경망에 전달할 수 있는 형식으로 제대로 변환됐는지 확인해 보겠습니다. Shape는 바로 앞에서 이미 출력하도록 작성했으니까, 이번에는 나머지 네 가지 정보를 출력해 볼게요.\n\n첫 번째 print문은 image_tensor.dtype을 출력해서 자료형이 torch.float32인지 확인하는 거예요. 두 번째 print문은 is_contiguous()를 다시 호출해서 앞에서 contiguous()를 적용한 후 True가 나오는지 확인합니다.\n\n세 번째 print문에서는 numel()을 사용합니다. Tensor에 들어 있는 전체 숫자의 개수를 알려 주는 함수예요. 마지막 print문에서는 numel()에 element_size()를 곱해 주세요. element_size()는 값 하나가 몇 바이트를 차지하는지 알려 주는 함수이기 때문에, 전체 값의 개수에 이 값을 곱하면 원소 데이터의 크기를 구할 수 있겠죠?\n\n이번 Tensor는 값이 27,648개이고 float32는 하나당 4바이트니까 110,592바이트가 나올 겁니다.","지금까지는 우리가 값을 출력해서 직접 확인하도록 코드를 작성했는데요. 이번에는 결과가 우리가 예상한 값과 일치하는지 코드에서 자동으로 검사하도록 만들어 볼게요.\n\nassert는 뒤에 작성한 조건이 참인지 검사하는 Python 구문입니다. 조건이 참이면 다음 코드로 넘어가고, 거짓이면 AssertionError가 발생하면서 실행이 중단돼요.\n\n먼저 첫 번째와 두 번째 assert문에서 원래 이미지 배열인 image_array의 Shape가 (96, 96, 3)인지, 자료형이 np.uint8인지 확인합니다. 그다음 두 개의 assert문에서는 변환된 image_tensor의 Shape가 (1, 3, 96, 96)인지, 자료형이 torch.float32인지 확인해 주세요.\n\n그리고 is_contiguous()로 연속적인 메모리 배치인지 검사하고, 마지막으로 전체 원소 데이터 크기가 110592바이트인지 검사하도록 작성하겠습니다.","그런데 Shape나 자료형이 맞더라도 픽셀 값이 올바르게 변환됐는지는 아직 알 수 없겠죠? 그래서 이번에는 RGB 값도 직접 비교해 볼 겁니다.\n\n우리가 확인할 첫 번째 값은 image_tensor[0, :, 48, 16]입니다. NCHW 구조이기 때문에 첫 번째 0은 이미지 한 장 중 0번 이미지, 그다음 콜론(:)은 모든 채널을 가져온다는 의미예요. 마지막의 48과 16은 각각 y와 x 좌표입니다.\n\n이렇게 가져온 Tensor를 torch.tensor([1.0, 0.0, 0.0], dtype=torch.float32)로 만든 정답 Tensor와 torch.equal()을 사용해서 비교해 주세요. torch.equal()은 두 Tensor의 크기와 각 값이 같은지 확인하는 함수예요.\n\n같은 방식으로 x가 48인 초록색 영역은 [0.0, 1.0, 0.0]과, x가 80인 파란색 영역은 [0.0, 0.0, 1.0]과 비교합니다.\n\n마지막 줄에는 print(\"Image Tensor Test PASS\")를 작성해 주세요. 앞에 작성했던 assert문이 모두 통과해야 이 문장이 실행되겠죠? 이렇게 해서 검증 코드까지 모두 작성했습니다.","자, 이제 작성한 Python 파일을 저장해 주세요. AI 폴더에서 PowerShell을 열고, 화면에 보이는 명령어를 입력하겠습니다. 앞에서 사용했던 .venv 안의 Python 실행 파일로 ImageTensorTest.py를 실행하는 거예요.\n\n코드를 실행하면 AI 폴더에 TestImage.png가 생성되고, 그 이미지를 다시 읽어서 Tensor로 변환한 다음 우리가 작성한 출력문과 검증 코드가 순서대로 실행됩니다. 오류가 없는지 확인해 볼게요.","자, 이번에는 Tensor로 변환한 결과를 확인해 보도록 하겠습니다. 앞에서 HWC Shape, dtype, RGB 픽셀 값은 이미 확인한 후 print문을 지웠으니까, 이번에는 그 내용이 다시 출력되지 않아요.\n\n먼저 CHW Shape가 [3, 96, 96], NCHW Shape가 [1, 3, 96, 96]인지 확인해 주세요. Before Contiguous는 False이고, 변환 후 Tensor dtype은 torch.float32, Is Contiguous는 True가 되어야겠죠? Elements는 27648, Tensor Bytes는 110592인지 확인합니다.\n\n그리고 마지막에 Image Tensor Test PASS가 출력됐는지 확인해 주세요. 화면에 보이는 것은 예상 출력이니까 실제 여러분의 터미널 결과와 비교해야 합니다. 마지막 메시지까지 정상적으로 나왔다면 이미지 전처리와 모든 검증을 통과한 거예요."]},refs=[{id:'existing',phase:6,start:0,quote:'custom',title:'ref',image:''}],row={phaseLayout:'step07-checkpoint-v1',notes:old[10].join('\n\n'),phaseNotes:['a','b','c','d','e','f','custom contiguous'],phaseStudentVisible:[true,false,true,false,true,false,true],noteReferences:refs},next={phaseLayout:'step07-checkpoint-v1',phaseNotes:[old[11][0],null,null,null,null],phaseStudentVisible:[false,null,true,null,true]};
 const disk={step07:{10:row,11:next}},h=editHarness(disk),edits=h.readEdits('step07');assert.deepEqual(edits[10].phaseNotes,[...row.phaseNotes.slice(0,6),null,null,null,row.phaseNotes[6]]);assert.deepEqual(edits[10].phaseStudentVisible,[...row.phaseStudentVisible.slice(0,6),null,null,null,row.phaseStudentVisible[6]]);assert.deepEqual(edits[10].noteReferences,refs.map(r=>({...r,phase:9})));assert.equal(edits[10].notes,lessonData()[6].slides[10].notes);assert.deepEqual(edits[11].phaseNotes,Array(7).fill(null));assert.deepEqual(edits[11].phaseStudentVisible,[next.phaseStudentVisible[0],null,null,...next.phaseStudentVisible.slice(1)]);
 assert.equal(h.persistEdits('step07',edits),true);assert.deepEqual(editHarness(disk).readEdits('step07'),edits);
 const exact=editHarness({step07:{10:{phaseLayout:'step07-checkpoint-v1',phaseNotes:old[10]}}}).readEdits('step07')[10];assert.equal(exact.phaseNotes.length,10);assert.deepEqual(exact.phaseNotes.slice(6),Array(4).fill(null));
 const backup=h.buildNotesBackupData();assert.equal(backup.courses['07'][10].phaseNotes.length,10);assert.equal(backup.courses['07'][10].phaseStudentVisible.length,10);assert.equal(backup.courses['07'][10].phaseLayout,'step07-before-contiguous-v1');
});

test('STEP 07 memory explanation shows only the non-contiguous rows before the original contiguous code step',()=>{
 const render=new Function(lessonFn('step07CheckpointMemoryVisual')+'\nreturn step07CheckpointMemoryVisual;')(),before=render(false),after=render();
 const row=(svg,k)=>[...svg.match(new RegExp('data-checkpoint-row="'+k+'"[^>]*>([\\s\\S]*?)(?=<g data-checkpoint-row=|</svg>)'))[1].matchAll(/data-value="([^"]+)"/g)].map(m=>m[1]);
 assert.deepEqual(row(before,'hwc'),['R0','G0','B0','R1','G1','B1','R2','G2','B2']);assert.deepEqual(row(before,'physical'),row(before,'hwc'));assert.deepEqual(row(before,'logical'),['R0','R1','R2','G0','G1','G2','B0','B1','B2']);assert.doesNotMatch(before,/data-checkpoint-row="packed"/);assert.match(before,/False/);assert.deepEqual(row(after,'packed'),row(before,'logical'));assert.match(after,/True \(예상\)/);
});
test('STEP 07 reordered checkpoint migrates exact v0.15.36/v0.15.39 defaults, preserves custom edits, references, ON/OFF and backup layout',()=>{
 const phases=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]),prior=["자, 앞에서 이미지 파일을 읽어서 image_array라는 NumPy 배열을 만들었죠? 먼저 이미지 데이터가 제대로 들어왔는지 출력해서 확인할 수 있도록 코드를 작성해 볼게요.\n\n첫 번째 print문에서는 image_array.shape를 출력합니다. 가로와 세로가 각각 96이고 RGB 값이 세 개니까 (96, 96, 3)이 나오겠죠? 두 번째 print문에서는 image_array.dtype을 출력해서 앞에서 지정한 uint8 자료형인지 확인할 겁니다.\n\n그다음 세 개의 print문에서는 우리가 빨강, 초록, 파랑으로 채웠던 각 영역의 픽셀을 하나씩 읽어 볼 거예요. 세로 좌표는 모두 48이고, 가로 좌표만 각각 16, 48, 80으로 지정합니다. HWC 배열이니까 image_array[48, 16]처럼 y를 먼저 적고 x를 그 뒤에 적어야겠죠? 마지막의 tolist()는 가져온 RGB 값 세 개를 일반 Python 리스트로 바꿔 주는 함수예요.\n\n바로 다음 단계에서 이 코드를 실행했을 때 각각 [255, 0, 0], [0, 255, 0], [0, 0, 255]가 출력되는지 확인할 겁니다.","자, 여기까지 작성했으면 일단 이미지 데이터가 제대로 들어왔는지 먼저 확인해 보겠습니다. ImageTensorTest.py를 저장하고, AI 폴더의 PowerShell에서 화면에 보이는 명령어를 실행해 주세요.\n\nHWC Shape는 (96, 96, 3), HWC dtype은 uint8이 나와야겠죠? 그리고 빨강, 초록, 파랑 영역의 픽셀 값이 각각 [255, 0, 0], [0, 255, 0], [0, 0, 255]인지 확인해 주세요. AI 폴더에 TestImage.png도 생성되어 있을 거예요.\n\n자, 이렇게 이미지가 정상적으로 만들어지고 NumPy 배열로 제대로 읽힌 것까지 확인했습니다. 아직 Tensor로 변환하지는 않았어요. 다음 단계에서 확인용 출력문을 지우고 Tensor로 변환해 보겠습니다.","자, 이미지가 의도한 대로 만들어진 것을 확인했으니까, 방금 작성했던 확인용 print문 다섯 줄은 모두 지워 주세요.\n\n이제 이 데이터를 PyTorch에서 사용할 수 있는 Tensor로 바꿔 보겠습니다.\n\nimage_tensor = torch.from_numpy(image_array)를 작성해 주세요. from_numpy()에 방금 만든 NumPy 배열을 전달하면 PyTorch Tensor를 얻을 수 있어요. 아직 자료형은 torch.uint8이고, Shape도 [96, 96, 3] 그대로입니다. 지금은 데이터를 Tensor로 읽을 수 있게 만든 것이지, 값의 범위나 축 순서를 바꾼 것은 아니에요.","그다음에는 앞에서 설명했던 정규화를 해 보도록 하겠습니다. image_tensor.to(torch.float32)로 픽셀 값의 자료형을 실수로 바꾸고, 이어서 255.0으로 나눠 주세요.\n\n이 연산은 Tensor에 들어 있는 모든 값에 적용됩니다. 그래서 빨간색 픽셀의 [255, 0, 0]은 [1.0, 0.0, 0.0]으로 변환되겠죠? 이제 값의 범위는 0부터 1 사이이고, 자료형은 float32가 됩니다. 하지만 아직 배열의 축 순서는 HWC 그대로예요.","자, 그럼 축의 순서도 바꿔 보겠습니다. image_tensor.permute(2, 0, 1)을 작성해 주세요. 앞에서 HWC의 기존 2번 축이 채널이고, 0번과 1번 축이 높이와 너비였죠? 이 순서대로 재배치하면 CHW가 됩니다.\n\n그 아래 print문에서는 list(image_tensor.shape)를 출력해 볼 거예요. PyTorch의 Shape를 일반 리스트로 바꿔 출력하기 위한 거예요. 원래 [96, 96, 3]이었던 Shape가 [3, 96, 96]으로 바뀌는지 확인할 수 있도록 코드를 작성해 주세요.","이제 CHW 구조의 맨 앞에 이미지의 개수를 나타내는 Batch 차원을 추가하겠습니다. image_tensor.unsqueeze(0)을 호출하면 0번 위치에 크기가 1인 축이 생겨요.\n\n그 아래 print문에서 NCHW Shape를 출력하도록 작성해 주세요. 이미지가 한 장이니까 [1, 3, 96, 96]이 되겠죠?\n\n마지막 print문에서는 image_tensor.is_contiguous()를 호출합니다. 앞에서 permute로 축 순서를 바꿨을 때 실제 메모리 순서는 그대로일 수 있다고 했었죠? 이 함수는 현재 Tensor가 기본 메모리 배치에서 연속적으로 저장되어 있는지를 확인합니다. 이번 실습에서는 아직 CHW 순서대로 연속 배치되지 않았으므로 False가 나올 거예요.","자, 이제 image_tensor = image_tensor.contiguous()를 작성해 주세요. 앞에서 살펴봤던 것처럼 현재 축의 순서에 맞게 데이터를 메모리에 연속적으로 배치하기 위한 함수입니다.\n\n이번에는 CHW 순서에 맞춰 실제 데이터가 연속적으로 저장되도록 만들 거예요. Shape는 [1, 3, 96, 96]이고 각 픽셀 값도 그대로 유지됩니다. 자, 이렇게 해서 이미지 데이터를 Tensor로 변환하는 코드를 모두 작성했는데요. 다음 단계에서 지금까지 작성한 코드를 한번 실행해서 출력값을 확인해 보도록 하겠습니다.","자, 여기까지 작성했으면 일단 코드를 한번 실행해 볼게요. ImageTensorTest.py를 저장해 주시고, 앞에서 했던 것과 동일하게 AI 폴더의 PowerShell에서 화면에 보이는 명령어를 실행해 주세요.\n\n먼저 CHW Shape가 [3, 96, 96]으로 출력되었죠? 그다음 Batch 차원을 추가한 NCHW Shape는 [1, 3, 96, 96]으로 출력되었는지 확인해 주세요.\n\n마지막으로 Before Contiguous가 False로 나올 건데요. 이 값은 contiguous()를 호출하기 전에 is_contiguous()를 실행한 결과예요. 그림을 한번 볼게요. 처음 HWC에서는 RGB, RGB, RGB 순서로 데이터가 메모리에 빈틈없이 저장되어 있고, Tensor도 그 순서대로 값을 읽기 때문에 True가 나옵니다. 그런데 permute()로 CHW로 바꾸면 실제 메모리의 RGB 순서는 그대로인데, Tensor는 RRR, GGG, BBB 순서로 값을 읽어야 하죠? 그래서 메모리에 데이터가 띄엄띄엄 있는 것이 아니라, 현재 Tensor의 축 순서대로 읽을 때 메모리 칸을 건너뛰어야 하기 때문에 False가 나온 거예요. 이후 contiguous()가 실행되면 이번 실습에서는 새 메모리에 RRR, GGG, BBB 순서로 데이터를 복사해 줍니다. 이제 Tensor의 읽는 순서와 실제 저장 순서가 일치하죠? 화면의 False는 복사하기 전에 출력한 값이라 그대로 남아 있는 거고, 적용 후의 연속성은 아직 출력하지 않았습니다.\n\n자, 이렇게 해서 세 가지 출력값을 확인했으니까 다음 페이지에서는 contiguous()를 적용한 이후의 상태와 자료형, 데이터의 개수와 크기도 확인해 보도록 하겠습니다."],prior36=[...prior.slice(0,7),"자, 여기까지 작성했으면 일단 코드를 한번 실행해 볼게요. ImageTensorTest.py를 저장해 주시고, 앞에서 했던 것과 동일하게 AI 폴더의 PowerShell에서 화면에 보이는 명령어를 실행해 주세요.\n\n먼저 CHW Shape가 [3, 96, 96]으로 출력되었죠? 그다음 Batch 차원을 추가한 NCHW Shape는 [1, 3, 96, 96]으로 출력되었는지 확인해 주세요.\n\n마지막으로 Before Contiguous가 False로 나올 건데요. 이 값은 contiguous()를 호출하기 전에 is_contiguous()를 실행한 결과예요. 그러니까 지금 메모리가 연속적이지 않다는 뜻이 아니라, 메모리 배치를 정리하기 전의 상태를 출력한 거예요.\n\n자, 이렇게 해서 세 가지 출력값을 확인했으니까 다음 페이지에서는 contiguous()를 적용한 이후의 상태와 자료형, 데이터의 개수와 크기도 확인해 보도록 하겠습니다."],prior12=["자, 앞에서 실제로 코드를 실행해서 CHW Shape와 NCHW Shape, 그리고 contiguous()를 적용하기 전의 상태까지 이미 출력해서 확인했었죠? 이번에는 자료형과 메모리 배치를 정리한 이후의 상태, 그리고 데이터의 개수와 크기를 확인하기 위한 네 개의 출력문을 작성해 볼게요.\n\n첫 번째 print문은 image_tensor.dtype을 출력해서 자료형이 torch.float32인지 확인하는 거예요. 두 번째 print문은 is_contiguous()를 다시 호출해서 앞에서 contiguous()를 적용한 후 True가 나오는지 확인합니다.\n\n세 번째 print문에서는 numel()을 사용합니다. Tensor에 들어 있는 전체 숫자의 개수를 알려 주는 함수예요. 마지막 print문에서는 numel()에 element_size()를 곱해 주세요. element_size()는 값 하나가 몇 바이트를 차지하는지 알려 주는 함수이기 때문에, 전체 값의 개수에 이 값을 곱하면 원소 데이터의 크기를 구할 수 있겠죠?\n\n이번 Tensor는 값이 27,648개이고 float32는 하나당 4바이트니까 110,592바이트가 나올 겁니다.","지금까지는 우리가 값을 출력해서 직접 확인하도록 코드를 작성했는데요. 이번에는 결과가 우리가 예상한 값과 일치하는지 코드에서 자동으로 검사하도록 만들어 볼게요.\n\nassert는 뒤에 작성한 조건이 참인지 검사하는 Python 구문입니다. 조건이 참이면 다음 코드로 넘어가고, 거짓이면 AssertionError가 발생하면서 실행이 중단돼요.\n\n먼저 첫 번째와 두 번째 assert문에서 원래 이미지 배열인 image_array의 Shape가 (96, 96, 3)인지, 자료형이 np.uint8인지 확인합니다. 그다음 두 개의 assert문에서는 변환된 image_tensor의 Shape가 (1, 3, 96, 96)인지, 자료형이 torch.float32인지 확인해 주세요.\n\n그리고 is_contiguous()로 연속적인 메모리 배치인지 검사하고, 마지막으로 전체 원소 데이터 크기가 110592바이트인지 검사하도록 작성하겠습니다.","그런데 Shape나 자료형이 맞더라도 픽셀 값이 올바르게 변환됐는지는 아직 알 수 없겠죠? 그래서 이번에는 RGB 값도 직접 비교해 볼 겁니다.\n\n우리가 확인할 첫 번째 값은 image_tensor[0, :, 48, 16]입니다. NCHW 구조이기 때문에 첫 번째 0은 이미지 한 장 중 0번 이미지, 그다음 콜론(:)은 모든 채널을 가져온다는 의미예요. 마지막의 48과 16은 각각 y와 x 좌표입니다.\n\n이렇게 가져온 Tensor를 torch.tensor([1.0, 0.0, 0.0], dtype=torch.float32)로 만든 정답 Tensor와 torch.equal()을 사용해서 비교해 주세요. torch.equal()은 두 Tensor의 크기와 각 값이 같은지 확인하는 함수예요.\n\n같은 방식으로 x가 48인 초록색 영역은 [0.0, 1.0, 0.0]과, x가 80인 파란색 영역은 [0.0, 0.0, 1.0]과 비교합니다.\n\n마지막 줄에는 print(\"Image Tensor Test PASS\")를 작성해 주세요. 앞에 작성했던 assert문이 모두 통과해야 이 문장이 실행되겠죠? 이렇게 해서 검증 코드까지 모두 작성했습니다.","자, 이제 작성한 Python 파일을 저장해 주세요. AI 폴더에서 PowerShell을 열고, 화면에 보이는 명령어를 입력하겠습니다. 앞에서 사용했던 .venv 안의 Python 실행 파일로 ImageTensorTest.py를 실행하는 거예요.\n\n코드를 실행하면 AI 폴더에 TestImage.png가 생성되고, 그 이미지를 다시 읽어서 Tensor로 변환한 다음 우리가 작성한 출력문과 검증 코드가 순서대로 실행됩니다. 오류가 없는지 확인해 볼게요.","자, 이번에는 Tensor로 변환한 결과를 확인해 보도록 하겠습니다. 앞에서 HWC Shape, dtype, RGB 픽셀 값은 이미 확인한 후 print문을 지웠으니까, 이번에는 그 내용이 다시 출력되지 않아요.\n\n먼저 CHW Shape가 [3, 96, 96], NCHW Shape가 [1, 3, 96, 96]인지 확인해 주세요. Before Contiguous는 False이고, 변환 후 Tensor dtype은 torch.float32, Is Contiguous는 True가 되어야겠죠? Elements는 27648, Tensor Bytes는 110592인지 확인합니다.\n\n그리고 마지막에 Image Tensor Test PASS가 출력됐는지 확인해 주세요. 화면에 보이는 것은 예상 출력이니까 실제 여러분의 터미널 결과와 비교해야 합니다. 마지막 메시지까지 정상적으로 나왔다면 이미지 전처리와 모든 검증을 통과한 거예요."];
 const vis=[true,false,null,true,false,true,true,false],expectedVis=[true,false,null,true,false,true,false,false,false,true],layout='step07-before-contiguous-v1';
 for(const old of [prior,prior36]){const h=editHarness({step07:{10:{phaseLayout:'step07-checkpoint-v1',notes:old.join('\n\n'),phaseNotes:old,phaseStudentVisible:vis},11:{phaseLayout:'step07-checkpoint-v1',notes:prior12.join('\n\n'),phaseNotes:prior12}}}),rows=h.readEdits('step07'),r=rows[10];assert.equal(r.phaseLayout,layout);assert.equal(r.notes,phases['07-11'].map(v=>v[1]).join('\n\n'));assert.deepEqual(r.phaseNotes.slice(5),Array(5).fill(null));assert.deepEqual(r.phaseStudentVisible,expectedVis);assert.equal(rows[11].notes,phases['07-12'].map(v=>v[1]).join('\n\n'));assert.equal(rows[11].phaseNotes[0],null);}
 const ref1={id:'run',phase:7,start:0,quote:'내가',title:'ref',image:''},ref2={id:'copy',phase:6,start:0,quote:'내 설명',title:'ref',image:''},custom='내가 수정한 실행 대본',copy='내 설명 그대로 유지';
 const disk={step07:{10:{phaseLayout:'step07-checkpoint-v1',notes:'custom whole page',phaseNotes:[...prior.slice(0,5),'custom batch',copy,custom],phaseStudentVisible:vis,noteReferences:[ref1,ref2]},11:{phaseNotes:['my own verification'],phaseStudentVisible:[false]}}},h=editHarness(disk),edits=h.readEdits('step07'),r=edits[10];
 assert.equal(r.notes,'custom whole page');assert.deepEqual(r.phaseNotes.slice(5),['custom batch',null,custom,null,copy]);assert.deepEqual(r.noteReferences,[ref1,{...ref2,phase:9}]);assert.deepEqual(r.phaseStudentVisible,expectedVis);assert.equal(edits[11].phaseNotes[0],'my own verification');assert.equal(h.persistEdits('step07',edits),true);assert.deepEqual(editHarness(disk).readEdits('step07'),edits);
 const backup=h.buildNotesBackupData().courses['07'][10];assert.equal(backup.phaseLayout,layout);assert.deepEqual(backup.phaseNotes,r.phaseNotes);assert.deepEqual(h.backupRowFromValue(backup,2,10),backup);
 const linked=editHarness({step07:{10:{phaseLayout:'step07-checkpoint-v1',noteReferences:[{...ref2,quote:'자, 이제'},{...ref1,quote:'자, 여기까지'}]}}}).readEdits('step07')[10];assert.equal(linked.phaseNotes[9],prior[6]);assert.equal(linked.phaseNotes[7],prior[7]);
});

test('STEP 07 11-7 contains just the PowerShell command with no unnecessary card or note',()=>{const fn=lessonFn('step07PracticeVisual'),render=new Function(lessonFn('step07PracticeExpectedOutput')+'\n'+fn+'\nconst code=(text,label)=>({text,label});return step07PracticeVisual;')();const result=render(11,6);assert.deepEqual(result,{text:'.\\.venv\\Scripts\\python.exe ImageTensorTest.py',label:'PowerShell · AI 폴더에서 중간 실행'});});
test('visual element settings persist per stable scene ID and round trip in JSON backup',()=>{const id='v1-12345678-card-12345678-0',row={phaseNotes:['custom narration'],phaseStudentVisible:[true,false],hiddenVisuals:[id]},disk={step07:{10:row}},h=editHarness(disk),edits=h.readEdits('step07');assert.deepEqual(edits[10].hiddenVisuals,[id]);assert.ok(h.persistEdits('step07',edits));assert.deepEqual(editHarness(disk).readEdits('step07')[10].hiddenVisuals,[id]);const backup=h.buildNotesBackupData().courses['07'][10];assert.deepEqual(backup.hiddenVisuals,[id]);assert.deepEqual(h.backupRowFromValue(backup,2).hiddenVisuals,[id]);assert.throws(()=>h.backupRowFromValue({hiddenVisuals:['.stage']},2),/시연 요소/);});

test('STEP 07 checkpoint memory diagram inherits dark card background without the generic white SVG plate',async()=>{const css=await readFile(new URL('../../assets/studio.css',import.meta.url),'utf8');assert.match(css,/\.stage svg\[data-checkpoint-memory="true"\]:not\(svg svg\)\s*\{\s*background:\s*transparent;\s*border-radius:\s*0;\s*color:\s*var\(--foreground\)/);assert.match(lessonFn('step07CheckpointMemoryVisual'),/fill="currentColor"/);});

test('STEP 07 runs after the four final print calls and compares seven outputs before writing assertions',()=>{
 const courses=lessonData(),lesson=JSON.parse(page.match(/^const STEP07_LESSON = (\{.*\});$/m)[1]),def=page.split('\n').find(l=>l.startsWith('const STEP07_CODE_ENDS = ')),phases=new Function(def+'\n'+lessonFn('step07PracticePhases')+'\nreturn step07PracticePhases;')(),rows=phases(12,courses,lesson),source=courses[6].codeFiles[0].text.split('\n');
 assert.equal(rows.length,7);assert.deepEqual(rows.map(r=>r.end??null),[38,null,null,45,50,null,null]);assert.deepEqual(rows.slice(1,3).map(r=>r.diff),[null,null]);
 const partial=rows[0].diff.rows.filter(r=>r[0]!=='-').map(r=>r[1]);assert.deepEqual(partial,source.slice(0,38));assert.equal(partial.filter(l=>l.startsWith('print(')).length,7);assert.ok(!partial.some(l=>l.startsWith('assert ')||l.includes('Image Tensor Test PASS')));
 const render=new Function(lessonFn('step07PracticeExpectedOutput')+'\n'+lessonFn('step07PracticeVisual')+'\nconst code=(text,label)=>({text,label}),note=()=>"";return step07PracticeVisual;')();
 assert.deepEqual(render(12,1),{text:'.\\.venv\\Scripts\\python.exe ImageTensorTest.py',label:'PowerShell · AI 폴더에서 중간 실행'});
 const out=new Function(lessonFn('step07PracticeExpectedOutput')+'\nreturn step07PracticeExpectedOutput();')(),expected=[...out.chw,...out.nchw,...out.tensor].map(([k,v])=>k+': '+v).join('\n');assert.equal(expected.split('\n').length,7);
 const visual=new Function(lessonFn('step07PracticeExpectedOutput')+'\n'+lessonFn('step07PracticeVisual')+'\nconst code=(text,label)=>text,note=()=>"";return step07PracticeVisual;')();assert.equal(visual(12,2),expected);assert.equal(visual(12,6),expected+'\n'+out.pass);
});
test('STEP 07 final checkpoint preserves v0.15.42 custom notes, references, visibility and hidden elements on moved phases',()=>{
 const hidden=['v1-12345678-card-12345678-0'],ref={id:'saved',phase:1,start:0,quote:'assert custom',title:'ref',image:''},old={phaseLayout:'step07-checkpoint-v1',phaseNotes:['print custom','assert custom','rgb custom','run custom','result custom'],phaseStudentVisible:[true,false,true,false,true],noteReferences:[ref],hiddenVisuals:hidden,notes:'custom overall'},disk={step07:{11:old}},h=editHarness(disk),rows=h.readEdits('step07'),row=rows[11];
 assert.equal(row.phaseLayout,'step07-final-checkpoint-v1');assert.deepEqual(row.phaseNotes,['print custom',null,null,'assert custom','rgb custom','run custom','result custom']);assert.deepEqual(row.phaseStudentVisible,[true,null,null,false,true,false,true]);assert.deepEqual(row.noteReferences,[{...ref,phase:3}]);assert.deepEqual(row.hiddenVisuals,hidden);assert.equal(row.notes,'custom overall');assert.equal(h.persistEdits('step07',rows),true);assert.deepEqual(editHarness(disk).readEdits('step07'),rows);
 const backup=h.buildNotesBackupData().courses['07'][11];assert.equal(backup.phaseLayout,'step07-final-checkpoint-v1');assert.deepEqual(backup.hiddenVisuals,hidden);assert.deepEqual(h.backupRowFromValue(backup,2,7),backup);
});

test('STEP 08 contains eight aligned scenes, short CNN concept and pretrained-model inference; STEP 07 stays intact',()=>{
 const courses=lessonData(),c=courses[7],lesson=JSON.parse(page.match(/^const STEP08_LESSON = (\{.*\});$/m)[1]),def=page.split('\n').find(l=>l.startsWith('const STEP08_CODE_ENDS = '));
 assert.equal(c.step,'08');assert.equal(c.slides.length,8);assert.equal(Object.values(lesson).reduce((n,p)=>n+p.length,0),26);for(let i=0;i<8;i++){const p=lesson['08-'+String(i+1).padStart(2,'0')];assert.equal(c.slides[i].cards.length,p.length);assert.equal(c.slides[i].notes,p.map(v=>v[1]).join('\n\n'));}
 const phases=new Function(def+'\n'+lessonFn('step08PracticePhases')+'\nreturn step08PracticePhases;')(),source=c.codeFiles[0].text.split('\n');let prior=[],count=0;
 for(const n of [6,7])for(const v of phases(n,courses,lesson)){if(!v.diff)continue;assert.deepEqual(v.diff.rows.filter(r=>r[0]===' ').map(r=>r[1]),prior);prior=v.diff.rows.map(r=>r[1]);assert.deepEqual(prior,source.slice(0,v.end));count++;}assert.equal(count,6);assert.deepEqual(prior,source);
 assert.match(c.codeFiles[0].text,/MobileNet_V3_Small_Weights\.IMAGENET1K_V1/);assert.match(c.codeFiles[0].text,/weights\.transforms\(\)/);assert.match(c.codeFiles[0].text,/model\.eval\(\)/);assert.match(c.codeFiles[0].text,/torch\.inference_mode\(\)/);assert.match(c.codeFiles[0].text,/topk\(3\)/);
 assert.match(lesson['08-04'][1][1],/1,000개/);assert.match(lesson['08-08'][2][1],/SO-101/);assert.equal(courses[6].slides.length,13);
 const h=editHarness({step08:{0:{phaseNotes:['custom'],phaseStudentVisible:[false],hiddenVisuals:['v1-12345678-card-12345678-0']}}});assert.equal(h.readEdits('step08')[0].phaseNotes[0],'custom');assert.deepEqual(h.buildNotesBackupData().courses['08'][0].phaseStudentVisible,[false]);
});
test('STEP 08 filter demo calculates actual sliding 3x3 cross-correlation values',()=>{const x=new Function(lessonFn('step08FilterExample')+'\nreturn step08FilterExample();')();assert.deepEqual(x.map,[[3,3,0],[3,3,0],[3,3,0]]);});


test('900-hour curriculum accounts for assigned and unallocated hours; planned STEP 09–30 remain separate',async()=>{
 const doc=await readFile(new URL('../../COURSE-ROADMAP.md',import.meta.url),'utf8');
 const mods=[...doc.matchAll(/^\| (M\d{2}) \| [^|]+ \| (\d+) \|/gm)],projects=[...doc.matchAll(/^\| (P\d{2}) \| [^|]+ \| (\d+) \|/gm)];
 assert.equal(mods.length,13);assert.equal(projects.length,3);assert.equal(mods.reduce((s,m)=>s+Number(m[2]),0),651);assert.equal(projects.reduce((s,m)=>s+Number(m[2]),0),240);
 const map=Object.fromEntries(mods.map(m=>[m[1],Number(m[2])]));assert.equal(map.M01,15);assert.equal(map.M03,80);assert.equal(map.M02,96);assert.equal(map.M05+map.M08,164);assert.equal(map.M12,24);
 const blocks=[...doc.matchAll(/^\| ([A-D]) · [^|]+ \| (\d+) \| (\d+) \| (\d+) \| ([^|]+) \|/gm)],sums={};assert.equal(blocks.length,4);let total=0,lect=0,proj=0;
 for(const b of blocks){const a=[...b[5].matchAll(/(M\d{2}) (\d+)h/g)];assert.equal(a.reduce((s,x)=>s+Number(x[2]),0),Number(b[2]));for(const x of a)sums[x[1]]=(sums[x[1]]||0)+Number(x[2]);assert.equal(Number(b[2])+Number(b[3]),Number(b[4]));lect+=Number(b[2]);proj+=Number(b[3]);total+=Number(b[4]);}
 assert.deepEqual(sums,map);assert.deepEqual([lect,proj,total],[651,240,891]);const reserve=Number(doc.match(/^\| 미배정 \| (\d+) \| 0 \| \d+ \|/m)[1]);assert.equal(reserve,9);assert.equal(total+reserve,900);
 const steps=[...doc.matchAll(/^\| (\d{2}) \| [^|]+ \| [^|]+ \| ([^|]+) \|/gm)];assert.deepEqual(steps.map(v=>v[1]),Array.from({length:30},(_,i)=>String(i+1).padStart(2,'0')));assert.ok(steps.slice(8).every(v=>v[2].includes('예정')));assert.equal(lessonData().filter(c=>/^\d{2}$/.test(c.step)).length,8);
 const build=await readFile(new URL('../../portable/build.ps1',import.meta.url),'utf8');assert.ok(build.includes('COURSE-ROADMAP.md')&&build.includes('강의로드맵.md'));
});


test('M01 beginner-first rebuilt course uses its own timing and preserves the earlier layout as archived rows',()=>{
 const c=lessonData().find(c=>c.step==='M01'),l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),t=JSON.parse(page.match(/^const M01_TIMING = (\{.*\});$/m)[1]);
 assert.equal(c.slides.length,26);assert.equal(Object.keys(l).length,26);assert.equal(t.phases,179);assert.equal(t.total,813);assert.equal(t.scheduledHours,15);assert.equal(t.unallocatedHours,9);
 assert.equal(l['M01-01'][0][0],'프로그래밍 수업의 첫 시간');assert.equal(l['M01-01'][0][3],1);assert.ok(l['M01-01'][0][1].includes('프로그래밍 수업의 첫 시간'));assert.ok(l['M01-01'][0][1].includes('평소에 사용하는 프로그램'));assert.equal(l['M01-01'][0][2].kind,'cards');assert.equal(l['M01-01'][0][2].items.length,3);assert.ok(!/컴파일러|링커|인터프리터|빌드|개발 도구|작업 폴더/.test(l['M01-01'][0][1]+JSON.stringify(l['M01-01'][0][2])));assert.equal(l['M01-01'][1][0],'우리가 매일 사용하는 프로그램');assert.ok(l['M01-01'][1][1].includes('계산기'));assert.ok(!/컴파일러|링커|인터프리터/.test(l['M01-01'][1][1]));
 const sums={설명:0,시연:0,실습:0,검증:0},parts={'1':0,'2':0,'3':0,'4':0};let count=0;
 for(let i=0;i<c.slides.length;i++){const ps=l['M01-'+String(i+1).padStart(2,'0')];assert.equal(c.slides[i].notes,ps.map(p=>p[1]).join('\n\n'));assert.equal(c.slides[i].cards.length,ps.length);assert.ok(!/예상 \d+분/.test(c.slides[i].sub));for(const p of ps){assert.ok(p[0]&&p[1]&&p[2].kind&&p[3]>0&&p[5]);assert.ok(!/^\[(?:설명|시연|실습|검증) · \d+분\]/.test(p[1]));sums[p[4]]+=p[3];parts[String(Number(c.slides[i].section.match(/PART (\d+)/)[1]))]+=p[3];count++;}}
 assert.equal(count,t.phases);assert.deepEqual(parts,t.parts);assert.deepEqual(sums,t.kinds);assert.equal(Object.values(parts).reduce((a,b)=>a+b,0),t.total);assert.equal(t.scheduledHours*60-t.total,87);
 assert.equal(lessonData().slice(0,8).map(c=>c.step).join(','),'01,02,03,04,05,06,07,08');assert.ok(!page.includes('m01-phase-time'));assert.ok(page.includes("case'flow':return flow(v.items,-1);"));
 const legacy={phaseNotes:['old custom'],phaseStudentVisible:[false],hiddenVisuals:['v1-12345678-card-12345678-0']},disk={stepM01:{0:legacy,17:{notes:'old last'},100:{phaseNotes:['old first page'],phaseStudentVisible:[false]},126:{phaseNotes:['new intro'],phaseStudentVisible:[true]}}},h=editHarness(disk),rows=h.readEdits('stepM01');
 assert.equal(rows[0].phaseNotes[0],'new intro');assert.deepEqual(rows.retiredLayout0,legacy);assert.equal(rows.retiredLayout17.notes,'old last');assert.equal(rows.retiredLayout100.phaseNotes[0],'old first page');assert.equal(rows[1],undefined);assert.equal(h.persistEdits('stepM01',rows),true);assert.deepEqual(disk.stepM01[0],legacy);const b=h.buildNotesBackupData().courses.M01;assert.deepEqual(b[0],legacy);assert.equal(b[100].phaseNotes[0],'old first page');assert.equal(b[126].phaseNotes[0],'new intro');assert.equal(b[128].phaseNotes[0],'new intro');assert.equal(b[128].phaseNotes.length,15);assert.equal(b[17].notes,'old last');
 const onlyOld=editHarness({stepM01:{0:legacy}}).readEdits('stepM01');assert.equal(onlyOld[0],undefined);assert.deepEqual(onlyOld.retiredLayout0,legacy);
});
test('M01 2-1 links the previous robot commands to computer-executable instructions without introducing later concepts',async()=>{const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),p=l['M01-02'][0];assert.equal(p[0],'한국어를 그대로 실행할 수 있을까?');assert.equal(p[1],"자, 앞에서 로봇이 어떤 순서로 동작해야 하는지 사람의 말로 설명했었죠?\n\n그런데 컴퓨터는 우리가 사용하는 말을 그대로 이해하고 실행할 수 있는 것은 아닙니다. 우리가 원하는 동작을 컴퓨터가 처리할 수 있는 형태의 명령으로 표현해 줘야 하는데요.\n\n그러려면 먼저 컴퓨터가 어떤 방식으로 정보를 표현하고 명령을 처리하는지 알아야겠죠?\n\n이번에는 컴퓨터가 정보를 어떻게 표현하는지부터 알아보도록 하겠습니다.");assert.deepEqual(p[2],{"kind":"illustration","src":"assets/m01-02-01-preview.png","alt":"사람의 말 → 바로 이해 못함 → 컴퓨터"});assert.doesNotMatch(JSON.stringify(p[2]),/CPU|기계어|이진수|컴파일|0101/);assert.equal(p[3],3);const bytes=await readFile(new URL('../../assets/m01-02-01-preview.png',import.meta.url));assert.equal(createHash('sha256').update(bytes).digest('hex'),'1db7ea9875169f5913fd331594e03c6e399bb9e22ceba175cd25674b346495cc');assert.equal(bytes.readUInt32BE(16),1254);assert.equal(bytes.readUInt32BE(20),386);});

test('M01 2-2 shows OFF and ON as contrasting switch and bulb states with the matching bits',()=>{const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),p=l['M01-02'][1];assert.equal(p[0],'켜짐과 꺼짐');assert.match(p[1],/전구가 엄청나게 많이 들어 있다고 생각해 보세요/);assert.match(p[1],/실제로 전구가 들어 있는 것은 아니고/);assert.match(p[1],/0과 1을 조합해서 다양한 정보를 표현합니다/);assert.deepEqual(p[2],{"kind":"switchComparison","states":[0,1]});assert.equal(p[3],1.5);const render=new Function(lessonFn('m01SwitchState')+'\n'+lessonFn('m01SwitchComparison')+'\nreturn m01SwitchComparison;')();const svg=render(p[2]);assert.match(svg,/data-m01-switch-state="0"/);assert.match(svg,/data-m01-switch-state="1"/);assert.match(svg,/data-m01-bulb[^>]*fill="#34383f"/);assert.match(svg,/data-m01-bulb[^>]*fill="#ffe17a"/);assert.match(svg,/data-m01-switch-knob cx="68"/);assert.match(svg,/data-m01-switch-knob cx="100"/);assert.match(svg,/data-m01-bit[^>]*>0<\/text>/);assert.match(svg,/data-m01-bit[^>]*>1<\/text>/);assert.equal((svg.match(/data-m01-light-ray/g)||[]).length,8);});

test('M01 page two separates the bit definition from the switch example and answers the more-information question with actual combinations',()=>{const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),p=l['M01-02'];assert.equal(p.length,11);assert.equal(p.reduce((n,row)=>n+row[3],0),27);assert.equal(p[1][0],'켜짐과 꺼짐');assert.doesNotMatch(p[1][1],/비트/);assert.equal(p[2][0],'정보의 가장 작은 단위, 비트');assert.equal(p[2][2].kind,'singleBit');assert.match(p[2][1],/^이처럼 0과 1 중 하나의 값을/);assert.doesNotMatch(p[2][1],/방금 스위치|앞에서 배웠/);assert.match(p[2][1],/더 많은 정보를 표현하려면 어떻게 해야 할까요\?$/);assert.match(p[3][1],/^비트를 하나 더 사용하면 됩니다\./);assert.deepEqual(p[3][2].combinations,['00','01','10','11']);assert.deepEqual(p[3][2].directions,['위쪽','오른쪽','아래쪽','왼쪽']);assert.deepEqual(p[3][2].threeBits,['000','001','010','011','100','101','110','111']);const fn=new Function(['m01SingleBit','m01CompactSwitch','m01BitCombinations'].map(lessonFn).join('\n')+'\nreturn {m01SingleBit,m01BitCombinations};')();const single=fn.m01SingleBit(),combo=fn.m01BitCombinations(p[3][2]);assert.equal((single.match(/data-m01-bit-slot/g)||[]).length,1);assert.deepEqual([...single.matchAll(/data-m01-bit-option="([01])"/g)].map(m=>m[1]),['0','1']);assert.deepEqual([...combo.matchAll(/data-m01-bit-combination="([01]{2})"/g)].map(m=>m[1]),p[3][2].combinations);assert.deepEqual([...combo.matchAll(/data-m01-compact-bit="([01])"/g)].map(m=>m[1]),[...'00011011']);assert.deepEqual([...combo.matchAll(/data-m01-three-combination="([01]{3})"/g)].map(m=>m[1]),p[3][2].threeBits);assert.equal((combo.match(/data-m01-compact-bulb/g)||[]).length,8);});
test('M01 2-5 and 2-6 separately illustrate data and a real machine instruction',()=>{const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),p=l['M01-02'];assert.equal(p[4][0],'사진·글자·소리의 표현');assert.match(p[4][1],/^결국 이런 식으로/);assert.match(p[4][1],/스피커로 보내 소리를 발생시킬지 정해진다는 거죠\.$/);assert.doesNotMatch(p[4][1],/CPU|기계어/);assert.equal(p[5][0],'CPU가 실행하는 명령, 기계어');assert.match(p[5][1],/^그런데 컴퓨터는 이러한 정보뿐만 아니라/);assert.match(p[5][1],/기계어\(Machine Code\)/);assert.equal(p[4][3]+p[5][3],3);const f=new Function(['m01ByteBits','m01DataPanel','m01DataRepresentation','m01MachineInstruction'].map(lessonFn).join('\n')+'\nreturn {m01DataRepresentation,m01MachineInstruction};')();const d=f.m01DataRepresentation(p[4][2]),m=f.m01MachineInstruction(p[5][2]);assert.deepEqual([...d.matchAll(/data-m01-data-kind="([^"]+)"/g)].map(x=>x[1]),['photo','character','audio']);assert.match(d,/data-m01-selected-pixel/);assert.match(d,/data-m01-pixel-color="255,0,0"/);assert.match(d,/data-m01-data-bits="photo">11111111 00000000 00000000</);assert.match(d,/data-m01-character-code="65">65</);assert.match(d,/data-m01-data-bits="character">01000001</);assert.deepEqual([...d.matchAll(/data-m01-audio-sample="(\d+)"/g)].map(x=>Number(x[1])),[128,192,128,64,128]);assert.match(d,/data-m01-data-bits="audio">11000000</);assert.deepEqual(p[5][2],{kind:'machineInstruction',architecture:'x86',bytes:[4,2],initial:3});assert.deepEqual([...m.matchAll(/data-m01-machine-byte="([01]{8})"/g)].map(x=>x[1]),['00000100','00000010']);assert.match(m,/data-m01-cpu-operation="3\+2"/);assert.match(m,/data-m01-cpu-result="5">5</);assert.equal(p[6][0],'프로그래밍 언어가 필요한 이유');});
test('M01 second page preserves both archived layouts, shifts stable notes and references, and retains reset markers',()=>{const hash=value=>{let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')},id=title=>'v1-'+hash('M01-foundation-v2:101:phase:'+title)+'-diagram-12345678-0',keep=id('켜짐과 꺼짐'),drop=id('정보도 명령도 숫자로 표현한다'),legacyDrop=id('스위치를 두 개 사용하면?'),ref=(phase)=>({id:'r'+phase,phase,start:0,quote:'old '+phase,title:'ref',image:''}),old={notes:'old whole',phaseNotes:Array.from({length:8},(_,i)=>'old '+i),phaseStudentVisible:[true,false,true,false,true,false,true,false],hiddenVisuals:[keep,legacyDrop,drop],noteReferences:[ref(1),ref(3),ref(4)]},latest={notes:'latest whole',phaseNotes:Array.from({length:9},(_,i)=>'latest '+i),phaseStudentVisible:[true,false,true,false,true,false,true,false,true],hiddenVisuals:[keep,drop],noteReferences:[ref(3),ref(4),ref(5)]};const disk={stepM01:{101:old,129:latest}},h=editHarness(disk),r=h.readEdits('stepM01');assert.deepEqual(r.retiredLayout101,old);assert.deepEqual(r.retiredLayout129,latest);assert.deepEqual(r[1].phaseNotes,['latest 0','latest 1','latest 2','latest 3',null,null,null,null,null,null,null]);assert.deepEqual(r[1].phaseStudentVisible,[true,false,true,false,true,true,false,false,true,false,true]);assert.deepEqual(r[1].hiddenVisuals,[keep]);assert.deepEqual(r[1].noteReferences,[ref(3)]);assert.equal(r[1].notes,undefined);assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(disk.stepM01[101],old);assert.deepEqual(disk.stepM01[129],latest);assert.deepEqual(h.buildNotesBackupData().courses.M01[101],old);assert.deepEqual(h.buildNotesBackupData().courses.M01[129],latest);assert.deepEqual(disk.stepM01[132],r[1]);delete r[1];assert.ok(h.persistEdits('stepM01',r));const reset={phaseNotes:Array(11).fill(null)};assert.deepEqual(disk.stepM01[132],reset);assert.deepEqual(editHarness(disk).readEdits('stepM01')[1],reset);assert.deepEqual(h.buildNotesBackupData().courses.M01[132],reset);r[1]={};assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(h.buildNotesBackupData().courses.M01[132],reset);const legacy=editHarness({stepM01:{101:old}}).readEdits('stepM01');assert.deepEqual(legacy[1].phaseNotes,['old 0',null,null,null,null,null,null,null,null,null,null]);assert.deepEqual(legacy[1].phaseStudentVisible,[true,false,false,true,false,false,true,true,false,true,false]);assert.deepEqual(legacy[1].hiddenVisuals,[keep]);assert.equal(legacy[1].noteReferences,undefined);assert.deepEqual(editHarness({stepM01:{101:old,129:{phaseNotes:Array(9).fill(null)}}}).readEdits('stepM01')[1],{});});

test('M01 sequence introduces prerequisites and retains real practical checkpoints',async()=>{
 const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),p=(n,i)=>l['M01-'+String(n).padStart(2,'0')][i-1],d=await readFile(new URL('../../M01-LECTURE-PLAN.md',import.meta.url),'utf8');
 assert.ok(p(2,10)[1].includes('컴파일러'));assert.ok(p(3,4)[1].includes('RAM'));assert.ok(p(4,3)[1].includes('사과와 귤'));assert.ok(p(5,3)[1].includes('notes.txt'));assert.ok(p(8,5)[1].includes('링커'));
 const a=JSON.stringify(l);for(const x of ['F10','git diff --cached','feature/review-owner','Files changed','cl /EHsc','git rev-parse HEAD:smoke.cpp','Ctrl+O','chmod u-x','Permission denied','CLONE_FAILED','g++ smoke.cpp -o smoke && ./smoke','M01_FINAL'])assert.ok(a.includes(x),x);
 assert.ok(d.includes('813분')&&d.includes('9시간')&&d.includes('설치 대기'));for(const ps of Object.values(l))for(const p of ps)assert.ok(d.includes(p[5]));
});


test('M01 content keys remain sequential while saved scene IDs are isolated from the previous curriculum',()=>{
 const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]);const keyLine=page.split('\n').find(line=>line.startsWith('const key=(s,n)=>'));
 const f=new Function(lessonIds()+'\n'+keyLine+'\nreturn {key,sourceSceneIndex};')();for(let i=0;i<26;i++){assert.equal(f.sourceSceneIndex('M01',i),i===0?128:i===1?132:i===2?146:i===3?148:100+i);assert.ok(l[f.key({step:'M01'},i)]);}
 assert.ok(page.includes("if(s.step==='M01'&&n===0)return oldLayoutNotesText('M01');"));
});


test('M01 first page uses a single robot objective and identical commands in different execution orders',()=>{
 const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),a=l['M01-01'];assert.equal(a.length,15);assert.equal(a.reduce((s,p)=>s+p[3],0),13);
 const calc=a.slice(1,6).map(p=>p[2]);assert.ok(calc.every(v=>v.kind==='calculator'));assert.deepEqual(calc.map(v=>v.display),['0','10','10','20','30']);assert.deepEqual(calc.map(v=>v.keys),[[],['1','0'],['+'],['2','0'],['=']]);assert.deepEqual(calc[0].memory,['—','—','—','—']);assert.equal(calc[3].memory[3],'—');assert.deepEqual(calc[4].memory,['10','+','20','30']);
 assert.doesNotMatch(JSON.stringify(a),/gameScene|ramenScene|elevatorScene|robotScene|골인 지점|라면|엘리베이터|색 확인|색상 분류|분류 조건/);
 assert.ok(a[8][1].includes('그 명령들을 어떤 순서로 실행하느냐도 중요합니다.'));assert.deepEqual(a[9][2].commands,[]);assert.deepEqual(a[10][2].items.map(v=>v[0]),['물체 잡기','상자로 이동','내려놓기']);
 const normal=a[11][2],wrong=a[12][2];assert.equal(normal.kind,'robotOrder');assert.equal(wrong.kind,'robotOrder');assert.deepEqual(normal.commands,['grab','move','release']);assert.deepEqual(wrong.commands,['grab','release','move']);assert.deepEqual([...normal.commands].sort(),[...wrong.commands].sort());
 const sim=new Function(lessonFn('m01RobotOrderFrames')+'\nreturn m01RobotOrderFrames;')();
 assert.deepEqual(sim([]),[{command:'initial',gripper:'start',object:'start',closed:false}]);
 const good=sim(normal.commands),bad=sim(wrong.commands);assert.deepEqual(good[0],bad[0]);assert.deepEqual(good.map(f=>[f.gripper,f.object,f.closed]),[['start','held',true],['box','held',true],['box','box',false]]);assert.deepEqual(bad.map(f=>[f.gripper,f.object,f.closed]),[['start','held',true],['start','start',false],['box','start',false]]);
 assert.ok(a[12][1].includes('순서가 달라지니까 결과가 달라졌습니다'));assert.equal(a[13][0],'알고리즘이란 무엇인가?');
 assert.ok(a.every(p=>['설명','시연'].includes(p[4])));assert.ok(a.every(p=>!JSON.stringify(p[2]).includes('"kind":"task"')));assert.ok(a.every(p=>!/적어 보세요|자기 말로 설명|짝과|작성한 규칙과 비교|생각해 보세요/.test(p[1])));assert.equal(a[14][0],'프로그램과 프로그래밍 정리');assert.deepEqual(a[14][2].items.map(v=>v[0]),['원하는 동작','알고리즘','프로그래밍','프로그램 실행']);
 const old=editHarness({stepM01:{100:{phaseNotes:['previous page'],phaseStudentVisible:[false]},101:{phaseNotes:['page two'],phaseStudentVisible:[true]}}}).readEdits('stepM01');assert.equal(old[0],undefined);assert.equal(old[1].phaseNotes[0],'page two');assert.equal(old.retiredLayout100.phaseNotes[0],'previous page');
});

test('M01 34- and 16-phase edits stay archived; migrate only unchanged phases from the latest saved layout',()=>{
 const hash=value=>{let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return (h>>>0).toString(16).padStart(8,'0')};
 const keep=hash('M01-foundation-v2:126:phase:프로그래밍 수업의 첫 시간'),drop=hash('M01-foundation-v2:126:phase:우리가 만들고 싶은 로봇');
 const old={notes:'old 34-phase whole',phaseNotes:Array(34).fill('older edit')};
 const saved={notes:'old whole',phaseNotes:Array.from({length:16},(_,i)=>'new '+i),phaseStudentVisible:Array(16).fill(false),hiddenVisuals:['v1-'+keep+'-card-12345678-0','v1-'+drop+'-card-12345678-0'],visualTextOverrides:[{id:'t1-'+keep+'-12345678-0',text:'keep'},{id:'t1-'+drop+'-12345678-0',text:'drop'}]};
 const disk={stepM01:{126:old,127:saved,101:{phaseNotes:['page two']}}},h=editHarness(disk),r=h.readEdits('stepM01');
 assert.deepEqual(r.retiredLayout126,old);assert.deepEqual(r.retiredLayout127,saved);assert.deepEqual(r[0].phaseNotes,[...saved.phaseNotes.slice(0,8),...Array(7).fill(null)]);assert.deepEqual(r[0].phaseStudentVisible,[...Array(8).fill(false),...Array(7).fill(null)]);assert.deepEqual(r[0].hiddenVisuals,saved.hiddenVisuals.slice(0,1));assert.deepEqual(r[0].visualTextOverrides,saved.visualTextOverrides.slice(0,1));assert.equal(r[0].notes,undefined);
 assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(disk.stepM01[126],old);assert.deepEqual(disk.stepM01[127],saved);assert.equal(disk.stepM01[101].phaseNotes[0],'page two');assert.deepEqual(h.buildNotesBackupData().courses.M01[127],saved);assert.deepEqual(h.buildNotesBackupData().courses.M01[126],old);
 delete r[0];assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(editHarness(disk).readEdits('stepM01')[0],{});assert.deepEqual(disk.stepM01[127],saved);
 const olderOnly=editHarness({stepM01:{126:old}}).readEdits('stepM01');assert.deepEqual(olderOnly[0].phaseNotes,[...Array(8).fill('older edit'),...Array(7).fill(null)]);assert.deepEqual(editHarness({stepM01:{126:old,127:{}}}).readEdits('stepM01')[0],{});
});

test('M01 dark scene SVGs override the legacy white plate and game keys invert with pressed state',async()=>{
 const css=await readFile(new URL('../../assets/studio.css',import.meta.url),'utf8');
 assert.match(css,/\.stage\[data-step="M01"\] svg\.m01-scene-svg:not\(svg svg\)\{background:transparent;border-radius:0\}/);
 assert.match(css,/\.m01-game-keycap\{fill:none;stroke:var\(--foreground\);/);
 assert.match(css,/\.m01-game-keycap\[data-pressed="true"\]\{fill:var\(--foreground\);stroke:var\(--foreground\)\}/);
 assert.match(css,/\.m01-game-key-label\[data-pressed="true"\]\{fill:var\(--surface\)\}/);
 const renderer=lessonFn('m01GameScene');assert.ok(renderer.includes('data-m01-game-key-label'));assert.ok(renderer.includes('class="m01-game-keycap"'));assert.ok(renderer.includes('class="m01-game-key-label"'));
});


test('visual text edits round trip with existing hidden and narration fields; malformed edits rejected',()=>{const id='t1-12345678-87654321-0',visualTextOverrides=[{id,text:'우리가 원하는 대로 컴퓨터를 동작시키기'}],row={phaseNotes:['custom'],phaseStudentVisible:[true],hiddenVisuals:['v1-12345678-card-12345678-0'],visualTextOverrides},disk={stepM01:{128:row}},h=editHarness(disk);assert.deepEqual(h.readEdits('stepM01')[0],row);assert.ok(h.persistEdits('stepM01',h.readEdits('stepM01')));const backup=h.buildNotesBackupData().courses.M01[128];assert.deepEqual(backup.visualTextOverrides,visualTextOverrides);assert.deepEqual(h.backupRowFromValue(backup,2).visualTextOverrides,visualTextOverrides);for(const bad of [null,[{id:'.stage',text:'bad'}],[{id,text:123}],[{id,text:'x'.repeat(1001)}],[{id,text:'one'},{id,text:'two'}]])assert.throws(()=>h.backupRowFromValue({visualTextOverrides:bad},2),/시연 문구/);});

test('M01 separates the need for a programming language and course language names, with independent illustrations',()=>{const p=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1])['M01-02'];assert.equal(p[6][1],"그런데 우리가 로봇 팔을 움직이는 명령을 처음부터 숫자 0과 1만으로 작성하면 어떤 부분이 물체를 옮기는 명령인지 찾기도 어렵겠죠? 그래서 사람이 비교적 읽고 수정하기 쉬운 표현으로 프로그램을 작성할 수 있게 만든 것이 프로그래밍 언어입니다.");assert.equal(p[7][1],"C++, C#, Python 같은 이름들이 바로 언어의 이름이에요. 이번 과정에서는 Unreal 쪽에서 C++, AI와 로봇 쪽에서 Python을 많이 사용합니다. 지금 두 언어의 문법을 비교할 필요는 없습니다.");assert.equal(p[6][3]+p[7][3],4);assert.equal(p[8][0],'소스 코드와 소스 파일');const f=new Function(['m01ProgrammingLanguageReason','m01ProgrammingLanguageTypes'].map(lessonFn).join('\n')+'\nreturn {m01ProgrammingLanguageReason,m01ProgrammingLanguageTypes};')();const a=f.m01ProgrammingLanguageReason(),b=f.m01ProgrammingLanguageTypes();assert.match(a,/data-m01-binary-example/);assert.match(a,/실제 로봇 제어 명령 아님/);assert.deepEqual([...a.matchAll(/data-m01-readable-command="([^"]+)"/g)].map(m=>m[1]),['grab','move','release']);assert.deepEqual([...b.matchAll(/data-m01-language="([^"]+)"/g)].map(m=>m[1]),['C++','C#','Python']);assert.match(b,/Unreal/);assert.match(b,/AI · 로봇/);});
test('M01 v0.15.65 page two migration preserves stable edits and archives the split language phase',()=>{const ref=phase=>({id:'r'+phase,phase,start:0,quote:'old '+phase,title:'ref',image:''});const old={phaseNotes:Array.from({length:10},(_,i)=>'old '+i),phaseStudentVisible:[true,false,true,false,true,false,true,false,true,false],noteReferences:[ref(5),ref(6),ref(7),ref(9)]};const disk={stepM01:{130:old}},h=editHarness(disk),r=h.readEdits('stepM01');assert.deepEqual(r.retiredLayout130,old);assert.deepEqual(r[1].phaseNotes,['old 0','old 1','old 2','old 3','old 4','old 5',null,null,null,null,null]);assert.deepEqual(r[1].phaseStudentVisible,[true,false,true,false,true,false,true,true,false,true,false]);assert.deepEqual(r[1].noteReferences,[ref(5)]);assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(disk.stepM01[130],old);assert.deepEqual(h.buildNotesBackupData().courses.M01[130],old);assert.deepEqual(disk.stepM01[132],r[1]);delete r[1];assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(editHarness(disk).readEdits('stepM01')[1],{phaseNotes:Array(11).fill(null)});});

test('M01 pages two and three use a continuous robot program narrative and CPU transition',()=>{const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),p=l['M01-02'],q=l['M01-03'];assert.equal(p[8][0],'소스 코드와 소스 파일');assert.match(p[8][1],/^자, 그럼 앞에서 보았던 로봇 팔/);assert.match(p[8][1],/CPU가 그대로 읽고 실행할 수 있을까요\?$/);assert.equal(p[9][0],'컴파일과 컴파일러');assert.match(p[9][1],/^앞에서 CPU는/);assert.match(p[9][1],/컴파일러\(Compiler\)/);assert.equal(p[10][0],'프로그램이 실행되기까지');assert.equal(p[10][4],'설명');assert.match(p[10][1],/각각의 부품이 어떤 역할을 하는지 알아보도록 하겠습니다\.$/);assert.match(q[0][1],/^먼저 이 부품이 CPU입니다/);assert.match(q[1][1],/체력에서 플레이어의 공격력만큼을 빼도록/);const f=new Function(['m01RobotSourceFile','m01RobotCompilation','m01RobotProgramExecution'].map(lessonFn).join('\n')+'\nreturn {m01RobotSourceFile,m01RobotCompilation,m01RobotProgramExecution};')();const a=f.m01RobotSourceFile(),b=f.m01RobotCompilation(),c=f.m01RobotProgramExecution();for(const svg of [a,b,c]){assert.match(svg,/Robot\.cpp/);assert.match(svg,/Grab\(\);/);assert.match(svg,/MoveToBox\(\);/);assert.match(svg,/Release\(\);/);}assert.match(a,/data-m01-source-file="Robot\.cpp"/);assert.match(b,/data-m01-compiler/);assert.match(b,/data-m01-compile-output="Robot\.obj"/);assert.match(c,/data-m01-execution-cpu/);assert.match(c,/data-m01-execution-robot/);assert.doesNotMatch(a+b+c,/Hello|실습·확인 항목/);});
test('M01 v0.15.66 page two and three migrations keep unaffected phases, archive replaced narration and retain reset markers',()=>{const ref=(id,phase)=>({id,phase,start:0,quote:'old '+phase,title:'ref',image:''}),p2={notes:'old page2',phaseNotes:Array.from({length:11},(_,i)=>'old '+i),phaseStudentVisible:Array.from({length:11},(_,i)=>i%2===0),noteReferences:[ref('p2a',7),ref('p2b',8),ref('p2c',10)]},p3={notes:'old page3',phaseNotes:Array.from({length:6},(_,i)=>'cpu '+i),phaseStudentVisible:[true,false,true,false,true,false],noteReferences:[ref('p3a',0),ref('p3b',1)]};const disk={stepM01:{131:p2,102:p3}},h=editHarness(disk),r=h.readEdits('stepM01');assert.deepEqual(r.retiredLayout131,p2);assert.deepEqual(r.retiredLayout102,p3);assert.deepEqual(r[1].phaseNotes,['old 0','old 1','old 2','old 3','old 4','old 5','old 6','old 7',null,null,null]);assert.deepEqual(r[1].phaseStudentVisible,p2.phaseStudentVisible);assert.deepEqual(r[1].noteReferences,[ref('p2a',7)]);assert.deepEqual(r[2].phaseNotes,Array(20).fill(null));assert.deepEqual(r[2].phaseStudentVisible,[true,true,true,false,false,false,false,true,true,true,true,true,true,true,true,false,false,false,false,null]);assert.equal(r[2].noteReferences,undefined);assert.equal(r[1].notes,undefined);assert.equal(r[2].notes,undefined);assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(disk.stepM01[131],p2);assert.deepEqual(disk.stepM01[102],p3);const backup=h.buildNotesBackupData().courses.M01;assert.deepEqual(backup[131],p2);assert.deepEqual(backup[102],p3);assert.deepEqual(disk.stepM01[132],r[1]);assert.deepEqual(disk.stepM01[146],r[2]);delete r[1];delete r[2];assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(editHarness(disk).readEdits('stepM01')[1],{phaseNotes:Array(11).fill(null)});assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});});

test('M01 third page separates RAM read/write, physical proximity and volatility through one game',()=>{const l=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),p=l['M01-03'];assert.equal(p.length,20);assert.equal(p.reduce((n,x)=>n+x[3],0),27);assert.equal(p[0][1],"먼저 이 부품이 CPU입니다. 우리가 작성한 코드가 컴퓨터에서 실행할 수 있는 명령으로 바뀌면, 그 명령을 실제로 실행하는 일을 맡아요.\n\n그런데 명령을 실행한다는 게 구체적으로 어떤 일을 한다는 걸까요?");assert.deepEqual(p.slice(1,3),[["CPU는 어떤 일을 할까?","그럼 이러한 계산이나 비교가 실제 프로그램에서는 어떻게 사용되는지 이번에는 게임을 예로 들어 볼게요.\n\n우리가 게임을 하다가 몬스터를 공격하면 몬스터의 체력이 줄어들고, 체력이 모두 소진되면 몬스터가 쓰러지게 되죠?\n\n예를 들어서 현재 몬스터의 체력이 80이고 플레이어의 공격력이 30이라고 가정해 보겠습니다.\n이때 플레이어가 몬스터를 공격하면 몬스터의 체력에서 플레이어의 공격력만큼을 빼도록 프로그램을 작성해 두었다면, 실제로 공격이 이루어졌을 때 CPU는 그 명령에 따라 80에서 30을 빼는 계산을 수행하게 됩니다.\n\n그러면 몬스터의 남은 체력은 50이 되겠죠?\n\n그런데 단순히 체력을 계산하는 것만으로는 몬스터가 쓰러져야 하는지, 계속해서 살아 움직여야 하는지 알 수가 없어요.\n\n그래서 CPU는 그다음 명령에 따라 계산된 몬스터의 체력이 0보다 큰지 비교하는 작업을 수행합니다.\n\n지금은 몬스터의 체력이 50이니까 0보다 크죠? 그러면 몬스터가 계속해서 살아 움직이도록 작성해 둔 명령들을 실행하게 되는 겁니다.\n\n반대로 몬스터의 체력이 0 이하라면 몬스터가 쓰러지도록 작성해 둔 명령들을 실행하게 되겠죠?",{"kind":"cpuGameOperation"},2,"설명","몬스터 체력 계산과 0보다 큰지에 따른 동작 구분"],["CPU를 중앙 처리 장치라고 부르는 이유","이처럼 CPU는 우리가 프로그램을 통해 작성해 놓은 명령에 따라 계산을 수행하기도 하고, 값을 비교하기도 하고, 그 결과에 따라 다음에 어떤 명령을 실행할지 결정하기도 합니다.\n\n그래서 흔히 CPU를 사람의 두뇌에 비유하기도 하는데요. 물론 사람처럼 스스로 생각하는 것은 아니고, 우리가 미리 정해 놓은 명령에 따라 계산과 판단을 수행하는 거예요.\n\n이렇게 컴퓨터 안에서 각종 명령을 실행하고 정보를 처리하는 중심적인 역할을 담당하기 때문에 CPU를 우리말로 중앙 처리 장치라고 부릅니다.\n\nCPU라는 이름도 이러한 의미를 가진 Central Processing Unit의 각 단어 앞 글자를 따서 만들어진 약자입니다.",{"kind":"cpuSummary"},1,"설명","계산·비교·다음 명령 선택과 CPU 명칭의 의미"]]);assert.equal(p[1][3],2);assert.equal(p[2][3],1);assert.match(p[1][1],/^그럼 이러한 계산이나 비교/);assert.match(p[1][1],/쓰러지도록 작성해 둔 명령들을 실행하게 되겠죠\?$/);assert.doesNotMatch(p[1][1],/Central Processing Unit|사람의 두뇌/);assert.match(p[2][1],/^이처럼 CPU는/);assert.match(p[2][1],/Central Processing Unit/);assert.match(p[2][1],/사람의 두뇌/);assert.match(p[2][1],/약자입니다\.$/);assert.equal(p[3][1],"그런데 CPU가 계산하려면 체력에서 공격력을 빼라는 명령도 있어야 하고, 체력이 80이고 공격력이 30이라는 값도 있어야겠죠?\n\nCPU가 필요할 때 읽어 갈 수 있도록 이런 명령과 값을 어디에 보관해 둘까요?\n\n지금 보이는 이 부품이 바로 그 역할을 하는 RAM입니다. 우리말로는 주 기억 장치라고 해요.");assert.deepEqual(p.slice(4,7),[["RAM과 CPU의 역할","그림에서 RAM에 들어 있는 내용을 한번 볼게요. 체력에서 공격력을 빼라는 명령과 함께 공격력 30, 몬스터의 체력 80이 들어 있습니다.\n\nCPU가 이 명령과 값을 읽어 와서 계산하면 50이 나오죠. 그런데 계산만 하고 RAM에 있는 체력을 그대로 두면, 다음에 공격할 때 또 80에서 30을 빼게 될 거예요.\n\n그래서 계산한 결과를 다시 RAM에 기록합니다. 몬스터의 체력이 있던 자리에 이제 80 대신 50이 들어가는 거죠. 그러면 다음 공격 때는 50에서부터 계산을 시작할 수 있습니다.",{"kind":"ramGameMemory"},2,"설명","계산 결과를 RAM에 기록하고 다음 공격에서 읽을 값 확인"],["CPU와 RAM이 가까운 이유","이렇게 CPU와 RAM은 게임이 실행되는 동안 계속해서 정보를 주고받습니다. 실제로 두 부품이 어디에 꽂혀 있는지 메인보드에서 한번 찾아볼게요.\n\n여기가 CPU를 장착하는 소켓이고, 바로 옆에 길게 나란히 놓인 부분이 RAM을 꽂는 슬롯입니다. 두 부품을 가까이 배치하면 신호가 이동하는 경로를 짧게 만들 수 있어서 빠른 속도로 전기 신호를 안정적으로 주고받는 데 유리해요.",{"kind":"ramCpuProximity"},1,"설명","CPU 소켓과 RAM 슬롯 사이의 신호 경로"],["RAM의 휘발성","그런데 이렇게 메인보드에 장착되어 있는 RAM에는 한 가지 특징이 있습니다. 바로 전원이 계속해서 공급되어야만 정보를 유지할 수 있다는 점인데요.\n\n화면 왼쪽을 보시면 전원이 공급되고 있는 상태에서는 CPU가 실행할 명령과 계산에 필요한 값들, 그리고 앞에서 계산한 몬스터의 체력 50이라는 값도 RAM에 저장되어 있습니다.\n\n그런데 가운데 그림처럼 컴퓨터의 전원을 끄고 RAM에 전기 공급이 중단되면, RAM에 저장되어 있던 정보들이 모두 사라지게 됩니다.\n\n그리고 오른쪽 그림처럼 다시 전원을 공급하더라도 이전에 저장되어 있던 정보들이 복구되지는 않아요.\n\n이렇게 전원 공급이 차단되면 저장되어 있던 정보가 사라지는 성질을 휘발성이라고 합니다.\n\n그래서 RAM을 휘발성 메모리라고도 부릅니다.",{"kind":"ramVolatility"},2,"설명","전원 공급·차단·재공급에 따른 RAM의 휘발성 확인"]]);assert.deepEqual(p.slice(7),[["보조 기억 장치","자 이처럼 CPU는 프로그램에 작성된 명령을 실행하고, RAM은 CPU가 실행할 명령과 그 명령을 처리하는 데 필요한 값들을 임시로 보관하는 역할을 한다고 말씀드렸는데요.\n\n그런데 이러한 명령과 값들이 RAM에만 저장되어 있다면 컴퓨터의 전원을 끄는 순간 프로그램을 실행하는 데 필요한 정보들이 모두 사라지게 됩니다.\n\n그렇기 때문에 우리가 컴퓨터를 다시 켜고 동일한 프로그램을 실행하기 위해서는 RAM에 불러올 명령과 값들이 어딘가에 별도로 저장되어 있어야 하는 거예요.\n\n그리고 이러한 정보들을 보관하는 역할을 담당하는 부품이 바로 SSD나 하드디스크와 같은 보조 기억 장치입니다.",{"kind":"storageIntro"},1,"설명","CPU의 명령 실행과 RAM의 임시 보관에서 보조 기억 장치의 필요성으로 연결"],["프로그램과 프로세스","예를 들어 우리가 컴퓨터에 게임을 설치하게 되면, 그 게임을 실행하는 데 필요한 명령과 값들은 프로그램의 형태로 일단 SSD와 같은 보조 기억 장치에 저장됩니다.\n\n그리고 우리가 게임을 실행하게 되면 SSD에 프로그램으로 저장되어 있던 정보들 중에서 게임을 실행하는 데 필요한 정보들을 RAM으로 불러오게 되는데요. 이렇게 실행 중인 프로그램이 바로 프로세스입니다.",{"kind":"storageProcess"},1,"설명","SSD에 설치된 프로그램과 실행 중인 프로세스 구분"],["캐릭터가 이동할 때 바뀌는 위치 값","이때 이미 SSD에 저장되어 있는 정보를 이렇게 RAM으로 불러와서 사용하는 이유는 두 부품이 각각 만들어진 목적이 다르기 때문입니다.\n\n우리가 게임을 하면서 캐릭터를 이동시키는 상황을 예로 들어 볼게요.\n\n캐릭터가 달리는 동안에는 캐릭터의 위치가 계속해서 바뀌게 됩니다. 이때 CPU는 RAM에 저장되어 있는 캐릭터의 현재 위치를 읽어 와서 이동 방향과 속도에 따라 다음 위치를 계산하고, 계산된 위치를 다시 RAM에 기록하게 됩니다.\n\n그리고 다음 위치를 계산할 때는 방금 RAM에 기록해 놓은 위치가 캐릭터의 현재 위치가 되는 거예요.\n\n이처럼 우리가 캐릭터를 이동시키는 짧은 순간에도 컴퓨터 안에서는 정보를 읽고, 계산하고, 그 결과를 다시 기록하는 작업이 수없이 반복됩니다.",{"kind":"storageMovement"},1,"설명","캐릭터의 위치를 읽고 다음 위치를 계산해 다시 기록하는 과정의 반복"],["RAM과 보조 기억 장치의 역할","그렇기 때문에 프로그램을 실행하는 동안에는 CPU가 필요한 정보를 빠르게 읽고 쓸 수 있어야 하는데요.\n\nSSD가 많은 양의 정보를 장기간 보관할 수 있도록 만들어진 부품이라면, RAM은 CPU가 프로그램을 실행하는 동안 필요한 정보를 빠르게 읽고 쓸 수 있도록 만들어진 부품입니다.\n\n그래서 평소에는 SSD에 프로그램을 보관해 두었다가 프로그램을 실행할 때 필요한 정보들을 상대적으로 속도가 빠른 RAM으로 불러와서 사용하는 겁니다.\n\n그런데 RAM과 SSD는 둘 다 정보를 저장하는 부품임에도 불구하고 정보를 읽고 쓰는 속도에 상당한 차이가 있는데요.\n\n이러한 속도 차이가 발생하는 이유는 두 부품이 정보를 저장하고 읽어 오는 방식에 차이가 있기 때문입니다.",{"kind":"storageRoles"},1,"설명","RAM의 빠른 읽기·쓰기와 SSD의 장기 보관을 비교하고 속도 차이로 연결"],["RAM과 SSD의 속도가 다른 이유","두 부품은 정보를 저장하는 방식도 다르고, CPU가 그 정보에 접근하는 과정도 다르기 때문입니다.\n\n위쪽 그림을 보시면 CPU와 RAM 사이에 메모리 통로가 있죠? CPU는 이 통로를 통해 RAM에서 필요한 부분을 작은 단위로 빠르게 읽고 쓸 수 있어요.\n\n아래쪽의 SSD는 플래시 메모리라는 곳에 정보를 저장합니다. 그 앞에 컨트롤러라는 부품이 보이죠? 컴퓨터에서 SSD에 파일의 일부를 읽어 달라고 요청하면 이 컨트롤러가 요청을 받아요.\n\n그다음 요청받은 내용이 플래시 메모리의 어느 곳에 있는지 찾아서 데이터를 읽어 보냅니다. 이미 기록한 내용을 바꿀 때도 새 내용을 다른 자리에 쓰고 그 위치를 관리하는 과정이 필요해요.\n\n그래서 프로그램을 실행할 때는 CPU가 필요한 정보를 매번 SSD에서 직접 읽어 오는 것보다, 실행에 필요한 명령과 값들을 상대적으로 속도가 빠른 RAM에 미리 불러와 두고 사용하는 것이 훨씬 효율적인 거예요.\n\n특히 앞에서 설명드린 캐릭터의 위치처럼 짧은 시간 동안에도 수없이 읽고 변경해야 하는 값들을 처리할 때는 이러한 속도 차이가 프로그램의 실행 성능에 큰 영향을 미치게 됩니다.\n\n그럼 게임을 설치하고 실행할 때 이 두 부품을 어떻게 사용하는지 순서대로 볼게요.",{"kind":"storageSpeed"},2,"설명","메모리 통로와 SSD 컨트롤러·플래시 메모리의 접근 방식 비교"],["게임을 설치하면","먼저 우리가 컴퓨터에 게임을 설치하게 되면 게임을 실행하는 데 필요한 여러 가지 파일들이 SSD에 저장됩니다.\n\n앞에서 말씀드린 CPU가 실행할 명령들이 담겨 있는 실행 파일도 있고, 게임에 등장하는 캐릭터나 배경을 표현하기 위한 이미지 파일, 게임을 진행하면서 들리는 배경 음악이나 각종 효과음이 담겨 있는 소리 파일도 있습니다.\n\n그리고 게임 안에서 우리가 돌아다니게 될 마을이나 숲과 같은 여러 장소에 대한 정보가 담겨 있는 맵 파일들도 있는데요.\n\n이렇게 게임을 실행하고 진행하는 데 필요한 각종 파일들을 컴퓨터에 저장하고, 게임을 실행할 수 있도록 준비해 두는 과정을 게임 설치라고 합니다.\n\n그런데 여기서 게임을 설치했다고 해서 SSD에 저장되어 있는 이러한 정보들이 모두 RAM에 불러와지는 것은 아닙니다.\n\n지금은 우리가 언제든지 게임을 실행할 수 있도록 필요한 파일들을 SSD에 보관해 둔 상태인 거예요.",{"kind":"storageInstall"},1,"설명","설치 후 SSD에 마련된 게임 파일 확인"],["게임을 실행하면","이렇게 게임을 설치해 둔 상태에서 우리가 바탕 화면에 있는 게임 아이콘을 더블 클릭해서 게임을 실행해 보겠습니다.\n\n그러면 SSD에 저장되어 있는 게임의 실행 파일에서 게임을 시작하는 데 필요한 명령과 값들을 RAM으로 불러오게 되고, CPU는 RAM에 저장된 명령들을 읽어 와서 실행하게 됩니다.\n\n예를 들어 우리가 게임을 처음 시작하는 장소가 마을이고, 게임을 진행하다 보면 숲으로 이동하게 된다고 가정해 보겠습니다.\n\n그러면 처음 게임을 시작했을 때는 화면에 마을의 모습을 보여 줘야 하기 때문에 마을에 어떤 건물들이 있고, 각각의 건물들이 어느 위치에 배치되어 있는지에 대한 정보가 필요합니다.\n\n그래서 SSD에 저장되어 있는 여러 맵 파일 중에서 첫 번째 맵에 해당하는 마을의 정보와 화면에 마을을 표현하는 데 필요한 이미지 등의 정보도 RAM으로 불러오게 됩니다.\n\n이처럼 프로그램을 실행할 때는 SSD에 저장되어 있는 모든 정보를 한꺼번에 RAM으로 불러오는 것이 아니라, 현재 진행하는 데 필요한 정보들을 우선적으로 불러와서 사용하게 됩니다.",{"kind":"storageLaunch"},2,"설명","게임 시작에 필요한 명령과 첫 맵 불러오기"],["실행 중에 필요한 정보를 불러오기","그런데 이렇게 마을에서 게임을 진행하다가 캐릭터가 숲으로 이동하게 되면, 이번에는 화면에 숲의 모습을 보여 주기 위해 숲에 대한 정보가 필요하게 되겠죠?\n\n지금 화면에 보이는 그림에서 맵 A가 앞에서 말씀드린 마을이고, 맵 B가 숲에 해당하는 데이터라고 해볼게요.\n\n캐릭터가 마을에서 숲으로 이동하게 되면 SSD에 저장되어 있는 맵 B의 파일에서 숲을 표현하는 데 필요한 정보들을 읽어 와서 RAM에 저장하게 됩니다.\n\n그리고 캐릭터가 숲으로 이동하면서 기존에 RAM에 저장되어 있던 마을에 대한 정보들이 더 이상 필요하지 않게 되면, 해당 정보들이 차지하고 있던 RAM의 공간을 비워서 다른 정보들을 저장하는 데 사용할 수 있도록 합니다.\n\n물론 이렇게 RAM에서 마을에 대한 정보를 지우더라도 처음 게임을 설치할 때 SSD에 저장해 두었던 마을의 맵 파일은 그대로 남아 있습니다.\n\n그렇기 때문에 나중에 캐릭터가 다시 마을로 돌아오게 되면 SSD에 저장되어 있는 맵 A의 파일에서 필요한 정보들을 다시 RAM으로 불러와서 사용할 수 있는 거예요.",{"kind":"storageStreaming"},2,"설명","맵 전환에 따른 추가 로딩과 RAM 공간 해제"],["GPU는 어떤 일을 할까?","이렇게 마을이나 숲에 대한 정보를 RAM으로 불러오고 나면, 이제 그 정보를 바탕으로 우리가 게임을 하면서 보게 될 화면을 그려 줘야 하는데요.\n\n예를 들어 캐릭터가 숲에 들어가면 화면에 나무도 보이고, 그 사이를 지나가는 캐릭터의 모습도 보이게 됩니다.\n\n이때 나무와 캐릭터가 화면의 어느 위치에 어떤 크기로 보일지, 빛을 받는 부분과 그늘진 부분은 각각 어떤 색으로 표현할지 등을 계산해야 합니다.\n\n컴퓨터에서 이렇게 화면을 그리는 데 필요한 계산을 주로 담당하는 부품이 바로 GPU입니다. GPU는 Graphics Processing Unit의 약자로, 우리말로는 그래픽 처리 장치라고 합니다.",{"kind":"gpuIntro"},1,"설명","나무와 캐릭터의 위치·크기·빛과 색을 계산하는 GPU의 역할과 명칭"],["화면을 이루는 픽셀","화면 오른쪽을 보시면 숲의 일부를 확대한 그림이 있습니다. 이렇게 화면을 확대해 보면 여러 가지 색을 가진 작은 점들이 모여 있는 것을 볼 수 있는데요. 이 점 하나하나를 픽셀이라고 합니다.\n\n캐릭터가 움직이면 화면에서 캐릭터가 보이는 위치도 계속해서 바뀌기 때문에, GPU는 아주 짧은 시간 안에 수많은 픽셀의 색을 계산해서 화면을 그려 줘야 합니다.",{"kind":"gpuPixels"},1,"설명","숲과 캐릭터의 일부를 확대해 픽셀 하나와 움직임에 따른 색의 변화 확인"],["GPU가 화면을 그리는 데 유리한 이유","이때 GPU가 수많은 픽셀의 색을 빠르게 계산할 수 있는 이유는 여러 개의 픽셀에 대한 계산을 동시에 수행할 수 있기 때문입니다.\n\n예를 들어 지금 그림에서 첫 번째 픽셀의 색을 계산한 결과가 두 번째 픽셀의 색을 계산하는 데 필요하지 않다면, 이 두 픽셀의 색을 동시에 계산할 수 있습니다.\n\n이렇게 여러 작업을 동시에 처리하는 것을 병렬 처리라고 합니다.\n\nGPU는 많은 데이터에 대해 비슷한 계산을 병렬로 처리하는 데 유리한 구조를 가지고 있어요. 그래서 그림처럼 여러 픽셀의 색을 한꺼번에 계산해서 화면을 빠르게 그릴 수 있는 겁니다.",{"kind":"gpuParallel"},2,"설명","여러 픽셀을 동시에 계산하는 병렬 처리"],["AI에서도 GPU를 사용하는 이유","그런데 GPU가 여러 계산을 동시에 처리할 수 있다면, 픽셀의 색을 구할 때 말고도 활용할 수 있겠죠?\n\n예를 들어 그림에 있는 2 곱하기 3과 5 곱하기 2를 보세요. 두 계산은 서로의 결과를 기다릴 필요가 없으니까 동시에 처리할 수 있어요.\n\n앞으로 다룰 AI에서도 아주 많은 숫자를 곱하고 더하는 작업이 반복됩니다. 그중에서 동시에 처리할 수 있는 계산이 많기 때문에 AI에서도 GPU를 활용하는 거예요.",{"kind":"gpuAi"},1,"설명","픽셀의 색 계산과 AI의 병렬 수치 연산 연결"],["컴퓨터를 구성하는 주요 장치의 역할","지금까지 살펴본 네 가지 장치가 각각 어떤 일을 하는지, 앞에서 보셨던 게임을 예로 들어 정리해 볼게요.\n\n게임을 설치하면 실행 파일이나 마을과 숲에 대한 맵 파일은 SSD나 하드디스크 같은 보조 기억 장치에 저장됩니다.\n\n그리고 게임을 실행하는 동안 필요한 명령과 값들을 불러와서 임시로 보관하는 곳이 RAM인데요.\n\n우리가 방향키를 누르면 CPU는 게임에 작성된 명령에 따라 캐릭터의 다음 위치를 계산하고, GPU는 그 위치에 맞춰 숲과 캐릭터의 모습을 화면에 그려 줍니다.\n\n이렇게 우리가 게임에서 캐릭터를 움직이는 동안에도 컴퓨터 안에서는 여러 장치가 각자의 역할을 맡아 함께 일을 하고 있는 거예요.",{"kind":"hardwareRecap"},1,"설명","숲속을 달리는 캐릭터를 예로 보조 기억 장치와 RAM, CPU, GPU의 역할 정리"]]);const names=["m01CpuIntroduction","m01CpuGameOperation","m01CpuSummary","m01RamIntroduction","m01RamGameMemory","m01RamCpuProximity","m01RamVolatility","m01StorageIntro","m01StorageProcess","m01StorageMovement","m01StorageRoles","m01StorageSpeed","m01StorageInstall","m01StorageLaunch","m01StorageStreaming","m01GpuIntro","m01GpuPixels","m01GpuParallel","m01GpuAi","m01HardwareRecap"],f=new Function(names.map(lessonFn).join('\n')+'\nreturn ['+names.map(n=>n+'()').join(',')+'];')();assert.equal(f.length,20);assert.match(f[2],/data-m01-cpu-summary/);for(const term of ['Central Processing Unit','중앙 처리 장치','계산','비교','다음 명령 선택'])assert.ok(f[2].includes(term),term);assert.match(f[0],/data-m01-cpu-introduction/);assert.doesNotMatch(f[0],/80 - 30/);assert.match(f[1],/80 - 30 = 50/);assert.match(f[1],/50 > 0/);assert.match(f[3],/data-m01-hardware="RAM"/);assert.doesNotMatch(f[3],/CPU|체력|공격력|읽기|기록/);assert.match(f[4],/data-m01-ram-writeback/);assert.doesNotMatch(f[4],/휘발성|전원/);assert.match(f[5],/data-m01-motherboard/);assert.match(f[5],/CPU 소켓/);assert.match(f[5],/RAM 슬롯/);assert.deepEqual([...f[6].matchAll(/data-m01-ram-power-state="([^"]+)"/g)].map(x=>x[1]),['on','off','restart']);assert.equal((f[6].match(/이전 정보 없음/g)||[]).length,2);for(let i=7;i<=14;i++){assert.ok(f[i].includes('data-m01-storage="'+p[i][2].kind+'"'));assert.match(f[i],/data-visual-key/);}assert.match(f[7],/하드디스크/);assert.deepEqual([...f[7].matchAll(/data-m01-program-state="([^"]+)"/g)].map(m=>m[1]),['running','off','relaunch']);for(const term of ['명령 실행','전원 차단','프로그램 파일','전원을 꺼도 유지','불러오기','하드디스크','SSD','RAM'])assert.ok(f[7].includes(term),term);assert.doesNotMatch(f[7],/체력 50|저장 파일/);assert.deepEqual([...f[8].matchAll(/data-m01-process="([^"]+)"/g)].map(m=>m[1]),['installed','running']);for(const s of ['프로그램','프로세스','실행 중인 프로그램','불러오기','SSD','RAM','CPU'])assert.ok(f[8].includes(s));assert.deepEqual([...f[9].matchAll(/data-m01-character-position="(\d+)"/g)].map(m=>m[1]),['10','12','14']);assert.deepEqual([...f[9].matchAll(/data-m01-position-update="([^"]+)"/g)].map(m=>m[1]),['10-12','12-14']);for(const s of ['10 + 2 = 12','12 + 2 = 14','다음 계산은 12에서 시작'])assert.ok(f[9].includes(s));for(const svg of f.slice(8,10)){const keys=[...svg.matchAll(/data-visual-key="([^"]+)"/g)].map(m=>m[1]);assert.equal(keys.length,new Set(keys).size);assert.equal(keys.length,(svg.match(/data-visual-label=/g)||[]).length);}assert.match(f[10],/장기간 보관/);assert.match(f[11],/메모리 통로/);assert.match(f[11],/컨트롤러/);assert.match(f[11],/플래시 메모리/);assert.match(f[12],/실행 파일/);assert.doesNotMatch(f[12],/data-m01-hardware="RAM"|data-m01-chip="CPU"/);assert.match(f[13],/나중에 필요한 파일/);assert.match(f[13],/명령 실행/);assert.match(f[14],/맵 B 데이터/);assert.match(f[14],/맵 A 파일 · 마을/);assert.match(f[14],/맵 B 데이터 · 숲/);assert.match(f[15],/data-m01-map="B"/);assert.doesNotMatch(f[15],/픽셀|data-m01-pixel-zoom|data-m01-cell/);assert.match(f[15],/Graphics Processing Unit/);assert.match(f[15],/그래픽 처리 장치/);assert.match(f[16],/data-m01-gpu-pixels/);assert.match(f[16],/data-m01-map="B"/);assert.match(f[16],/data-m01-pixel-zoom="6x6"/);assert.equal((f[16].match(/data-m01-cell=/g)||[]).length,36);assert.match(f[16],/픽셀 1개/);assert.match(f[16],/data-m01-motion="runner"/);assert.match(f[15],/맵 B · 숲/);for(const svg of f.slice(14,17)){const keys=[...svg.matchAll(/data-visual-key="([^"]+)"/g)].map(m=>m[1]);assert.equal(keys.length,new Set(keys).size);assert.equal(keys.length,(svg.match(/data-visual-label=/g)||[]).length);}assert.match(f[15],/data-m01-gpu-intro/);assert.match(f[16],/픽셀의 색/);assert.match(f[17],/data-m01-gpu-parallel-demo/);assert.match(f[17],/동시에 처리/);assert.match(f[18],/data-m01-gpu-ai/);assert.match(f[18],/AI의 수치 연산/);assert.match(f[19],/data-m01-hardware-recap/);assert.match(f[19],/data-m01-map="B"/);assert.deepEqual([...f[19].matchAll(/data-m01-recap="([^"]+)"/g)].map(m=>m[1]),["SSD","RAM","CPU","GPU"]);for(const i of [2,8,9,14,15,16,17,18,19])assert.match(f[i],/data-visual-key/);});
test('M01 v0.15.67 third-page edits are archived and visibility follows split CPU phase',()=>{const old={notes:'old full',phaseNotes:Array.from({length:6},(_,i)=>'old '+i),phaseStudentVisible:[false,true,false,true,false,true],noteReferences:[{id:'p3old',phase:4,start:0,quote:'old 4',title:'ref',image:''}]};const disk={stepM01:{133:old}},h=editHarness(disk),r=h.readEdits('stepM01');assert.deepEqual(r.retiredLayout133,old);assert.deepEqual(r[2],{phaseNotes:Array(20).fill(null),phaseStudentVisible:[false,false,false,true,true,true,true,false,false,false,false,false,false,false,false,true,true,true,true,null]});assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(disk.stepM01[133],old);assert.deepEqual(h.buildNotesBackupData().courses.M01[133],old);assert.deepEqual(disk.stepM01[146],r[2]);delete r[2];assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});});

test('M01 archives pre-split scripts and references from 134/135 while mapping student visibility',()=>{const ref=(id,phase)=>({id,phase,start:0,quote:'old '+phase,title:'ref',image:''}),old={phaseNotes:['custom intro','custom CPU','custom RAM intro','old full RAM narration','custom SSD',null,null,'custom summary'],phaseStudentVisible:[false,true,false,true,false,true,false,true],noteReferences:[ref('cpu',1),ref('ram',3),ref('ssd',4)]},disk={stepM01:{135:old}},h=editHarness(disk),r=h.readEdits('stepM01');assert.deepEqual(r.retiredLayout135,old);assert.deepEqual(r[2].phaseNotes,Array(20).fill(null));assert.deepEqual(r[2].phaseStudentVisible,[false,true,true,false,true,true,true,false,false,false,false,false,false,false,false,true,true,true,true,null]);assert.equal(r[2].noteReferences,undefined);assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(disk.stepM01[135],old);assert.deepEqual(h.buildNotesBackupData().courses.M01[135],old);assert.deepEqual(disk.stepM01[146],r[2]);delete r[2];assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});const legacy={phaseNotes:[null,'custom CPU','old RAM','custom SSD',null,null,'custom summary'],phaseStudentVisible:[false,true,false,true,false,true,false],noteReferences:[ref('cpu',1),ref('ram',2),ref('ssd',3)]},b=editHarness({stepM01:{134:legacy}}).readEdits('stepM01');assert.deepEqual(b.retiredLayout134,legacy);assert.deepEqual(b[2].phaseNotes,Array(20).fill(null));assert.equal(b[2].noteReferences,undefined);});

test('M01 motherboard contains only editable board, CPU, RAM and signal paths without decorative peripheral blocks',()=>{const svg=new Function(lessonFn('m01RamCpuProximity')+'\nreturn m01RamCpuProximity();')();assert.doesNotMatch(svg,/<rect x="109"|<rect x="842"|<path d="M854/);for(const key of ['board','motherboard','cpu-socket','signal-paths','ram-slot-one','ram-slot-two'])assert.ok(svg.includes('data-visual-key="'+key+'"'),key);assert.match(svg,/viewBox="245 0 610 330"/);assert.match(svg,/data-m01-chip="CPU"/);assert.equal((svg.match(/data-m01-hardware="RAM"/g)||[]).length,2);assert.match(page,/function appendSvgVisualComponents\(/);assert.match(page,/-svgpart-/);});

test('M01 preserves the full 136 archive and remaps visual scopes and visibility after the SSD split',()=>{const hash=value=>{let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')},id=title=>'v1-'+hash('M01-foundation-v2:134:phase:'+title)+'-svgpart-12345678-0',keepRam=id('CPU와 RAM이 가까운 이유'),keepGpu=id('GPU는 어떤 일을 할까?'),retireSsd=id('SSD는 어떤 일을 할까?'),ref=(id,phase)=>({id,phase,start:0,quote:'old '+phase,title:'ref',image:''}),old={phaseNotes:Array.from({length:10},(_,i)=>'old '+i),phaseStudentVisible:[true,false,true,false,true,false,false,true,false,true],noteReferences:[ref('ram',4),ref('ssd',6),ref('gpu',7)],hiddenVisuals:[keepRam,retireSsd,keepGpu]},disk={stepM01:{136:old}},h=editHarness(disk),r=h.readEdits('stepM01');assert.deepEqual(r.retiredLayout136,old);assert.deepEqual(r[2].phaseNotes,Array(20).fill(null));assert.deepEqual(r[2].phaseStudentVisible,[...old.phaseStudentVisible.slice(0,2),old.phaseStudentVisible[1],...old.phaseStudentVisible.slice(2,6),...Array(8).fill(false),...Array(4).fill(true),null]);assert.equal(r[2].noteReferences,undefined);assert.deepEqual(r[2].hiddenVisuals,[keepRam]);assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(disk.stepM01[136],old);assert.deepEqual(h.buildNotesBackupData().courses.M01[136],old);assert.deepEqual(disk.stepM01[146],r[2]);delete r[2];assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});});

test('M01 preserves the full 137 archive and remaps visibility through the GPU split',()=>{const hash=value=>{let h=2166136261;for(let i=0;i<value.length;i++)h=Math.imul(h^value.charCodeAt(i),16777619);return(h>>>0).toString(16).padStart(8,'0')},id=title=>'v1-'+hash('M01-foundation-v2:134:phase:'+title)+'-svgpart-12345678-0',keepRam=id('CPU와 RAM이 가까운 이유'),keepStorage=id('보조 기억 장치'),oldGpu=id('GPU는 어떤 일을 할까?'),ref=(id,phase)=>({id,phase,start:0,quote:'old '+phase,title:'ref',image:''}),old={phaseNotes:Array.from({length:20},(_,i)=>'old '+i),phaseStudentVisible:Array.from({length:20},(_,i)=>i%2===0),noteReferences:[ref('ram',4),ref('ssd',6),ref('gpu',17)],hiddenVisuals:[keepRam,keepStorage,oldGpu]},disk={stepM01:{137:old}},h=editHarness(disk),r=h.readEdits('stepM01');assert.deepEqual(r.retiredLayout137,old);assert.deepEqual(r[2].phaseNotes,Array(20).fill(null));assert.deepEqual(r[2].phaseStudentVisible,[...old.phaseStudentVisible.slice(0,2),old.phaseStudentVisible[1],...old.phaseStudentVisible.slice(2,7),old.phaseStudentVisible[7],old.phaseStudentVisible[7],...old.phaseStudentVisible.slice(7,12),...Array(4).fill(false),null]);assert.equal(r[2].noteReferences,undefined);assert.deepEqual(r[2].hiddenVisuals,[keepRam]);assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(disk.stepM01[137],old);assert.deepEqual(h.buildNotesBackupData().courses.M01[137],old);assert.deepEqual(disk.stepM01[146],r[2]);delete r[2];assert.ok(h.persistEdits('stepM01',r));assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});});

test('M01 0.15.82 keeps 20 stages in sync and moves from parallel pixel calculations directly to AI', async () => {
  const steps = JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1])['M01-03'];
  const plan = (await readFile(new URL('../../M01-LECTURE-PLAN.md',import.meta.url),'utf8')).replace(/\r\n/g,'\n').split('#### 03 ·')[1].split('#### 04 ·')[0];
  const roadmap = await readFile(new URL('../../COURSE-ROADMAP.md',import.meta.url),'utf8');
  for (const [i, [title, narration, , minutes, kind, purpose]] of steps.entries()) {
    const id = '3-' + (i+1);
    assert.ok(plan.includes('**'+id+'. '+title+'**\n\n'+narration+'\n\n시연: '),id);
    assert.ok(plan.includes('| '+(i+1)+'. '+title+' | '+kind+' | '+minutes+' | '+purpose+' |'),id);
    assert.ok(roadmap.includes('| '+id+' | '+title+' | '+kind+' | '+minutes+'분 |'),id);
    assert.doesNotMatch(narration,/^(자, )?(방금 배웠|앞에서 배웠|앞에서 설명했)/);
  }
  const line = n => steps[n-1][1];
  assert.match(line(7),/^그런데 이렇게 메인보드에/);
  assert.match(line(7),/그래서 RAM을 휘발성 메모리라고도 부릅니다\.$/);
  assert.match(line(8),/^자 이처럼 CPU는 프로그램에 작성된 명령을 실행하고/);
  assert.match(line(8),/SSD나 하드디스크와 같은 보조 기억 장치입니다\.$/);
  assert.doesNotMatch(line(7)+line(8),/[?？]|카카오톡/);
  assert.match(line(9),/^예를 들어 우리가 컴퓨터에 게임을 설치하게 되면/);
  assert.match(line(9),/실행 중인 프로그램이 바로 프로세스입니다\.$/);
  assert.match(line(10),/^이때 이미 SSD에 저장되어 있는 정보/);
  assert.match(line(10),/현재 위치[\s\S]*다음 위치[\s\S]*다시 기록[\s\S]*수없이 반복됩니다\.$/);
  assert.match(line(11),/^그렇기 때문에 프로그램을 실행하는 동안/);
  assert.match(line(11),/저장하고 읽어 오는 방식에 차이가 있기 때문입니다\.$/);
  assert.doesNotMatch(line(9)+line(10)+line(11),/[?？]/);
  assert.match(line(12),/메모리 통로[\s\S]*플래시 메모리[\s\S]*컨트롤러/);
  assert.match(line(12),/그래서 프로그램을 실행할 때는 CPU가 필요한 정보/);
  assert.match(line(13),/게임 설치라고 합니다/);
  assert.match(line(14),/첫 번째 맵에 해당하는 마을의 정보/);
  assert.match(line(15),/맵 A가 앞에서 말씀드린 마을이고, 맵 B가 숲/);
  assert.match(line(15),/맵 A의 파일에서 필요한 정보들을 다시 RAM으로 불러와서 사용할 수 있는 거예요\.$/);
  assert.match(line(16),/^이렇게 마을이나 숲에 대한 정보를 RAM으로 불러오고 나면[\s\S]*Graphics Processing Unit의 약자로, 우리말로는 그래픽 처리 장치라고 합니다\.$/);
  assert.doesNotMatch(line(16),/픽셀|확대한/);
  assert.match(line(17),/^화면 오른쪽을 보시면 숲의 일부를 확대한 그림이 있습니다\.[\s\S]*이 점 하나하나를 픽셀이라고 합니다\.[\s\S]*캐릭터가 움직이면/);
  assert.match(line(18),/픽셀[\s\S]*병렬 처리/);
  assert.doesNotMatch(line(16)+line(17)+line(18),/[?？]/);
  assert.doesNotMatch(JSON.stringify(steps),/storage(?:Runtime|Save|Nonvolatile|Reload|Summary)|저장 파일|이어 하기|여기서 저장을 누르면/);
  assert.match(line(19),/AI에서도 GPU를 활용하는 거예요\.$/);
  assert.match(line(20),/보조 기억 장치[\s\S]*RAM[\s\S]*CPU[\s\S]*GPU[\s\S]*숲/);
  assert.doesNotMatch(JSON.stringify(steps),/작업 관리자|그림판|실제로 얼마나 일을|체력 막대도 화면에/);
});

test('M01 page 3 uses revised defaults, archives 138, keeps surviving visibility flags and visual edits, and respects later edits', () => {
  const blank=Array(20).fill(null);
  const legacy={
    notes:'prior page',phaseNotes:Array.from({length:25},(_,i)=>'prior '+i),
    phaseStudentVisible:Array.from({length:25},(_,i)=>[true,null,false][i%3]),
    noteReferences:[{id:'last',phase:24,start:0,quote:'prior 24',title:'original',image:''}],
    hiddenVisuals:['v1-12345678-svgpart-12345678-0'],
    visualTextOverrides:[{id:'t1-abcdef01-12345678-1',text:'my diagram'}]
  };
  const disk={stepM01:{137:{phaseNotes:['oldest'],phaseStudentVisible:[false]},138:legacy}};
  const h=editHarness(disk), data=h.readEdits('stepM01');
  assert.deepEqual(data.retiredLayout138,legacy);
  assert.deepEqual(data[2],{phaseNotes:blank,phaseStudentVisible:[...legacy.phaseStudentVisible.slice(0,2),legacy.phaseStudentVisible[1],...legacy.phaseStudentVisible.slice(2,7),legacy.phaseStudentVisible[7],legacy.phaseStudentVisible[7],...legacy.phaseStudentVisible.slice(7,12),legacy.phaseStudentVisible[17],...legacy.phaseStudentVisible.slice(17,19),legacy.phaseStudentVisible[20],null],hiddenVisuals:legacy.hiddenVisuals,visualTextOverrides:legacy.visualTextOverrides});
  assert.ok(h.persistEdits('stepM01',data));
  assert.deepEqual(disk.stepM01[138],legacy);
  assert.deepEqual(disk.stepM01[146],data[2]);
  data[2].phaseNotes[7]='new custom 3-8';
  assert.ok(h.persistEdits('stepM01',data));
  const backup=h.buildNotesBackupData().courses.M01;
  assert.deepEqual(backup[138],legacy);
  assert.equal(backup[146].phaseNotes[7],'new custom 3-8');
  assert.deepEqual(editHarness({stepM01:backup}).readEdits('stepM01')[2],data[2]);
  delete data[2];
  assert.ok(h.persistEdits('stepM01',data));
  assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:blank});
  assert.deepEqual(h.buildNotesBackupData().courses.M01[138],legacy);
});

test('M01 0.15.75 migrates the CPU example split while preserving all unaffected edits, references and visual IDs',()=>{
  const flag=Array.from({length:25},(_,i)=>i%2===0);
  const prior=Array.from({length:25},(_,i)=>'saved '+i);
  const refs=[0,1,2,5,6,7,8,11,24].map(phase=>({id:'p'+phase,phase,start:0,quote:prior[phase],title:'ref',image:''}));
  const previous={phaseNotes:prior,phaseStudentVisible:flag,noteReferences:refs,hiddenVisuals:['v1-12345678-svgpart-12345678-0'],visualTextOverrides:[{id:'t1-abcdef01-12345678-1',text:'diagram'}]};
  const disk={stepM01:{138:{phaseNotes:['older']},139:previous}};
  const h=editHarness(disk),r=h.readEdits('stepM01');
  assert.deepEqual(r.retiredLayout139,previous);
  assert.deepEqual(r[2].phaseNotes,[prior[0],null,null,...prior.slice(2,5),null,null,null,null,null,...prior.slice(8,11),null,null,null,null,prior[20],null]);
  assert.deepEqual(r[2].noteReferences,refs.filter(x=>![1,5,6,7,11,24].includes(x.phase)).map(x=>({...x,phase:x.phase===0?0:x.phase>=20?x.phase-2:x.phase+(x.phase>7?3:1)})));
  assert.deepEqual(r[2].phaseStudentVisible,[flag[0],flag[1],flag[1],...flag.slice(2,7),flag[7],flag[7],...flag.slice(7,12),flag[17],...flag.slice(17,19),flag[20],null]);
  assert.deepEqual(r[2].hiddenVisuals,previous.hiddenVisuals);
  assert.deepEqual(r[2].visualTextOverrides,previous.visualTextOverrides);
  assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(disk.stepM01[139],previous);
  assert.deepEqual(disk.stepM01[146],r[2]);
  r[2].phaseNotes[2]='summary edited';
  assert.ok(h.persistEdits('stepM01',r));
  const backup=h.buildNotesBackupData().courses.M01;
  assert.deepEqual(backup[139],previous);
  assert.equal(backup[146].phaseNotes[2],'summary edited');
  assert.deepEqual(editHarness({stepM01:backup}).readEdits('stepM01')[2],r[2]);
  delete r[2];assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});
  assert.deepEqual(h.buildNotesBackupData().courses.M01[139],previous);
});

test('M01 migrates 140 through both the RAM rewrite and the later program split',()=>{
  const prior=Array.from({length:26},(_,i)=>'old '+i);
  const flag=prior.map((_,i)=>i%2===0);
  const refs=[0,5,6,7,8,25].map(phase=>({id:'p'+phase,phase,start:0,quote:prior[phase],title:'ref',image:''}));
  const scopes=['35ab5fba','a48a5a79','038b8756'];
  const hidden=scopes.map(scope=>'v1-'+scope+'-svgpart-11111111-0');
  const labels=scopes.map(scope=>({id:'t1-'+scope+'-12345678-0',text:'diagram'}));
  const previous={phaseNotes:prior,phaseStudentVisible:flag,noteReferences:refs,hiddenVisuals:hidden,visualTextOverrides:labels};
  const disk={stepM01:{139:{phaseNotes:['older']},140:previous}};
  const h=editHarness(disk),r=h.readEdits('stepM01');
  assert.deepEqual(r.retiredLayout140,previous);
  assert.deepEqual(r[2].phaseNotes,[...prior.slice(0,6),null,null,null,null,null,...prior.slice(9,12),null,null,null,null,prior[21],null]);
  assert.deepEqual(r[2].phaseStudentVisible,[...flag.slice(0,8),flag[8],flag[8],...flag.slice(8,13),flag[18],...flag.slice(18,20),flag[21],null]);
  assert.deepEqual(r[2].noteReferences,refs.filter(x=>![6,7,8,25].includes(x.phase)).map(x=>({...x,phase:x.phase>=21?x.phase-3:x.phase})));
  assert.deepEqual(r[2].hiddenVisuals,[hidden[0],hidden[2]]);
  assert.deepEqual(r[2].visualTextOverrides,[labels[0],labels[2]]);
  assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(disk.stepM01[140],previous);
  assert.deepEqual(disk.stepM01[146],r[2]);
  r[2].phaseNotes[7]='current edit';
  assert.ok(h.persistEdits('stepM01',r));
  const backup=h.buildNotesBackupData().courses.M01;
  assert.deepEqual(backup[140],previous);
  assert.equal(backup[146].phaseNotes[7],'current edit');
  assert.deepEqual(editHarness({stepM01:backup}).readEdits('stepM01')[2],r[2]);
  delete r[2];assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});
  assert.deepEqual(h.buildNotesBackupData().courses.M01[140],previous);
});

test('M01 preserves 3-7 and 3-8 edits from 141 through the program split and the shortened GPU transition',()=>{
  const prior=Array.from({length:26},(_,i)=>'edited '+i);
  const flags=prior.map((_,i)=>i%2===1);
  const refs=[0,6,7,8,9,25].map(phase=>({id:'r'+phase,phase,start:0,quote:prior[phase],title:'ref',image:''}));
  const hiddenVisuals=['v1-a48a5a79-svgpart-11111111-0','v1-038b8756-svgpart-11111111-0'];
  const visualTextOverrides=[{id:'t1-038b8756-12345678-0',text:'custom role label'}];
  const previous={phaseNotes:prior,phaseStudentVisible:flags,noteReferences:refs,hiddenVisuals,visualTextOverrides};
  const disk={stepM01:{140:{phaseNotes:['older']},141:previous}};
  const h=editHarness(disk),r=h.readEdits('stepM01');
  assert.deepEqual(r.retiredLayout141,previous);
  assert.deepEqual(r[2].phaseNotes,[...prior.slice(0,8),null,null,null,...prior.slice(9,12),null,null,null,null,prior[21],null]);
  assert.deepEqual(r[2].phaseStudentVisible,[...flags.slice(0,8),false,false,false,...flags.slice(9,13),flags[18],...flags.slice(18,20),flags[21],null]);
  assert.deepEqual(r[2].noteReferences,refs.filter(x=>x.phase!==8&&x.phase!==25).map(x=>({...x,phase:x.phase<8?x.phase:x.phase>=21?x.phase-3:x.phase+2})));
  assert.deepEqual(r[2].hiddenVisuals,hiddenVisuals);
  assert.deepEqual(r[2].visualTextOverrides,visualTextOverrides);
  assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(disk.stepM01[141],previous);
  assert.deepEqual(disk.stepM01[146],r[2]);
  r[2].phaseNotes.splice(8,3,'new 3-9','new 3-10','new 3-11');
  assert.ok(h.persistEdits('stepM01',r));
  const backup=h.buildNotesBackupData().courses.M01;
  assert.deepEqual(backup[141],previous);
  assert.deepEqual(backup[146].phaseNotes.slice(8,11),['new 3-9','new 3-10','new 3-11']);
  assert.deepEqual(editHarness({stepM01:backup}).readEdits('stepM01')[2],r[2]);
  delete r[2];assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});
  assert.deepEqual(h.buildNotesBackupData().courses.M01[141],previous);
});

test('M01 0.15.78 archives 142, bypasses the five removed phases, and retains current teacher data across reset and backup',()=>{
  const prior=Array.from({length:28},(_,i)=>'edited '+i);
  const flags=prior.map((_,i)=>i%3===0);
  const refs=[0,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27].map(phase=>({id:'r'+phase,phase,start:0,quote:prior[phase],title:'ref',image:''}));
  const scopes=['038b8756','7e938158','6668d067','32d4a11c','cc7cea06','e2ea7185','a00e5e4b','654ad386','a48a5a79'];
  const hiddenVisuals=scopes.map(scope=>'v1-'+scope+'-svgpart-11111111-0');
  const visualTextOverrides=scopes.map(scope=>({id:'t1-'+scope+'-12345678-0',text:'label'}));
  const previous={phaseNotes:prior,phaseStudentVisible:flags,noteReferences:refs,hiddenVisuals,visualTextOverrides};
  const disk={stepM01:{141:{phaseNotes:['older']},142:previous}};
  const h=editHarness(disk),r=h.readEdits('stepM01');
  assert.deepEqual(r.retiredLayout142,previous);
  assert.deepEqual(r[2].phaseNotes,[...prior.slice(0,14),null,null,null,null,prior[23],null]);
  assert.deepEqual(r[2].phaseStudentVisible,[...flags.slice(0,15),flags[20],...flags.slice(20,22),flags[23],null]);
  assert.deepEqual(r[2].noteReferences,refs.filter(x=>x.phase<14||x.phase===23).map(x=>({...x,phase:x.phase>=23?x.phase-5:x.phase})));
  assert.deepEqual(r[2].hiddenVisuals,[hiddenVisuals[0],hiddenVisuals.at(-1)]);
  assert.deepEqual(r[2].visualTextOverrides,[visualTextOverrides[0],visualTextOverrides.at(-1)]);
  r[2].phaseNotes[15]='my new GPU script';
  assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(disk.stepM01[142],previous);
  assert.deepEqual(disk.stepM01[146],r[2]);
  const backup=h.buildNotesBackupData().courses.M01;
  assert.deepEqual(backup[142],previous);
  assert.equal(backup[146].phaseNotes[15],'my new GPU script');
  assert.deepEqual(editHarness({stepM01:backup}).readEdits('stepM01')[2],r[2]);
  delete r[2];assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});
  assert.deepEqual(h.buildNotesBackupData().courses.M01[142],previous);
});

test('M01 retains a matching edited map script, and archives retired summary notes and anchors',()=>{
  const phases=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1])['M01-03'];
  const prior=Array(28).fill(null),aside=' 여기서 저장을 누르면 다음에 이어서 할 때 필요한 값들이 다시 SSD에 기록되죠.';
  prior[14]=phases[14][1].replaceAll('\n\n','  ');
  prior[26]='첫 문장.'+aside+' 다음 문장.';
  const ref=(id,phase,quote)=>({id,phase,start:prior[phase].indexOf(quote),quote,title:'ref',image:''});
  const row={phaseNotes:prior,noteReferences:[ref('map',14,'맵 B'),ref('retired',26,'저장을 누르면'),ref('still',26,'다음 문장')]};
  const r=editHarness({stepM01:{142:row}}).readEdits('stepM01');
  assert.equal(r[2].phaseNotes[14],prior[14]);
  assert.equal(r[2].phaseNotes[19],null);
  assert.deepEqual(r[2].noteReferences,[row.noteReferences[0]]);
  assert.deepEqual(r.retiredLayout142,row);
});

test('M01 0.15.79 splits 3-16, reanchors quotes in both halves and preserves custom edits on either side',()=>{
  const phases=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1])['M01-03'];
  const [a,b]=phases.slice(15,17).map(p=>p[1]);
  const prior=Array.from({length:23},(_,i)=>'teacher '+i);
  prior[15]=a+'\n\n'+b;
  const flags=prior.map((_,i)=>i%2===0);
  const ref=(id,phase,quote)=>({id,phase,start:prior[phase].indexOf(quote),quote,title:'ref',image:''});
  const refs=[ref('map',14,prior[14]),ref('gpu',15,'Graphics Processing Unit'),ref('pixel',15,'이 점 하나하나를 픽셀이라고 합니다.'),ref('parallel',16,prior[16]),ref('recap',21,prior[21]),ref('last',22,prior[22])];
  const scopes=['7e938158','654ad386','a48a5a79'];
  const hiddenVisuals=scopes.map(scope=>'v1-'+scope+'-svgpart-11111111-0');
  const visualTextOverrides=scopes.map(scope=>({id:'t1-'+scope+'-12345678-0',text:'label'}));
  const previous={phaseNotes:prior,phaseStudentVisible:flags,noteReferences:refs,hiddenVisuals,visualTextOverrides};
  const disk={stepM01:{142:{phaseNotes:['older']},143:previous}};
  const h=editHarness(disk),r=h.readEdits('stepM01');
  assert.deepEqual(r.retiredLayout143,previous);
  assert.deepEqual(r[2].phaseNotes,[...prior.slice(0,15),null,null,prior[16],prior[18],null]);
  assert.deepEqual(r[2].phaseStudentVisible,[...flags.slice(0,16),false,flags[16],flags[18],null]);
  assert.deepEqual(r[2].noteReferences,[refs[0],refs[1],{...refs[2],phase:16,start:b.indexOf(refs[2].quote)},{...refs[3],phase:17}]);
  assert.deepEqual(r[2].hiddenVisuals,[hiddenVisuals[0],hiddenVisuals[2]]);
  assert.deepEqual(r[2].visualTextOverrides,[visualTextOverrides[0],visualTextOverrides[2]]);
  r[2].phaseNotes[15]='GPU edit';r[2].phaseNotes[16]='pixel edit';
  assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(disk.stepM01[143],previous);
  assert.deepEqual(disk.stepM01[146],r[2]);
  const backup=h.buildNotesBackupData().courses.M01;
  assert.deepEqual(backup[143],previous);
  assert.deepEqual(backup[146].phaseNotes.slice(15,17),['GPU edit','pixel edit']);
  assert.deepEqual(editHarness({stepM01:backup}).readEdits('stepM01')[2],r[2]);
  delete r[2];assert.ok(h.persistEdits('stepM01',r));
  assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});
  assert.deepEqual(h.buildNotesBackupData().courses.M01[143],previous);
});

test('An edited 143 GPU script stays in the archive without replacing the new GPU or pixel scripts',()=>{
  const phaseNotes=Array(23).fill(null),phaseStudentVisible=Array(23).fill(null);
  phaseNotes[15]='private merged GPU script';phaseStudentVisible[15]=true;
  const row={phaseNotes,phaseStudentVisible,noteReferences:[{id:'archived',phase:15,start:0,quote:'private merged GPU script',title:'ref',image:''}]};
  const h=editHarness({stepM01:{143:row}}),r=h.readEdits('stepM01');
  assert.deepEqual(r.retiredLayout143,row);
  assert.deepEqual(r[2].phaseNotes.slice(15,17),[null,null]);
  assert.deepEqual(r[2].phaseStudentVisible.slice(15,17),[true,true]);
  assert.equal(r[2].noteReferences,undefined);
  assert.deepEqual(h.buildNotesBackupData().courses.M01[143],row);
});

function editorHierarchy(){
 const model=page.slice(page.indexOf(' function visualTree(items)'),page.indexOf(' function applyVisualComponents(host'));
 return new Function(model+'\nreturn {visualTree,visualTreeStates,setVisualBranch};')();
}

test('Visual editor nests HTML, SVG and shape controls, preserves sibling masks and only saves explicit group IDs',()=>{
 const {visualTree,visualTreeStates,setVisualBranch}=editorHierarchy();
 const items=[];
 const node=(id,parent,html=false)=>{
  const el={dataset:{visualComponent:id},namespaceURI:html?'http://www.w3.org/1999/xhtml':'http://www.w3.org/2000/svg',parentElement:{closest:()=>parent}};
  items.push({id,el});return el;
 };
 const card=node('card',null,true),frame=node('frame',card),group=node('group',frame),sub=node('sub',group);
 node('a',sub);node('b',sub);node('c',group);node('d',frame);node('sibling',null,true);
 const tree=visualTree(items),m=tree.byId,states=value=>visualTreeStates(tree.roots,value);
 assert.deepEqual(tree.roots.map(n=>n.id),['card','sibling']);
 assert.deepEqual(m.get('group').children.map(n=>n.id),['sub','c']);
 const saved=new Set(['another-phase','b']);
 const off=setVisualBranch(saved,m.get('group'),false);
 assert.deepEqual([...off],['another-phase','group']);
 assert.deepEqual([...saved],['another-phase','b']);
 for(const id of ['group','sub','a','b','c'])assert.equal(states(off).get(id),'off',id);
 assert.equal(states(off).get('frame'),'mixed');assert.equal(states(off).get('d'),'on');
 const partial=setVisualBranch(off,m.get('a'),true);
 assert.deepEqual([...partial].sort(),['another-phase','b','c']);
 assert.equal(states(partial).get('group'),'mixed');assert.equal(states(partial).get('a'),'on');
 const all=setVisualBranch(partial,m.get('card'),false);
 assert.deepEqual([...all],['another-phase','card']);
 for(const id of ['card','frame','group','sub','a','b','c','d'])assert.equal(states(all).get(id),'off',id);
 assert.equal(states(all).get('sibling'),'on');
 const restored=setVisualBranch(all,m.get('card'),true);
 assert.deepEqual([...restored],['another-phase']);
 assert.ok([...states(restored).values()].every(x=>x==='on'));
});

test('Large SVG branches use one saved mask for every hidden descendant',()=>{
 const {visualTree,visualTreeStates,setVisualBranch}=editorHierarchy();
 const ids=Array.from({length:700},(_,i)=>'shape'+i);
 const group={dataset:{visualComponent:'group'},namespaceURI:'http://www.w3.org/2000/svg'};
 const tree=visualTree([{id:'group',el:group},...ids.map(id=>({id,el:{parentElement:{closest:()=>group}}}))]);
 const hidden=setVisualBranch(new Set(ids.slice(0,400)),tree.byId.get('group'),false);
 assert.deepEqual([...hidden],['group']);
 assert.equal([...visualTreeStates(tree.roots,hidden).values()].filter(x=>x==='off').length,701);
 assert.equal(setVisualBranch(hidden,tree.byId.get('group'),true).size,0);
});

test('Visual recentering preserves viewBox size, includes transformed bounds and stays stable on repeated fits',()=>{
 const fn=page.slice(page.indexOf('function centerEditedDrawings('),page.indexOf('function fitContent('));
 const center=new Function(fn+';return centerEditedDrawings')(),vb={x:0,y:0,width:1100,height:330};
 let updates=0,box={x:8,y:14,width:340,height:302};
 const svg={viewBox:{baseVal:vb},clientWidth:620,clientHeight:186,closest:()=>null,getBBox:()=>box,setAttribute(key,value){assert.equal(key,'viewBox');updates++;[vb.x,vb.y,vb.width,vb.height]=value.split(' ').map(Number)}};
 const wrap={querySelectorAll:()=>[svg]};
 center(wrap);center(wrap);assert.equal(updates,1);
 assert.deepEqual(vb,{x:-372,y:0,width:1100,height:330});
 box={x:-26,y:40,width:0,height:100};center(wrap);assert.equal(vb.x,-576);assert.equal(vb.y,-75);
 box={x:0,y:0,width:0,height:0};center(wrap);assert.equal(updates,2);
});

test('Arrows between two visual groups follow the endpoints, without changing explicit settings',()=>{
 const {visualTree,visualTreeStates}=editorHierarchy();
 const root={dataset:{visualComponent:'svg'},namespaceURI:'http://www.w3.org/2000/svg'};
 const tree=visualTree([{id:'svg',el:root},...['a','ab','b','bc','c'].map(id=>({id,el:{dataset:{visualBetween:id.length===2?'true':undefined},parentElement:{closest:()=>root}}}))]);
 const hidden=new Set(['a','bc']),detached=new Set();
 const states=visualTreeStates(tree.roots,hidden,detached);
 assert.deepEqual([...detached],['ab']);assert.equal(states.get('ab'),'off');assert.equal(states.get('bc'),'off');
 assert.deepEqual([...hidden],['a','bc']);
 hidden.delete('a');
 const restored=visualTreeStates(tree.roots,hidden);
 assert.equal(restored.get('ab'),'on');assert.equal(restored.get('bc'),'off');
 assert.equal(visualTreeStates(tree.roots,new Set(['a','b','c'])).get('svg'),'off');
 assert.equal((page.match(/data-visual-between=/g)||[]).length,6);
});

test('M01 0.15.82 connects parallel processing to AI and ends with a device recap', async()=>{
 const steps=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1])['M01-03'];
 assert.equal(steps.length,20);
 assert.equal(steps.reduce((s,x)=>s+x[3],0),27);
 assert.deepEqual(steps.slice(17).map(v=>v[2].kind),['gpuParallel','gpuAi','hardwareRecap']);
 assert.deepEqual(lessonData().find(c=>c.step==='M01').slides[2].cards.map(c=>c[0]),steps.map(p=>p[0]));
 for(const text of [page,await readFile(new URL('../../M01-LECTURE-PLAN.md',import.meta.url),'utf8'),await readFile(new URL('../../COURSE-ROADMAP.md',import.meta.url),'utf8')]){
   assert.doesNotMatch(text,/CPU와 GPU의 역할 분담|그럼 플레이어가 몬스터를 한 번 공격했을 때|gpuGameRendering|m01GpuGameRendering|hardwareTaskManager|hardwareUsage|hardwareGameSummary|hardwareDataLogic|작업 관리자|그림판/);
 }
});

test('M01 scene 146 archives 144 and shifts only remaining phases with their references, visibility and visual settings',()=>{
 const phases=Array.from({length:24},(_,i)=>'custom '+i),flags=phases.map((_,i)=>[true,false,null][i%3]);
 const refs=[15,16,17,18,19,20,21,22,23].map(phase=>({id:'ref'+phase,phase,start:0,quote:phases[phase],title:'example',image:''}));
 const scopes=['654ad386','e2a7f33c','9319fd74'];
 const hiddenVisuals=scopes.map(scope=>'v1-'+scope+'-svgpart-11111111-0');
 const visualTextOverrides=scopes.map(scope=>({id:'t1-'+scope+'-12345678-0',text:'label'}));
 const old={phaseNotes:phases,phaseStudentVisible:flags,noteReferences:refs,hiddenVisuals,visualTextOverrides};
 const disk={stepM01:{143:{phaseNotes:['older']},144:old}};
 const h=editHarness(disk),rows=h.readEdits('stepM01'),active=rows[2];
 assert.deepEqual(rows.retiredLayout144,old);
 assert.deepEqual(active.phaseNotes,[...phases.slice(0,18),phases[19],null]);
 assert.deepEqual(active.phaseStudentVisible,[...flags.slice(0,18),flags[19],null]);
 assert.deepEqual(active.noteReferences,refs.filter(r=>r.phase!==18&&r.phase<=19).map(r=>({...r,phase:r.phase>18?r.phase-1:r.phase})));
 assert.deepEqual(active.hiddenVisuals,[hiddenVisuals[0],hiddenVisuals[2]]);
 assert.deepEqual(active.visualTextOverrides,[visualTextOverrides[0],visualTextOverrides[2]]);
 active.phaseNotes[0]='new edit';
 assert.ok(h.persistEdits('stepM01',rows));assert.deepEqual(disk.stepM01[144],old);
 const backup=h.buildNotesBackupData().courses.M01;
 assert.deepEqual(backup[144],old);assert.deepEqual(backup[146],active);
 assert.deepEqual(editHarness({stepM01:backup}).readEdits('stepM01')[2],active);
 delete rows[2];assert.ok(h.persistEdits('stepM01',rows));
 const reset={phaseNotes:Array(20).fill(null)};
 assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],reset);
 assert.deepEqual(h.buildNotesBackupData().courses.M01[146],reset);
 assert.deepEqual(h.buildNotesBackupData().courses.M01[144],old);
});

test('M01 146 archives 145, trims only the AI closing question, and starts a fresh device recap',()=>{
 const question="그럼 지금 우리가 사용하는 컴퓨터에서는 이 부품들이 실제로 얼마나 일을 하고 있는지 어디서 확인할 수 있을까요?";
 const phases=Array.from({length:23},(_,i)=>'내 대본 '+i);
 const keep='AI에서는 어떤 계산을 할까요?\n\n곱셈과 덧셈입니다.';
 phases[18]=keep+'\n\n'+question.replace('실제로 얼마나','실제로  얼마나');
 const ref=(id,phase,quote)=>({id,phase,start:phases[phase].indexOf(quote),quote,title:'ref',image:''});
 const refs=[ref('keep',18,'곱셈과 덧셈'),ref('cut',18,'실제로'),ref('task',19,'내 대본'),ref('logic',22,'내 대본')];
 const scopes=['9319fd74','f0b55ad8','53899965','6630283d','7c833566'];
 const hiddenVisuals=scopes.map(scope=>'v1-'+scope+'-svgpart-11111111-0');
 const visualTextOverrides=scopes.map(scope=>({id:'t1-'+scope+'-12345678-0',text:'private label'}));
 const flags=Array(23).fill(false);
 const previous={phaseNotes:phases,phaseStudentVisible:flags,noteReferences:refs,hiddenVisuals,visualTextOverrides};
 const disk={stepM01:{144:{phaseNotes:['older']},145:previous}};
 const h=editHarness(disk),rows=h.readEdits('stepM01');
 assert.deepEqual(rows.retiredLayout145,previous);
 assert.deepEqual(rows[2].phaseNotes,[...phases.slice(0,18),keep,null]);
 assert.deepEqual(rows[2].phaseStudentVisible,[...flags.slice(0,19),null]);
 assert.deepEqual(rows[2].noteReferences,[refs[0]]);
 assert.deepEqual(rows[2].hiddenVisuals,hiddenVisuals.slice(0,1));
 assert.deepEqual(rows[2].visualTextOverrides,visualTextOverrides.slice(0,1));
 rows[2].phaseNotes[19]='new device recap';
 assert.ok(h.persistEdits('stepM01',rows));
 const saved=h.buildNotesBackupData().courses.M01;
 assert.deepEqual(saved[145],previous);assert.deepEqual(saved[146],rows[2]);
 assert.deepEqual(editHarness({stepM01:saved}).readEdits('stepM01')[2],rows[2]);
 delete rows[2];assert.ok(h.persistEdits('stepM01',rows));
 assert.deepEqual(editHarness(disk).readEdits('stepM01')[2],{phaseNotes:Array(20).fill(null)});
 assert.deepEqual(h.buildNotesBackupData().courses.M01[145],previous);
 const ai=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1])['M01-03'][18][1];
 const refOnly={noteReferences:[{...refs[0],start:0,quote:'그런데 GPU가'},{...refs[1],start:ai.length+2,quote:question}]};
 const imported=editHarness({stepM01:{145:refOnly}}).readEdits('stepM01');
 assert.deepEqual(imported[2].noteReferences,[refOnly.noteReferences[0]]);
 assert.deepEqual(imported.retiredLayout145,refOnly);
});

test('M01 page 4 follows one sorter through program structure, data and logic with editable visuals',async()=>{
 const lesson=JSON.parse(page.match(/^const M01_LESSON = (\{.*\});$/m)[1]),p=lesson['M01-04'];
 const plan=(await readFile(new URL('../../M01-LECTURE-PLAN.md',import.meta.url),'utf8')).replace(/\r\n/g,'\n');
 const roadmap=await readFile(new URL('../../COURSE-ROADMAP.md',import.meta.url),'utf8');
 const section=plan.split('#### 04 · 데이터와 로직')[1].split('### PART 02')[0];
 const slide=lessonData().find(c=>c.step==='M01').slides[3];
 assert.deepEqual(slide.cards.map(v=>v[0]),p.map(v=>v[0]));
 assert.deepEqual(p.map(v=>v[2].kind),["programUses","programParts","fruitSystem","fruitSignals","fruitTypes","fruitBranch","fruitCycle","controlFlow","programDesign"]);
 assert.deepEqual(p.map(v=>v[3]),[1,1,1,1.5,1.5,1,1.5,1.5,1]);
 for(let i=0;i<4;i++){
   const key='M01-0'+(i+1),minutes=lesson[key].reduce((sum,v)=>sum+v[3],0);
   const title=lessonData().find(c=>c.step==='M01').slides[i].title;
   assert.ok(plan.includes('| '+(i+1)+' | '+title+' | '+minutes+' |'),key+' plan minutes');
 }
 p.forEach(([title,notes,,minutes,mode,purpose],i)=>{
   assert.ok(section.includes('**4-'+(i+1)+'. '+title+'**\n\n'+notes+'\n\n시연 안내'));
   assert.ok(section.includes('| '+(i+1)+'. '+title+' | '+mode+' | '+minutes+' | '+purpose+' |'));
   assert.ok(roadmap.includes('| 4-'+(i+1)+' | '+title+' | '+mode+' | '+minutes+'분 |'));
 });
 assert.match(lesson['M01-03'].at(-1)[1],/방향키[\s\S]*캐릭터의 다음 위치/);
 assert.deepEqual([p[0][0],p[2][0],p[5][0]],['프로그램은 무엇으로 구성되어 있는가','데이터란 무엇인가','로직이란 무엇인가']);
 assert.match(p[0][1],/^자, 이번엔 장치에 이어서 데이터와 로직[\s\S]*CPU[\s\S]*RAM[\s\S]*카카오톡/);
 assert.match(p[1][1],/데이터\(Data\)[\s\S]*로직\(Logic\)[\s\S]*프로그램은 데이터와 그 데이터를 처리하는 로직으로 구성/);
 assert.match(p[2][1],/사과와 귤[\s\S]*컨베이어 벨트[\s\S]*로봇 팔/);
 assert.match(p[3][1],/이미지[\s\S]*위치[\s\S]*몇 개씩/);
 assert.match(p[4][1],/정수[\s\S]*30\.5도[\s\S]*문자[\s\S]*참과 거짓[\s\S]*0과 1/);
 assert.match(p[5][1],/사과라면 왼쪽[\s\S]*귤이라면 오른쪽/);
 assert.match(p[6][1],/집고[\s\S]*내려놓[\s\S]*9개[\s\S]*10이라는 값[\s\S]*반복/);
 assert.match(p[7][1],/순차[\s\S]*분기[\s\S]*반복/);
 assert.match(p[8][1],/어떠한 데이터[\s\S]*규칙과 순서[\s\S]*Python[\s\S]*C\+\+[\s\S]*변수나 자료형[\s\S]*조건문, 반복문/);
 assert.doesNotMatch(JSON.stringify(p),/몬스터|캐릭터|숲길|Game\.cpp|forestData/);
 assert.match(lesson['M01-05'][0][1],/SSD[\s\S]*파일[\s\S]*폴더/);
 const fn=page.slice(page.indexOf('function m01SorterLesson('),page.indexOf('function m01Visual(page,p)'));
 const render=new Function(fn+'\nreturn m01VisualContent')(),drawings=p.map(v=>render(v[2]));
 const terms=["카카오톡","로직","왼쪽 · 사과 상자","인식 결과","30.5도","목적지 선택","9 + 1 = 10","Iteration","변수 · 자료형"];
 for(const [i,svg] of drawings.entries()){
   assert.ok(svg.includes('data-m01-sorter-lesson="'+p[i][2].kind+'"'));
   assert.ok(svg.includes(terms[i]),terms[i]);
   assert.doesNotMatch(svg,/NaN|undefined/);
   const keys=[...svg.matchAll(/data-visual-key="([^"]+)"/g)].map(m=>m[1]);
   assert.ok(keys.length>=5);assert.equal(keys.length,new Set(keys).size);
   assert.equal(keys.length,(svg.match(/data-visual-label=/g)||[]).length);
 }
 assert.match(drawings[2],/카메라[\s\S]*왼쪽 · 사과 상자[\s\S]*오른쪽 · 귤 상자/);
 assert.match(drawings[4],/X 150, Y 200[\s\S]*30\.5도[\s\S]*9개 · 귤 12개[\s\S]*0과 1/);
 assert.match(drawings[5],/왼쪽 상자[\s\S]*오른쪽 상자/);
 assert.match(drawings[6],/집기[\s\S]*상자로 이동[\s\S]*내려놓기[\s\S]*9 \+ 1 = 10[\s\S]*다음 과일/);
 assert.match(drawings[7],/Sequence[\s\S]*Selection[\s\S]*Iteration/);
 assert.match(drawings[8],/자료형[\s\S]*연산자[\s\S]*조건문[\s\S]*반복문/);
});

test('M01 page 4 archives both game layouts and migrates only the most recent visibility to the nine sorter phases',()=>{
 const old={phaseNotes:['old data','old logic',null,'practice','review'],phaseStudentVisible:[false,true,null,false,true],
   noteReferences:[{id:'lesson',phase:0,start:0,quote:'old data',title:'example',image:''}],
   hiddenVisuals:['v1-12345678-card-11111111-0'],visualTextOverrides:[{id:'t1-12345678-11223344-0',text:'old label'}]};
 const earlier={phaseNotes:['first game lesson'],phaseStudentVisible:[true,false,true,null,false]};
 const disk={stepM01:{103:earlier,147:old}},h=editHarness(disk),rows=h.readEdits('stepM01');
 assert.deepEqual(rows.retiredLayout103,earlier);assert.deepEqual(rows.retiredLayout147,old);
 assert.deepEqual(rows[3],{phaseStudentVisible:[false,false,false,false,false,true,null,false,true]});
 assert.deepEqual(editHarness({stepM01:{103:earlier}}).readEdits('stepM01')[3],{phaseStudentVisible:[true,true,true,true,true,false,true,null,false]});
 for(const prior of [{phaseNotes:old.phaseNotes},{phaseNotes:Array(5).fill(null)}]){
   const noFlags=editHarness({stepM01:{103:earlier,147:prior}});
   assert.equal(noFlags.readEdits('stepM01')[3],undefined);
   assert.deepEqual(noFlags.buildNotesBackupData().courses.M01[147],prior);
 }
 rows[3].phaseStudentVisible[1]=true;
 rows[3].phaseNotes=['updated intro',...Array(7).fill(null),'updated recap'];
 rows[3].noteReferences=[{...old.noteReferences[0],phase:8,quote:'updated recap'}];
 assert.ok(h.persistEdits('stepM01',rows));assert.deepEqual(disk.stepM01[103],earlier);assert.deepEqual(disk.stepM01[147],old);
 const b=h.buildNotesBackupData().courses.M01;
 assert.deepEqual(b[103],earlier);assert.deepEqual(b[147],old);assert.deepEqual(b[148],rows[3]);
 assert.deepEqual(editHarness({stepM01:b}).readEdits('stepM01')[3],rows[3]);
 const reset={phaseNotes:Array(9).fill(null)};
 for(const clear of [()=>{delete rows[3]},()=>{rows[3]={}}]){
   clear();assert.ok(h.persistEdits('stepM01',rows));assert.deepEqual(editHarness(disk).readEdits('stepM01')[3],reset);
   const saved=h.buildNotesBackupData().courses.M01;
   assert.deepEqual(saved[148],reset);assert.deepEqual(saved[147],old);assert.deepEqual(saved[103],earlier);
   assert.deepEqual(editHarness({stepM01:saved}).readEdits('stepM01')[3],reset);
 }
});
