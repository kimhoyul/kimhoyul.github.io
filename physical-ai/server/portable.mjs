import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { readFile } from 'node:fs/promises';
import { createLectureServer } from './server.mjs';
import { createPortableStore, lanInterfaces, VERSION } from './portable-support.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataDir = resolve(process.env.LECTURE_DATA_DIR || resolve(root, '../../data'));
const controlKey = process.env.LECTURE_CONTROL_KEY || '';
if (!/^[a-f0-9]{64}$/.test(controlKey)) throw Error('Lecture Studio.exe에서 실행하세요.');
let settings = { port: 8787 };
try { settings = JSON.parse((await readFile(resolve(dataDir, 'settings.json'), 'utf8')).replace(/^\uFEFF/, '')); }
catch (error) { if (error.code !== 'ENOENT') throw Error('공용 data/settings.json 파일을 확인하세요.'); }
if (!Number.isInteger(settings.port) || settings.port < 1024 || settings.port > 65535) throw Error('포트는 1024~65535로 설정하세요.');
const store = await createPortableStore(dataDir);
let closing = false;
const stop = async () => { if (closing) return; closing = true; await live.close(); process.exit(0); };
// Temporary local-only testing feature; set LECTURE_TEST_LOGIN=0 before starting the launcher to disable.
const live = createLectureServer({ portable: { store, staticRoot: root, controlKey, interfaces: lanInterfaces, shutdown: stop, testLogin: process.env.LECTURE_TEST_LOGIN !== '0' } });
live.server.on('error', error => {
  console.error(error.code === 'EADDRINUSE' ? '8787 또는 설정한 포트가 사용 중입니다. 다른 실행 창을 종료하거나 공용 data/settings.json의 port를 변경하세요.' : '서버를 시작할 수 없습니다: ' + error.code);
  process.exit(1);
});
live.server.listen(settings.port, '::', () => {
  console.log(JSON.stringify({ event: 'ready', port: settings.port, version: VERSION }));
});
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, stop);
// A closed launcher pipe stops the server even if the launcher is killed.
process.stdin.resume(); process.stdin.on('end', stop); process.stdin.on('error', stop);
