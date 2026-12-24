// 서버가 받는 크기(4MiB)를 넘는 PNG 를 가로세로 절반으로 줄인다. 게임 화면은 무손실이라 해상도가 높으면 한 장이 이 상한을 넘는다 (작성-통로 "screenshots")
import { crc32, deflateSync, inflateSync } from 'node:zlib';

/** 서버 `authoring/screenshotRoutes.ts` 의 사진상한과 같다 */
export const 그림상한 = 4 * 1024 * 1024;
const 머리 = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
export const PNG인가 = (그림: Buffer): boolean => 그림.subarray(0, 8).equals(머리);

interface 픽셀 { 가로: number; 세로: number; 채널: 3 | 4; 값: Buffer }

// ponytail: 게임 엔진이 내는 8비트 RGB · RGBA 만 푼다. 다른 형식이 상한을 넘으면 그림 없이 저장된다
function 풀기(그림: Buffer): 픽셀 {
  const [가로, 세로, 깊이, 색, 겹침] = [그림.readUInt32BE(16), 그림.readUInt32BE(20), 그림[24], 그림[25], 그림[28]];
  if (깊이 !== 8 || (색 !== 2 && 색 !== 6) || 겹침 !== 0) throw new Error('화면 그림이 4MiB 를 넘는데 줄일 수 없는 PNG 형식이다');
  const 조각: Buffer[] = [];
  for (let i = 8; i + 12 <= 그림.length; ) {
    const 길이 = 그림.readUInt32BE(i);
    if (그림.toString('latin1', i + 4, i + 8) === 'IDAT') 조각.push(그림.subarray(i + 8, i + 8 + 길이));
    i += 12 + 길이;
  }
  const 날 = inflateSync(Buffer.concat(조각));
  const 채널 = 색 === 2 ? 3 : 4;
  const 폭 = 가로 * 채널;
  const 값 = Buffer.alloc(폭 * 세로);
  for (let y = 0; y < 세로; y += 1) {
    const 필터 = 날[y * (폭 + 1)]!;
    for (let x = 0; x < 폭; x += 1) {
      const 왼 = x >= 채널 ? 값[y * 폭 + x - 채널]! : 0;
      const 위 = y > 0 ? 값[(y - 1) * 폭 + x]! : 0;
      const 왼위 = x >= 채널 && y > 0 ? 값[(y - 1) * 폭 + x - 채널]! : 0;
      const [a, b, c] = [Math.abs(위 - 왼위), Math.abs(왼 - 왼위), Math.abs(왼 + 위 - 2 * 왼위)];
      const 더할 = 필터 === 1 ? 왼 : 필터 === 2 ? 위 : 필터 === 3 ? (왼 + 위) >> 1 : 필터 === 4 ? (a <= b && a <= c ? 왼 : b <= c ? 위 : 왼위) : 0;
      값[y * 폭 + x] = 날[y * (폭 + 1) + 1 + x]! + 더할;
    }
  }
  return { 가로, 세로, 채널, 값 };
}

/** 가로세로를 절반으로. 네 칸의 평균을 낸다 */
function 절반({ 가로, 세로, 채널, 값 }: 픽셀): 픽셀 {
  const [w, h] = [Math.max(1, 가로 >> 1), Math.max(1, 세로 >> 1)];
  const 새 = Buffer.alloc(w * h * 채널);
  const 칸 = (x: number, y: number, k: number): number => 값[(Math.min(y, 세로 - 1) * 가로 + Math.min(x, 가로 - 1)) * 채널 + k]!;
  for (let y = 0; y < h; y += 1) for (let x = 0; x < w; x += 1) for (let k = 0; k < 채널; k += 1) 새[(y * w + x) * 채널 + k] = (칸(2 * x, 2 * y, k) + 칸(2 * x + 1, 2 * y, k) + 칸(2 * x, 2 * y + 1, k) + 칸(2 * x + 1, 2 * y + 1, k)) >> 2;
  return { 가로: w, 세로: h, 채널, 값: 새 };
}

export function PNG만들기({ 가로, 세로, 채널, 값 }: 픽셀): Buffer {
  const 폭 = 가로 * 채널;
  const 날 = Buffer.alloc((폭 + 1) * 세로);
  for (let y = 0; y < 세로; y += 1) {
    날[y * (폭 + 1)] = 1; // 왼쪽 칸과의 차이로 적는다. 그대로 적는 것보다 훨씬 작다
    for (let x = 0; x < 폭; x += 1) 날[y * (폭 + 1) + 1 + x] = 값[y * 폭 + x]! - (x >= 채널 ? 값[y * 폭 + x - 채널]! : 0);
  }
  const 조각 = (이름: string, 몸: Buffer): Buffer => {
    const 글 = Buffer.concat([Buffer.from(이름, 'latin1'), 몸]);
    const [길이, 검사] = [Buffer.alloc(4), Buffer.alloc(4)];
    길이.writeUInt32BE(몸.length);
    검사.writeUInt32BE(crc32(글));
    return Buffer.concat([길이, 글, 검사]);
  };
  const 크기 = Buffer.alloc(13);
  크기.writeUInt32BE(가로, 0);
  크기.writeUInt32BE(세로, 4);
  크기.set([8, 채널 === 3 ? 2 : 6, 0, 0, 0], 8);
  return Buffer.concat([머리, 조각('IHDR', 크기), 조각('IDAT', deflateSync(날)), 조각('IEND', Buffer.alloc(0))]);
}

export function PNG줄이기(그림: Buffer, 한도 = 그림상한): Buffer {
  if (!PNG인가(그림)) throw new Error('게임이 PNG 가 아닌 화면을 줬다');
  if (그림.length <= 한도) return 그림;
  let p = 풀기(그림);
  for (;;) {
    p = 절반(p);
    const 줄인 = PNG만들기(p);
    if (줄인.length <= 한도) return 줄인;
    if (p.가로 < 2 && p.세로 < 2) throw new Error('화면 그림을 상한 안으로 줄이지 못했다');
  }
}
