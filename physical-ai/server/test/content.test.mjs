import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';

const page = await readFile(new URL('../../index.html', import.meta.url), 'utf8');
test('all six courses, 86 scenes and embedded images are identical to v0.11.22', () => {
  const courses = /const COURSES = (.*);/.exec(page)[1], images = /const IMAGES = (.*);/.exec(page)[1];
  const hash = text => createHash('sha256').update(text).digest('hex');
  assert.equal(hash(courses), '2db9f14fbcbea850b7e4856ed1212b763089f62f446b0990c4311c51e3bdde52');
  assert.equal(hash(images), '5cd53f7a8a1fe05bbd63224ce62c403ff72814f80742d569bdfcc5606320432c');
  const data = JSON.parse(courses); assert.equal(data.length, 6); assert.equal(data.reduce((sum, row) => sum + row.slides.length, 0), 86);
});
test('lecture rendering has no external script, font, stylesheet or image dependencies', () => {
  assert.deepEqual([...page.matchAll(/<script\s+src="([^"]+)"/g)].map(row => row[1]), ['live-config.js', 'live-client.js']);
  assert.equal(/<(?:img|script|link)\b[^>]*(?:src|href)=["']https?:/i.test(page), false);
  assert.equal(/@import|@font-face/.test(page), false);
});

test('local presentation opens a normal popup directly and does not require app mode', () => {
  assert.equal(/--app=|studentAppModal|showStudentAppDialog|BroadcastChannel\('physicalai-student-app-v1'\)/.test(page), false);
  const fn = name => page.split('\n').find(line => line.startsWith('function ' + name + '('));
  const check = new Function(fn('openStudent') + '\n' + fn('start') + '\n' + fn('end') + '\n' + "\nlet teacherInkScene='',view='home',startedAt=0,studentWindow=null,popupAck=0,popupStudentProtocol=0,popupWarned=false,connected=false;\nconst STUDENT_PROTOCOL=6,STUDENT_VERSION='0.12.2',location={href:'http://localhost:8787/'};\nlet opens=0,focus=0,closed=0,sent=0,upgraded=0,blocked=false,messages=[];\nconst window={open(url,name,features){opens++;if(blocked)return null;if(!url.endsWith('?v=0.12.2#student')||!features.includes('popup=yes'))throw Error('popup URL or features');return {closed:false,focus(){focus++},close(){this.closed=true;closed++}}}};\nfunction renderTeacher(){} function renderHome(){} function tick(){} function updateStatus(){} function notify(m){messages.push(m)} function send(){sent++} function updatePopupStudent(){upgraded++}\nstart();if(opens!==1||view!=='teacher')throw Error('start');\nopenStudent();if(opens!==1||focus!==1||sent!==1)throw Error('reuse');\nconnected=true;openStudent();if(upgraded!==1)throw Error('upgrade');\nend();if(closed!==1||studentWindow!==null||view!=='home')throw Error('end');\nblocked=true;start();if(opens!==2||studentWindow!==null||!messages[0].includes('팝업이 차단'))throw Error('blocked');\nreturn true;" );
  assert.equal(check(), true);
});
