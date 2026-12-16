// 윈도우 PC 정식 실행의 실패 영상. 실행 단위 동안 Device VISION 화면 통로를 보기 전용으로 녹화해 Pass 가 아니면 farm/video-1.mp4 로 남긴다 (도메인/게임-연결 §3.10 "증적 · 결과")

import { execFile } from 'node:child_process';
import { createWriteStream } from 'node:fs';
import { mkdir, rename, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';

import { FARM_EVIDENCE_DIR, runDir } from '@platform/kit';

import { 머리를푼다 } from '../web/pcScreenFrames.js';

import { 화면소켓을연다, 화면통로주소, type 화면소켓 } from './pcScreen.js';

const 영상PID = 0x100;
const PMT_PID = 0x1000;
const 빈것 = Buffer.alloc(0);

/** PSI 표 끝에 붙는 MPEG-2 CRC32(반사 없음 · 끝 XOR 없음) */
function crc32(바이트: Uint8Array): number {
  let c = 0xffffffff;
  for (const x of 바이트) {
    c ^= x << 24;
    for (let i = 0; i < 8; i++) c = c & 0x80000000 ? (c << 1) ^ 0x04c11db7 : c << 1;
  }
  return c >>> 0;
}

function 표묶음(pid: number, 표: number[]): Buffer {
  const p = Buffer.alloc(188, 0xff);
  p.set([0x47, 0x40 | (pid >> 8), pid & 0xff, 0x10, 0x00, ...표]);
  p.writeUInt32BE(crc32(Uint8Array.from(표)), 5 + 표.length);
  return p;
}

// 프로그램 하나 · H.264 영상 줄 하나(stream_type 0x1B)
const PAT = 표묶음(0, [0x00, 0xb0, 13, 0x00, 0x01, 0xc1, 0x00, 0x00, 0x00, 0x01, 0xe0 | (PMT_PID >> 8), PMT_PID & 0xff]);
const PMT = 표묶음(PMT_PID, [0x02, 0xb0, 18, 0x00, 0x01, 0xc1, 0x00, 0x00, 0xe0 | (영상PID >> 8), 영상PID & 0xff, 0xf0, 0x00, 0x1b, 0xe0 | (영상PID >> 8), 영상PID & 0xff, 0xf0, 0x00]);

/** 90kHz PTS 33비트를 PES 머리 5바이트로 */
function pts5(pts: number): number[] {
  const 위 = Math.floor(pts / 2 ** 30) & 0x7;
  const 중간 = Math.floor(pts / 2 ** 15) & 0x7fff;
  const 아래 = pts & 0x7fff;
  return [0x21 | (위 << 1), 중간 >> 7, ((중간 & 0x7f) << 1) | 1, 아래 >> 7, ((아래 & 0x7f) << 1) | 1];
}

/**
 * VISION 화면 통로 메시지를 받은 시각과 함께 MPEG-TS 로 바꾼다. 통로 조각은 길이만 붙은 H.264 원본이라 그대로는 프레임 시간이 없다.
 * PC 조각은 시각 자리가 비어 있어(Device VISION pc-agent 가 NaN 을 넣는다) admin 이 받은 시각을 쓴다. 그래서 실제 30초는 영상에서도 30초다.
 * 키프레임 전 조각은 버리고, 키프레임 앞에는 마지막 설정(SPS · PPS)을 붙인다. 다시 붙으면 VISION 이 설정 · 키프레임부터 준다
 */
export function TS기록기(): { 넣는다(메시지: Uint8Array, 받은_µs: number): Buffer; 끊겼다(): void } {
  let 설정: Uint8Array | undefined;
  let 키기다림 = true;
  let 처음: number | undefined;
  let 앞pts = -1;
  let cc = 0;
  let 표씀 = false;
  return {
    // 새 연결은 설정 조각부터 다시 받는다. 해상도가 바뀌었으면 옛 SPS 로는 못 푼다
    끊겼다: () => {
      키기다림 = true;
      설정 = undefined;
    },
    넣는다(메시지, 받은_µs) {
      const 조각 = 머리를푼다(메시지);
      if (조각 === undefined) return 빈것;
      if (조각.종류 === 'config') {
        설정 = 조각.영상.slice();
        return 빈것;
      }
      if (키기다림) {
        if (조각.종류 !== 'key' || 설정 === undefined) return 빈것;
        키기다림 = false;
      }
      처음 ??= 받은_µs;
      // 같은 시각에 둘이 오면 mp4 가 거절한다(dts 가 늘지 않음). 한 칸 뒤로 민다
      const pts = Math.max(Math.round((받은_µs - 처음) * 0.09), 앞pts + 1);
      앞pts = pts;
      const 영상 = 조각.종류 === 'key' ? Buffer.concat([설정!, 조각.영상]) : 조각.영상;
      const pes = Buffer.concat([Buffer.from([0, 0, 1, 0xe0, 0, 0, 0x80, 0x80, 5, ...pts5(pts)]), 영상]);
      const 묶음들: Buffer[] = 표씀 ? [] : [PAT, PMT];
      표씀 = true;
      for (let 자리 = 0; 자리 < pes.length; 자리 += 184) {
        const 싣는 = Math.min(184, pes.length - 자리);
        const p = Buffer.alloc(188, 0xff);
        p.set([0x47, (자리 === 0 ? 0x40 : 0) | (영상PID >> 8), 영상PID & 0xff]);
        // 마지막 묶음의 남는 자리는 적응 필드로 채운다
        if (싣는 < 184) p.set(싣는 === 183 ? [0x30 | cc, 0] : [0x30 | cc, 183 - 싣는, 0x00], 3);
        else p[3] = 0x10 | cc;
        pes.copy(p, 188 - 싣는, 자리, 자리 + 싣는);
        cc = (cc + 1) & 0xf;
        묶음들.push(p);
      }
      return Buffer.concat(묶음들);
    },
  };
}

const 실행 = promisify(execFile);

/** 다시 인코딩하지 않고(-c copy) mp4 에 담는다. 실패하면 반쯤 쓴 파일을 남기지 않는다 */
export async function mp4로담는다(ts: string, mp4: string): Promise<void> {
  const 임시 = `${ts}.mp4`;
  try {
    await 실행('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'mpegts', '-i', ts, '-c', 'copy', '-movflags', '+faststart', '-f', 'mp4', 임시], { timeout: 5 * 60_000 });
    await rename(임시, mp4);
  } catch (err) {
    await rm(임시, { force: true });
    throw new Error(`PC 화면 영상을 mp4 로 담지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
}

// 끊길 때마다 두 배로 늘려 30초까지 기다린다. VISION 이 계속 거절하면(토큰 · 시리얼) 2초마다 두드리지 않게
const 다시붙는_ms = 2_000;
const 다시붙는상한_ms = 30_000;
// 볼륨이 느려 이만큼 밀리면 다음 키프레임까지 버린다. 그 사이 영상은 멈춘 채로 남는다
const 밀림상한 = 64 * 1024 * 1024;

/** 화면 통로에 보기 전용으로 붙어 TS 파일에 쓴다. 끊기면 다시 붙는다. 끝낸다는 쓴 바이트 수를 준다(디스크 오류면 0) */
function 녹화를연다(자리: PC녹화자리, 파일: string): { 끝낸다(): Promise<number> } {
  const 쓰기 = createWriteStream(파일);
  const 기록기 = TS기록기();
  let 끝 = false;
  let 깨짐 = false;
  let 쓴 = 0;
  let 실패 = 0;
  let 소켓: 화면소켓 | undefined;
  let 타이머: ReturnType<typeof setTimeout> | undefined;
  쓰기.on('error', (err) => {
    console.error(`[pc-video] 실행 단위 ${String(자리.execId)} 화면 영상을 쓰지 못했다: ${err.message}`);
    깨짐 = true;
  });
  const 다시 = (까닭: string): void => {
    if (끝) return;
    // 처음 끊김만 남긴다. 다시 받기 시작하면 셈을 비운다
    if (실패 === 0) console.warn(`[pc-video] ${자리.serial} 화면 통로가 끊겨 다시 붙는다: ${까닭}`);
    타이머 = setTimeout(() => void 붙는다(), Math.min(다시붙는_ms * 2 ** 실패, 다시붙는상한_ms));
    실패 += 1;
  };
  async function 붙는다(): Promise<void> {
    // 토큰은 붙을 때마다 다시 받는다. 긴 실행 단위 도중 토큰이 바뀌면 옛 토큰으로는 다시 못 붙는다
    const 토큰 = await 자리.토큰().catch(() => undefined);
    if (끝) return;
    let s: 화면소켓;
    try {
      s = 화면소켓을연다.연다(화면통로주소(자리.팜, 자리.serial));
    } catch (err) {
      return 다시(err instanceof Error ? err.message : String(err));
    }
    소켓 = s;
    기록기.끊겼다();
    s.binaryType = 'arraybuffer';
    // 토큰은 첫 메시지로만 간다. 실행 중 화면(pcScreen.ts)과 같다
    s.onopen = () => s.send(JSON.stringify({ token: 토큰 ?? process.env.DEVICE_FARM_TOKEN ?? '', peek: true }));
    s.onmessage = (e) => {
      if (끝 || 깨짐 || !(e.data instanceof ArrayBuffer)) return;
      실패 = 0;
      if (쓰기.writableLength > 밀림상한) return 기록기.끊겼다();
      const 묶음 = 기록기.넣는다(new Uint8Array(e.data), performance.now() * 1000);
      if (묶음.length === 0) return;
      쓴 += 묶음.length;
      쓰기.write(묶음);
    };
    s.onclose = (e) => {
      if (!끝) 다시(`${String(e.code)} ${e.reason}`);
    };
    s.onerror = () => s.close();
  }
  void 붙는다();
  return {
    async 끝낸다() {
      끝 = true;
      clearTimeout(타이머);
      소켓?.close();
      await new Promise<void>((끝남) => 쓰기.end(() => 끝남()));
      return 깨짐 ? 0 : 쓴;
    },
  };
}

async function 단위통과(runId: number, execId: number): Promise<boolean> {
  const { pool } = await import('../db/index.js');
  const r = await pool.query<{ 통과: boolean | null }>(`SELECT bool_and(status = 'PASS') AS "통과" FROM run_item WHERE run_id = $1 AND exec_id = $2`, [runId, execId]);
  return r.rows[0]?.통과 === true;
}

export interface PC녹화자리 {
  팜: string;
  serial: string;
  /** PC 를 할당한 토큰. 같은 사람 이름으로 붙어야 VISION 이 막지 않는다. 없으면 DEVICE_FARM_TOKEN */
  토큰: () => Promise<string | undefined>;
  runId: number;
  execId: number;
}

/**
 * 일(실행 단위 하나를 테스트 실행기에 보내고 결과를 저장)을 하는 동안 녹화한다. 실행 단위에 Pass 가 아닌 줄이 하나라도 있으면 mp4 로 남기고 아니면 삭제한다.
 * 녹화가 깨져도 실행은 계속하고 기록만 남긴다. admin 이 다시 켜져 끊긴 실행 단위는 영상이 없다
 */
export async function PC영상을찍는다(자리: PC녹화자리, 일: () => Promise<void>): Promise<void> {
  const 폴더 = runDir(String(자리.runId), String(자리.execId));
  // admin 이 녹화 도중 다시 켜지면 이 파일이 남는다. 재기동 복원(runLifecycle.ts recoverRunning)이 실행을 닫을 때 지운다
  // farm/ 밖에 둔다. farm/ 의 파일은 화면 · QA 리포트 목록에 그대로 뜬다
  const 중간 = join(폴더, 'pc-video.ts');
  let 녹화: { 끝낸다(): Promise<number> } | undefined;
  try {
    await mkdir(폴더, { recursive: true });
    녹화 = 녹화를연다(자리, 중간);
  } catch (err) {
    console.error(`[pc-video] 실행 단위 ${String(자리.execId)} 녹화를 시작하지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
  try {
    await 일();
  } finally {
    if (녹화 !== undefined) {
      const 끝 = 녹화;
      await (async () => {
        try {
          if ((await 끝.끝낸다()) > 0 && !(await 단위통과(자리.runId, 자리.execId))) {
            await mkdir(join(폴더, FARM_EVIDENCE_DIR), { recursive: true });
            await mp4로담는다(중간, join(폴더, FARM_EVIDENCE_DIR, 'video-1.mp4'));
          }
        } finally {
          await rm(중간, { force: true });
        }
      })().catch((err: unknown) => {
        console.error(`[pc-video] 실행 단위 ${String(자리.execId)} 화면 영상을 남기지 못했다: ${err instanceof Error ? err.message : String(err)}`);
      });
    }
  }
}
