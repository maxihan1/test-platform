import type { Page } from '@playwright/test';

import { API, 접근토큰 } from './api.helper.js';

const PNG =
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAACXBIWXMAAAABAAAAAQBPJcTWAAAAEElEQVR4nGNgqGfAjoaWBABofB/BxrsbhAAAAABJRU5ErkJggg==';
const WEBP =
  'UklGRjgAAABXRUJQVlA4ICwAAADQAQCdASoIAAgAAgA0JaACdLoB+AADsAD+8Oj3/yC5YXXI1/5sCua5+agAAA==';
const 소리MP4 =
  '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';
const 무음MP4 =
  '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';

export interface 첨부파일 {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

export function 그림파일(이름 = 'tc.png'): 첨부파일 {
  return { name: 이름, mimeType: 'image/png', buffer: Buffer.from(PNG, 'base64') };
}

export function webp파일(): 첨부파일 {
  return { name: 'tc.webp', mimeType: 'image/webp', buffer: Buffer.from(WEBP, 'base64') };
}

export function 소리영상파일(): 첨부파일 {
  return { name: 'tc-sound.mp4', mimeType: 'video/mp4', buffer: Buffer.from(소리MP4, 'base64') };
}

export function 무음영상파일(): 첨부파일 {
  return { name: 'tc-silent.mp4', mimeType: 'video/mp4', buffer: Buffer.from(무음MP4, 'base64') };
}

export function 크기그림파일(바이트: number): 첨부파일 {
  const 그림 = Buffer.from(PNG, 'base64');
  if (바이트 < 그림.length) throw new Error(`그림 파일은 ${String(그림.length)} 바이트보다 작게 만들 수 없다`);
  return { name: 'tc-big.png', mimeType: 'image/png', buffer: Buffer.concat([그림, Buffer.alloc(바이트 - 그림.length)]) };
}

export async function 미디어올리기(page: Page, 파일: 첨부파일): Promise<string> {
  const 받음 = await page.request.post('/api/v2/media', {
    headers: { Authorization: `Bearer ${await 접근토큰(page)}` },
    multipart: { file: 파일 },
  });
  if (!받음.ok()) throw new Error(`미디어 올리기가 ${String(받음.status())} 로 끝났다: ${(await 받음.text()).slice(0, 200)}`);
  const 미디어 = (await 받음.json()) as { id: string; url: string | null };
  let 처리됨 = 미디어.url !== null;
  let 횟수 = 0;
  while (!처리됨 && 횟수 < 20) {
    await new Promise((r) => setTimeout(r, 500));
    횟수 += 1;
    처리됨 = ((await API(page, 'GET', `/api/v1/media/${미디어.id}`)) as { url: string | null }).url !== null;
  }
  if (!처리됨) throw new Error(`미디어 ${미디어.id} 처리가 10초 안에 끝나지 않았다`);
  return 미디어.id;
}

export async function 처리전영상올리기(page: Page): Promise<string> {
  const 받음 = await page.request.post('/api/v2/media', {
    headers: { Authorization: `Bearer ${await 접근토큰(page)}` },
    multipart: { file: { ...무음영상파일(), name: 'tc-explore.mp4' } },
  });
  if (!받음.ok()) throw new Error(`영상 올리기가 ${String(받음.status())} 로 끝났다: ${(await 받음.text()).slice(0, 200)}`);
  return ((await 받음.json()) as { id: string }).id;
}

export function 작은그림(): 첨부파일 {
  const 그림 = 'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAIAAACQkWg2AAAAFklEQVR4nGM4EaBBEmIY1TCqYfhqAAC/xkAQB0UFtwAAAABJRU5ErkJggg==';
  return { name: 'tc-noalt.png', mimeType: 'image/png', buffer: Buffer.from(그림, 'base64') };
}

const 표 = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k += 1) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});

function 순환검사(자료: Buffer): number {
  let c = 0xffffffff;
  for (const b of 자료) c = 표[(c ^ b) & 0xff]! ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function 그대로압축(자료: Buffer): Buffer {
  const 조각들: Buffer[] = [Buffer.from([0x78, 0x01])];
  for (let at = 0; at < 자료.length; at += 65535) {
    const 끝 = Math.min(at + 65535, 자료.length);
    const 머리 = Buffer.alloc(5);
    머리[0] = 끝 === 자료.length ? 1 : 0;
    머리.writeUInt16LE(끝 - at, 1);
    머리.writeUInt16LE(~(끝 - at) & 0xffff, 3);
    조각들.push(머리, 자료.subarray(at, 끝));
  }
  let a = 1;
  let b = 0;
  for (const x of 자료) {
    a = (a + x) % 65521;
    b = (b + a) % 65521;
  }
  const 꼬리 = Buffer.alloc(4);
  꼬리.writeUInt32BE(((b << 16) | a) >>> 0);
  조각들.push(꼬리);
  return Buffer.concat(조각들);
}

function 덩어리(종류: string, 자료: Buffer): Buffer {
  const 길이 = Buffer.alloc(4);
  길이.writeUInt32BE(자료.length);
  const 이름 = Buffer.from(종류, 'ascii');
  const 검사 = Buffer.alloc(4);
  검사.writeUInt32BE(순환검사(Buffer.concat([이름, 자료])));
  return Buffer.concat([길이, 이름, 자료, 검사]);
}

export function 큰그림파일(종류: 'png' | 'gif', 바이트: number): 첨부파일 {
  if (종류 === 'gif') {
    const 머리 = Buffer.from('R0lGODlhAQABAIAAAP///wAAACH5BAEAAAAALAAAAAABAAEAAAICRAEAOw==', 'base64');
    const 꼬리 = 머리.subarray(머리.length - 1);
    const 블록들: Buffer[] = [];
    let 남은 = 바이트;
    while (남은 > 0) {
      const 조각 = Buffer.alloc(255, 0x41);
      블록들.push(Buffer.from([255]), 조각);
      남은 -= 256;
    }
    const 주석 = Buffer.concat([Buffer.from([0x21, 0xfe]), ...블록들, Buffer.from([0])]);
    return { name: 'tc-big.gif', mimeType: 'image/gif', buffer: Buffer.concat([머리.subarray(0, 머리.length - 1), 주석, 꼬리]) };
  }
  const 변 = Math.ceil(Math.sqrt(바이트 / 3)) + 1;
  const 줄 = 변 * 3 + 1;
  const 화소 = Buffer.alloc(줄 * 변);
  for (let i = 0; i < 화소.length; i += 1) 화소[i] = (i * 2654435761) >>> 24;
  for (let y = 0; y < 변; y += 1) 화소[y * 줄] = 0;
  const 정보 = Buffer.alloc(13);
  정보.writeUInt32BE(변, 0);
  정보.writeUInt32BE(변, 4);
  정보.set([8, 2, 0, 0, 0], 8);
  const 몸 = Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    덩어리('IHDR', 정보),
    덩어리('IDAT', 그대로압축(화소)),
    덩어리('IEND', Buffer.alloc(0)),
  ]);
  return { name: 'tc-big.png', mimeType: 'image/png', buffer: 몸 };
}
