// 작성 실행 전 준비 — 작성 실행 명령이 케이스 실행 직전에 요청하면 정식 실행과 같은 잠금을 쥐고 준비 주소를 한 번 부른다 (도메인/작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)

import { randomUUID } from 'node:crypto';

import { 차례를잡는다, type 준비답 } from '../execution/prep.js';

/** 부를 준비 하나 — 열쇠는 정식 실행과 같은 준비열쇠(주소)다. 그래야 같은 서버의 정식 실행과 작성이 서로 기다린다 */
export interface 작성준비 {
  열쇠: string;
  부르기: (끊김: AbortSignal) => Promise<준비답>;
}

/** FAILED 의 bundle 은 실패한 묶음 번호다. 한 묶음에 붙은 실행 명령 여럿이 같은 실패를 한 번으로 세게 한다 */
export type 쥠답 = { state: 'READY' | 'WAITING'; hold: string } | { state: 'FAILED'; note: string; bundle: string };

type 결과 = { ok: true } | { ok: false; note: string };

/**
 * 한 작성 요청이 같은 준비 주소로 쥔 잠금 하나. 같은 작성의 실행 명령은 이 묶음에 같이 들어간다 — 이미 준비가 끝났으면 다시 부르지 않는다.
 * 웹 보조 넷이 나란히 실행하다 서로의 데이터를 중간에 초기화하지 않게 하려는 것이다(2026-12-07 사용자 승인 · 시작 질문 5)
 */
interface 묶음 {
  id: string;
  키: string;
  /** 잠금을 받은 뒤 다른 실행(정식 실행 · 다른 작성)이 뒤에 줄을 섰나 — 서면 같은 작성의 새 실행을 더 붙이지 않는다 */
  뒤에있나: () => boolean;
  끊개: AbortController;
  결과: Promise<결과>;
  끝?: 결과;
  놓기: () => void;
  쥔것들: Map<string, number>;
}

const 묶음들 = new Map<string, 묶음>();
const 쥔곳 = new Map<string, { 요청: number; 묶음: 묶음 }>();

/** 유지 신호(같은 hold 로 다시 부르기)가 이만큼 없으면 꺼진 명령으로 보고 푼다. 명령은 60초마다 부른다 */
export const 유지한도_ms = 5 * 60_000;
/** 한 번 부를 때 기다리는 상한 — 프록시 · 중계가 끊지 않을 만큼 짧게. 차례가 아직이면 WAITING 으로 답하고 명령이 다시 부른다 */
export const 한번기다림_ms = 50_000;

const 잠깐 = (ms: number): Promise<null> => new Promise((끝) => setTimeout(() => 끝(null), ms).unref());

function 묶음닫기(m: 묶음): void {
  m.끊개.abort();
  m.놓기();
  if (묶음들.get(m.키) === m) 묶음들.delete(m.키);
}

function 새묶음(키: string, 준비들: readonly 작성준비[]): 묶음 {
  const m: 묶음 = { id: randomUUID(), 키, 뒤에있나: () => false, 끊개: new AbortController(), 결과: Promise.resolve({ ok: true }), 놓기: () => {}, 쥔것들: new Map() };
  m.결과 = (async (): Promise<결과> => {
    const 잡은 = await 차례를잡는다(준비들.map((p) => p.열쇠), m.끊개.signal);
    // 닫힌 뒤에 잡혔어도 놓는다 — 안 놓으면 같은 준비 주소의 정식 실행이 영영 기다린다
    m.놓기 = 잡은.놓기;
    m.뒤에있나 = 잡은.뒤에있나;
    if (!잡은.잡음 || m.끊개.signal.aborted) return { ok: false, note: '중단' };
    for (const p of 준비들) {
      const 답 = await p.부르기(m.끊개.signal);
      if (!답.ok) return { ok: false, note: 답.끊김 ? '중단' : 답.note };
    }
    return { ok: true };
  })();
  void m.결과.then((r) => {
    m.끝 = r;
    if (!r.ok) 묶음닫기(m);
  });
  return m;
}

/**
 * 새로 들어간다. 같은 요청 · 같은 준비 주소의 묶음이 있으면 거기 붙고, 없으면 차례를 잡고 준비를 부르는 묶음을 연다.
 * 묶음이 잠금을 쥔 뒤 다른 실행이 뒤에 줄을 섰으면 붙지 않고 새 묶음으로 그 뒤에 선다 — 같은 작성이 계속 이어 붙어 먼저 온 정식 실행이 끝없이 기다리지 않게
 */
export function 쥐기(요청: number, 준비들: readonly 작성준비[], 기다림 = 한번기다림_ms): Promise<쥠답> {
  const 키 = `${String(요청)}\0${[...new Set(준비들.map((p) => p.열쇠))].sort().join('\0')}`;
  const 있던 = 묶음들.get(키);
  const m = 있던 !== undefined && !있던.뒤에있나() ? 있던 : 새묶음(키, 준비들);
  묶음들.set(키, m);
  const hold = randomUUID();
  m.쥔것들.set(hold, Date.now());
  쥔곳.set(hold, { 요청, 묶음: m });
  쓸개켜기();
  return 이어기다리기(요청, hold, 기다림) as Promise<쥠답>;
}

/** 같은 hold 로 다시 부른다 — 차례를 기다리는 중이면 더 기다리고, 실행 중이면 유지 신호다. 모르는 hold(풀렸거나 남의 요청)는 null */
export async function 이어기다리기(요청: number, hold: string, 기다림 = 한번기다림_ms): Promise<쥠답 | null> {
  const 곳 = 쥔곳.get(hold);
  if (곳 === undefined || 곳.요청 !== 요청) return null;
  const m = 곳.묶음;
  m.쥔것들.set(hold, Date.now());
  const r = m.끝 ?? (await Promise.race([m.결과, 잠깐(기다림)]));
  if (쥔곳.get(hold) !== 곳) return null;
  if (r === null) {
    m.쥔것들.set(hold, Date.now());
    return { state: 'WAITING', hold };
  }
  if (r.ok) {
    m.쥔것들.set(hold, Date.now());
    return { state: 'READY', hold };
  }
  // 실패는 한 번 알린다 — 묶음은 이미 닫혀 잠금이 풀렸다
  풀기(요청, hold);
  return { state: 'FAILED', note: r.note, bundle: m.id };
}

/** 실행이 끝났다. 묶음의 마지막 hold 가 나가면 잠금을 푼다. 모르는 hold 도 조용히 넘어간다(같은 풀기가 두 번 와도 된다) */
export function 풀기(요청: number, hold: string): void {
  const 곳 = 쥔곳.get(hold);
  if (곳 === undefined || 곳.요청 !== 요청) return;
  쥔곳.delete(hold);
  곳.묶음.쥔것들.delete(hold);
  if (곳.묶음.쥔것들.size === 0) 묶음닫기(곳.묶음);
}

/** 작성이 끝났다 — 그 요청의 hold 를 모두 푼다(끝내기 통로가 부른다) */
export function 요청다풀기(요청: number): void {
  for (const [hold, 곳] of [...쥔곳]) if (곳.요청 === 요청) 풀기(요청, hold);
}

/** 유지 신호가 끊긴 hold 를 푼다 — 명령이 꺼지면 풀기 요청이 오지 않는다 */
export function 쓸기(지금 = Date.now()): void {
  for (const [hold, 곳] of [...쥔곳]) if (지금 - (곳.묶음.쥔것들.get(hold) ?? 0) > 유지한도_ms) 풀기(곳.요청, hold);
}

let 쓸개: NodeJS.Timeout | undefined;
function 쓸개켜기(): void {
  쓸개 ??= setInterval(() => 쓸기(), 60_000).unref();
}
