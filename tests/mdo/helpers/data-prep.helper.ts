import type { Page } from '@playwright/test';

import { 관리토큰받기 } from './admin-api.helper.js';
import { 고유이름 } from './signup.helper.js';

export interface 만든해시태그 {
  이름: string;
  글번호: string;
}

const 검사표 = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function crc32(글: Buffer): number {
  let c = 0xffffffff;
  for (const b of 글) c = (검사표[(c ^ b) & 0xff] ?? 0) ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function 압축없이(글: Buffer): Buffer {
  let a = 1;
  let b = 0;
  for (const x of 글) {
    a = (a + x) % 65521;
    b = (b + a) % 65521;
  }
  const 머리 = Buffer.from([0x78, 0x01, 0x01, 글.length & 0xff, (글.length >> 8) & 0xff, ~글.length & 0xff, (~글.length >> 8) & 0xff]);
  const 꼬리 = Buffer.alloc(4);
  꼬리.writeUInt32BE(((b << 16) | a) >>> 0);
  return Buffer.concat([머리, 글, 꼬리]);
}

function 덩이(종류: string, 내용: Buffer): Buffer {
  const 머리 = Buffer.from(종류, 'latin1');
  const 길이 = Buffer.alloc(4);
  길이.writeUInt32BE(내용.length);
  const 검사 = Buffer.alloc(4);
  검사.writeUInt32BE(crc32(Buffer.concat([머리, 내용])) >>> 0);
  return Buffer.concat([길이, 머리, 내용, 검사]);
}

export function PNG만들기(바이트수?: number): Buffer {
  const 머리정보 = Buffer.alloc(13);
  머리정보.writeUInt32BE(4, 0);
  머리정보.writeUInt32BE(4, 4);
  머리정보.writeUInt8(8, 8);
  머리정보.writeUInt8(2, 9);
  const 줄 = Buffer.concat([Buffer.from([0]), Buffer.alloc(12, 0x7f)]);
  const 그림 = 압축없이(Buffer.concat([줄, 줄, 줄, 줄]));
  const 서명 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const 앞 = Buffer.concat([서명, 덩이('IHDR', 머리정보), 덩이('IDAT', 그림)]);
  const 끝 = 덩이('IEND', Buffer.alloc(0));
  if (바이트수 === undefined) return Buffer.concat([앞, 끝]);
  const 채울길이 = 바이트수 - 앞.length - 끝.length - 12;
  if (채울길이 < 0) throw new Error(`PNG 를 ${바이트수} 바이트로 만들 수 없다 — 최소 ${앞.length + 끝.length + 12} 바이트`);
  return Buffer.concat([앞, 덩이('tEXt', Buffer.concat([Buffer.from('Comment\0', 'latin1'), Buffer.alloc(채울길이 - 8, 0x61)])), 끝]);
}

export async function 해시태그만들기(page: Page): Promise<만든해시태그> {
  const 이름 = 고유이름('tctag');
  const 응답 = await page.request.post('/api/v1/statuses', {
    headers: { Authorization: `Bearer ${await 관리토큰받기(page)}` },
    form: { status: `자동 테스트 해시태그 #${이름}`, visibility: 'private' },
  });
  if (!응답.ok()) throw new Error(`해시태그 글 만들기 실패 — ${응답.status()} ${(await 응답.text()).slice(0, 200)}`);
  const 글 = (await 응답.json()) as { id: string };
  return { 이름, 글번호: 글.id };
}

export async function 글지우기(page: Page, 글번호: string): Promise<void> {
  const 응답 = await page.request.delete(`/api/v1/statuses/${글번호}`, { headers: { Authorization: `Bearer ${await 관리토큰받기(page)}` } });
  if (!응답.ok() && 응답.status() !== 404) throw new Error(`해시태그 글 삭제 실패 — ${응답.status()}`);
}

function 두자리(수: number): string {
  return String(수).padStart(2, '0');
}

export function 날짜글(더할날: number): string {
  const 날 = new Date(Date.now() + 더할날 * 86_400_000);
  return `${날.getFullYear()}-${두자리(날.getMonth() + 1)}-${두자리(날.getDate())}`;
}

export function 일시글(더할날: number): string {
  return `${날짜글(더할날)}T10:00`;
}

export function 짧은코드만들기(글자수: number): string {
  const 머리 = 고유이름('tc');
  if (글자수 > 머리.length) return `${머리}${'x'.repeat(글자수 - 머리.length)}`;
  const 글자들 = 'abcdefghijklmnopqrstuvwxyz0123456789';
  return Array.from({ length: 글자수 }, (_, 자리) => 글자들[Math.floor(Math.random() * (자리 === 0 ? 26 : 글자들.length))]).join('');
}

export function 글자채우기(머리말: string, 글자수: number): string {
  const 머리 = `${고유이름(머리말)} `;
  if (글자수 <= 머리.length) return 머리.slice(0, 글자수);
  return `${머리}${'가'.repeat(글자수 - 머리.length)}`;
}
