// 호환성 실행이 상태마다 디바이스를 할당한다 — 모델별 1대 대신하기 · 정기 실행이 예약한 디바이스 (도메인/호환성 §3.13 "실행" 3 · 도메인/정기실행 §3.16 "디바이스 예약")
// runEngine.ts 가 300줄에 닿아 여기 둔다

import { 빌드링크 } from '../execution/buildFile.js';
import { 잡는다, 폰을돌려준다 } from '../execution/farm.js';
import { 깐다 } from '../execution/pcFarm.js';
import { PC를놓는다, PC를바로잡는다 } from '../execution/phone.js';
import { 실행이놓는다 } from '../sched/reserveRun.js';
import { 예약번호표인가, 예약이지났나 } from '../sched/reserveTicket.js';
import { type 호환성디바이스, 호환성디바이스목록 } from './devices.js';
import type { 실행재료 } from './runEngine.js';
import { 글 } from './runCheck.js';
import { 호환성번호표 } from './runProc.js';
import { 케이스끝 } from './runStore.js';

export interface 상태폰 {
  serial: string;
  기기: 호환성디바이스 | undefined;
  화면: string | undefined;
  /** 사용 종료 시각(ms) — 예약 디바이스가 예약 시간이 지났는지 본다 */
  끝?: number;
}

/** 상태의 번호표 — 정기 실행이 예약한 디바이스면 그 예약의 번호표, 아니면 실행 번호로 만든 호환성 번호표다 (러너 §5.2 "번호표") */
export const 상태번호표 = (재: 실행재료, serial: string, seq: number): string => 재.예약.get(serial)?.번호표 ?? 호환성번호표(재.runId, 재.시작, seq);

// 케이스 하나의 상한(5분)으로 그 상태 몫을 어림해 팜이 받는 30 · 60 · 120분 가운데 고르고, 케이스마다 늘리기를 부른다(끝나기 10분 전이 아니면 팜이 거절해 그대로다)
const 잡을분 = (케이스수: number) => [30, 60, 120].find((m) => m >= 케이스수 * 5 + 5) ?? 120;

/**
 * 고른 디바이스를 잡는다. 못 잡았고 "모델별 1대" 세트면 같은 모델의 빈 디바이스를 찾는다. 못 잡으면 null,
 * 팜 목록에 그 디바이스(모델별 1대면 같은 모델)가 아예 없으면 '없음', 예약 구간이 지나 다음 예약이 쓰는 중이면 '예약지남'.
 * 정기 실행이 예약한 디바이스는 같은 모델의 다른 디바이스로 대신하지 않는다 — 예약한 번호와 어긋난다 (§3.13 "실행" 3)
 */
export async function 잡아보기(재: 실행재료, serial: string, model: string, 케이스수: number, 번호표: string): Promise<상태폰 | null | '없음' | '예약지남'> {
  if (재.플랫폼 !== 'windows') return 할당해보기(재, serial, model, 케이스수, 번호표);
  // PC 는 정식 실행과 PC 대기열을 같이 쓴다. 대기열에서 기다리지 않고 자리만 본다 — PC차례 는 시간 상한이 없어 30분 규칙을 못 지킨다.
  // 쓰는 중이면 사용 중 디바이스처럼 다음 차례에 다시 본다. 할당하면 상태를 마칠 때 상태돌기가 자리를 비운다 (§3.13 "Windows(PC 게임)" "할당")
  if (!PC를바로잡는다()) return null;
  let 결과: Awaited<ReturnType<typeof 할당해보기>> = null;
  try {
    결과 = await 할당해보기(재, serial, model, 케이스수, 번호표);
    return 결과;
  } finally {
    if (결과 === null || typeof 결과 === 'string') PC를놓는다();
  }
}

/**
 * Windows 상태 — 할당한 PC 에 최신 PC 빌드를 설치하고 받은 게임 이름을 그 상태의 앱(테스트 실행기 요청 app)으로 쓴다. Android 상태는 그 줄에 빌드가 있으면 그 빌드 주소, 없으면 app_path 그대로다.
 * 설치가 실패하거나 빌드 주소를 못 만들면 상태의 케이스를 그 문장으로 NA 로 닫고 null 이다 — 모바일 웹 Chrome 을 못 켠 케이스와 같다 (§3.13 "Windows(PC 게임)" "빌드 설치")
 */
export async function 상태재료(재: 실행재료, serial: string, 케이스들: readonly { id: number }[]): Promise<실행재료 | null> {
  let 까닭: string;
  if (재.PC빌드 === undefined) {
    if (재.빌드 == null) return 재;
    // 올린 APK 는 디바이스를 할당한 상태마다 서명 주소를 새로 만든다 — 실행이 서명 기한(1~2시간)보다 길 수 있다 (정식 실행과 같다 · 도메인/실행 §3.11)
    try {
      return { ...재, app: 빌드링크(재.빌드, 재.app) };
    } catch (e) {
      까닭 = 글(e);
    }
  } else {
    const 깔음 = await 깐다(재.팜, serial, 재.PC빌드, 재.토큰);
    if ('게임' in 깔음) return { ...재, app: 깔음.게임 };
    까닭 = 깔음.까닭;
  }
  for (const c of 케이스들) await 케이스끝(c.id, { status: 'NA', failedStep: null, steps: [], error: { message: 까닭 }, checkState: null });
  return null;
}

/**
 * 상태를 마치면 디바이스를 반납하고, Windows 상태면 잡아보기가 쥔 PC 대기열 자리도 비운다 — 기다리던 정식 실행의 PC 항목이 이어서 돈다.
 * 반납이 던져도 자리는 비운다. 안 비우면 admin 을 다시 켤 때까지 이 서버의 PC 실행이 모두 막힌다
 */
export async function 상태놓기(재: 실행재료, serial: string, 번호표: string): Promise<void> {
  try {
    await 실행이놓는다(재.runId, 재.팜, serial, fetch, 재.토큰, 번호표);
  } finally {
    if (재.플랫폼 === 'windows') PC를놓는다();
  }
}

async function 할당해보기(재: 실행재료, serial: string, model: string, 케이스수: number, 번호표: string): Promise<상태폰 | null | '없음' | '예약지남'> {
  const 예약 = 재.예약.get(serial);
  // Windows 세트는 모델별 1대를 쓰지 않는다 — 선택한 PC 만 쓴다
  const 대신 = 재.onePerModel && 예약 === undefined && 재.플랫폼 !== 'windows';
  const 목록 = await 호환성디바이스목록(재.플랫폼);
  if (목록 !== null && !목록.some((d) => d.serial === serial || (대신 && d.model === model))) return '없음';
  const 후보 = [serial, ...(대신 ? (목록 ?? []).filter((d) => d.serial !== serial && d.model === model && d.state === 'IDLE').map((d) => d.serial) : [])];
  let 거절됨 = false;
  for (const x of 후보) {
    try {
      const 잡음 = await 잡는다(재.팜, x, fetch, 잡을분(케이스수), 재.토큰, 번호표, 재.표시);
      거절됨 ||= '거절' in 잡음;
      if ('화면' in 잡음) return { serial: x, 기기: 목록?.find((d) => d.serial === x), 화면: 잡음.화면, ...(잡음.끝 !== undefined && { 끝: 잡음.끝 }) };
    } catch (e) {
      // 답이 늦게 왔을 뿐 팜은 잡았을 수 있다 — 놓고 다음 차례에 다시 본다. 예약 번호표는 놓지 않는다(반납하면 예약이 닫힌다). 다시 요청하면 그 할당을 받는다
      console.error(`[compat] 실행 ${재.runId} 이 ${x} 를 잡다 닿지 못했다: ${글(e)}`);
      if (!예약번호표인가(번호표)) await 폰을돌려준다(재.팜, x, fetch, 재.토큰, 번호표);
    }
  }
  // VISION 이 거절했을 때만이다. 닿지 못한 것은 다음 차례에 다시 본다
  return 거절됨 && 예약이지났나(예약) ? '예약지남' : null;
}
