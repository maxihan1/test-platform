// Device VISION 에서 디바이스를 할당한다. 조건 할당(빈 디바이스를 VISION 이 선택)과 번호 할당이고 정식 실행의 멀티 디바이스 실행이 쓴다 (도메인/실행 §3.2 "멀티 디바이스 실행")
// 도는 사이에 할당이 종료됐는지 보고 끊긴 결과를 고치는 것도 여기다. 호환성 · E2E 도 같이 쓴다. farm.ts 가 300줄에 닿아 여기 둔다

import type { CaseResult } from '@platform/kit';

import { 예약번호표인가, 예약지남 } from '../sched/reserveTicket.js';

import { 다시_볼_ms, 모델이름, 사용끝, 새번호표, 웹주소, 잡는다, 정리_기다림_ms, 팜머리, 팜_제한_ms, 폰을돌려준다, type 요청표시, type 잡은디바이스, type 쥔할당 } from './farm.js';
import { 판정아닌이유를가른다 } from './notVerdict.js';

/**
 * 팜이 빈 디바이스를 골라 바로 잡는다(조건 잡기) — 고르기와 잡기가 한 번이라 실행 여럿과 작성이 같은 디바이스를 두고 다투지 않는다.
 * 패키지는 거를패키지 값이다 — 스토어 앱이면 그 앱이 남는 디바이스만. 빈 디바이스가 없으면(409) 거절 문장이고, 정리 중이라 곧 빈다(soon)면 정리_기다림 동안 다시 잡아 본다.
 * 답을 못 받으면 같은 번호표로 한 번 더 보내 VISION 이 할당해 둔 디바이스를 반납하고 던진다 (도메인/실행 §3.2 "멀티 디바이스 실행" "디바이스 잡기" · 러너 §5.2 "번호표")
 */
export async function 조건잡기(
  팜: string,
  분: number,
  토큰: string | undefined,
  패키지: string | undefined,
  부르기: typeof fetch = fetch,
  쉬기: (ms: number) => Promise<void> = (ms) => new Promise((깨운다) => setTimeout(깨운다, ms)),
  표시?: 요청표시,
): Promise<잡은디바이스 | { 거절: string; 다시: boolean }> {
  const 끝 = Date.now() + 정리_기다림_ms;
  const 번호표 = 새번호표();
  const 요청 = (): Promise<Response> =>
    부르기(`${팜}/api/devices/acquire`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...팜머리(process.env, 토큰) },
      body: JSON.stringify({ minutes: 분, ticket: 번호표, ...(패키지 !== undefined && { app: 패키지 }), ...표시 }),
      signal: AbortSignal.timeout(팜_제한_ms),
    });
  // 답을 못 받았으면 VISION 은 할당했을 수 있다. 같은 번호표로 다시 보내면 VISION 이 새 디바이스를 고르지 않고 그 할당을 돌려줘 번호를 알고 반납한다 (러너 §5.2 "번호표" · LEFT-F1-47)
  // ponytail: 첫 요청이 VISION 에 아예 안 닿았으면 다시 보낸 요청이 빈 디바이스를 새로 할당해 반납하므로 그 디바이스가 정리 동안 빠진다.
  // 첫 요청을 VISION 이 아직 처리하는 중이라 다시 보낸 요청이 먼저 거절되면 그 할당은 못 찾는다. 둘 다 드물어 그대로 둔다
  const 다시받아반납 = async (): Promise<void> => {
    const 다시 = (await 요청().then((r) => (r.ok ? r.json() : null)).catch(() => null)) as { value?: { held?: { serial?: unknown } } } | null;
    const 받은 = 다시?.value?.held?.serial;
    if (typeof 받은 === 'string' && 받은 !== '') await 폰을돌려준다(팜, 받은, 부르기, 토큰, 번호표);
  };
  for (;;) {
    let res: Response;
    try {
      res = await 요청();
    } catch (err) {
      await 다시받아반납();
      throw err;
    }
    const 몸 = ((await res.json().catch(() => null)) as { value?: { refused?: unknown; soon?: unknown; held?: { serial?: unknown; screen?: unknown; until?: unknown; now?: unknown } } } | null)?.value;
    const serial = 몸?.held?.serial;
    if (res.ok && typeof serial === 'string' && serial !== '') {
      const { 끝 } = 사용끝(몸?.held);
      return { serial, 번호표, 화면: 웹주소(몸?.held?.screen), 이름: await 모델이름(팜, serial, 부르기, 토큰), ...(끝 !== undefined && { 끝 }) };
    }
    // 200 인데 번호가 없으면(본문을 읽다 끊김) · 중간 서버의 5xx 면 답을 못 받은 것과 같다
    if (res.ok || res.status >= 500) await 다시받아반납();
    if (res.status === 409 && 몸?.soon === true && Date.now() < 끝) {
      await 쉬기(다시_볼_ms);
      continue;
    }
    // 409 는 빈 디바이스가 없는 것이다 — 옛 길(목록 보고 잡기)과 같은 머리라 실패 유형이 그대로 읽는다. 팜의 이유(모두 사용 중 · 그 앱이 남는 디바이스 0대)를 뒤에 붙인다.
    // 다시는 기다리면 풀릴 수 있는 거절이다 — 조건에 맞는 디바이스가 0대(팜 이유 "… 에서 0대")면 기다려도 안 생긴다(VISION acquire 계약 시험)
    const 이유 = typeof 몸?.refused === 'string' && 몸.refused !== '' ? 몸.refused : undefined;
    if (res.status === 409) return { 거절: `Device VISION 에 빈 디바이스가 없습니다${이유 === undefined ? '' : ` — ${이유}`}`, 다시: !/에서 0대/.test(이유 ?? '') };
    return { 거절: `Device VISION 이 디바이스를 할당하지 않았습니다: ${이유 ?? `HTTP ${res.status}`}`, 다시: false };
  }
}

// 예약이 아닌 실행의 사유다. "Device VISION" 으로 시작해야 대시보드가 환경 오류로 집계한다 (reporting/failureType.ts 러너사유)
const 할당종료 = 'Device VISION 의 디바이스 할당 시간이 종료되어 실행하지 못했습니다';

/**
 * 디바이스 할당이 종료됐으면 그 이유, 아직 쥐고 있으면 undefined 다. 끝은 이 실행이 받은 사용 시작 · 연장 응답의 값이라, 1분 점검(회차예약늘리기)이 먼저 연장했으면 옛 값이다.
 * 그래서 끝이 지났으면 같은 번호표로 다시 요청해 지금 할당의 끝을 읽는다(같은 번호표는 지금 할당을 그대로 돌려준다). VISION 이 거절(409)할 때만 종료됐다고 본다.
 * 다른 예약이나 다른 사용자가 디바이스를 가져간 것이다. 닿지 못하면 모르는 것이라 종료됐다고 하지 않는다 (실행 §3.2 "할당이 종료되면" · 정기실행 §3.16 "완료 시각을 넘기면")
 */
export async function 할당끝난이유(팜: string, d: 쥔할당, 토큰: string | undefined, 부르기: typeof fetch = fetch, 표시?: 요청표시): Promise<string | undefined> {
  if (d.끝 === undefined || Date.now() < d.끝) return undefined;
  try {
    const 답 = await 잡는다(팜, d.serial, 부르기, 30, 토큰, d.번호표, 표시);
    if ('거절' in 답) return 답.상태 !== 409 ? undefined : 예약번호표인가(d.번호표) ? 예약지남 : 할당종료;
    d.끝 = 답.끝;
  } catch (err) {
    console.error(`[farm] 디바이스 ${d.serial} 의 사용 종료 시각을 다시 읽지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
  return undefined;
}

/**
 * 결과를 저장하기 전에 부른다. 그 결과를 낸 디바이스의 할당이 종료됐으면 Fail · Blocked 를 이유를 적은 미실행으로 바꾼다.
 * VISION 이 세션을 닫아 끊긴 것이지 제품 결함이 아니다. Pass 와 그 밖의 미실행은 그대로 둔다.
 * 절차는 남기고 원래 오류는 stack 으로 옮긴다. 어디까지 갔고 무슨 오류로 끊겼는지 상세에서 본다
 */
export async function 끊긴결과를고친다<R extends Pick<CaseResult, 'status' | 'error' | 'blockedBy'>>(결과들: R[], 끝난이유: (() => Promise<string | undefined>) | undefined): Promise<R[]> {
  const 끊겼을수있나 = (r: R): boolean => r.status === 'FAIL' || 판정아닌이유를가른다(r.status, r.error?.message) === 'BLOCKED';
  if (!결과들.some(끊겼을수있나)) return 결과들;
  const 이유 = await 끝난이유?.();
  if (이유 === undefined) return 결과들;
  return 결과들.map((r) =>
    끊겼을수있나(r) ? { ...r, status: 'NA' as const, blockedBy: undefined, error: { message: 이유, stack: r.status === 'FAIL' ? (r.error?.stack ?? r.error?.message) : undefined } } : r,
  );
}

// Device VISION 은 사용 시작 거절을 모두 409 로 준다. 그 가운데 연결이 끊겼거나 관리자가 제외한 디바이스는 기다려도 안 풀린다 (Devicefarm integration-appium take 의 거절 문장)
const 안풀리는거절 = /지금 연결돼 있지 않습니다|제외된 디바이스/;

/**
 * 실행 창에서 선택한 디바이스 하나를 번호로 할당한다. 거절이면 그 문장이고, 다시는 다른 쪽이 쓰는 중(반납되면 빈다)일 때만 참이다.
 * 토큰 거절 · 끊긴 디바이스 · 제외된 디바이스는 기다려도 안 풀린다 — 조건잡기의 다시와 같은 기준이다. 답을 못 받으면 던진다 (도메인/실행 §3.2 "멀티 디바이스 실행" "디바이스 선택")
 */
export async function 번호잡기(
  팜: string,
  serial: string,
  분: number,
  토큰: string | undefined,
  부르기: typeof fetch = fetch,
  표시?: 요청표시,
  // 정기 실행이 예약한 디바이스는 그 예약의 번호표다 — Device VISION 이 예약 시각에 시작해 둔 할당을 번호표가 같은 요청에만 넘겨준다 (정기실행 §3.16 "회차가 실행할 때")
  번호표: string = 새번호표(),
): Promise<잡은디바이스 | { 거절: string; 다시: boolean }> {
  let 답: Awaited<ReturnType<typeof 잡는다>>;
  try {
    답 = await 잡는다(팜, serial, 부르기, 분, 토큰, 번호표, 표시);
  } catch (err) {
    // 답이 늦었을 뿐 VISION 은 할당했을 수 있다. exclusive 라 남겨 두면 이 실행이 그 번호를 다시 요청할 때 자기 할당에 거절된다 — 팜폰으로처럼 반납을 한 번 보낸다 (AFX-F8-01).
    // 번호표가 같아야 반납되므로 같은 계정의 다른 일이 쓰던 디바이스는 반납하지 않는다 (러너 §5.2 "번호표").
    // 예약 번호표는 반납하지 않는다 — 반납하면 예약도 닫힌다. 같은 번호표로 다시 요청하면 그 할당을 그대로 받는다
    if (!예약번호표인가(번호표)) await 폰을돌려준다(팜, serial, 부르기, 토큰, 번호표);
    throw err;
  }
  if ('거절' in 답) return { 거절: 답.거절, 다시: 답.상태 === 409 && !안풀리는거절.test(답.거절) };
  return { serial, 번호표, 화면: 답.화면, 이름: await 모델이름(팜, serial, 부르기, 토큰), ...(답.끝 !== undefined && { 끝: 답.끝 }) };
}
