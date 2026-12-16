import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

export type 풀린그림 = { 너비: number; 높이: number; 칸: number; 점: Buffer };

async function 압축풀기(몸: Buffer): Promise<Buffer> {
  const 흐름 = new Blob([new Uint8Array(몸)]).stream().pipeThrough(new DecompressionStream('deflate'));
  return Buffer.from(await new Response(흐름).arrayBuffer());
}

function 거름풀기(거름: number, 값: number, a: number, b: number, c: number): number {
  if (거름 === 1) return (값 + a) & 255;
  if (거름 === 2) return (값 + b) & 255;
  if (거름 === 3) return (값 + Math.floor((a + b) / 2)) & 255;
  if (거름 === 4) {
    const p = a + b - c;
    const pa = Math.abs(p - a);
    const pb = Math.abs(p - b);
    const pc = Math.abs(p - c);
    return (값 + (pa <= pb && pa <= pc ? a : pb <= pc ? b : c)) & 255;
  }
  return 값;
}

export async function PNG풀기(png: Buffer): Promise<풀린그림> {
  let 자리 = 8;
  let 너비 = 0;
  let 높이 = 0;
  let 깊이 = 0;
  let 색 = 0;
  const 조각: Buffer[] = [];
  while (자리 + 8 <= png.length) {
    const 길이 = png.readUInt32BE(자리);
    const 종류 = png.toString('ascii', 자리 + 4, 자리 + 8);
    const 몸 = png.subarray(자리 + 8, 자리 + 8 + 길이);
    if (종류 === 'IHDR') {
      너비 = 몸.readUInt32BE(0);
      높이 = 몸.readUInt32BE(4);
      깊이 = 몸[8] ?? 0;
      색 = 몸[9] ?? 0;
    } else if (종류 === 'IDAT') 조각.push(몸);
    else if (종류 === 'IEND') break;
    자리 += 12 + 길이;
  }
  const 칸 = 색 === 6 ? 4 : 색 === 2 ? 3 : 0;
  if (깊이 !== 8 || 칸 === 0) throw new Error(`화면 사진 PNG 형식을 못 읽는다 — 깊이 ${String(깊이)} · 색 종류 ${String(색)}`);
  const 날것 = await 압축풀기(Buffer.concat(조각));
  const 줄길이 = 너비 * 칸;
  const 점 = Buffer.alloc(줄길이 * 높이);
  for (let y = 0; y < 높이; y += 1) {
    const 거름 = 날것[y * (줄길이 + 1)] ?? 0;
    for (let x = 0; x < 줄길이; x += 1) {
      const i = y * 줄길이 + x;
      const a = x >= 칸 ? (점[i - 칸] ?? 0) : 0;
      const b = y > 0 ? (점[i - 줄길이] ?? 0) : 0;
      const c = x >= 칸 && y > 0 ? (점[i - 줄길이 - 칸] ?? 0) : 0;
      점[i] = 거름풀기(거름, 날것[y * (줄길이 + 1) + 1 + x] ?? 0, a, b, c);
    }
  }
  return { 너비, 높이, 칸, 점 };
}

function 빨간점수(그림: 풀린그림): number {
  let 수 = 0;
  for (let i = 0; i + 2 < 그림.점.length; i += 그림.칸) {
    const r = 그림.점[i] ?? 0;
    const g = 그림.점[i + 1] ?? 0;
    const b = 그림.점[i + 2] ?? 0;
    if (r >= 150 && r - Math.max(g, b) >= 50) 수 += 1;
  }
  return 수;
}

export async function 요소글자빨간가(driver: AppDriver, 주소: string, 시간 = 10_000): Promise<boolean> {
  if (!(await 뜰때까지(driver, 주소, 시간))) throw new Error(`${주소} 요소가 ${String(시간)}ms 안에 안 보여 색을 못 읽는다`);
  const 그림 = await PNG풀기(Buffer.from(await driver.$(주소).takeScreenshot(), 'base64'));
  return 빨간점수(그림) >= 5;
}
