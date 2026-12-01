import { randomBytes, scrypt as derive, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { pathToFileURL } from 'node:url';

const scrypt = promisify(derive);
const options = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(password) {
  if (typeof password !== 'string' || password.length < 12 || password.length > 256)
    throw new Error('비밀번호는 12~256자로 입력하세요.');
  const salt = randomBytes(16).toString('hex');
  const key = await scrypt(password, salt, 64, options);
  return `scrypt-v1:${salt}:${key.toString('hex')}`;
}
export function validHash(hash) {
  return /^scrypt-v1:[a-f0-9]{32}:[a-f0-9]{128}$/.test(hash || '');
}
export async function verifyPassword(password, hash) {
  if (!validHash(hash) || typeof password !== 'string' || password.length > 256) return false;
  const [, salt, expected] = hash.split(':');
  const actual = await scrypt(password, salt, 64, options);
  return timingSafeEqual(actual, Buffer.from(expected, 'hex'));
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  // Raw TTY input keeps the plaintext out of terminal output and shell history.
  if (!process.stdin.isTTY) throw new Error('직접 터미널에서 실행하세요.');
  process.stdout.write('새 강사 비밀번호 (12자 이상, 화면에 표시되지 않음): ');
  process.stdin.setRawMode(true);
  process.stdin.setEncoding('utf8');
  process.stdin.resume();
  let password = '';
  process.stdin.on('data', async chunk => {
    for (const char of chunk) {
      if (char === '\u0003') { process.stdin.setRawMode(false); process.exit(130); }
      if (char === '\r' || char === '\n') {
        process.stdin.setRawMode(false); process.stdin.pause();
        try { console.log('\nTEACHER_PASSWORD_HASH=' + await hashPassword(password)); }
        catch (error) { console.error('\n' + error.message); process.exitCode = 1; }
        password = ''; return;
      }
      if (char === '\u007f' || char === '\b') password = password.slice(0, -1);
      else if (char >= ' ' && password.length < 256) password += char;
    }
  });
}
