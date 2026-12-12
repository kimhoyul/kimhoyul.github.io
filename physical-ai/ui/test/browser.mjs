import { chromium } from 'playwright';
import assert from 'node:assert/strict';
import { mkdir, mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createLectureServer } from '../../server/server.mjs';
import { createPortableStore, lanInterfaces } from '../../server/portable-support.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const output = resolve(process.env.LECTURE_SCREENSHOTS || join(root, '../../verification/liquid-glass-browser'));
await mkdir(output, { recursive: true });
const dataDir = await mkdtemp(join(tmpdir(), 'lecture-glass-browser-'));
const store = await createPortableStore(dataDir);
const password = 'isolated-browser-test-2026';
const app = createLectureServer({ portable: { store, staticRoot: root, controlKey: 'a'.repeat(64), interfaces: lanInterfaces, testLogin: true } });
await new Promise(resolve => app.server.listen(18873, '::', resolve));
const base = 'http://localhost:18873';
const lanHost = lanInterfaces()[0]?.address;
const browser = await chromium.launch({ executablePath: process.env.LECTURE_BROWSER || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: true });
const errors = [], external = [], failed = [];
const results = [];
const context = await browser.newContext({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });
context.on('page', page => {
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) failed.push([response.status(), response.url()]); });
});
await context.route('**/*', route => {
  const url = new URL(route.request().url());
  if (!['localhost', '127.0.0.1', lanHost].includes(url.hostname)) { external.push(url.href); return route.abort(); }
  return route.continue();
});
const teacher = await context.newPage();
async function shot(page, name, fullPage = false) { await page.screenshot({ path: join(output, name + '.png'), fullPage, animations: 'disabled' }); }
async function until(page, fn) { await page.waitForFunction(fn, null, { timeout: 15000 }); }
async function checkDark(page, selector, expectedBackground, expectedForeground) {
  const actual = await page.locator(selector).first().evaluate(el => {
    const style = getComputedStyle(el);
    return { background: style.backgroundColor, foreground: style.color, scheme: getComputedStyle(document.documentElement).colorScheme };
  });
  assert.equal(actual.scheme, 'dark', selector + ' color scheme');
  assert.equal(actual.background, expectedBackground, selector + ' background');
  if (expectedForeground) assert.equal(actual.foreground, expectedForeground, selector + ' foreground');
}
const darkBG = 'rgb(8, 9, 10)', darkSurface = 'rgb(13, 14, 16)', darkStage = 'rgb(18, 19, 21)', lightInk = 'rgb(244, 244, 245)';
async function login(page) {
  await page.goto(base);
  await page.locator('#liveTeacherId').fill('ui-test');
  await page.locator('#liveTeacherPassword').fill(password);
  await page.locator('#liveTeacherForm button[type=submit]').click();
  await page.locator('#start').waitFor({ state: 'visible' });
}
try {
  await teacher.goto(base);
  await teacher.locator('#liveTeacherId').waitFor();
  await checkDark(teacher, '.live-entry', darkBG, lightInk);
  await checkDark(teacher, '.live-entry form', darkSurface, lightInk);
  await shot(teacher, '01-login');
  assert.equal(store.credentials, null);
  assert.equal(await teacher.locator('#liveTestLogin').isVisible(), true);
  assert.equal(await teacher.locator('#liveTeacherId').inputValue(), '');
  assert.equal(await teacher.locator('#liveTeacherPassword').inputValue(), '');
  await teacher.locator('#liveTestLogin').click();
  await teacher.locator('#start').waitFor({ state: 'visible' });
  assert.equal(await teacher.locator('#testTeacherMode').innerText(), '테스트 모드');
  assert.equal(await teacher.locator('#notesSyncButton').count(), 1);
  await teacher.locator('#notesSyncButton').click();
  await teacher.locator('#notesSyncDialog[open]').waitFor();
  await teacher.waitForFunction(()=>document.querySelector('#notesSyncStatus')?.textContent.includes('꺼짐'));
  assert.equal(await teacher.locator('#notesSyncConnect').isEnabled(),true);
  assert.equal(await teacher.locator('#notesSyncToken').getAttribute('type'),'password');
  await teacher.locator('#notesSyncClose').click();
  assert.equal(store.credentials, null);
  await shot(teacher, '01-test-login');
  await teacher.getByRole('button', { name: '온라인 로그아웃', exact: true }).click();
  await teacher.locator('#liveTestLogin').waitFor({ state: 'visible' });
  await store.setup('ui-test', password);
  await login(teacher);
  assert.equal(await teacher.locator('#testTeacherMode').count(), 0);
  assert.equal(await teacher.locator('#notesSyncButton').count(), 1);
  results.push('Passwordless local test login before account creation, GitHub sync settings, logout, and normal login verified');
  await teacher.locator('#glassQuality select').waitFor();
  const nativeWebGL = await teacher.locator('#glassQuality option[value=full]').isEnabled();
  if (nativeWebGL) {
    await teacher.locator('#glassQuality select').selectOption('full');
    await until(teacher, () => document.querySelector('[data-glass-ready]'));
  }
  await checkDark(teacher, 'body', darkBG, lightInk);
  await checkDark(teacher, '.panel', darkSurface, lightInk);
  assert.equal(await teacher.locator('.welcome-hero, #glassSummary, #glassHelp').count(), 0);
  assert.equal(await teacher.locator('.course-section h2').innerText(), '강의 목록');
  await shot(teacher, '02-home', true);
  results.push(nativeWebGL ? 'Official WebGL2 glass rendered; login; full home' : 'WebGL2 unavailable on this host; full-rendering check skipped; lightweight home verified');
  for (const step of ['M01', '02', '03', '04', '05', '06', '07', '08', '01']) {
    await teacher.locator(`[data-course="${step}"]`).click();
    await until(teacher, () => !!document.querySelector('#homePreview .stage h1'));
  }
  const popupPromise = teacher.waitForEvent('popup');
  await teacher.locator('#start').click();
  const popup = await popupPromise;
  await popup.waitForLoadState('load');
  await popup.locator('#studentPreview .stage').waitFor();
  await teacher.locator('#conn').filter({ hasText: '연결' }).waitFor();
  await checkDark(teacher, '.sidebar', darkSurface, lightInk);
  await checkDark(teacher, '.right', darkSurface, lightInk);
  await shot(teacher, '03-teacher');
  await teacher.setViewportSize({ width: 1366, height: 768 });
  assert.ok(await teacher.evaluate(() => document.querySelector('.workspace').getBoundingClientRect().bottom <= innerHeight + 1));
  await shot(teacher, '03b-teacher-1366');
  await teacher.setViewportSize({ width: 1440, height: 1000 });
  await checkDark(popup, '.stage', darkStage, lightInk);
  await shot(popup, '04-student');
  results.push('All six courses selectable; direct student popup connected');
  // Walk every STEP 01 page and every demo phase through the real instructor UI.
  const step01Report = [];
  await teacher.evaluate(() => { selectCourse('01'); nav(0); });
  for (let pageIndex = 0; pageIndex < 11; pageIndex++) {
    await teacher.evaluate(n => nav(n), pageIndex);
    const reset = teacher.locator('#d-reset');
    if (await reset.count()) await reset.click();
    let phase = 0;
    for (;;) {
      const result = await teacher.evaluate(() => {
        const host = document.querySelector('#current');
        const stage = host.querySelector('.stage');
        if (!stage) return { diff: !!host.querySelector('.practice-diff-view'), svgCount: 0, opaque: [], whiteRects: [], maskWhite: 0, featureGrids: [] };
        if (stage.dataset.step !== '01') throw Error('Incorrect STEP 01 stage marker');
        if (stage.querySelector('.demo-top > span')) throw Error('Unexpected numeric stage counter');
        if ([...stage.querySelectorAll('.demo-top > strong')].some(el=>/시연/.test(el.textContent))) throw Error('Unexpected generic demo header');
        const svgs = [...stage.querySelectorAll('svg')].filter(svg => !svg.parentElement.closest('svg'));
        const white = value => { const m = value.match(/^rgb\((\d+),\s*(\d+),\s*(\d+)\)$/); return !!m && Math.min(+m[1],+m[2],+m[3]) > 205; };
        const whiteRects = [...stage.querySelectorAll('svg rect')].filter(el => !el.closest('[data-feature-grid="input"]') && white(getComputedStyle(el).fill)).map(el => ({fill: getComputedStyle(el).fill, width: el.getAttribute('width'), height: el.getAttribute('height')}));
        const featureGrids = [...stage.querySelectorAll('[data-feature-grid]')].map(el => ({kind: el.dataset.featureGrid, count: el.querySelectorAll('rect').length}));
        return { diff: false, svgCount: svgs.length, opaque: svgs.map(el => getComputedStyle(el).backgroundColor).filter(c => c !== 'rgba(0, 0, 0, 0)' && c !== 'transparent'), whiteRects, featureGrids, maskWhite: [...stage.querySelectorAll('[data-feature-grid]:not([data-feature-grid="input"]) rect')].filter(el => white(getComputedStyle(el).fill)).length };
      });
      assert.deepEqual(result.opaque, [], `STEP 01 page ${pageIndex+1} phase ${phase+1}: SVG backing plate`);
      assert.deepEqual(result.whiteRects, [], `STEP 01 page ${pageIndex+1} phase ${phase+1}: white diagram rectangles`);
      assert.equal(result.maskWhite, 0);
      for (const grid of result.featureGrids) assert.equal(grid.count, 256);
      step01Report.push({page: pageIndex+1, phase: phase+1, ...result});
      if (pageIndex === 6 && phase === 0) {
        const plugin = await teacher.locator('#current .stage').textContent();
        for (const label of ['Edit','Plugins','NNERuntimeORT']) assert.ok(plugin.includes(label), label);
        assert.ok((await teacher.locator('#notes').innerText()).includes('요걸 사용해 볼건데요.'));
        await shot(teacher, 'step01-07-01-plugin-search');
      }
      if (pageIndex === 6 && phase === 1) {
        assert.equal(await teacher.locator('#current .stage h1').innerText(), 'ORT와 AI 모델 형식');
        const comparison = await teacher.locator('#current .stage').textContent();
        for (const label of ['ORT','ONNX Runtime','.pt / .pth','SavedModel','.tflite','.onnx']) assert.ok(comparison.includes(label), label);
        assert.ok((await teacher.locator('#notes').innerText()).includes('자, 여기서 이 ORT는 ONNX Runtime을 의미해요.'));

        await popup.waitForFunction(() => document.querySelector('#studentPreview .stage h1')?.textContent === 'ORT와 AI 모델 형식');
        assert.ok((await teacher.locator('#notes').innerText()).includes('Open Neural Network Exchange'));
        await shot(teacher, 'step01-07-02-onnx');
        assert.equal(await popup.locator('.stage .demo-top > span').count(), 0);
        assert.equal(await popup.locator('.stage .demo-top > strong').filter({hasText:/시연/}).count(),0);
        await shot(popup, 'step01-07-02-onnx-student');
      }
      if (pageIndex === 6 && phase === 2) assert.equal(await teacher.locator('#current .stage h1').innerText(), 'NNERuntimeORT 활성화');
      if (phase === 0 || result.featureGrids.length || pageIndex === 0) await shot(teacher, 'step01-' + String(pageIndex+1).padStart(2,'0') + '-' + String(phase+1).padStart(2,'0'));
      const next = teacher.locator('#d-next');
      if (!await next.count() || !await next.isEnabled()) break;
      if (phase >= 60) throw Error('Unexpected STEP 01 phase loop');
      await next.click();
      phase++;
    }
  }
  assert.equal(new Set(step01Report.map(x => x.page)).size, 11);
  assert.equal(step01Report.filter(x => x.page === 7).length, 7);
  assert.ok(step01Report.every(x=>!x.diff));
  await teacher.evaluate(()=>{selectCourse('02');nav(2)});
  for(let i=0;i<8;i++)await teacher.locator('#d-next').click();
  assert.ok((await teacher.locator('#current').textContent()).includes('CPU Runtime Success'));
  assert.ok(!(await teacher.locator('#current').textContent()).includes('ModelData is not assigned'));
  await popup.waitForFunction(()=>document.querySelector('#studentPreview .stage h1')?.textContent==='최종 빌드 및 Runtime 검증');
  await shot(teacher,'step02-03-09-runtime-final');
  await teacher.evaluate(()=>{selectCourse('01');nav(6)});
  // Import a legacy six-phase backup and ensure the saved plugin note moves to 7-3, not ONNX.
  await teacher.evaluate(() => nav(6));
  await teacher.locator('#editNotesBtn').click();
  teacher.once('dialog', dialog => dialog.accept());
  const legacy = {format:'physicalai-lecture-notes',version:2,courses:{'01':{'15':{phaseNotes:['old-open','old-plugin',null,null,null,'old-build']},'16':{phaseNotes:Array.from({length:22},(_,i)=>'old-cpp-'+i)}},'02':{'5':{notes:'old actor note'}},'05':{'6':{notes:'old model note'}}}};
  await teacher.locator('#notesBackupFile').setInputFiles({name:'legacy-notes.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(legacy))});
  await until(teacher, () => JSON.parse(localStorage.getItem(storageFor('01')) || '{}')['15']?.phaseNotes?.length === 7);
  const migrated = await teacher.evaluate(() => JSON.parse(localStorage.getItem(storageFor('01')))['15'].phaseNotes);
  assert.deepEqual(migrated, ['old-open',null,'old-plugin',null,null,null,'old-build']);
  const migratedCpp=await teacher.evaluate(()=>({old:JSON.parse(localStorage.getItem(storageFor('01')))['16'],runtime:JSON.parse(localStorage.getItem(storageFor('02')))['10'],inference:JSON.parse(localStorage.getItem(storageFor('05')))['17'],oldActor:JSON.parse(localStorage.getItem(storageFor('02')))['5'],oldModel:JSON.parse(localStorage.getItem(storageFor('05')))['6']}));
  assert.equal(migratedCpp.old.phaseNotes.length,22);
  assert.deepEqual(migratedCpp.runtime.phaseNotes,['old-cpp-0',null,null,null,null,null,null,'old-cpp-6',null]);
  assert.equal(migratedCpp.inference.phaseNotes[7],'old-cpp-10');
  assert.equal(migratedCpp.oldActor.notes,'old actor note');
  assert.equal(migratedCpp.oldModel.notes,'old model note');
  results.push('Legacy six-phase setup and 22-phase practice notes migrated; retired scene notes preserved');

  // Import a reference backup on the exact Model/ModelInstance narration.
  await teacher.evaluate(()=>{selectCourse('05');nav(4)});
  for(let i=0;i<7;i++)await teacher.locator('#d-next').click();
  const attached=await teacher.evaluate(()=>defaultNoteReferences('05',4)[0]);
  attached.image='data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0mvifAQaYGJAAbg4AWBsBypcTCsAAAAAASUVORK5CYII=';
  await teacher.locator('#editNotesBtn').click();
  teacher.once('dialog',dialog=>dialog.accept());
  const linkedBackup={format:'physicalai-lecture-notes',version:2,courses:{'01':{'16':{phaseNotes:Array(23).fill(null),noteReferences:[{...attached,phase:11}]}}}};
  await teacher.locator('#notesBackupFile').setInputFiles({name:'linked-reference.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(linkedBackup))});
  await teacher.locator('#notes [data-note-reference="nne-model-instances"]').click();
  await teacher.locator('#noteReferenceDialog[open]').waitFor();
  await teacher.waitForFunction(()=>document.querySelector('#noteReferenceImage').naturalWidth===4);
  assert.equal(await teacher.locator('#noteReferenceText').textContent(),attached.quote);
  assert.equal(await popup.locator('#noteReferenceDialog[open]').count(),0);
  await teacher.keyboard.press('Escape');
  await teacher.locator('#noteReferenceDialog[open]').waitFor({state:'detached'});
  await teacher.locator('#editNotesBtn').click();
  // Selecting the same quote again replaces, rather than duplicates, its reference.
  await teacher.locator('#phaseEditSelect').selectOption('7');
  await teacher.locator('#notesDraft').evaluate((el,quote)=>{const at=el.value.indexOf(quote);el.setSelectionRange(at,at+quote.length)},attached.quote);
  const replaceChooserPromise=teacher.waitForEvent('filechooser');await teacher.locator('#noteRefAdd').click();const replaceChooser=await replaceChooserPromise;await replaceChooser.setFiles({name:'replacement.png',mimeType:'image/png',buffer:Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAQAAAAECAIAAAAmkwkpAAAAFElEQVR4nGM0mvifAQaYGJAAbg4AWBsBypcTCsAAAAAASUVORK5CYII=','base64')});
  await teacher.locator('#noteRefEditorList [data-ref-row="nne-model-instances"]').waitFor();
  await until(teacher,()=>document.querySelector('#toast')?.textContent?.includes('이미지를 연결했습니다')||document.body.textContent.includes('이미지를 연결했습니다.'));
  assert.equal(await teacher.locator('#noteRefEditorList [data-ref-row]').count(),1);
  teacher.once('dialog',dialog=>dialog.accept());
  await teacher.locator('#noteRefEditorList [data-ref-action="delete"]').click();
  assert.equal(await teacher.locator('#noteRefEditorList [data-ref-row]').count(),0);
  await teacher.locator('#saveNotes').click();
  assert.equal(await teacher.locator('#notes [data-note-reference="nne-model-instances"]').count(),0);
  // Restore the private attachment and keep the original scene notes.
  await teacher.locator('#editNotesBtn').click();
  teacher.once('dialog',dialog=>dialog.accept());
  await teacher.locator('#notesBackupFile').setInputFiles({name:'linked-reference.json',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(linkedBackup))});
  await teacher.locator('#notes [data-note-reference="nne-model-instances"]').waitFor();
  results.push('Legacy 8-12 image reference migrated to STEP 05 5-8; viewer, replacement, deletion and restore');

  await writeFile(join(output, 'step01-illustrations.json'), JSON.stringify(step01Report, null, 2));
  results.push('STEP 01: 11 pages, ' + step01Report.length + ' phases; no white SVG backing plates or non-data white rectangles; crisp 16×16 feature grids');
  await teacher.evaluate(() => { selectCourse('01'); nav(0); });
  if (await teacher.locator('#d-reset').count()) await teacher.locator('#d-reset').click();
  await popup.locator('#studentPreview .stage').waitFor();

  await teacher.locator('#editNotesBtn').click();
  await teacher.locator('#notesDraft').fill('Liquid Glass persistence test — 단계별 대본');
  await teacher.locator('#notesDraft').evaluate(el=>el.setSelectionRange(0,24));
  // An ordinary text paste is not intercepted, and image paste does not replace the selected narration.
  assert.equal(await teacher.locator('#notesDraft').evaluate(el=>{const data=new DataTransfer();data.setData('text/plain','normal paste');return el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))}),true);
  await teacher.locator('#noteRefPaste').click();
  await teacher.locator('#noteClipboardDialog[open]').waitFor();
  await teacher.keyboard.press('Escape');
  await teacher.locator('#noteClipboardDialog[open]').waitFor({state:'detached'});
  assert.equal(await teacher.locator('#notesModal').isVisible(),true);
  await teacher.locator('#noteRefPaste').click();
  await teacher.locator('#noteClipboardDialog[open]').waitFor();
  await teacher.locator('#noteClipboardZone').evaluate(el=>{const data=new DataTransfer();data.setData('text/plain','not an image');el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}))});
  assert.ok((await teacher.locator('#noteClipboardStatus').textContent()).includes('이미지가 없습니다'));
  await shot(teacher,'05a-clipboard-attachment');
  const pasteImage=async(selector,width=4,height=4)=>{
    assert.equal(await teacher.locator(selector).evaluate(async(el,{width,height})=>{
      const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
      const ctx=canvas.getContext('2d');ctx.fillStyle='#3291ff';ctx.fillRect(0,0,width,height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      const data=new DataTransfer();data.items.add(new File([blob],'clipboard.png',{type:'image/png'}));
      return el.dispatchEvent(new ClipboardEvent('paste',{bubbles:true,cancelable:true,clipboardData:data}));
    },{width,height}),false);
  };
  await pasteImage('#noteClipboardZone');
  await teacher.locator('#noteClipboardDialog[open]').waitFor({state:'detached'});
  await teacher.locator('#noteRefEditorList [data-ref-row]').waitFor();
  assert.equal(await teacher.locator('#notesDraft').inputValue(),'Liquid Glass persistence test — 단계별 대본');
  // Paste a different image directly into the same selection; this must replace rather than add.
  await teacher.locator('#notesDraft').evaluate(el=>{el.focus();el.setSelectionRange(0,24)});
  const initialImage=await teacher.evaluate(()=>notesContext.references[0].image);
  await pasteImage('#notesDraft',6,3);
  await teacher.waitForFunction(previous=>notesContext.references[0]?.image!==previous,initialImage);
  await teacher.locator('#noteRefEditorList [data-ref-action="view"]').click();
  await teacher.waitForFunction(()=>document.querySelector('#noteReferenceImage').naturalWidth===6);
  await teacher.locator('#closeNoteReference').click();
  assert.equal(await teacher.locator('#noteRefEditorList [data-ref-row]').count(),1);
  // Clipboard API denial must leave the paste area usable, including for image replacement.
  await teacher.locator('#noteRefEditorList [data-ref-action="clipboard"]').click();
  await teacher.locator('#noteClipboardDialog[open]').waitFor();
  await teacher.evaluate(()=>Object.defineProperty(navigator.clipboard,'read',{configurable:true,value:async()=>{throw new DOMException('denied','NotAllowedError')}}));
  await teacher.locator('#noteClipboardRead').click();
  await teacher.waitForFunction(()=>document.querySelector('#noteClipboardStatus').textContent.includes('Ctrl+V'));
  await pasteImage('#noteClipboardZone');
  await teacher.locator('#noteClipboardDialog[open]').waitFor({state:'detached'});
  await teacher.evaluate(()=>delete navigator.clipboard.read);
  assert.equal(await teacher.locator('#noteRefEditorList [data-ref-row]').count(),1);
  // Exercise the explicit read-button path with a browser ClipboardItem-shaped image source.
  await teacher.locator('#noteRefEditorList [data-ref-action="clipboard"]').click();
  await teacher.evaluate(()=>Object.defineProperty(navigator.clipboard,'read',{configurable:true,value:async()=>{const canvas=document.createElement('canvas');canvas.width=4;canvas.height=4;canvas.getContext('2d').fillRect(0,0,4,4);const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));return [{types:['image/png'],getType:async()=>blob}]}}));
  await teacher.locator('#noteClipboardRead').click();
  await teacher.locator('#noteClipboardDialog[open]').waitFor({state:'detached'});
  await teacher.evaluate(()=>delete navigator.clipboard.read);
  assert.equal(await teacher.locator('#notesDraft').inputValue(),'Liquid Glass persistence test — 단계별 대본');
  assert.equal(await teacher.locator('#noteRefEditorList [data-ref-row]').count(),1);
  results.push('Clipboard image paste in dialog and selected narration, replacement, read-button success/denial fallback, cancellation, unchanged plain-text paste');
  await teacher.locator('#noteRefEditorList [data-ref-row]').waitFor();
  assert.ok((await teacher.locator('#noteRefEditorList').textContent()).includes('이미지 연결됨'));
  await checkDark(teacher, '.notes-dialog', darkSurface, lightInk);
  await shot(teacher, '05-notes');
  await teacher.locator('#saveNotes').click();
  await until(teacher, () => document.querySelector('#notes').textContent.includes('Liquid Glass persistence test'));
  await teacher.locator('#notes [data-note-reference]').click();
  await teacher.locator('#noteReferenceDialog[open]').waitFor();
  assert.equal(await teacher.locator('#noteReferenceText').textContent(),'Liquid Glass persistence');
  await teacher.waitForFunction(()=>document.querySelector('#noteReferenceImage').naturalWidth===4);
  assert.equal(await popup.locator('#noteReferenceDialog[open]').count(),0);
  assert.equal(await popup.locator('#noteClipboardDialog').count(),0);
  assert.ok(await teacher.evaluate(()=>!JSON.stringify(studentPayload()).includes('noteReferences')&&!JSON.stringify(studentPayload()).includes('data:image/png;base64')));
  await teacher.locator('#noteReferenceZoom').click();assert.ok(await teacher.locator('#noteReferenceImageScroll').evaluate(el=>el.classList.contains('zoom')));
  await shot(teacher,'05b-teacher-reference');await teacher.locator('#closeNoteReference').click();
  results.push('Selected note text linked to uploaded image; teacher-only dialog and image zoom; student payload excludes references');
  await teacher.locator('#codeBtn').click();
  await checkDark(teacher, '#codeModal .dialog', darkSurface, lightInk);
  await shot(teacher, '06-code');
  await teacher.locator('#closeCode').click();
  await teacher.locator('#notesSyncButton').click();
  await teacher.locator('#notesSyncDialog[open]').waitFor();
  assert.equal(await teacher.locator('#notesSyncToken').getAttribute('type'),'password');
  await teacher.waitForFunction(()=>document.querySelector('#notesSyncStatus')?.textContent.includes('꺼짐'));
  assert.equal(await teacher.locator('#notesSyncNow').isDisabled(),true);
  assert.equal(await teacher.locator('#notesSyncRestore').isDisabled(),true);
  await shot(teacher,'github-notes-sync-settings');
  await teacher.locator('#notesSyncClose').click();
  assert.equal(await teacher.locator('#notesSyncDialog[open]').count(),0);
  assert.equal(await popup.locator('#notesSyncButton').count(),0);
  results.push('Opt-in GitHub sync settings, disabled by default, instructor only');
  results.push('Phase notes edited and saved; full source dialog');
  const student = await context.newPage();
  await student.goto((lanHost ? `http://${lanHost}:18873` : base) + '/?student=live');
  assert.equal(await student.locator('#liveTeacherForm').count(), 0);
  assert.equal(await student.locator('#liveTestLogin').count(), 0);
  await student.locator('#liveStudentName').fill('테스트 학생');
  await student.locator('#liveStudentForm button').click();
  await student.locator('#studentPreview .stage').waitFor();
  await until(student, () => !document.body.textContent.includes('Liquid Glass persistence test'));
  const before = await popup.locator('.stage h1').textContent();
  await popup.keyboard.press('Shift+ArrowRight');
  await popup.waitForFunction(old => document.querySelector('.stage h1')?.textContent !== old, before);
  const nextTitle = await teacher.locator('#current .stage h1').textContent();
  assert.notEqual(nextTitle, before);
  await student.waitForFunction(title => document.querySelector('#studentPreview .stage h1')?.textContent === title, nextTitle);
  assert.equal(await student.locator('#studentPreview .stage h1').textContent(), nextTitle);
  results.push('Keyboard forwarded from student popup; LAN student scene sync; private notes excluded');
  await teacher.getByRole('button', { name: '접속 학생', exact: true }).click();
  await teacher.locator('#rosterModal').waitFor({ state: 'visible' });
  assert.equal(await teacher.locator('#rosterModal li').textContent(), '테스트 학생');
  await shot(teacher, '06b-roster');
  await teacher.keyboard.press('Escape');
  await teacher.locator('#rosterModal').waitFor({ state: 'hidden' });
  // Exercise actual canvas input and undo, then page/phase pen reset.
  await popup.mouse.click(450, 350, { button: 'right' });
  await checkDark(popup, '.student-pen-menu', darkSurface, lightInk);
  await shot(popup, '07-pen-menu');
  await popup.locator('[data-pen-toggle]').click();
  await popup.mouse.move(300, 300); await popup.mouse.down(); await popup.mouse.move(500, 400, { steps: 12 }); await popup.mouse.up();
  const hasInk = () => {
    const canvas = document.querySelector('.student-ink-canvas');
    return canvas && canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((v, i) => i % 4 === 3 && v > 0);
  };
  await student.waitForFunction(hasInk);
  await shot(student, '07b-synchronized-ink');
  await popup.keyboard.press('Control+z');
  await student.waitForFunction(() => {
    const canvas = document.querySelector('.student-ink-canvas');
    return canvas && !canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data.some((v, i) => i % 4 === 3 && v > 0);
  });
  await popup.keyboard.press('ArrowRight');
  assert.equal(await popup.evaluate(() => document.body.classList.contains('student-pen-on')), true);
  await teacher.locator('#next').click();
  await until(popup, () => !document.body.classList.contains('student-pen-on'));
  results.push('Canvas pen stroke, Ctrl+Z, page transition pen reset');
  await teacher.evaluate(()=>{selectCourse('03');nav(1)});
  assert.equal(await teacher.locator('#current .stage h1').innerText(),'Python 3.14 설치');
  // Explicitly clicked external resources open in a separate, isolated page.
  // Stub the known official URL in this offline UI test; no external dependency is loaded.
  const pythonResourceUrl="https://www.python.org/downloads/release/python-31410/",resourceRequests=[];
  await context.route(pythonResourceUrl,route=>{resourceRequests.push(route.request().url());return route.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><title>Python download test</title><body>Python download test</body></html>'})});
  for(const receiver of [popup,student]){
    await receiver.waitForFunction(()=>document.querySelector('#studentPreview .stage h1')?.textContent==='Python 3.14 설치');
    const links=receiver.locator('#studentPreview a.lesson-resource-link');
    await until(receiver,()=>document.querySelectorAll('#studentPreview a.lesson-resource-link').length===2);
    const studentUrl=receiver.url();
    for(let i=0;i<2;i++){
      assert.equal(await links.nth(i).getAttribute('href'),pythonResourceUrl);
      assert.equal(await links.nth(i).getAttribute('target'),'_blank');
      assert.equal(await links.nth(i).getAttribute('rel'),'noopener noreferrer');
      const opened=context.waitForEvent('page');
      await links.nth(i).click();
      const resource=await opened;
      await resource.waitForURL(pythonResourceUrl);
      await resource.locator('body').getByText('Python download test').waitFor();
      assert.equal(await resource.evaluate(()=>window.opener===null),true);
      await resource.close();
      assert.equal(receiver.url(),studentUrl);
      assert.equal(await receiver.locator('#studentPreview .stage h1').textContent(),'Python 3.14 설치');
    }
  }
  assert.equal(resourceRequests.length,4);
  assert.ok(resourceRequests.every(u=>u===pythonResourceUrl));
  await context.unroute(pythonResourceUrl);
  await teacher.locator('#d-base').click();
  for(const receiver of [popup,student]){
    await until(receiver,()=>document.querySelectorAll('#studentPreview a.lesson-resource-link').length===1);
    assert.equal(await receiver.locator('#studentPreview a.lesson-resource-link').getAttribute('href'),pythonResourceUrl);
  }
  await teacher.locator('#d-demo').click();
  for(const receiver of [popup,student])await until(receiver,()=>document.querySelectorAll('#studentPreview a.lesson-resource-link').length===2);
  await shot(popup,'step03-python-download-link');
  results.push('Python URL links in table and detail open safely in separate pages on local and LAN student screens; base and demo mode retain sync');
  const installStages=['Windows installer (64-bit)','Customize installation','Optional Features','C:\\Python314','Setup was successful'];
  for(let p=0;p<installStages.length;p++){
    assert.ok((await teacher.locator('#current .focusrow').innerText()).includes(installStages[p]));
    if(p===3)await shot(teacher,'step03-python-install-path');
    if(p<installStages.length-1)await teacher.locator('#d-next').click();
  }
  await teacher.evaluate(()=>nav(2));
  assert.ok((await teacher.locator('#current').textContent()).includes('C:\\Python314\\python.exe --version'));
  await teacher.evaluate(()=>nav(3));
  assert.ok((await teacher.locator('#current').textContent()).includes('C:\\Python314'));
  for(const receiver of [popup,student])await receiver.waitForFunction(()=>document.querySelector('#studentPreview .stage h1')?.textContent==='가상환경 만들기');
  const assertNoPlaceholder=async()=>{
    for(const [receiver,selector] of [[teacher,'#current .stage'],[popup,'#studentPreview .stage'],[student,'#studentPreview .stage']])assert.doesNotMatch(await receiver.locator(selector).textContent(),/실습 패키지 미설치|\(예시\)/);
  };
  await assertNoPlaceholder();
  const checkVenvVisual=async(type,terms)=>{
    for(const [receiver,selector] of [[teacher,'#current .stage'],[popup,'#studentPreview .stage'],[student,'#studentPreview .stage']]){
      const visual=receiver.locator(selector+' [data-venv-visual="'+type+'"]');await visual.waitFor();
      const content=await visual.textContent();for(const term of terms)assert.ok(content.includes(term),type+': '+term);
      const bounds=await visual.evaluate(el=>{const r=el.getBoundingClientRect(),body=el.closest('.body').getBoundingClientRect();return {left:r.left-body.left,right:body.right-r.right,top:r.top-body.top,bottom:body.bottom-r.bottom}});
      assert.ok(Object.values(bounds).every(v=>v>=-1),'venv visual exceeds slide body: '+JSON.stringify(bounds));
    }
  };
  await checkVenvVisual('dependencies',['프로젝트 A','프로젝트 B','PyTorch 2.5','PyTorch 2.11','A/.venv','B/.venv','불일치']);
  await shot(popup,'step03-04-01-venv-dependencies');
  await teacher.locator('#d-next').click();
  await checkVenvVisual('folder',['파일 탐색기','powershell','Enter','PowerShell','mkdir AI','PhysicalAI.uproject']);
  await shot(popup,'step03-04-02-explorer-powershell');
  await teacher.locator('#d-next').click();
  for(const env of ['global','venv']){
    await teacher.locator('#d-env').selectOption(env);
    for(const receiver of [popup,student])await receiver.waitForFunction(e=>{const boxes=document.querySelectorAll('#studentPreview .stage .demo-box');return boxes.length===2&&boxes[e==='global'?0:1]?.querySelector('.demo-mini')?.textContent.includes('torch')&&!boxes[e==='global'?1:0]?.querySelector('.demo-mini')},env,{timeout:15000});
    await assertNoPlaceholder();
  }
  for(const [receiver,selector] of [[teacher,'#current .stage'],[popup,'#studentPreview .stage'],[student,'#studentPreview .stage']]){
    const colors=await receiver.locator(selector+' .demo-track i').evaluateAll(items=>items.map(el=>({state:el.className,color:getComputedStyle(el).backgroundColor,width:getComputedStyle(el).width,height:getComputedStyle(el).height,radius:getComputedStyle(el).borderRadius})));
    assert.deepEqual(colors,[{state:'done',color:'rgb(79, 214, 160)',width:'24px',height:'5px',radius:'6px'},{state:'done',color:'rgb(79, 214, 160)',width:'24px',height:'5px',radius:'6px'},{state:'on',color:'rgb(50, 145, 255)',width:'24px',height:'5px',radius:'6px'},{state:'',color:'rgb(41, 44, 49)',width:'24px',height:'5px',radius:'6px'}]);
  }
  await teacher.locator('#d-next').click();
  assert.ok((await teacher.locator('#current .stage').textContent()).includes('.\\.venv\\Scripts\\python.exe'));
  assert.doesNotMatch(await teacher.locator('#notes').textContent(),/설치가 끝나면 같은 Python 실행 파일로 import/);
  await teacher.evaluate(()=>nav(4));
  assert.equal(await teacher.locator('#current .stage h1').innerText(),'pip 업데이트와 PyTorch 설치');
  for(const receiver of [popup,student])await receiver.waitForFunction(()=>document.querySelector('#studentPreview .stage h1')?.textContent==='pip 업데이트와 PyTorch 설치');
  await teacher.locator('#d-next').click();
  assert.match(await teacher.locator('#current .stage').textContent(),/install --upgrade pip/);
  await teacher.locator('#d-next').click();
  for(const receiver of [popup,student])await receiver.waitForFunction(()=>document.querySelector('#studentPreview .stage')?.textContent.includes('torch==2.11.0'));
  assert.match(await teacher.locator('#current .stage').textContent(),/torch==2\.11\.0/);
  const checkTorchFit=async()=>{
    for(const [receiver,selector] of [[teacher,'#current .stage'],[popup,'#studentPreview .stage'],[student,'#studentPreview .stage']]){
      const pre=receiver.locator(selector+' .step03-long-command pre');await pre.waitFor();
      const measure=await pre.evaluate(el=>{const r=document.createRange();r.selectNodeContents(el);const text=r.getBoundingClientRect(),box=el.closest('.codebox').getBoundingClientRect();return {right:box.right-text.right,left:text.left-box.left,font:getComputedStyle(el).fontSize,whiteSpace:getComputedStyle(el).whiteSpace,text:el.textContent}});
      assert.equal(measure.font,'17px');assert.equal(measure.whiteSpace,'pre');assert.match(measure.text,/torch==2\.11\.0.*whl\/cpu$/);assert.ok(measure.left>0&&measure.right>0,'PyTorch command is inside its box: '+JSON.stringify(measure));
    }
  };
  await checkTorchFit();await shot(popup,'step03-05-03-command-fit');
  await teacher.locator('#d-next').click();
  for(const receiver of [popup,student])await receiver.waitForFunction(()=>document.querySelector('#studentPreview .stage .demo-track i.on')===document.querySelector('#studentPreview .stage .demo-track i:last-child'));
  await checkTorchFit();
  await teacher.evaluate(()=>nav(5));
  assert.equal(await teacher.locator('#current .stage h1').innerText(),'ONNX 관련 라이브러리 설치');
  assert.match(await teacher.locator('#notes').textContent(),/PyTorch 설치까지 완료/);
  assert.doesNotMatch(await teacher.locator('#notes').textContent(),/왼쪽은 앞에서 설치한/);
  await teacher.locator('#d-next').click();
  for(const receiver of [popup,student])await receiver.waitForFunction(()=>document.querySelector('#studentPreview .stage pre')?.textContent.includes('install numpy onnx onnxruntime'));
  assert.match(await teacher.locator('#current .stage pre').textContent(),/install numpy onnx onnxruntime/);
  await teacher.evaluate(()=>nav(6));
  assert.match(await teacher.locator('#current .stage .focusrow').textContent(),/torch/);
  await teacher.evaluate(()=>nav(7));await teacher.locator('#d-next').click();
  for(const receiver of [popup,student])await receiver.waitForFunction(()=>document.querySelector('#studentPreview .stage .step03-wrap-command pre')?.textContent.includes('import torch, numpy, onnx, onnxruntime'));
  assert.match(await teacher.locator('#current .stage .step03-wrap-command pre').textContent(),/import torch, numpy, onnx, onnxruntime/);
  results.push('STEP 03 command width and continuous ONNX installation, library roles and verification; instructor/popup/LAN synchronized');
  await teacher.evaluate(()=>{selectCourse('04');nav(0)});
  const checkTestModelIntro=async(kind,terms)=>{
    for(const [receiver,selector] of [[teacher,'#current .stage'],[popup,'#studentPreview .stage'],[student,'#studentPreview .stage']]){
      const visual=receiver.locator(selector+' [data-testmodel-visual="'+kind+'"]');await visual.waitFor();
      const content=await visual.textContent();for(const term of terms)assert.ok(content.includes(term),kind+': '+term);
      const bounds=await visual.evaluate(el=>{const r=el.querySelector('svg').getBoundingClientRect(),body=el.closest('.body').getBoundingClientRect();return {left:r.left-body.left,right:body.right-r.right,top:r.top-body.top,bottom:body.bottom-r.bottom,background:getComputedStyle(el.querySelector('svg')).backgroundColor}});
      assert.equal(bounds.background,'rgba(0, 0, 0, 0)');assert.ok([bounds.left,bounds.right,bounds.top,bounds.bottom].every(v=>v>=-1),'test-model visual exceeds slide body: '+JSON.stringify(bounds));
      assert.equal(await receiver.locator(selector+' .demo-track i').count(),2);
    }
  };
  await checkTestModelIntro('model-scope',['이미지 인식 모델','작은 테스트 모델','입력 3개','출력 3개']);
  await shot(popup,'step04-01-01-test-model-scope');
  await teacher.locator('#d-next').click();
  await checkTestModelIntro('expected-output',['1 × 2 + 1','2 × 2 + 1','3 × 2 + 1','검증 기준  [3, 5, 7]','PyTorch','ONNX Runtime','Unreal NNE']);
  await shot(popup,'step04-01-02-expected-output');
  results.push('STEP 04 test model introduction and expected-output arithmetic align with both narration phases on instructor/popup/LAN');
  const pythonPages=await teacher.evaluate(()=>COURSES.find(c=>c.step==='04').slides.map((s,i)=>({i,source:sourceSceneIndex('04',i),phases:s.pythonPhases?.map(p=>({diff:!!p.diff,end:p.end}))||null})));
  assert.equal(pythonPages.length,13);assert.equal(pythonPages[3].phases.length,7);
  for(const entry of pythonPages.slice(1)){
    await teacher.evaluate(n=>nav(n),entry.i);
    const total=entry.phases?.length||await teacher.evaluate(()=>Number(document.querySelector('.dctl-live').textContent.split('/')[1]));
    for(let p=0;p<total;p++){
      if(entry.phases?.[p]?.diff){
        const diff=teacher.locator('#current .practice-diff-view');await diff.waitFor();
        assert.equal(await diff.locator('.practice-diff-row').count(),entry.phases[p].end);
        assert.ok(await diff.locator('.practice-diff-row.add').count()>0);
      }else await teacher.locator('#current .stage [data-step04-visual]').waitFor();
      const hidden=[12,13].includes(entry.source)||entry.source===14&&p===0;
      for(const receiver of [popup,student]){if(hidden){await until(receiver,()=>document.body.classList.contains('student-blackout'));assert.equal(await receiver.locator('#studentPreview .stage').count(),0);}else await receiver.locator('#studentPreview .stage [data-step04-visual="'+(entry.source+1)+'-'+(p+1)+'"]').waitFor();}
      if(hidden){const packet=await teacher.evaluate(()=>studentPayload());assert.equal(packet.blackout,true);assert.deepEqual(packet.state,{});assert.ok(!packet.slide.code&&!packet.slide.pythonPhases);}
      if(p===0)await shot(popup,'step04-'+String(entry.i+1).padStart(2,'0')+'-01');
      if(p<total-1)await teacher.locator('#d-next').click();
    }
  }
  await teacher.evaluate(()=>nav(2));
  const screenSwitch=teacher.locator('#studentScreenToggle');
  assert.equal(await screenSwitch.getAttribute('aria-checked'),'false');
  await screenSwitch.click();
  for(const receiver of [popup,student])await receiver.locator('#studentPreview .stage [data-step04-visual="14-1"]').waitFor();
  assert.equal(await screenSwitch.getAttribute('aria-checked'),'true');
  await teacher.locator('#d-next').click();
  for(const receiver of [popup,student])await until(receiver,()=>document.body.classList.contains('student-blackout'));
  assert.equal(await screenSwitch.getAttribute('aria-checked'),'false');
  await teacher.locator('#d-prev').click();
  for(const receiver of [popup,student])await receiver.locator('#studentPreview .stage [data-step04-visual="14-1"]').waitFor();
  assert.equal(await screenSwitch.getAttribute('aria-checked'),'true');
  assert.deepEqual(await teacher.evaluate(()=>JSON.parse(localStorage.getItem(storageFor('04')))[13].phaseStudentVisible),[true]);
  await teacher.evaluate(()=>{selectCourse('03');nav(3);});
  for(const receiver of [popup,student])await until(receiver,()=>!document.body.classList.contains('student-blackout')&&!!document.querySelector('#studentPreview .stage'));
  await screenSwitch.click();
  for(const receiver of [popup,student])await until(receiver,()=>document.body.classList.contains('student-blackout'));
  await teacher.evaluate(()=>{selectCourse('04');nav(2);});
  for(const receiver of [popup,student])await receiver.locator('#studentPreview .stage [data-step04-visual="14-1"]').waitFor();
  await teacher.evaluate(()=>{selectCourse('03');sessionEdits.clear();selectCourse('04');nav(2);});
  assert.equal(await screenSwitch.getAttribute('aria-checked'),'true');
  assert.deepEqual(await teacher.evaluate(()=>buildNotesBackupData().courses['04'][13].phaseStudentVisible),[true]);
  await teacher.evaluate(()=>{selectCourse('02');nav(2);});
  for(const receiver of [popup,student])await until(receiver,()=>document.body.classList.contains('student-blackout'));
  results.push('Per-phase student visibility persists independently across phases, course changes, storage restoration and backups');

  // Render every scene with existing lesson logic. This catches missing UI IDs and fitting failures.
  const sceneReport = await teacher.evaluate(() => {
    const report = [];
    for (const course of COURSES) {
      selectCourse(course.step);
      for (let n = 0; n < course.slides.length; n++) {
        nav(n);
        const stage=document.querySelector('#current .stage'),diff=document.querySelector('#current .practice-diff-view');
        const title=stage?.querySelector('h1')?.textContent||diff?.querySelector('.practice-diff-title')?.textContent;
        if(!title)throw Error(`Missing scene ${course.step}:${n}`);
        if(stage?.querySelector('.demo-top > span'))throw Error(`Unexpected numeric stage counter ${course.step}:${n}`);
        if(stage&&[...stage.querySelectorAll('.demo-top > strong')].some(el=>/시연/.test(el.textContent)))throw Error(`Unexpected generic demo header ${course.step}:${n}`);
        if(stage){for(const marker of stage.querySelectorAll('.demo-track i')){
          const expected=marker.classList.contains('done')?'rgb(79, 214, 160)':marker.classList.contains('on')?'rgb(50, 145, 255)':'rgb(41, 44, 49)';
          if(getComputedStyle(marker).backgroundColor!==expected)throw Error(`Wrong phase palette ${course.step}:${n}`);
        }}
        report.push({step:course.step,scene:n,title});
      }
    }
    selectCourse('02'); nav(2); return report;
  });
  assert.equal(sceneReport.length, 115);
  await until(popup, () => document.body.classList.contains('student-blackout'));
  assert.equal(await popup.locator('.stage').count(), 0);
  await shot(popup, '08-blackout');
  for(let i=0;i<5;i++) await teacher.locator('#d-next').click();
  await until(popup, () => document.body.classList.contains('student-blackout'));
  await until(student, () => document.body.classList.contains('student-blackout'));
  await teacher.locator('#d-next').click();
  for(const receiver of [popup,student]) {
    await receiver.waitForFunction(() => !document.body.classList.contains('student-blackout') && document.querySelector('#studentPreview .stage h1')?.textContent === '빌드 및 Runtime 이름 확인');
    assert.ok((await receiver.locator('#studentPreview').textContent()).includes('NNERuntimeORTCpu'));
    assert.equal(await receiver.locator('.practice-diff-view').count(),0);
  }
  await shot(popup,'08-07-runtime-name-student');
  await shot(teacher,'08-07-runtime-name-teacher');
  await teacher.locator('#d-next').click();
  for(const receiver of [popup,student]) {
    await until(receiver, () => document.body.classList.contains('student-blackout'));
    assert.equal(await receiver.locator('#studentPreview .stage').count(),0);
  }
  await teacher.locator('#d-prev').click();
  for(const receiver of [popup,student]) await receiver.waitForFunction(() => document.querySelector('#studentPreview .stage h1')?.textContent === '빌드 및 Runtime 이름 확인');
  await teacher.locator('#d-next').click();
  for(const receiver of [popup,student]) await until(receiver, () => document.body.classList.contains('student-blackout'));
  const runtimeRow = await teacher.locator('#current .practice-diff-row code').evaluateAll(rows=>rows.filter(row=>row.textContent.includes('TWeakInterfacePtr<INNERuntimeCPU> Runtime = UE::NNE::GetRuntime<INNERuntimeCPU>(TEXT("NNERuntimeORTCpu"));')).map(row=>({text:row.textContent,whiteSpace:getComputedStyle(row).whiteSpace})));
  assert.ok(runtimeRow.length>0);
  assert.ok(runtimeRow.every(row=>row.whiteSpace==='pre'&&!row.text.includes('\n')));
  await shot(teacher,'08-08-single-line-runtime');
  results.push('STEP 02 3-6 blackout → 3-7 visible runtime log → 3-8 blackout on popup and LAN, including reverse navigation');
  await teacher.locator('#pageFinalCode').click();
  const runtimeFinal=await teacher.locator('#finalCppSource').inputValue();
  assert.ok(runtimeFinal.includes('CheckRuntime();')&&!runtimeFinal.includes('RunInference'));
  await shot(teacher,'step02-final-code');
  await teacher.locator('#closeFinalCode').click();
  await teacher.locator('#d-next').click();
  for(const receiver of [popup,student]){
    await receiver.waitForFunction(()=>!document.body.classList.contains('student-blackout')&&document.querySelector('#studentPreview .stage h1')?.textContent==='최종 빌드 및 Runtime 검증');
    assert.ok((await receiver.locator('#studentPreview').textContent()).includes('CPU Runtime Success'));
  }
  await teacher.evaluate(()=>{selectCourse('05');nav(1)});
  for(let phase=0;phase<3;phase++){
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      await receiver.waitForFunction(({selector,phase})=>{const stage=document.querySelector(selector+' .stage'),arrow=stage?.querySelector('svg.model-instance-connector');return !!(arrow?.isConnected&&stage.querySelectorAll('.demo-track i.done').length===phase&&getComputedStyle(arrow).backgroundColor==='rgba(0, 0, 0, 0)'&&arrow.querySelectorAll('path').length===2);},{selector,phase},{timeout:15000});
    }
    if(phase<2)await teacher.locator('#d-next').click();
  }
  await teacher.locator('#d-next').click();
  for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]) await receiver.locator(selector+' .step05-run-roadmap').waitFor();
  results.push('STEP 05 model-instance branching arrow has transparent background on instructor and student screens');
  await teacher.evaluate(()=>{selectCourse('05');nav(4)});
  assert.ok(await teacher.locator('#current .practice-diff-view').count());
  for(const receiver of [popup,student])await until(receiver,()=>document.body.classList.contains('student-blackout'));
  await teacher.locator('#pageFinalCode').click();
  const inferenceFinal=await teacher.locator('#finalCppSource').inputValue();
  assert.ok(inferenceFinal.includes('RunInference()')&&inferenceFinal.includes('Inference Test PASS'));
  await shot(teacher,'step05-final-code');
  await teacher.locator('#closeFinalCode').click();
  for(let i=0;i<17;i++)await teacher.locator('#d-next').click();
  assert.ok((await teacher.locator('#current .practice-diff-view').textContent()).includes('return bSuccess;'));
  await teacher.evaluate(()=>nav(5));
  await popup.waitForFunction(()=>!document.body.classList.contains('student-blackout'));
  assert.ok((await teacher.locator('#notes').textContent()).includes('Inference Test PASS'));
  results.push('115/115 scenes render; STEP 02 final Runtime verification, STEP 05 inference blackout and completed source');
  // STEP 06: test every active scene, every demo phase and base mode without changing saved student visibility.
  await teacher.evaluate(()=>{selectCourse('06');nav(0)});
  const step06Pages=await teacher.evaluate(()=>slideCount);
  assert.equal(step06Pages,26);
  const step06Layout=await teacher.evaluate(()=>{
    const failures=[];let checked=0;
    const audit=(page,phase,mode)=>{
      const stage=document.querySelector('#current .stage'),diff=document.querySelector('#current .practice-diff-view[data-step06-visual]');
      if(diff&&mode==='demo'){if(diff.dataset.step06Visual!==page+'-'+phase||!diff.querySelector('.practice-diff-row.add'))failures.push({page,phase,mode,error:'incorrect STEP 06 cumulative code phase'});checked++;return;}
      if(!stage||stage.dataset.step!=='06'){failures.push({page,phase,mode,error:'missing STEP 06 stage'});return;}
      const labels=stage.querySelectorAll('.demo-node>strong,.demo-node>b,.demo-node>small,.tile>h3,.tile>.big,.tile>.caption,.metrics .tile>b,.demo-box h3,.demo-equation,.demo-mono,.demo-info>b,.metric>b');
      for(const el of labels){
        const cs=getComputedStyle(el);
        if(cs.wordBreak!=='keep-all'||cs.overflowWrap!=='normal'||el.clientWidth>0&&el.scrollWidth>el.clientWidth+2)failures.push({page,phase,mode,label:el.textContent,wordBreak:cs.wordBreak,overflowWrap:cs.overflowWrap,width:el.clientWidth,scroll:el.scrollWidth});
      }
      checked++;
    };
    for(let page=0;page<slideCount;page++){
      nav(page);audit(page+1,1,'demo');
      let phase=1;
      for(let count=0;count<100;count++){const next=document.querySelector('#d-next');if(!next||next.disabled)break;next.click();audit(page+1,++phase,'demo');}
      const base=document.querySelector('#d-base');if(base){base.click();audit(page+1,1,'base');}
    }
    return {checked,failures};
  });
  assert.ok(step06Layout.checked>=26);
  assert.deepEqual(step06Layout.failures,[],'STEP 06 text labels must keep words intact and fit their cards');
  await teacher.evaluate(()=>{nav(1);document.querySelector('#d-demo')?.click();document.querySelector('#d-reset')?.click()});
  for(let phase=0;phase<3;phase++){
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      await receiver.waitForFunction(({selector,phase})=>{const stage=document.querySelector(selector+' .stage[data-step="06"]');return stage?.querySelector('.step06-programming')&&stage.querySelectorAll('.demo-track i.done').length===phase;},{selector,phase},{timeout:15000});
      const check=await receiver.locator(selector+' .step06-programming').evaluate(el=>{
        const nodes=[...el.querySelectorAll('.demo-node>b')],label=nodes.find(n=>n.textContent==='W / B 수정'),r=document.createRange();
        r.selectNodeContents(label);const lines=[...r.getClientRects()];
        return {text:label.textContent,lines:lines.length,fits:label.scrollWidth<=label.clientWidth+1,columns:getComputedStyle(el).gridTemplateColumns.split(' ').length};
      });
      assert.deepEqual(check,{text:'W / B 수정',lines:1,fits:true,columns:1});
    }
    if(phase===0)await shot(popup,'step06-02-01-word-wrap-fixed');
    if(phase<2)await teacher.locator('#d-next').click();
  }
  results.push('STEP 06 '+step06Layout.checked+' demo/base states checked; W / B 수정 stays on one line on instructor, popup and LAN screens');

  // Every newly authored fixed phase must advance without any object/label picker.
  const checks=await teacher.evaluate(()=>{
    const pages=[3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,19,20,21,22,23,24],report=[];
    for(const page of pages){nav(page-1);let phase=1;
      for(let i=0;i<20;i++){
        const visual=document.querySelector('#current [data-step06-visual]');
        const active=document.querySelector('#notes [aria-current="step"] .phase-text');
        report.push({page,phase,visual:visual?.dataset.step06Visual||'',notes:active?.textContent.trim()||'',picker:!!document.querySelector('#d-object,#d-label,#d-same')});
        const next=document.querySelector('#d-next');if(!next||next.disabled)break;next.click();phase++;
      }
    }return report;
  });
  // STEP 06 fixed-phase checks are independent of the total number of M01 scenes.
  assert.equal(checks.length,107);
  assert.ok(checks.every(v=>v.visual===v.page+'-'+v.phase&&v.notes&&!v.picker),JSON.stringify(checks.filter(v=>v.visual!==v.page+'-'+v.phase||!v.notes||v.picker)));
  await teacher.evaluate(()=>nav(2));
  for(let phase=1;phase<=3;phase++){
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      const visual=receiver.locator(selector+' [data-step06-visual="3-'+phase+'"]');await visual.waitFor();
      assert.equal(await visual.locator('.step06-label-card').count(),3);
      assert.equal(await visual.locator('.step06-label-good').count(),phase===1?0:3);
      assert.equal(await visual.locator('.step06-label-compare').count(),phase===3?1:0);
      if(phase===3)assert.ok((await visual.textContent()).includes('큐브 이미지 → Cylinder'));
    }
    await shot(popup,'step06-03-0'+phase+'-labels');
    if(phase<3)await teacher.locator('#d-next').click();
  }
  results.push('STEP 06 fixed phase visuals, active narration and label examples match on instructor/popup/LAN');

  // Guided numeric phases automatically change the actual plotted function, not just its narration.
  await teacher.evaluate(()=>nav(4));
  const lineExamples=[[2,1,7],[.5,1,2.5],[2,3,9],[.5,0,1.5]];
  let linePaths=[];
  for(let i=0;i<lineExamples.length;i++){
    const [w,b,pred]=lineExamples[i],phase=i+1;
    const active=teacher.locator('#notes [aria-current="step"] .phase-text');
    await active.waitFor();
    assert.ok((await active.textContent()).includes(String(pred)), 'Weight/Bias narration must reference the plotted prediction');
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      const graph=receiver.locator(selector+' [data-step06-visual="5-'+phase+'"] [data-step06-graph]');
      await graph.waitFor();
      const actual=await graph.evaluate(el=>({w:+el.dataset.weight,b:+el.dataset.bias,pred:+el.dataset.prediction,input:+el.dataset.input,target:+el.dataset.target,path:el.querySelector('[data-series="prediction"]').getAttribute('d'),targetPath:el.querySelector('[data-series="target"]').getAttribute('d'),view:el.getAttribute('viewBox')}));
      assert.deepEqual([actual.w,actual.b,actual.pred,actual.input,actual.target],[w,b,pred,3,7]);
      assert.equal(actual.view,'0 0 720 342');
      assert.equal(actual.path===actual.targetPath,i===0);
      if(receiver===teacher)linePaths.push(actual.path);
    }
    await shot(popup,'step06-05-0'+phase+'-weight-bias');
    if(phase<4)await teacher.locator('#d-next').click();
  }
  assert.equal(new Set(linePaths).size,4);
  await teacher.locator('#d-prev').click();
  await teacher.locator('#current [data-step06-visual="5-3"]').waitFor();
  await teacher.locator('#d-base').click();
  await teacher.locator('#range-w').waitFor();
  await teacher.locator('#range-b').waitFor();
  assert.ok((await teacher.locator('#notes').textContent()).includes('자유 조작 모드'));
  await teacher.locator('#d-demo').click();
  await teacher.locator('#current [data-step06-visual="5-3"]').waitFor();
  await teacher.locator('#d-reset').click();
  await teacher.locator('#current [data-step06-visual="5-1"]').waitFor();
  await teacher.evaluate(()=>nav(5));
  for(let x=1;x<=5;x++){
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      const graph=receiver.locator(selector+' [data-step06-visual="6-'+x+'"] [data-step06-graph]');
      await graph.waitFor();
      assert.equal(await graph.getAttribute('data-input'),String(x));
      assert.equal(await graph.locator('[data-error-sample="'+x+'"]').count(),1);
    }
    if(x<5)await teacher.locator('#d-next').click();
  }
  await teacher.evaluate(()=>nav(6));
  for(let p=1;p<=3;p++){
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      const visual=receiver.locator(selector+' [data-step06-visual="7-'+p+'"]');await visual.waitFor();
      const content=await visual.textContent();
      if(p===2)assert.ok(content.includes('173.75')&&content.includes('34.75'));
      if(p===3)assert.ok(content.includes('MSE 0'));
    }
    if(p<3)await teacher.locator('#d-next').click();
  }
  await teacher.evaluate(()=>nav(8));
  for(let p=1;p<=8;p++){
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      const visual=receiver.locator(selector+' [data-step06-visual="9-'+p+'"]');await visual.waitFor();
      const content=await visual.textContent();
      if(p===2)assert.ok(content.includes('7.84')&&content.includes('10.24'));
      if(p===3)assert.ok(content.includes('-11.6')&&content.includes('12.4'));
      if(p===4)assert.ok(content.includes('-11.996')&&content.includes('12.004'));
      if(p===6)assert.ok(content.includes('−12')&&content.includes('+12'));
      if(p===7)assert.ok(content.includes('−6')&&content.includes('+6'));
    }
    if([2,3,4,6,8].includes(p))await shot(popup,'step06-09-'+p+'-gradient');
    if(p<8)await teacher.locator('#d-next').click();
  }
  await teacher.evaluate(()=>nav(9));
  for(let p=1;p<=9;p++){
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      const el=receiver.locator(selector+' [data-step06-visual="10-'+p+'"] [data-gradient-update="'+(p-1)+'"]');await el.waitFor();
      const w=+(await el.getAttribute('data-gradient-weight')),loss=+(await el.getAttribute('data-gradient-loss'));
      assert.ok(Math.abs(w-(2-1.5*Math.pow(.6,p-1)))<1e-8);
      assert.ok(Math.abs(loss-9*Math.pow(.36,p-1))<1e-8);
    }
    if(p<9)await teacher.locator('#d-next').click();
  }
  await teacher.evaluate(()=>nav(10));
  await teacher.locator('#d-next').click();
  for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
    const visual=receiver.locator(selector+' [data-step06-visual="11-2"] [data-rate-epoch="1"]');await visual.waitFor();
    const values=await visual.locator('[data-rate]').evaluateAll(nodes=>nodes.map(n=>[+n.dataset.rate,+n.dataset.rateLoss]));
    assert.deepEqual(values.map(v=>v[0]),[.01,.05,.3]);assert.ok(Math.abs(values[1][1]-3.24)<1e-8);assert.ok(Math.abs(values[2][1]-17.64)<1e-8);
  }
  await teacher.evaluate(()=>nav(11));
  for(let p=1;p<=7;p++){
    for(const [receiver,selector] of [[teacher,'#current'],[popup,'#studentPreview'],[student,'#studentPreview']]){
      const visual=receiver.locator(selector+' [data-step06-visual="12-'+p+'"]');await visual.waitFor();
      if(p===4){const g=visual.locator('[data-batch-gw]');assert.equal(await g.getAttribute('data-batch-gw'),'-39');assert.equal(await g.getAttribute('data-batch-gb'),'-11');}
      const epoch={1:0,5:1,6:2,7:50}[p];
      if(epoch!==undefined){
        const state=visual.locator('[data-step06-epoch="'+epoch+'"]');await state.waitFor();const loss=+(await state.getAttribute('data-step06-loss'));
        if(epoch===0)assert.ok(Math.abs(loss-34.75)<1e-8);
        else if(epoch===1)assert.ok(Math.abs(loss-1.215)<1e-8);
        else if(epoch===2)assert.ok(Math.abs(loss-.0891)<1e-8);
        else assert.ok(loss>0&&loss<.0891);
      }
    }
    if([3,4,5,6].includes(p))await shot(popup,'step06-12-'+p+'-batch-gradient');
    if(p<7)await teacher.locator('#d-next').click();
  }
  await teacher.locator('#d-base').click();
  await teacher.locator('#train1').waitFor();
  await teacher.locator('#train50').waitFor();
  results.push('STEP 06 guided Weight/Bias, error, MSE and training graphs match phase narration on instructor/popup/LAN; free controls preserved');

  // STEP 06 uses the same instructor-only cumulative diff window as STEP 04.
  // No narration, student display override or source scene ID is changed.
  const codeReport=await teacher.evaluate(()=>{
    const report=[],ends={19:[null,null,1,4,8],20:[13,14,17,40,49,53],21:[59,60,61,62,65],22:[72,77,83,85],23:[88,89,93,96,100],24:[null,null,null,null,'cpp']};
    const original=COURSES.find(c=>c.step==='06').codeFiles[0].text.split('\n');
    let prior=0;
    for(const [k,ranges] of Object.entries(ends)){
      const page=Number(k);nav(page-1);
      for(let p=0;p<ranges.length;p++){
        const end=ranges[p],diff=document.querySelector('#current .practice-diff-view'),visual=document.querySelector('#current [data-step06-visual]');
        const row={page,phase:p+1,expect:end,actual:!!diff,visual:visual?.dataset.step06Visual,packet:JSON.stringify(studentPayload()).includes('practice-diff')};
        if(diff){
          const get=cls=>[...diff.querySelectorAll('.practice-diff-row'+cls+' code')].map(n=>n.textContent===' '?'':n.textContent);
          if(end==='cpp'){row.cpp=diff.querySelector('.practice-diff-meta strong').textContent;row.removed=get('.remove').length;row.tolerances=get('.add').filter(l=>l.includes('0.001f')).length;}
          else{row.file=diff.querySelector('.practice-diff-meta strong').textContent;row.correct=JSON.stringify(get(''))===JSON.stringify(original.slice(0,end));row.added=get('.add').length;row.expectedAdds=end-prior;prior=end;}
        }
        report.push(row);
        if(p<ranges.length-1)document.querySelector('#d-next').click();
      }
    }
    return report;
  });
  assert.equal(codeReport.length,30);
  assert.equal(codeReport.filter(v=>v.actual).length,24);
  for(const v of codeReport){
    assert.equal(v.actual,v.expect!==null,JSON.stringify(v));
    assert.equal(v.visual,v.page+'-'+v.phase);
    assert.equal(v.packet,false);
    if(v.expect==='cpp'){assert.equal(v.cpp,'NNERuntimeTest.cpp');assert.equal(v.removed,1);assert.equal(v.tolerances,3);}
    else if(v.expect!==null){assert.equal(v.file,'TrainTestModel.py');assert.equal(v.correct,true,JSON.stringify(v));assert.equal(v.added,v.expectedAdds);}
  }
  await teacher.evaluate(()=>nav(18));
  await teacher.locator('#d-next').click();await teacher.locator('#d-next').click();
  await teacher.locator('#current .practice-diff-view[data-step06-visual="19-3"]').waitFor();
  assert.equal(await teacher.locator('#current .practice-diff-row.add code').textContent(),'from pathlib import Path');
  for(const receiver of [popup,student]){await receiver.locator('#studentPreview [data-step06-visual="19-3"]').waitFor();assert.equal(await receiver.locator('#studentPreview .practice-diff-view').count(),0);}
  const savedVisibility=await teacher.evaluate(()=>JSON.stringify(edits[idx]?.phaseStudentVisible??null));
  await teacher.locator('#studentScreenToggle').click();
  for(const receiver of [popup,student])await until(receiver,()=>document.body.classList.contains('student-blackout'));
  const hiddenPacket=await teacher.evaluate(()=>studentPayload());assert.equal(hiddenPacket.blackout,true);assert.deepEqual(hiddenPacket.state,{});assert.ok(!hiddenPacket.slide.code&&!hiddenPacket.slide.pythonPhases);
  await teacher.locator('#studentScreenToggle').click();
  for(const receiver of [popup,student])await receiver.locator('#studentPreview [data-step06-visual="19-3"]').waitFor();
  await teacher.evaluate(saved=>{const row={...(edits[idx]||{})};if(saved==='null')delete row.phaseStudentVisible;else row.phaseStudentVisible=JSON.parse(saved);if(Object.keys(row).length)edits[idx]=row;else delete edits[idx];save();updateStudentScreenControls();send();},savedVisibility);
  await shot(teacher,'step06-19-3-code-window');
  await teacher.evaluate(()=>{nav(19);for(let p=0;p<3;p++)document.querySelector('#d-next').click()});
  const datasetCode=teacher.locator('#current .practice-diff-view[data-step06-visual="20-4"]');await datasetCode.waitFor();
  assert.equal(await datasetCode.locator('.practice-diff-row').count(),40);
  assert.ok((await datasetCode.textContent()).includes('train_targets = torch.tensor(['));
  assert.ok(await datasetCode.locator('.practice-diff-scroll').evaluate(e=>e.scrollHeight>e.clientHeight));
  await shot(teacher,'step06-20-4-code-window');
  await teacher.evaluate(()=>{nav(22);for(let p=0;p<4;p++)document.querySelector('#d-next').click()});
  const fullCode=teacher.locator('#current .practice-diff-view[data-step06-visual="23-5"]');await fullCode.waitFor();
  assert.equal(await fullCode.locator('.practice-diff-row').count(),100);
  assert.ok(await fullCode.locator('.practice-diff-scroll').evaluate(e=>e.scrollTop>0));
  await shot(teacher,'step06-23-5-code-window');
  await teacher.evaluate(()=>{nav(23);for(let p=0;p<4;p++)document.querySelector('#d-next').click()});
  await teacher.locator('#current .practice-diff-view[data-step06-visual="24-5"]').waitFor();
  await shot(teacher,'step06-24-5-tolerance-diff');
  results.push('STEP 06: 23 cumulative Python phases reconstruct exact 100 lines, C++ tolerance diff, non-code stages and student ON/OFF preserved');

  const imageReport=await teacher.evaluate(()=>{
    selectCourse('07');const c=COURSES.find(c=>c.step==='07'),source=c.codeFiles[0].text.split('\n'),report=[],temporary=["print(\"HWC Shape:\", image_array.shape)","print(\"HWC dtype:\", image_array.dtype)","print(\"RGB at (x=16, y=48):\", image_array[48, 16].tolist())","print(\"RGB at (x=48, y=48):\", image_array[48, 48].tolist())","print(\"RGB at (x=80, y=48):\", image_array[48, 80].tolist())"];
    let prior=0,previous=[];
    for(let n=0;n<c.slides.length;n++){nav(n);const phases=STEP07_LESSON['07-'+String(n+1).padStart(2,'0')];for(let p=0;p<phases.length;p++){
      const diff=document.querySelector('#current .practice-diff-view'),visual=document.querySelector('#current [data-step07-visual]'),end=STEP07_CODE_ENDS[n+1]?.[p]??null;
      const row={page:n+1,phase:p+1,expected:end,actual:!!diff,visual:visual?.dataset.step07Visual,privatePacket:JSON.stringify(studentPayload()).includes('practice-diff')};if(n>=10){const active=document.querySelector('#notes [aria-current="step"] .phase-text'),norm=s=>s.replace(/\s+/g,' ').trim();row.narrationMatches=!!active&&norm(active.textContent)===norm(phases[p][1]);row.titleMatches=!diff||diff.querySelector('.practice-diff-title').textContent.endsWith(phases[p][0]);}
      if(diff){const get=cls=>[...diff.querySelectorAll('.practice-diff-row'+cls+' code')].map(e=>e.textContent===' '?'':e.textContent);const before=get(':not(.add)'),after=get(':not(.remove)'),expected=n===10&&p===0?source.slice(0,21).concat(temporary):source.slice(0,end);row.exact=JSON.stringify(after)===JSON.stringify(expected)&&JSON.stringify(before)===JSON.stringify(previous);row.added=get('.add').length;row.removed=get('.remove').length;row.expectedAdds=n===10&&p===0?5:end-prior;row.expectedRemoves=n===10&&p===2?5:0;previous=after;prior=end;}
      report.push(row);if(p+1<phases.length)document.querySelector('#d-next').click();
    }}return report;
  });
  assert.equal(imageReport.length,63);assert.equal(imageReport.filter(v=>v.actual).length,14);
  for(const v of imageReport){assert.equal(v.actual,v.expected!==null,JSON.stringify(v));assert.equal(v.visual,v.page+'-'+v.phase);assert.equal(v.privatePacket,false);if(v.expected!==null){assert.equal(v.exact,true,JSON.stringify(v));assert.equal(v.added,v.expectedAdds);assert.equal(v.removed,v.expectedRemoves);}}
  for(const v of imageReport.filter(v=>v.page>=11)){assert.equal(v.narrationMatches,true,JSON.stringify(v));assert.equal(v.titleMatches,true,JSON.stringify(v));}

  await teacher.evaluate(()=>nav(2));
  await shot(teacher,'step07-03-rgb');

  await teacher.evaluate(()=>nav(4));
  const normalChecks=[['5-2','255 × 1 = 255','step07-05-2-prediction'],['5-3','130,050','step07-05-3-gradient'],['5-4','1 → -13,004','step07-05-4-weight'],['5-5','float32',null],['5-6','0.502','step07-05-6-values'],['5-7','상대적인 관계',null],['5-8','[96, 96, 3]','step07-05-8-rules']];
  for(const [phase,expected,shotName] of normalChecks){
    await teacher.locator('#d-next').click();const sel='[data-step07-visual="'+phase+'"]';
    const view=teacher.locator('#current '+sel);await view.waitFor();assert.ok((await view.textContent()).includes(expected),phase+' missing '+expected);
    for(const receiver of [popup,student]){const preview=receiver.locator('#studentPreview '+sel);await preview.waitFor();assert.ok((await preview.textContent()).includes(expected),phase+' student mismatch');}
    if(shotName)await shot(teacher,shotName);
  }
  results.push('STEP 07 normalization phases show prediction, gradient, Weight update, dtype, division, brightness, and consistent preprocessing on instructor/popup/LAN');

  await teacher.evaluate(()=>nav(5));
  const chwChecks=[['6-1','HWC · [2, 3, 3]','step07-06-1-hwc'],['6-2','PyTorch Conv2d','step07-06-2-why-chw'],['6-3','0번 축','step07-06-3-axis'],['6-4','permute(2, 0, 1)','step07-06-4-permute'],['6-5','18개','step07-06-5-data'],['6-6','CHW[2, 1, 0]','step07-06-6-index'],['6-7','[3, 96, 96]','step07-06-7-96x96']];
  for(let i=0;i<chwChecks.length;i++){
    const [phase,expected,shotName]=chwChecks[i];if(i)await teacher.locator('#d-next').click();
    const sel='[data-step07-visual="'+phase+'"]',view=teacher.locator('#current '+sel);await view.waitFor();
    assert.ok((await view.textContent()).includes(expected),phase+' teacher mismatch');
    for(const receiver of [popup,student]){const preview=receiver.locator('#studentPreview '+sel);await preview.waitFor();assert.ok((await preview.textContent()).includes(expected),phase+' student mismatch');}
    if(i===2||i===3){const axes=await view.locator('.step07-axis').evaluateAll(nodes=>nodes.map(el=>({axis:el.dataset.axis,bg:getComputedStyle(el).backgroundColor,border:getComputedStyle(el).borderColor})));assert.deepEqual(axes.map(v=>v.axis),i===2?['H','W','C']:['H','W','C','C','H','W']);assert.equal(new Set(axes.map(v=>v.bg)).size,1);assert.equal(new Set(axes.map(v=>v.border)).size,1);}
    if(i===4){assert.equal(await view.locator('.step07-chw-pixel').count(),6);assert.equal(await view.locator('.step07-chw-plane-grid span').count(),18);}
    if(i===5){const highlighted=await view.locator('.selected-value').allTextContents();assert.deepEqual(highlighted.map(s=>s.trim()),['B1','1']);}
    await shot(teacher,shotName);
  }
  results.push('STEP 07 CHW input convention and axis transformation; equal axis colors, exact channel values and index mapping on instructor/popup/LAN');

  await teacher.evaluate(()=>nav(7));
  const memoryOriginal=['R0','G0','B0','R1','G1','B1'],memoryCHW=['R0','R1','G0','G1','B0','B1'];
  for(const [phase,kind,slots,expected] of [['8-2','logical',[0,3,1,4,2,5],'읽는 순서만 변경'],['8-3','packed',[0,1,2,3,4,5],'새 메모리에 CHW 순서로 복사']]){
    await teacher.locator('#d-next').click();
    const sel='[data-step07-visual="'+phase+'"]',view=teacher.locator('#current '+sel);await view.waitFor();
    assert.ok((await view.textContent()).includes(expected),phase);
    for(const root of [view,...await Promise.all([popup,student].map(async receiver=>{const preview=receiver.locator('#studentPreview '+sel);await preview.waitFor();return preview;}))]){
      const rows=await root.locator('[data-memory-row]').evaluateAll(nodes=>nodes.map(el=>({kind:el.dataset.memoryRow,cells:[...el.querySelectorAll('.step07-memory-cell')].map(cell=>({value:cell.dataset.value,slot:Number(cell.dataset.slot),color:getComputedStyle(cell).borderTopColor}))})));
      assert.deepEqual(rows.map(r=>r.kind),['original',kind]);
      assert.deepEqual(rows[0].cells.map(c=>c.value),memoryOriginal);assert.deepEqual(rows[0].cells.map(c=>c.slot),[0,1,2,3,4,5]);
      assert.deepEqual(rows[1].cells.map(c=>c.value),memoryCHW);assert.deepEqual(rows[1].cells.map(c=>c.slot),slots);
      for(const cell of rows[1].cells)assert.equal(cell.color,rows[0].cells.find(c=>c.value===cell.value).color);
      assert.equal(new Set(rows[0].cells.map(c=>c.color)).size,3);
    }
    await shot(teacher,'step07-'+phase+'-memory-'+kind);
  }
  results.push('STEP 07 memory layout: actual slots vs logical CHW read order and contiguous repack synchronized on teacher/popup/LAN');

  await teacher.evaluate(()=>nav(8));
  await teacher.locator('#d-next').click();await teacher.locator('#current [data-step07-visual="9-2"]').waitFor();assert.ok((await teacher.locator('#current').textContent()).includes('pip install pillow'));
  await teacher.locator('#d-next').click();const setupFinal=teacher.locator('#current [data-step07-visual="9-3"]');await setupFinal.waitFor();assert.ok((await setupFinal.textContent()).includes('ImageTensorTest.py'));assert.ok(!(await setupFinal.textContent()).includes('PIL.__version__'));assert.equal(await teacher.locator('#d-next').isDisabled(),true);
  for(const receiver of [popup,student]){const final=receiver.locator('#studentPreview [data-step07-visual="9-3"]');await final.waitFor();assert.ok((await final.textContent()).includes('ImageTensorTest.py'));}
  await shot(teacher,'step07-09-3-file-creation');
  results.push('STEP 07 page nine proceeds directly from Pillow installation to Python file creation');


  await teacher.evaluate(()=>nav(9));
  await teacher.locator('#current .practice-diff-view[data-step07-visual="10-1"]').waitFor();
  for(const receiver of [popup,student]){await receiver.locator('#studentPreview [data-step07-visual="10-1"]').waitFor();assert.equal(await receiver.locator('#studentPreview .practice-diff-view').count(),0);}
  const saved07=await teacher.evaluate(()=>JSON.stringify(edits[idx]?.phaseStudentVisible??null));
  await teacher.locator('#studentScreenToggle').click();
  for(const receiver of [popup,student])await until(receiver,()=>document.body.classList.contains('student-blackout'));
  await teacher.locator('#studentScreenToggle').click();
  for(const receiver of [popup,student])await receiver.locator('#studentPreview [data-step07-visual="10-1"]').waitFor();
  await teacher.evaluate(saved=>{const row={...(edits[idx]||{})};if(saved==='null')delete row.phaseStudentVisible;else row.phaseStudentVisible=JSON.parse(saved);if(Object.keys(row).length)edits[idx]=row;else delete edits[idx];save();updateStudentScreenControls();send();},saved07);
  await teacher.evaluate(()=>{nav(11);for(let p=0;p<4;p++)document.querySelector('#d-next').click()});
  const imageCode=teacher.locator('#current .practice-diff-view[data-step07-visual="12-5"]');
  await imageCode.waitFor();assert.ok(await imageCode.locator('.practice-diff-scroll').evaluate(e=>e.scrollTop>0));
  await shot(teacher,'step07-12-validation-code');
  await teacher.locator('#d-next').click();await teacher.locator('#d-next').click();
  await teacher.locator('#current [data-step07-visual="12-7"]').waitFor();
  assert.ok((await teacher.locator('#current').textContent()).includes('Image Tensor Test PASS'));
  await shot(teacher,'step07-12-expected-result');

  await teacher.evaluate(()=>nav(10));
  const practiceChecks=[
    ['11-1',['HWC Shape','HWC dtype','RGB at (x=16, y=48)','RGB at (x=48, y=48)','RGB at (x=80, y=48)']],
    ['11-2',['ImageTensorTest.py','HWC Shape','HWC dtype','[255, 0, 0]','[0, 255, 0]','[0, 0, 255]','TestImage.png','예상 출력']],
    ['11-3',['torch.from_numpy(image_array)','torch.uint8','print문 5줄 삭제']],
    ['11-4',['to(torch.float32) / 255.0','[1.0, 0.0, 0.0]']],
    ['11-5',['permute(2, 0, 1)','CHW Shape','[3, 96, 96]']],
    ['11-6',['unsqueeze(0)','NCHW Shape','Before Contiguous','False']],
    ['11-7',['ImageTensorTest.py','PowerShell']],
    ['11-8',['CHW Shape: [3, 96, 96]','NCHW Shape: [1, 3, 96, 96]','Before Contiguous: False','아직 contiguous()를 호출하지 않은 상태','예상 출력']],
    ['11-9',['실제 저장 순서와 CHW Tensor의 읽는 순서','False','건너뛰']],
    ['11-10',['contiguous()','[1, 3, 96, 96]','True (예상)']],
    ['12-1',['Tensor dtype','Is Contiguous','Elements','Tensor Bytes','110592']],
    ['12-2',['ImageTensorTest.py','PowerShell']],
    ['12-3',['예상 출력','Before Contiguous: False','Is Contiguous: True','Tensor Bytes: 110592']],
    ['12-4',['image_array','image_tensor','np.uint8','is_contiguous()','110592']],
    ['12-5',['[0, :, 48, 16]','[0, :, 48, 48]','[0, :, 48, 80]','Image Tensor Test PASS']],
    ['12-6',['ImageTensorTest.py','TestImage.png']],
    ['12-7',['예상 출력','Before Contiguous: False','Tensor Bytes: 110592','Image Tensor Test PASS']]
  ];
  for(let i=0;i<practiceChecks.length;i++){const [phase,terms]=practiceChecks[i];if(i===10)await teacher.evaluate(()=>nav(11));else if(i)await teacher.locator('#d-next').click();
    const selector='#studentPreview [data-step07-visual="'+phase+'"]';
    for(const receiver of [popup,student]){const visual=receiver.locator(selector);await visual.waitFor();const text=await visual.textContent();for(const term of terms)assert.ok(text.includes(term),phase+' missing '+term);}
    if(phase==='11-2'){const current=teacher.locator('#current [data-step07-visual="11-2"]');await current.waitFor();assert.equal(await current.locator('.practice-diff-view').count(),0);assert.match(await current.textContent(),/ImageTensorTest\.py/);assert.match(await current.textContent(),/HWC Shape/);await shot(teacher,'step07-11-2-intermediate-run');}
    if(phase==='11-3'){const diff=teacher.locator('#current .practice-diff-view[data-step07-visual="11-3"]');await diff.waitFor();assert.equal(await diff.locator('.practice-diff-row.remove').count(),5);assert.equal(await diff.locator('.practice-diff-row.add').count(),1);assert.match(await diff.locator('.practice-diff-row.add code').textContent(),/torch\.from_numpy/);await shot(teacher,'step07-11-3-remove-prints');}
    if(phase==='11-7'){const current=teacher.locator('#current [data-step07-visual="11-7"]');await current.waitFor();assert.equal(await teacher.locator('#current .practice-diff-view').count(),0);for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',stage=receiver.locator(root+' [data-step07-visual="11-7"]');assert.equal(await stage.locator('.codebox pre').count(),1);assert.equal(await stage.locator('.demo-box,.demo-note').count(),0);assert.doesNotMatch(await stage.textContent(),/현재 작성한 코드|11-6까지|contiguous\(\) 작성 전|실행한 다음 실제 터미널/);}await shot(teacher,'step07-11-7-command-only');}
    if(phase==='11-8'){const current=teacher.locator('#current [data-step07-visual="11-8"]');await current.waitFor();assert.equal(await teacher.locator('#current .practice-diff-view').count(),0);assert.equal(await teacher.locator('#d-next').isDisabled(),false);for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',output=receiver.locator(root+' [data-step07-visual="11-8"] .codebox pre');assert.equal((await output.textContent()).trim(),'CHW Shape: [3, 96, 96]\nNCHW Shape: [1, 3, 96, 96]\nBefore Contiguous: False');}await shot(teacher,'step07-11-8-check-false');}
    if(phase==='11-9'||phase==='11-10'){const packed=phase==='11-10';for(const receiver of packed?[popup,student]:[teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',diagram=receiver.locator(root+' [data-step07-visual="'+phase+'"] [data-checkpoint-memory="true"]');await diagram.waitFor();const theme=await diagram.evaluate(el=>({background:getComputedStyle(el).backgroundColor,card:getComputedStyle(el.closest('.demo-box')).backgroundColor,labels:Array.from(el.querySelectorAll('[data-checkpoint-row] > text:first-child'),node=>getComputedStyle(node).fill)}));assert.equal(theme.background,'rgba(0, 0, 0, 0)',phase+' memory SVG must not have a light plate');assert.equal(theme.card,darkSurface);assert.equal(theme.labels.length,packed?4:3);assert.ok(theme.labels.every(fill=>fill===lightInk),phase+' memory headings must use the dark theme foreground');const data=await diagram.evaluate(el=>Array.from(el.querySelectorAll('[data-checkpoint-row]'),g=>[g.dataset.checkpointRow,Array.from(g.querySelectorAll('[data-value]'),v=>v.dataset.value)]));const hwc=['R0','G0','B0','R1','G1','B1','R2','G2','B2'],chw=['R0','R1','R2','G0','G1','G2','B0','B1','B2'];assert.deepEqual(data,[['hwc',hwc],['physical',hwc],['logical',chw],...(packed?[['packed',chw]]:[])]);}
      if(packed){const diff=teacher.locator('#current .practice-diff-view[data-step07-visual="11-10"]');await diff.waitFor();assert.equal(await teacher.locator('#d-next').isDisabled(),true);assert.deepEqual((await diff.locator('.practice-diff-row.add code').allTextContents()).filter(s=>s.trim()),['image_tensor = image_tensor.contiguous()']);}else assert.equal(await teacher.locator('#current .practice-diff-view').count(),0);await shot(teacher,'step07-'+phase+(packed?'-write-contiguous':'-explain-false'));}
    if(phase==='12-2'||phase==='12-3'){for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',stage=receiver.locator(root+' [data-step07-visual="'+phase+'"]');assert.equal(await stage.locator('.practice-diff-view').count(),0);assert.equal(await stage.locator('.codebox pre').count(),1);const output=(await stage.locator('.codebox pre').textContent()).trim();if(phase==='12-2'){assert.equal(output,'.\\.venv\\Scripts\\python.exe ImageTensorTest.py');assert.equal(await stage.locator('.demo-box,.demo-note').count(),0);}else{assert.equal(output,'CHW Shape: [3, 96, 96]\nNCHW Shape: [1, 3, 96, 96]\nBefore Contiguous: False\nTensor dtype: torch.float32\nIs Contiguous: True\nElements: 27648\nTensor Bytes: 110592');assert.doesNotMatch(output,/PASS|HWC Shape|HWC dtype|RGB at/);}}await shot(teacher,'step07-'+phase+'-final-checkpoint');}
    if(phase==='12-7'){for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',s=await receiver.locator(root+' [data-step07-visual="12-7"]').textContent();assert.doesNotMatch(s,/HWC Shape|HWC dtype|RGB at/);}}
    if(['11-1','11-2','11-3','11-6','11-7','11-8','11-9','11-10','12-1','12-2','12-3','12-4','12-5','12-6','12-7'].includes(phase))await shot(popup,'step07-'+phase+'-matched-practice');
  }

  // Exercise the actual editor, not direct mutation of persisted data.
  await teacher.evaluate(()=>{nav(10);for(let p=0;p<7;p++)document.querySelector('#d-next').click()});
  const noteSelector='[data-step07-visual="11-8"] .demo-note';
  for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview';await receiver.locator(root+' '+noteSelector).waitFor({state:'visible'});}
  await teacher.locator('#visualEdit').click();
  await teacher.locator('#visualEditDialog[open]').waitFor();
  const previewNote=teacher.locator('#visualEditPreview '+noteSelector);
  await previewNote.waitFor({state:'visible'});
  const hiddenId=await previewNote.getAttribute('data-visual-component');assert.ok(/^v1-[a-f0-9]{8}-text-/.test(hiddenId));
  await previewNote.click();
  assert.equal(await teacher.locator('#visualEditItems input[data-visual-edit-id="'+hiddenId+'"]').isChecked(),false);
  await teacher.locator('#visualEditApply').click();
  for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',note=receiver.locator(root+' '+noteSelector);await note.waitFor({state:'hidden'});assert.equal(await note.getAttribute('data-visual-suppressed'),'1');assert.equal(await receiver.locator(root+' [data-step07-visual="11-8"] .codebox pre').isVisible(),true);}
  assert.equal(await popup.locator('#visualEdit').count(),0);assert.equal(await student.locator('#visualEdit').count(),0);
  assert.deepEqual(await teacher.evaluate(()=>JSON.parse(localStorage.getItem(storageFor('07')))[10].hiddenVisuals),[hiddenId]);
  assert.deepEqual(await teacher.evaluate(()=>buildNotesBackupData().courses['07'][10].hiddenVisuals),[hiddenId]);
  assert.deepEqual(await teacher.evaluate(()=>studentPayload().slide.hiddenVisuals),[hiddenId]);
  await teacher.locator('#d-next').click();
  await teacher.locator('#current [data-step07-visual="11-9"] .demo-note').waitFor({state:'visible'});
  await teacher.locator('#d-prev').click();
  await teacher.locator('#current '+noteSelector).waitFor({state:'hidden'});
  await teacher.locator('#visualEdit').click();
  assert.equal(await teacher.locator('#visualEditItems input[data-visual-edit-id="'+hiddenId+'"]').isChecked(),false);
  await teacher.locator('#visualEditReset').click();
  await teacher.locator('#visualEditPreview '+noteSelector).waitFor({state:'visible'});
  await teacher.locator('#visualEditCancel').click();
  await teacher.locator('#current '+noteSelector).waitFor({state:'hidden'});
  await teacher.locator('#visualEdit').click();
  await teacher.locator('#visualEditReset').click();
  await teacher.locator('#visualEditApply').click();
  for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview';await receiver.locator(root+' '+noteSelector).waitFor({state:'visible'});}
  assert.equal(await teacher.evaluate(()=>Object.hasOwn(JSON.parse(localStorage.getItem(storageFor('07')))[10]||{},'hiddenVisuals')),false);
  await teacher.locator('#d-next').click();
  await teacher.locator('#visualEdit').click();
  const card=teacher.locator('#visualEditPreview [data-step07-visual="11-9"] .demo-box').first();
  const cardId=await card.getAttribute('data-visual-component');
  await teacher.locator('#visualEditItems input[data-visual-edit-id="'+cardId+'"]').uncheck();
  await card.waitFor({state:'hidden'});
  await teacher.locator('#visualEditReset').click();await card.waitFor({state:'visible'});
  await shot(teacher,'visual-element-editor');
  await teacher.locator('#visualEditCancel').click();
  await teacher.evaluate(()=>{nav(11);for(let p=0;p<4;p++)document.querySelector('#d-next').click()});
  results.push('Teacher visual element editor: direct selection, checkbox, phase isolation, local/JSON persistence, popup and LAN sync, cancel and restore; 11-7 command only');

  results.push('STEP 07 page 11–13 active narration matches phase titles; page 11–12 student visuals match the newly added code and expected output');

  results.push('STEP 07 all 63 phases, 14 cumulative code stages, intermediate runs before and after contiguous, seven outputs before assertions, separate output and memory explanation, student visibility, and final PASS');






  // STEP 08: every authored phase and cumulative code stage.
  const step08Report=await teacher.evaluate(()=>{selectCourse('08');const c=COURSES.find(c=>c.step==='08'),source=c.codeFiles[0].text.split('\n'),rows=[];let prior=[];for(let n=0;n<c.slides.length;n++){nav(n);const phases=STEP08_LESSON['08-'+String(n+1).padStart(2,'0')];for(let p=0;p<phases.length;p++){const v=document.querySelector('#current [data-step08-visual]'),diff=document.querySelector('#current .practice-diff-view'),note=document.querySelector('#notes [aria-current="step"] .phase-text'),end=STEP08_CODE_ENDS[n+1]?.[p]??null,norm=s=>s.replace(/\s+/g,' ').trim();let exact=true;if(diff){const read=cls=>[...diff.querySelectorAll('.practice-diff-row'+cls+' code')].map(e=>e.textContent===' '?'':e.textContent),after=read(':not(.remove)');exact=JSON.stringify(after)===JSON.stringify(source.slice(0,end))&&JSON.stringify(read(':not(.add)'))===JSON.stringify(prior);prior=after;}rows.push({phase:(n+1)+'-'+(p+1),visual:v?.dataset.step08Visual,expected:end!==null,actual:!!diff,exact,notes:!!note&&norm(note.textContent)===norm(phases[p][1]),private:JSON.stringify(studentPayload()).includes('practice-diff')});if(p+1<phases.length)document.querySelector('#d-next').click();}}return rows});
  assert.equal(step08Report.length,26);assert.equal(step08Report.filter(v=>v.actual).length,6);for(const v of step08Report){assert.equal(v.visual,v.phase);assert.equal(v.expected,v.actual);assert.equal(v.exact,true);assert.equal(v.notes,true);assert.equal(v.private,false);}
  const check08=[{page:2,phase:2,id:'3-3',term:'Feature Map'},{page:5,phase:3,id:'6-4',term:'ImageClassificationTest.py'},{page:5,phase:4,id:'6-5',term:'Input Shape: [1, 3, 224, 224]'},{page:6,phase:3,id:'7-4',term:'ImageClassificationTest.py'},{page:6,phase:4,id:'7-5',term:'Output Shape: [1, 1000]'}];
  for(const c of check08){await teacher.evaluate(({page,phase})=>{nav(page);for(let i=0;i<phase;i++)document.querySelector('#d-next').click()},{page:c.page,phase:c.phase});for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',loc=receiver.locator(root+' [data-step08-visual="'+c.id+'"]');await loc.waitFor();assert.ok((await loc.textContent()).includes(c.term));}await shot(teacher,'step08-'+c.id);}
  await teacher.evaluate(()=>nav(0));await teacher.locator('#studentScreenToggle').click();for(const receiver of [popup,student])await until(receiver,()=>document.body.classList.contains('student-blackout'));await teacher.locator('#studentScreenToggle').click();for(const receiver of [popup,student])await receiver.locator('#studentPreview [data-step08-visual="1-1"]').waitFor();
  assert.equal(await teacher.evaluate(()=>buildNotesBackupData().courses['08'][0].phaseStudentVisible[0]),true);
  results.push('STEP 08: 8 scenes, 26 phases, six cumulative Python code stages, CNN example, intermediate and final output, popup/LAN and visibility backup');


  const m01Report=await teacher.evaluate(()=>{selectCourse('M01');const c=COURSES.find(c=>c.step==='M01'),rows=[];for(let n=0;n<c.slides.length;n++){nav(n);const phases=M01_LESSON['M01-'+String(n+1).padStart(2,'0')];for(let p=0;p<phases.length;p++){const visual=document.querySelector('#current [data-m01-visual]'),active=document.querySelector('#notes [aria-current="step"] .phase-text'),norm=s=>s.replace(/\s+/g,' ').trim();rows.push({id:(n+1)+'-'+(p+1),rendered:visual?.dataset.m01Visual,notes:!!active&&norm(active.textContent)===norm(phases[p][1]),timing:!!visual?.querySelector('.m01-phase-time')||/계획\s+\d+분/.test(visual?.textContent||''),falseProgress:visual?.querySelectorAll('.demo-node.done,.demo-node.on,.demo-link.on').length??-1,subtitleTiming:/예상\s+\d+분/.test(document.querySelector('#current .subtitle')?.textContent||''),private:JSON.stringify(studentPayload()).includes(phases[p][1])});if(p+1<phases.length)document.querySelector('#d-next').click();}}return {rows,expected:M01_TIMING.phases}});
  assert.equal(m01Report.rows.length,m01Report.expected);for(const r of m01Report.rows){assert.equal(r.id,r.rendered);assert.equal(r.notes,true,JSON.stringify(r));assert.equal(r.timing,false,JSON.stringify(r));assert.equal(r.falseProgress,0,JSON.stringify(r));assert.equal(r.subtitleTiming,false,JSON.stringify(r));assert.equal(r.private,false);}
  const moduleChecks=[{"n":0,"p":0,"id":"1-1","term":"앞으로 만들 것"},{"n":0,"p":1,"id":"1-2","term":"계산기가 기억한 정보","display":"0","pressed":[],"memory":["—","—","—","—"]},{"n":0,"p":2,"id":"1-3","term":"계산기가 기억한 정보","display":"10","pressed":["1","0"],"memory":["10","—","—","—"]},{"n":0,"p":3,"id":"1-4","term":"계산기가 기억한 정보","display":"10","pressed":["+"],"memory":["10","+","—","—"]},{"n":0,"p":4,"id":"1-5","term":"계산기가 기억한 정보","display":"20","pressed":["2","0"],"memory":["10","+","20","—"]},{"n":0,"p":5,"id":"1-6","term":"계산기가 기억한 정보","display":"30","pressed":["="],"memory":["10","+","20","30"]},{"n":0,"p":8,"id":"1-9","term":"실행 순서"},{"n":0,"p":9,"id":"1-10","term":"목표: 물체를 오른쪽 상자 안에 놓기"},{"n":0,"p":10,"id":"1-11","term":"물체 잡기"},{"n":0,"p":11,"id":"1-12","term":"결과: 물체가 상자 안에 들어감"},{"n":0,"p":12,"id":"1-13","term":"결과: 물체는 제자리에 있고 로봇 팔만 이동"},{"n":0,"p":13,"id":"1-14","term":"알고리즘"},{"n":0,"p":14,"id":"1-15","term":"알고리즘"},{"n":1,"p":0,"id":"2-1","term":"바로 이해 못함"},{"n":1,"p":1,"id":"2-2","term":"OFF"},{"n":1,"p":2,"id":"2-3","term":"1 bit"},{"n":1,"p":3,"id":"2-4","term":"3 bit"},{"n":1,"p":4,"id":"2-5","term":"사진"},{"n":1,"p":5,"id":"2-6","term":"기계어"},{"n":1,"p":6,"id":"2-7","term":"프로그래밍 언어"},{"n":1,"p":7,"id":"2-8","term":"Python"},{"n":1,"p":8,"id":"2-9","term":"Robot.cpp"},{"n":1,"p":9,"id":"2-10","term":"컴파일러"},{"n":1,"p":10,"id":"2-11","term":"CPU"},{"n":2,"p":0,"id":"3-1","term":"CPU"},{"n":2,"p":1,"id":"3-2","term":"80 - 30 = 50"},{"n":2,"p":2,"id":"3-3","term":"중앙 처리 장치"},{"n":2,"p":3,"id":"3-4","term":"RAM"},{"n":2,"p":4,"id":"3-5","term":"체력 50으로 갱신"},{"n":2,"p":5,"id":"3-6","term":"CPU 소켓"},{"n":2,"p":6,"id":"3-7","term":"전원 차단"},{"n":2,"p":7,"id":"3-8","term":"하드디스크"},{"n":2,"p":8,"id":"3-9","term":"프로세스"},{"n":2,"p":9,"id":"3-10","term":"12 + 2 = 14"},{"n":2,"p":10,"id":"3-11","term":"장기간 보관"},{"n":2,"p":11,"id":"3-12","term":"플래시 메모리"},{"n":2,"p":12,"id":"3-13","term":"설치된 게임 파일"},{"n":2,"p":13,"id":"3-14","term":"명령 실행"},{"n":2,"p":14,"id":"3-15","term":"맵 B 데이터"},{"n":2,"p":15,"id":"3-16","term":"그래픽 처리 장치"},{"n":2,"p":16,"id":"3-17","term":"픽셀의 색"},{"n":2,"p":17,"id":"3-18","term":"동시에 처리"},{"n":2,"p":18,"id":"3-19","term":"AI의 수치 연산"},{"n":2,"p":19,"id":"3-20","term":"캐릭터 위치 계산"},{"n":3,"p":0,"id":"4-1","term":"현재 위치"},{"n":3,"p":1,"id":"4-2","term":"10 + 2 = 12"},{"n":3,"p":2,"id":"4-3","term":"80 − 30 = 50"},{"n":3,"p":3,"id":"4-4","term":"공격 전 체력"},{"n":3,"p":4,"id":"4-5","term":"Game.cpp"},{"n":5,"p":1,"id":"6-2","term":"Get-Location"},{"n":7,"p":4,"id":"8-5","term":"컴파일"},{"n":9,"p":4,"id":"10-5","term":"F10"},{"n":14,"p":2,"id":"15-3","term":"git diff --cached"},{"n":16,"p":5,"id":"17-6","term":"cl /EHsc"},{"n":19,"p":2,"id":"20-3","term":"Files changed"},{"n":21,"p":4,"id":"22-5","term":"Ctrl+O"},{"n":22,"p":2,"id":"23-3","term":"./check.sh"},{"n":23,"p":5,"id":"24-6","term":"127.0.0.1:8765"},{"n":24,"p":2,"id":"25-3","term":"CLONE_FAILED"},{"n":25,"p":1,"id":"26-2","term":"M01_FINAL"}];
  // Checkpoints on the same page are independent: nav() preserves the current demo phase.
  for(const c of moduleChecks){const initial=await teacher.evaluate(({n,p})=>{nav(n);document.querySelector('#d-reset').click();const resetId=document.querySelector('#current [data-m01-visual]')?.dataset.m01Visual;for(let i=0;i<p;i++)document.querySelector('#d-next').click();return resetId},{n:c.n,p:c.p});assert.equal(initial,(c.n+1)+'-1','M01 checkpoint must start from the first phase');for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',loc=receiver.locator(root+' [data-m01-visual="'+c.id+'"]');await loc.waitFor();if(c.id==='2-1'){const illustration=loc.locator('img.m01-illustration');await illustration.waitFor({state:'visible'});const picture=await illustration.evaluate(async el=>{await el.decode();return {src:el.getAttribute('src'),alt:el.alt,w:el.naturalWidth,h:el.naturalHeight}});assert.deepEqual(picture,{src:'assets/m01-02-01-preview.png',alt:'사람의 말 → 바로 이해 못함 → 컴퓨터',w:1254,h:386});assert.equal(await loc.locator('.demo-node').count(),0);assert.equal(await loc.locator('img').count(),1);assert.equal((await loc.textContent()).trim(),'');}else assert.ok((await loc.textContent()).includes(c.term));if(c.id==='2-2'){const states=await loc.locator('svg[data-m01-switch-state]').evaluateAll(nodes=>nodes.map(el=>({bit:el.getAttribute('data-m01-switch-state'),label:el.querySelector('[data-m01-switch-label]')?.textContent,numeric:el.querySelector('[data-m01-bit]')?.textContent,bulb:el.querySelector('[data-m01-bulb]')?.getAttribute('fill'),knob:el.querySelector('[data-m01-switch-knob]')?.getAttribute('cx'),track:el.querySelector('[data-m01-switch-track]')?.getAttribute('fill'),rays:el.querySelectorAll('[data-m01-light-ray]').length,bg:getComputedStyle(el).backgroundColor,visible:el.getBoundingClientRect().width>0&&el.getBoundingClientRect().height>0})));assert.deepEqual(states,[{bit:'0',label:'OFF',numeric:'0',bulb:'#34383f',knob:'68',track:'#383b40',rays:0,bg:'rgba(0, 0, 0, 0)',visible:true},{bit:'1',label:'ON',numeric:'1',bulb:'#ffe17a',knob:'100',track:'#328cec',rays:8,bg:'rgba(0, 0, 0, 0)',visible:true}]);assert.equal(await loc.locator('.demo-node,.m01-card-text').count(),0);}if(c.id==='2-3'){assert.equal(await loc.locator('[data-m01-single-bit]').count(),1);assert.equal(await loc.locator('[data-m01-bit-slot]').count(),1);assert.deepEqual(await loc.locator('[data-m01-bit-option]').allTextContents(),['0','1']);assert.equal(await loc.locator('.m01-card-text').count(),0);}if(c.id==='2-4'){const rows=await loc.locator('[data-m01-bit-combination]').evaluateAll(nodes=>nodes.map(el=>({bits:el.getAttribute('data-m01-bit-combination'),direction:el.querySelector('[data-m01-direction]')?.textContent,lamps:[...el.querySelectorAll('[data-m01-compact-bit]')].map(n=>[n.getAttribute('data-m01-compact-bit'),n.querySelector('[data-m01-compact-bulb]').getAttribute('fill'),n.querySelector('[data-m01-compact-knob]').getAttribute('cx')])})));const dirs=['위쪽','오른쪽','아래쪽','왼쪽'];assert.deepEqual(rows,['00','01','10','11'].map((bits,i)=>({bits,direction:dirs[i],lamps:Array.from(bits,b=>[b,b==='1'?'#ffe17a':'#34383f',b==='1'?'52':'28'])})));assert.deepEqual(await loc.locator('[data-m01-three-combination]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-three-combination'))),['000','001','010','011','100','101','110','111']);assert.equal(await loc.locator('.m01-card-text').count(),0);}if(c.id==='2-5'){assert.deepEqual(await loc.locator('[data-m01-data-kind]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-data-kind'))),['photo','character','audio']);assert.equal(await loc.locator('[data-m01-selected-pixel]').count(),1);assert.equal(await loc.locator('[data-m01-pixel-color]').getAttribute('data-m01-pixel-color'),'255,0,0');assert.deepEqual(await loc.locator('[data-m01-data-bits]').allTextContents(),['11111111 00000000 00000000','01000001','11000000']);assert.deepEqual(await loc.locator('[data-m01-audio-sample]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-audio-sample'))),['128','192','128','64','128']);assert.equal(await loc.locator('[data-m01-character-code]').textContent(),'65');assert.equal(await loc.locator('.m01-card-text').count(),0);}if(c.id==='2-6'){assert.equal(await loc.locator('[data-m01-machine-instruction]').count(),1);assert.deepEqual(await loc.locator('[data-m01-machine-byte]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-machine-byte'))),['00000100','00000010']);assert.equal(await loc.locator('[data-m01-cpu-operation]').textContent(),'3 + 2');assert.equal(await loc.locator('[data-m01-cpu-result]').textContent(),'5');assert.equal(await loc.locator('.m01-card-text').count(),0);}if(c.id==='2-7'){assert.equal(await loc.locator('[data-m01-language-reason]').count(),1);assert.equal(await loc.locator('[data-m01-binary-example]').count(),1);assert.deepEqual(await loc.locator('[data-m01-readable-command]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-readable-command'))),['grab','move','release']);assert.equal(await loc.locator('.m01-card-text').count(),0);}if(c.id==='2-8'){assert.equal(await loc.locator('[data-m01-language-types]').count(),1);assert.deepEqual(await loc.locator('[data-m01-language]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-language'))),['C++','C#','Python']);assert.equal(await loc.locator('.m01-card-text').count(),0);}if(c.id==='2-9'){assert.equal(await loc.locator('[data-m01-robot-source-file]').count(),1);assert.equal(await loc.locator('[data-m01-source-file="Robot.cpp"]').count(),1);assert.equal(await loc.locator('[data-m01-robot-source-command]').count(),6);}if(c.id==='2-10'){assert.equal(await loc.locator('[data-m01-robot-compilation]').count(),1);assert.equal(await loc.locator('[data-m01-compiler]').count(),1);assert.equal(await loc.locator('[data-m01-compile-output="Robot.obj"]').count(),1);}if(c.id==='2-11'){assert.equal(await loc.locator('[data-m01-robot-program-execution]').count(),1);assert.equal(await loc.locator('[data-m01-execution-cpu]').count(),1);assert.equal(await loc.locator('[data-m01-execution-robot]').count(),1);assert.equal(await loc.locator('.m01-task,.m01-task-row').count(),0);}if(c.n===3){
  const picture=loc.locator('svg[data-m01-forest-lesson]');
  await picture.waitFor({state:'visible'});
  assert.equal(await picture.getAttribute('data-m01-forest-lesson'),['forestData','forestLogic','forestEncounter','forestPractice','forestReview'][c.p]);
  if(c.p<3){await picture.locator('[data-m01-map="B"]').waitFor({state:'visible'});await picture.locator('[data-visual-key="player"]').waitFor({state:'visible'});}
  if(c.p===1)assert.ok((await picture.textContent()).includes('10 − 2 = 8'));
  if(c.p===2)assert.deepEqual(await picture.locator('[data-m01-game-hp]').evaluateAll(a=>a.map(el=>el.getAttribute('data-m01-game-hp'))),['80','50']);
  if(c.p>=3){
    const rows=await picture.locator('[data-m01-hit]').evaluateAll(e=>e.map(v=>v.getAttribute('data-revealed')));
    assert.deepEqual(rows,c.p===3?['true','false','false']:['true','true','true']);
    assert.equal((await picture.textContent()).includes('20 − 30 = −10'),c.p===4);
  }
  const outside=await picture.evaluate(el=>{const b=el.getBoundingClientRect();return [...el.querySelectorAll('text')].filter(t=>{const r=t.getBoundingClientRect();return r.left<b.left-1||r.top<b.top-1||r.right>b.right+1||r.bottom>b.bottom+1;}).map(t=>t.textContent)});
  assert.deepEqual(outside,[],c.id+' visual labels within stage');
}if(c.n===2){const attrs=['cpu-introduction','cpu-game-operation','cpu-summary','ram-introduction','ram-game-memory','ram-cpu-proximity','ram-volatility',...Array(8).fill(null),'gpu-intro','gpu-pixels','gpu-parallel-demo','gpu-ai','hardware-recap'];const storageKinds=["storageIntro","storageProcess","storageMovement","storageRoles","storageSpeed","storageInstall","storageLaunch","storageStreaming"];if(c.p===7){assert.deepEqual(await loc.locator('[data-m01-program-state]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-program-state'))),['running','off','relaunch']);for(const term of ['명령 실행','전원 차단','전원을 꺼도 유지','불러오기'])assert.ok((await loc.textContent()).includes(term));}if(c.p===8){assert.deepEqual(await loc.locator('[data-m01-process]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-process'))),['installed','running']);for(const term of ['설치된 게임','실행 중인 프로그램','불러오기','명령 실행'])assert.ok((await loc.textContent()).includes(term));}if(c.p===9){assert.deepEqual(await loc.locator('[data-m01-character-position]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-character-position'))),['10','12','14']);assert.deepEqual(await loc.locator('[data-m01-position-update]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-position-update'))),['10-12','12-14']);}if(c.p===14){for(const term of ['맵 A 파일 · 마을','맵 B 데이터 · 숲'])assert.ok((await loc.textContent()).includes(term));}if(c.p===15){assert.equal(await loc.locator('[data-m01-map="B"]').count(),1);assert.equal(await loc.locator('[data-m01-pixel-zoom]').count(),0);assert.ok((await loc.textContent()).includes('맵 B · 숲'));assert.ok((await loc.textContent()).includes('Graphics Processing Unit'));assert.ok(!(await loc.textContent()).includes('픽셀'));}if(c.p===16){assert.equal(await loc.locator('[data-m01-map="B"]').count(),1);assert.equal(await loc.locator('[data-m01-pixel-zoom="6x6"] [data-m01-cell]').count(),36);const frameChange=await loc.locator('svg[data-m01-gpu-pixels]').evaluate(svg=>{const runner=svg.querySelector('[data-m01-motion]'),cell=svg.querySelector('[data-m01-cell="5-3"]'),read=t=>{svg.setCurrentTime(t);return [runner.getBoundingClientRect().x,getComputedStyle(cell).fill]};svg.pauseAnimations();try{return [read(0),read(2.9)]}finally{svg.setCurrentTime(0);svg.unpauseAnimations()}});assert.notEqual(frameChange[0][0],frameChange[1][0]);assert.notEqual(frameChange[0][1],frameChange[1][1]);}if(c.p===19){assert.deepEqual(await loc.locator('[data-m01-recap]').evaluateAll(a=>a.map(e=>e.dataset.m01Recap)),['SSD','RAM','CPU','GPU']);await loc.locator('[data-m01-map="B"]').waitFor({state:'visible'});}if(c.p>=7&&c.p<=14){assert.equal(await loc.locator('[data-m01-storage="'+storageKinds[c.p-7]+'"]').count(),1);assert.ok(await loc.locator('[data-visual-key]').count()>0);}else assert.equal(await loc.locator('[data-m01-'+attrs[c.p]+']').count(),1,c.id+' diagram '+attrs[c.p]);assert.equal(await loc.locator('.m01-task,.m01-task-row').count(),0);if(c.p===0)assert.ok(!(await loc.textContent()).includes('80 - 30'));if(c.p===2){assert.ok((await loc.textContent()).includes('Central Processing Unit'));assert.ok(await loc.locator('[data-visual-key]').count()>0);}if(c.p===3){assert.equal(await loc.locator('[data-m01-hardware="RAM"]').count(),1);assert.equal((await loc.textContent()).trim(),'RAM');assert.equal(await loc.locator('[data-m01-ram-writeback]').count(),0);}if(c.p===4)assert.equal(await loc.locator('[data-m01-ram-writeback]').count(),1);if(c.p===5)assert.equal(await loc.locator('[data-m01-motherboard]').count(),1);if(c.p===6)assert.deepEqual(await loc.locator('[data-m01-ram-power-state]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-ram-power-state'))),['on','off','restart']);if(c.p===1)assert.deepEqual(await loc.locator('[data-m01-game-hp]').evaluateAll(nodes=>nodes.map(n=>n.getAttribute('data-m01-game-hp'))),['80','50']);}if(c.id==='1-15'){for(const term of ['원하는 동작','알고리즘','프로그래밍','프로그램 실행'])assert.ok((await loc.textContent()).includes(term));assert.equal(await loc.locator('.demo-node').count(),4);}if(c.id==='1-11'){assert.equal(await loc.locator('.demo-box').count(),3);assert.equal(await loc.locator('.demo-node').count(),0);}if(c.n===0)assert.equal(await loc.locator('.m01-task,.m01-task-row').count(),0,'M01 page one contains no learner tasks');assert.equal(await loc.locator('.m01-phase-time,.demo-node.done,.demo-node.on,.demo-link.on').count(),0);const sceneStyles=await loc.locator('svg.m01-scene-svg').evaluateAll(nodes=>nodes.map(el=>({background:getComputedStyle(el).backgroundColor,labels:[...el.querySelectorAll('.m01-scene-label,.m01-scene-title,.m01-scene-small')].map(t=>getComputedStyle(t).fill)})));for(const scene of sceneStyles){assert.equal(scene.background,'rgba(0, 0, 0, 0)',c.id+' SVG backing plate');assert.ok(scene.labels.every(fill=>fill===lightInk),c.id+' SVG label contrast');}if(c.id==='1-1'){assert.equal(await loc.locator('.demo-box').count(),3);assert.equal(await loc.locator('.demo-node').count(),0);}if(['1-10','1-12','1-13'].includes(c.id)){const frames=await loc.locator('[data-m01-order-frame]').evaluateAll(nodes=>nodes.map(n=>[n.getAttribute('data-command'),n.getAttribute('data-gripper'),n.getAttribute('data-object'),n.getAttribute('data-closed'),n.querySelector('[data-m01-order-block]')?.getAttribute('data-m01-order-block')]));const expected=c.id==='1-10'?[['initial','start','start','false','start']]:c.id==='1-12'?[['grab','start','held','true','held'],['move','box','held','true','held'],['release','box','box','false','box']]:[['grab','start','held','true','held'],['release','start','start','false','start'],['move','box','start','false','start']];assert.deepEqual(frames,expected,c.id+' gripper and object execution-order states');assert.equal(await loc.locator('[data-m01-robot-order]').getAttribute('data-m01-robot-order'),c.id==='1-10'?'initial':c.id==='1-12'?'box':'start');}if(c.display!==undefined){assert.equal(await loc.locator('[data-m01-calculator]').getAttribute('data-display'),c.display);const active=await loc.locator('.m01-calc-key.pressed').evaluateAll(nodes=>nodes.map(n=>n.dataset.key).sort());assert.deepEqual(active,[...c.pressed].sort());assert.deepEqual(await loc.locator('[data-memory-index]').allTextContents(),c.memory);}}await shot(teacher,'m01-'+c.id);}
  await teacher.evaluate(()=>nav(0));await teacher.locator('#studentScreenToggle').click();for(const receiver of [popup,student])await until(receiver,()=>document.body.classList.contains('student-blackout'));await teacher.locator('#studentScreenToggle').click();for(const receiver of [popup,student])await receiver.locator('#studentPreview [data-m01-visual="1-1"]').waitFor();
  assert.equal(await teacher.evaluate(()=>buildNotesBackupData().courses.M01[128].phaseStudentVisible[0]),true);
  results.push('M01: independent foundation course, every timed phase renders, teacher narration, PowerShell/Git/Bash examples, popup/LAN, visibility and backup; transparent scene SVGs and identical-command sequence outcomes verified on all three screens');
  // Edit an actual M01 card sentence; verify text-only rendering, phase isolation, cancel/reset, persistence and receiver synchronization.
  await teacher.evaluate(()=>{nav(0);document.querySelector('#d-reset').click()});
  const originalVisualText='우리가 원하는 대로 컴퓨터를 동작시키기',editedVisualText='우리가 원하는 동작을 컴퓨터에게 시키기 <b>예시</b>';
  const m01CardText=(receiver,root)=>receiver.locator(root+' [data-m01-visual="1-1"] .m01-card-text').first();
  await teacher.locator('#visualTextEdit').click();
  await teacher.locator('#visualEditDialog[open]').waitFor();
  const textPreview=m01CardText(teacher,'#visualEditPreview'),textId=await textPreview.getAttribute('data-visual-text-id'),textInput=teacher.locator('#visualTextItems textarea[data-visual-text-edit-id="'+textId+'"]');
  assert.ok(/^t1-[a-f0-9]{8}-[a-f0-9]{8}-\d+$/.test(textId));
  assert.equal(await textInput.inputValue(),originalVisualText);
  await textPreview.click();assert.equal(await textInput.evaluate(el=>document.activeElement===el),true);
  const cardBefore=await textPreview.locator('xpath=..').getAttribute('data-visual-component');
  await textInput.fill(editedVisualText);
  assert.equal(await textPreview.textContent(),editedVisualText);assert.equal(await textPreview.locator('b').count(),0);
  assert.equal(await m01CardText(teacher,'#current').textContent(),originalVisualText);
  await shot(teacher,'m01-visual-text-edit');
  await teacher.locator('#visualHideMode').click();
  const cardToggle=teacher.locator('#visualEditItems input[data-visual-edit-id="'+cardBefore+'"]');
  await cardToggle.uncheck();await textPreview.waitFor({state:'hidden'});
  await cardToggle.check();await textPreview.waitFor({state:'visible'});assert.equal(await textPreview.textContent(),editedVisualText);
  await teacher.locator('#visualTextMode').click();assert.equal(await textInput.inputValue(),editedVisualText);
  await teacher.locator('#visualEditApply').click();
  for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview';await receiver.locator(root+' [data-m01-visual="1-1"]').getByText(editedVisualText,{exact:true}).waitFor();assert.equal(await m01CardText(receiver,root).locator('b').count(),0);}
  const expectedTextOverride=[{id:textId,text:editedVisualText}];
  assert.deepEqual(await teacher.evaluate(()=>buildNotesBackupData().courses.M01[128].visualTextOverrides),expectedTextOverride);
  assert.deepEqual(await teacher.evaluate(()=>studentPayload().slide.visualTextOverrides),expectedTextOverride);
  await teacher.locator('#d-next').click();
  assert.equal(await teacher.evaluate(()=>Object.hasOwn(studentPayload().slide,'visualTextOverrides')),false);
  await teacher.locator('#d-prev').click();assert.equal(await m01CardText(teacher,'#current').textContent(),editedVisualText);
  await teacher.locator('#visualTextEdit').click();
  assert.equal(await textInput.inputValue(),editedVisualText);
  await textInput.fill('취소할 문구');await teacher.locator('#visualEditCancel').click();
  assert.equal(await m01CardText(teacher,'#current').textContent(),editedVisualText);
  await teacher.locator('#visualTextEdit').click();
  await teacher.locator('#visualEditReset').click();assert.equal(await textPreview.textContent(),originalVisualText);
  await teacher.locator('#visualEditCancel').click();
  assert.equal(await m01CardText(teacher,'#current').textContent(),editedVisualText);
  assert.equal(await popup.locator('#visualTextEdit').count(),0);assert.equal(await student.locator('#visualTextEdit').count(),0);
  for(let i=0;i<40;i++){const disk=JSON.parse(store.readStorage()['physicalai-lecture-stepM01-v1']||'{}');if(disk[128]?.visualTextOverrides?.[0]?.text===editedVisualText)break;await new Promise(resolve=>setTimeout(resolve,100));}
  assert.deepEqual(JSON.parse(store.readStorage()['physicalai-lecture-stepM01-v1'])[128].visualTextOverrides,expectedTextOverride);
  results.push('M01 visual text editing: live preview, plain-text safety, independent hide controls, per-phase sync, cancel/reset, JSON and portable data persistence');
  // Inline SVG parts are independently editable, grouped, and synchronized without hiding the complete diagram.
  await teacher.evaluate(()=>{nav(2);document.querySelector('#d-reset').click();for(let i=0;i<5;i++)document.querySelector('#d-next').click();});
  await teacher.locator('#visualEdit').click();await teacher.locator('#visualEditDialog[open]').waitFor();
  const svgPreview=teacher.locator('#visualEditPreview [data-m01-ram-cpu-proximity]');
  const cpuGroup=svgPreview.locator('[data-visual-key="cpu-socket"]'),signalGroup=svgPreview.locator('[data-visual-key="signal-paths"]'),ramGroup=svgPreview.locator('[data-visual-key="ram-slot-one"]');
  const boardPart=svgPreview.locator('[data-visual-key="board"]'),boardText=svgPreview.locator('[data-visual-key="board-label"]');
  assert.equal(await svgPreview.locator('rect[x="109"],rect[x="842"],path[d^="M854"]').count(),0);
  const partIds=await Promise.all([cpuGroup,signalGroup,ramGroup,boardPart,boardText].map(el=>el.getAttribute('data-visual-component')));
  assert.equal(new Set(partIds).size,5);assert.ok(partIds.every(id=>/^v1-[a-f0-9]{8}-svgpart-/.test(id)));
  const svgToggle=id=>teacher.locator('#visualEditItems input[data-visual-edit-id="'+id+'"]');
  const motherboardId=await svgPreview.locator('[data-visual-key="motherboard"]').getAttribute('data-visual-component');
  const motherboardToggle=teacher.locator('#visualEditItems button[data-visual-branch="'+motherboardId+'"]');
  assert.equal(await motherboardToggle.getAttribute('aria-expanded'),'false');
  await motherboardToggle.click();
  await svgToggle(partIds[1]).waitFor({state:'visible'});
  await svgToggle(partIds[1]).uncheck();await signalGroup.waitFor({state:'hidden'});await cpuGroup.waitFor({state:'visible'});await ramGroup.waitFor({state:'visible'});await svgPreview.waitFor({state:'visible'});
  await boardText.click();assert.equal(await svgToggle(partIds[4]).isChecked(),false);await boardText.waitFor({state:'hidden'});await boardPart.waitFor({state:'visible'});
  const linePart=signalGroup.locator('path').first(),lineId=await linePart.getAttribute('data-visual-component');
  const treeButton=id=>teacher.locator('#visualEditItems button[data-visual-branch="'+id+'"]');
  const checkVisualChildren=async(id,state)=>{
    const values=await teacher.locator('#visual-child-'+id+' input[data-visual-edit-id]').evaluateAll(nodes=>nodes.map(el=>el.checked));
    assert.ok(values.length>0);assert.ok(values.every(v=>v===state),'child checkboxes follow their group');
  };
  await checkVisualChildren(partIds[1],false);
  await teacher.locator('#visualCollapseAll').click();assert.equal(await svgToggle(partIds[1]).isVisible(),false);
  await teacher.locator('#visualExpandAll').click();await svgToggle(lineId).waitFor({state:'visible'});
  await treeButton(partIds[1]).click();await svgToggle(lineId).waitFor({state:'hidden'});
  assert.equal(await treeButton(partIds[1]).getAttribute('aria-expanded'),'false');assert.equal(await signalGroup.isVisible(),false);
  await treeButton(partIds[1]).click();await svgToggle(lineId).waitFor({state:'visible'});
  assert.equal(await svgToggle(lineId).isChecked(),false);
  await svgToggle(lineId).check();await linePart.waitFor({state:'visible'});
  assert.equal(await svgToggle(partIds[1]).evaluate(el=>el.indeterminate),true);
  await signalGroup.locator('path').nth(1).waitFor({state:'hidden'});
  await svgToggle(partIds[1]).click();await signalGroup.waitFor({state:'hidden'});
  await svgToggle(partIds[1]).check();await signalGroup.waitFor({state:'visible'});await checkVisualChildren(partIds[1],true);
  await svgToggle(lineId).uncheck();await linePart.waitFor({state:'hidden'});await signalGroup.locator('path').nth(1).waitFor({state:'visible'});
  await svgToggle(partIds[2]).uncheck();await ramGroup.waitFor({state:'hidden'});await svgPreview.locator('[data-visual-key="ram-slot-two"]').waitFor({state:'visible'});
  await shot(teacher,'m01-svg-element-editor');
  await teacher.locator('#visualEditApply').click();
  for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview',pic=receiver.locator(root+' [data-m01-ram-cpu-proximity]');await pic.waitFor({state:'visible'});await pic.locator('[data-visual-key="ram-slot-one"]').waitFor({state:'hidden'});await pic.locator('[data-visual-key="ram-slot-two"]').waitFor({state:'visible'});await pic.locator('[data-visual-key="board-label"]').waitFor({state:'hidden'});await pic.locator('[data-visual-key="signal-paths"] path').first().waitFor({state:'hidden'});await pic.locator('[data-visual-key="signal-paths"] path').nth(1).waitFor({state:'visible'});}
  const svgSaved=[partIds[4],lineId,partIds[2]];
  assert.deepEqual(await teacher.evaluate(()=>buildNotesBackupData().courses.M01[146].hiddenVisuals),svgSaved);
  await teacher.locator('#d-next').click();await teacher.locator('#visualEdit').click();
  const otherSvg=teacher.locator('#visualEditPreview [data-m01-ram-volatility]'),otherGroup=otherSvg.locator('[data-m01-ram-power-state="off"]'),otherId=await otherGroup.getAttribute('data-visual-component');
  assert.ok(/^v1-[a-f0-9]{8}-svgpart-/.test(otherId));await svgToggle(otherId).uncheck();await otherGroup.waitFor({state:'hidden'});await otherSvg.locator('[data-m01-ram-power-state="on"]').waitFor({state:'visible'});
  await checkVisualChildren(otherId,false);
  await teacher.locator('#visualEditCancel').click();await teacher.locator('#current [data-m01-ram-power-state="off"]').waitFor({state:'visible'});
  await teacher.locator('#visualEdit').click();
  const restartId=await otherSvg.locator('[data-m01-ram-power-state="restart"]').getAttribute('data-visual-component');
  const assertCentered=async pic=>{
    const geometry=await pic.evaluate(svg=>{
      const a=svg.getBoundingClientRect(),b=svg.querySelector('[data-m01-ram-power-state="on"]').getBoundingClientRect();
      return {dx:b.left+b.width/2-a.left-a.width/2,dy:b.top+b.height/2-a.top-a.height/2,width:b.width,viewBox:svg.getAttribute('viewBox')};
    });
    assert.ok(geometry.width>0&&Math.abs(geometry.dx)<2&&Math.abs(geometry.dy)<2,'remaining drawing center '+JSON.stringify(geometry));
    return geometry.viewBox;
  };
  const fullBox=await otherSvg.getAttribute('viewBox');
  await svgToggle(otherId).uncheck();await svgToggle(restartId).uncheck();
  assert.equal(await otherSvg.locator('[data-visual-between]').count(),2);
  assert.equal(await otherSvg.locator('[data-visual-between]:visible').count(),0);
  const centeredBox=await assertCentered(otherSvg);
  assert.notEqual(centeredBox,fullBox);
  await teacher.evaluate(()=>{const p=document.getElementById('visualEditPreview');fit(p);fit(p)});
  assert.equal(await assertCentered(otherSvg),centeredBox);
  await teacher.locator('#visualTextMode').click();await teacher.locator('#visualEditItems').waitFor({state:'hidden'});
  await teacher.locator('#visualHideMode').click();await checkVisualChildren(restartId,false);
  await shot(teacher,'visual-hierarchy-centered');
  await teacher.locator('#visualEditApply').click();
  for(const receiver of [teacher,popup,student]){
    const root=receiver===teacher?'#current':'#studentPreview',pic=receiver.locator(root+' [data-m01-ram-volatility]');
    await pic.locator('[data-m01-ram-power-state="on"]').waitFor({state:'visible'});
    await pic.locator('[data-m01-ram-power-state="restart"]').waitFor({state:'hidden'});
    await assertCentered(pic);
  }
  assert.deepEqual(await teacher.evaluate(()=>buildNotesBackupData().courses.M01[146].hiddenVisuals),[...svgSaved,otherId,restartId]);
  await teacher.locator('#visualEdit').click();await checkVisualChildren(otherId,false);await checkVisualChildren(restartId,false);
  await teacher.locator('#visualEditReset').click();
  assert.equal(await otherSvg.getAttribute('viewBox'),fullBox);await checkVisualChildren(otherId,true);
  assert.equal(await otherSvg.locator('[data-visual-between]:visible').count(),2);
  await teacher.locator('#visualEditApply').click();
  for(const receiver of [teacher,popup,student]){
    const root=receiver===teacher?'#current':'#studentPreview';
    await receiver.locator(root+' [data-m01-ram-power-state="restart"]').waitFor({state:'visible'});
  }
  results.push('Visual hierarchy: collapse and expand, partial restore, compact backup and centered preview/teacher/student stages');
  await teacher.locator('#d-prev').click();await teacher.locator('#visualEdit').click();assert.equal(await svgToggle(partIds[2]).isChecked(),false);assert.equal(await svgToggle(lineId).isChecked(),false);
  await teacher.locator('#visualEditReset').click();await ramGroup.waitFor({state:'visible'});await boardText.waitFor({state:'visible'});await linePart.waitFor({state:'visible'});
  await teacher.locator('#visualEditApply').click();
  for(const receiver of [teacher,popup,student]){const root=receiver===teacher?'#current':'#studentPreview';await receiver.locator(root+' [data-visual-key="ram-slot-one"]').waitFor({state:'visible'});}
  results.push('Inline SVG independent group, shape, line and text selection: preview, sibling isolation, popup/LAN sync, backup, phase isolation, cancel/reset');



  await teacher.locator('#end').click();
  await until(teacher, () => !!document.querySelector('#start'));
  assert.equal(popup.isClosed(), true);
  results.push('Lecture end closes popup');
  await teacher.locator('#glassQuality select').selectOption('lite');
  await until(teacher, () => document.documentElement.dataset.glassQuality === 'lite' && !document.querySelector('[data-glass-ready]'));
  await checkDark(teacher, 'body', darkBG, lightInk);
  await checkDark(teacher, '.panel', darkSurface, lightInk);
  await shot(teacher, '10-lite', true);
  await teacher.reload();
  await login(teacher);
  await until(teacher, () => document.querySelector('#homeNotesText').textContent.includes('Liquid Glass persistence test'));
  assert.deepEqual(await teacher.evaluate(()=>readEdits(storageFor('M01'))[0].visualTextOverrides),expectedTextOverride);
  await teacher.locator('#homeNotesText [data-note-reference]').click();await teacher.waitForFunction(()=>document.querySelector('#noteReferenceImage').naturalWidth===4);await teacher.locator('#closeNoteReference').click();
  results.push('Teacher reference image and quote restored from Portable data after reload');
  results.push('Lightweight mode persisted; Portable data restored after reload');
  await teacher.setViewportSize({ width: 390, height: 844 });
  await shot(teacher, '11-mobile', true);
  assert.equal(await teacher.evaluate(() => document.documentElement.scrollWidth > innerWidth), false);
  results.push('390px responsive layout without horizontal overflow');
  const reduced = await browser.newContext({ reducedMotion: 'reduce' });
  const reducedPage = await reduced.newPage(); await reducedPage.goto(base);
  await until(reducedPage, () => document.documentElement.dataset.glassQuality === 'lite');
  results.push('Reduced motion automatically selects lightweight rendering');
  await reduced.close();
  const noGL = await browser.newContext();
  await noGL.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) { return type === 'webgl2' ? null : getContext.call(this, type, ...args); };
  });
  const fallback = await noGL.newPage(); await login(fallback);
  await until(fallback, () => document.documentElement.dataset.glassQuality === 'lite');
  assert.equal(await fallback.locator('#glassQuality option[value=full]').isDisabled(), true);
  await checkDark(fallback, 'body', darkBG, lightInk);
  await checkDark(fallback, '.panel', darkSurface, lightInk);
  await shot(fallback, '12-no-webgl');
  await noGL.close();
  results.push('Unavailable WebGL2 keeps fully functional readable CSS UI');
  const low = await browser.newContext();
  await low.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', { value: 4 }));
  const lowPage = await low.newPage(); await lowPage.goto(base);
  await until(lowPage, () => document.documentElement.dataset.glassQuality === 'lite');
  await low.close(); results.push('Four-core PC automatically selects lightweight mode');
  await teacher.setViewportSize({ width: 1440, height: 1000 });
  if (nativeWebGL) {
    await teacher.locator('#glassQuality select').selectOption('full');
    await until(teacher, () => !!document.querySelector('[data-glass-ready]'));
    await teacher.evaluate(() => document.dispatchEvent(new Event('webglcontextlost')));
    await until(teacher, () => document.documentElement.dataset.glassQuality === 'lite' && !document.querySelector('[data-glass-ready]'));
    results.push('GPU context loss restores lightweight surfaces without losing the lesson');
  }
  results.push('Reference dark palette verified by computed CSS in login, home, workspace, slide, dialogs, whiteboard, lightweight and no-WebGL modes');
  assert.deepEqual(errors, []);
  assert.deepEqual(external, []);
  assert.deepEqual(failed, []);
  console.log(JSON.stringify({ passed: results, sceneCount: sceneReport.length, errors, external, failed, dataDir, output }, null, 2));
} catch (error) {
  await shot(teacher, 'failure', true).catch(() => {});
  console.error(JSON.stringify({ passed: results, errors, failed, external }, null, 2));
  throw error;
} finally {
  await writeFile(join(output, 'results.json'), JSON.stringify({ passed: results, errors, external, failed, dataDir }, null, 2));
  await browser.close(); await app.close();
}
