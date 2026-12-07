// 윈도우 PC 실패 영상. 받은 시각으로 재생 속도 맞추기 · Pass 면 삭제 · Fail 이면 farm/video-1.mp4 · 끊기면 다시 붙기 (도메인/게임-연결 §3.10 "증적 · 결과")

import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';

import { 화면소켓을연다, type 화면소켓 } from './pcScreen.js';
import { PC영상을찍는다, TS기록기, mp4로담는다 } from './pcVideo.js';

const 판정 = vi.hoisted(() => ({ 통과: false as boolean | null }));
vi.mock('../db/index.js', () => ({ pool: { query: vi.fn(async () => ({ rows: [{ 통과: 판정.통과 }] })) } }));

/** VISION 화면 통로 메시지. 종류 1바이트(0 delta · 1 key · 2 config) + 시각 µs Float64(PC 는 NaN) + Annex-B */
function 메시지(종류: 0 | 1 | 2, 영상: Uint8Array): ArrayBuffer {
  const b = Buffer.alloc(9 + 영상.byteLength);
  b[0] = 종류;
  b.writeDoubleBE(NaN, 1);
  b.set(영상, 9);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);
}

const 시작코드 = Buffer.from([0, 0, 0, 1]);

/** 진짜 H.264 를 ffmpeg 로 만들어 VISION 처럼 설정 · 키 · 델타 메시지로 가른다. 25fps 2초 = 50장 */
function 화면메시지들(): ArrayBuffer[] {
  const 원본 = execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'lavfi', '-i', 'testsrc=size=64x64:rate=25', '-t', '2', '-c:v', 'libx264', '-bf', '0', '-g', '25', '-pix_fmt', 'yuv420p', '-f', 'h264', '-']);
  const nal들: Buffer[] = [];
  let 앞 = -1;
  for (let i = 0; i + 2 < 원본.length; i++) {
    if (원본[i] !== 0 || 원본[i + 1] !== 0 || 원본[i + 2] !== 1) continue;
    if (앞 >= 0) nal들.push(원본.subarray(앞, i > 0 && 원본[i - 1] === 0 ? i - 1 : i));
    앞 = i + 3;
    i += 2;
  }
  nal들.push(원본.subarray(앞));
  const 메시지들: ArrayBuffer[] = [];
  let 설정: Buffer[] = [];
  for (const nal of nal들) {
    const 종류 = nal[0]! & 0x1f;
    if (종류 === 7 || 종류 === 8) 설정.push(시작코드, nal);
    else if (종류 === 1 || 종류 === 5) {
      if (설정.length > 0) 메시지들.push(메시지(2, Buffer.concat(설정)));
      설정 = [];
      메시지들.push(메시지(종류 === 5 ? 1 : 0, Buffer.concat([시작코드, nal])));
    }
  }
  return 메시지들;
}

const 길이 = (mp4: string): number => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', mp4]).toString().trim());

let 폴더: string;
let 메시지들: ArrayBuffer[];

beforeAll(() => {
  메시지들 = 화면메시지들();
});

beforeEach(async () => {
  폴더 = await mkdtemp(join(tmpdir(), 'pc-video-'));
});

afterEach(async () => {
  vi.restoreAllMocks();
  delete process.env.PLATFORM_ARTIFACTS_DIR;
  await rm(폴더, { recursive: true, force: true });
});

describe('TS기록기 · mp4로담는다', () => {
  it('실제 30초 동안 받은 50장은 mp4 에서도 30초다. 인코더의 25fps(2초)가 아니라 받은 시각을 따른다', async () => {
    const 기록기 = TS기록기();
    const 장 = 메시지들.filter((m) => new Uint8Array(m)[0] !== 2).length;
    expect(장).toBe(50);
    let 몇째 = 0;
    const 묶음들 = 메시지들.map((m) => {
      const 설정인가 = new Uint8Array(m)[0] === 2;
      const 시각 = 몇째 * 600_000;
      if (!설정인가) 몇째 += 1;
      return 기록기.넣는다(new Uint8Array(m), 시각);
    });
    const ts = join(폴더, 'a.ts');
    await writeFile(ts, Buffer.concat(묶음들));
    const mp4 = join(폴더, 'a.mp4');
    await mp4로담는다(ts, mp4);
    expect(existsSync(`${ts}.mp4`)).toBe(false);
    expect(길이(mp4)).toBeGreaterThanOrEqual(29.4);
    expect(길이(mp4)).toBeLessThanOrEqual(30.1);
  });

  it('첫 키프레임 전 델타 · 설정 없는 키프레임은 버리고, 끊긴 뒤에는 새 설정 조각과 키프레임부터 쓴다', () => {
    const 기록기 = TS기록기();
    const [설정, 키, 델타] = [메시지들[0]!, 메시지들[1]!, 메시지들[2]!];
    expect(기록기.넣는다(new Uint8Array(델타), 0).length).toBe(0);
    expect(기록기.넣는다(new Uint8Array(키), 0).length).toBe(0);
    expect(기록기.넣는다(new Uint8Array(설정), 0).length).toBe(0);
    expect(기록기.넣는다(new Uint8Array(키), 1).length % 188).toBe(0);
    expect(기록기.넣는다(new Uint8Array(델타), 2).length).toBeGreaterThan(0);
    기록기.끊겼다();
    expect(기록기.넣는다(new Uint8Array(델타), 3).length).toBe(0);
    expect(기록기.넣는다(new Uint8Array(키), 4).length).toBe(0);
    expect(기록기.넣는다(new Uint8Array(설정), 5).length).toBe(0);
    expect(기록기.넣는다(new Uint8Array(키), 6).length).toBeGreaterThan(0);
  });

  it('담지 못하면 던지고 반쯤 쓴 파일을 남기지 않는다', async () => {
    const ts = join(폴더, '깨짐.ts');
    await writeFile(ts, Buffer.from('아님'));
    await expect(mp4로담는다(ts, join(폴더, 'b.mp4'))).rejects.toThrow('PC 화면 영상을 mp4 로 담지 못했다');
    expect(existsSync(`${ts}.mp4`)).toBe(false);
    expect(existsSync(join(폴더, 'b.mp4'))).toBe(false);
  });
});

class 가짜소켓 implements 화면소켓 {
  binaryType = 'blob';
  onopen: (() => void) | null = null;
  onmessage: ((e: { data: unknown }) => void) | null = null;
  onclose: ((e: { code: number; reason: string }) => void) | null = null;
  onerror: (() => void) | null = null;
  보낸것: string[] = [];
  닫힘 = false;
  send(글: string): void {
    this.보낸것.push(글);
  }
  close(): void {
    this.닫힘 = true;
  }
  흘린다(들: ArrayBuffer[]): void {
    for (const m of 들) this.onmessage?.({ data: m });
  }
}

describe('PC영상을찍는다', () => {
  const 자리 = { 팜: 'http://vision:4723', serial: 'pc-pc1', 토큰: async () => 'tok', runId: 7, execId: 70 };
  const 붙음 = (들: 가짜소켓[], n: number) => vi.waitFor(() => expect(들).toHaveLength(n));
  const 영상 = () => join(폴더, 'runs', '7', '70', 'farm', 'video-1.mp4');
  const 중간 = () => join(폴더, 'runs', '7', '70', 'pc-video.ts');

  function 소켓들() {
    const 들: 가짜소켓[] = [];
    const 주소들: string[] = [];
    vi.spyOn(화면소켓을연다, '연다').mockImplementation((주소) => {
      const s = new 가짜소켓();
      들.push(s);
      주소들.push(주소);
      return s;
    });
    return { 들, 주소들 };
  }

  it('Pass 가 아니면 보기 전용으로 받은 화면을 farm/video-1.mp4 로 남기고 중간 파일은 삭제한다', async () => {
    process.env.PLATFORM_ARTIFACTS_DIR = 폴더;
    판정.통과 = false;
    const { 들, 주소들 } = 소켓들();
    await PC영상을찍는다(자리, async () => {
      await 붙음(들, 1);
      들[0]!.onopen?.();
      들[0]!.흘린다(메시지들);
    });
    expect(주소들).toEqual(['ws://vision:4723/api/devices/pc-pc1/screen']);
    expect(JSON.parse(들[0]!.보낸것[0]!)).toEqual({ token: 'tok', peek: true });
    expect(들[0]!.닫힘).toBe(true);
    expect(existsSync(영상())).toBe(true);
    expect(existsSync(중간())).toBe(false);
  });

  it('Pass 면 영상을 남기지 않는다', async () => {
    process.env.PLATFORM_ARTIFACTS_DIR = 폴더;
    판정.통과 = true;
    const { 들 } = 소켓들();
    await PC영상을찍는다(자리, async () => {
      await 붙음(들, 1);
      들[0]!.흘린다(메시지들);
    });
    expect(existsSync(영상())).toBe(false);
    expect(existsSync(중간())).toBe(false);
  });

  it('VISION 이 통로를 닫으면 2초 · 4초로 간격을 늘려 다시 붙고, 붙을 때마다 토큰을 다시 받는다', async () => {
    process.env.PLATFORM_ARTIFACTS_DIR = 폴더;
    판정.통과 = false;
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    const { 들 } = 소켓들();
    try {
      let 몇번 = 0;
      await PC영상을찍는다({ ...자리, 토큰: async () => `tok${String(++몇번)}` }, async () => {
        await 붙음(들, 1);
        들[0]!.onclose?.({ code: 4000, reason: '느림' });
        await vi.advanceTimersByTimeAsync(2_000);
        expect(들).toHaveLength(2);
        들[1]!.onclose?.({ code: 4401, reason: '토큰' });
        await vi.advanceTimersByTimeAsync(2_000);
        expect(들).toHaveLength(2);
        await vi.advanceTimersByTimeAsync(2_000);
        expect(들).toHaveLength(3);
        들[2]!.onopen?.();
        expect(JSON.parse(들[2]!.보낸것[0]!)).toEqual({ token: 'tok3', peek: true });
        들[2]!.흘린다(메시지들);
      });
    } finally {
      vi.useRealTimers();
    }
    expect(existsSync(영상())).toBe(true);
  });

  it('녹화가 깨져도 실행 단위의 일은 그대로 끝나고, 일이 던진 오류는 그대로 올라간다', async () => {
    process.env.PLATFORM_ARTIFACTS_DIR = 폴더;
    vi.spyOn(화면소켓을연다, '연다').mockImplementation(() => {
      throw new Error('주소가 틀림');
    });
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const 일 = vi.fn(async () => {});
    await PC영상을찍는다(자리, 일);
    expect(일).toHaveBeenCalledOnce();
    await expect(PC영상을찍는다(자리, async () => Promise.reject(new Error('러너 끊김')))).rejects.toThrow('러너 끊김');
    expect(existsSync(영상())).toBe(false);
  });
});
