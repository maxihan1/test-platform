// 정기 실행 세트의 Device VISION 예약 · 예약 취소 호출 (도메인/정기실행 §3.16 "디바이스 예약" · Devicefarm 안내서 4절 "번호표 예약" · ADR-069)
// 예약 통로도 사용 시작 통로처럼 JSON 응답을 { value } 안에 담는다 — 밖에서 읽으면 예약만 남고 세트 저장이 막힌다 (2026-12-16)

import { 팜머리, 팜_제한_ms, 표시본문 } from '../execution/farm.js';

/** Device VISION 에 닿지 못했거나 예약 통로가 모르는 답을 줬다 — 저장은 502 FARM_UNREACHABLE, 1분 점검은 다음 점검에 다시 본다 */
export class 팜못닿음 extends Error {}

export type 예약답 = { id: string } | { 거절: string } | { 없는디바이스: true };

const 못닿음 = (일: string, err: unknown) => new 팜못닿음(`Device VISION ${일}: ${err instanceof Error ? err.message : String(err)}`);

/**
 * 하나를 예약한다. 번호표가 있는 예약은 그 시간에 번호표가 다른 사용을 같은 계정이어도 막는다.
 * 표시 값은 세트 이름(requestedBy)과 정기 실행(purpose "scheduled")이다. 409 는 거절 문장, 404 는 VISION 이 모르는 디바이스다
 */
export async function 예약하기(
  팜: string,
  토큰: string | undefined,
  r: { serial: string; start: Date; minutes: number; 번호표: string; 세트이름: string },
  부르기: typeof fetch = fetch,
): Promise<예약답> {
  let res: Response;
  try {
    res = await 부르기(`${팜}/api/reservations`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...팜머리(process.env, 토큰) },
      body: JSON.stringify({ serial: r.serial, start: r.start.getTime(), minutes: r.minutes, ticket: r.번호표, ...표시본문(r.세트이름, undefined), purpose: 'scheduled' }),
      signal: AbortSignal.timeout(팜_제한_ms),
    });
  } catch (err) {
    throw 못닿음('예약', err);
  }
  const 몸 = ((await res.json().catch(() => null)) as { value?: { reservation?: { id?: unknown }; refused?: unknown } } | null)?.value;
  if (res.status === 201 && typeof 몸?.reservation?.id === 'string') return { id: 몸.reservation.id };
  if (res.status === 409) return { 거절: typeof 몸?.refused === 'string' ? 몸.refused : '다른 예약이 있습니다' };
  if (res.status === 404) return { 없는디바이스: true };
  // 401 · 403(토큰) · 400(본문)도 저장은 닿지 못함으로 막는다 — 로그에 상태와 VISION 의 말을 남겨 네트워크 탓과 가른다
  throw 못닿음('예약', `HTTP ${res.status} ${JSON.stringify(몸)}`);
}

/**
 * 시작 전 예약을 취소한다. 'started' 는 이미 시작해 VISION 이 취소를 받지 않은 것이다 — 부르는 쪽이 번호표로 반납해 끝낸다.
 * 'gone' 은 이미 없는 예약(취소 · 종료)이다
 */
export async function 예약취소(팜: string, 토큰: string | undefined, id: string, 부르기: typeof fetch = fetch): Promise<'cancelled' | 'started' | 'gone'> {
  let res: Response;
  try {
    res = await 부르기(`${팜}/api/reservations/${encodeURIComponent(id)}`, { method: 'DELETE', headers: 팜머리(process.env, 토큰), signal: AbortSignal.timeout(팜_제한_ms) });
  } catch (err) {
    throw 못닿음('예약 취소', err);
  }
  if (res.status === 204 || res.status === 200) return 'cancelled';
  if (res.status === 404) return 'gone';
  if (res.status === 409) {
    const 몸 = ((await res.json().catch(() => null)) as { value?: { refused?: unknown } } | null)?.value;
    return typeof 몸?.refused === 'string' && 몸.refused.includes('이미 시작') ? 'started' : 'gone';
  }
  throw 못닿음('예약 취소', `HTTP ${res.status}`);
}
