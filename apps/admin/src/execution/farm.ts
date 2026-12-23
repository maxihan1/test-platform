// 디바이스 팜에서 빈 폰을 잡아 일을 맡기고 놓는다 — Android 앱 정식 실행 · 실제 폰 모바일 웹 · 작성 에이전트의 앱 화면 읽기가 쓴다 (도메인/러너 §5.2 「디바이스 팜 접속 방식」)

import { randomUUID } from 'node:crypto';

import { 패키지이름인가 } from '@platform/kit/protocol';

import { 디바이스를놓는다, 디바이스를바로잡는다 } from './phone.js';

// 팜이 받는 가장 짧은 잡기다. 항목 하나의 상한(5분 · DEFAULT_TIMEOUT_MS)보다 넉넉해서 앱 항목은 늘리기(/extend)가 필요 없다
const 잡는_분 = 30;
/** 실행 단위 하나를 돌릴 동안 잡을 시간 — 러너 한도보다 긴 30 · 60 · 120분 가운데 가장 짧은 값. 케이스 하나(5분)면 30분, 케이스 10개(50분)면 60분이다 (러너 §5.2 「케이스별 한도」) */
export const 단위잡는분 = (timeoutMs: number): number => [잡는_분, 60, 120].find((분) => 분 * 60_000 > timeoutMs) ?? 120;
export const 팜_제한_ms = 10_000;
// 놓은 폰은 팜이 정리하는 동안(실측 1초 안팎) 빈 폰이 아니다. 앞 항목이 막 놓은 폰을 다음 항목이 못 잡고 NA 가 되지 않게 그동안만 기다린다
export const 정리_기다림_ms = 20_000;
export const 다시_볼_ms = 1_000;

export function 팜주소(env: Record<string, string | undefined> = process.env): string | undefined {
  return env.DEVICE_FARM_URL?.replace(/\/+$/, '') || undefined;
}

// 인증 켠 팜은 모든 요청에 토큰을 받는다. 고른 대신 PAT(farmToken.ts)를 받았으면 그것, 아니면 DEVICE_FARM_TOKEN — SSO 를 끈 설치다 (도메인/러너 §5.2 「팜 토큰은 누른 사람 것이 먼저다」)
export function 팜머리(env: Record<string, string | undefined> = process.env, 사람토큰?: string): Record<string, string> {
  const 토큰 = 사람토큰 ?? env.DEVICE_FARM_TOKEN ?? '';
  return 토큰 === '' ? {} : { authorization: `Bearer ${토큰}` };
}

/** 사용 시작 본문의 표시 값 — VISION 목록에 누가 무엇으로 쓰는지 보인다. 권한 · 반납은 토큰 주인 그대로다 (러너 §5.2 "요청한 사람 · 용도" · Devicefarm ADR-065) */
export type 요청표시 = { requestedBy?: string; purpose?: 'run' | 'authoring' };

/**
 * VISION 은 앞뒤 공백을 지운 1~40자(코드포인트)만 받고 줄바꿈 · 제어 · 보이지 않는 문자가 있으면 사용 시작을 400 으로 거절한다.
 * 표시 값 하나로 사용 시작이 실패하지 않게 보내기 전에 다듬고, 못 쓰는 값은 뺀다. 작성 스크립트도 이 함수로 다듬는다
 */
export function 표시본문(사람: string | null | undefined, 용도: string | undefined): 요청표시 {
  const 이름 = 사람?.trim() ?? '';
  const 쓸이름 = 이름 !== '' && !/[\p{Cc}\p{Cf}\p{Zl}\p{Zp}]/u.test(이름) ? [...이름].slice(0, 40).join('') : undefined;
  return { ...(쓸이름 !== undefined && { requestedBy: 쓸이름 }), ...((용도 === 'run' || 용도 === 'authoring') && { purpose: 용도 }) };
}

/**
 * 번호표. 사용 시작마다 새로 만들어 싣고 연장 · 반납에 같은 값을 보낸다. VISION 은 번호표가 같은 연장 · 반납만 받는다.
 * 같은 계정(qahub-runner)의 다른 일이 쓰는 디바이스를 반납해 그 테스트를 끊지 않게 한다 (러너 §5.2 "번호표" · Devicefarm ADR-068)
 */
export const 새번호표 = (): string => randomUUID();
const 번호표몸 = (번호표: string): RequestInit => ({ headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ticket: 번호표 }) });

type 기기 = { serial?: unknown; state?: unknown; detail?: unknown; model?: unknown; platform?: unknown };

// VISION 목록에는 윈도우 PC(pc-<이름>)도 IDLE 로 온다 — 폰 자리에 잡으면 /wd/hub 가 400 이라 폰 고르기 · 기기 목록은 뺀다 (도메인/게임 §3.10 「폰을 고르는 길은 PC 를 거른다」)
export const PC기기인가 = (d: { platform?: unknown }): boolean => d.platform === 'windows';
// 모델 이름은 진행 창 카드 머리에 적는다 — 옛 팜은 안 준다 (도메인/실행 §8.16 ⑤)
type 고름 = { serial: string; model?: string } | { reason: string };

/** 폰에 깔 앱 값이 스토어 앱의 패키지 이름이면 그것 — 깔지 않고 켜서 그 앱이 깔린 폰만 잡아야 한다 (러너 §5.2 「플레이스토어 앱 — 패키지 이름」) */
export const 거를패키지 = (app: string | null | undefined): string | undefined => (app != null && 패키지이름인가(app) ? app : undefined);

// 빈 폰(IDLE)만 고른다. 사람이 팜 화면에서 「쓰기」로 잡은 폰도 인증 없는 팜에서는 「내 것」으로 보여,
// 그 폰을 잡았다 놓으면 쓰던 사람이 쫓겨난다. 패키지를 주면 팜이 그 앱이 놓을 때 남는 폰만 준다 (VISION 안내서 11절 「스토어 앱」)
async function 빈폰을고른다(팜: string, 부르기: typeof fetch, 쉬기: (ms: number) => Promise<void>, 토큰: string | undefined, 패키지: string | undefined): Promise<고름> {
  const 끝 = Date.now() + 정리_기다림_ms;
  const 주소 = 패키지 === undefined ? `${팜}/api/devices` : `${팜}/api/devices?app=${encodeURIComponent(패키지)}`;
  for (;;) {
    const 목록 = await 부르기(주소, { headers: 팜머리(process.env, 토큰), signal: AbortSignal.timeout(팜_제한_ms) });
    // 인증 켠 팜은 토큰이 없거나 틀리면 401 이다 — 주소나 팜을 의심하기 전에 토큰을 보게 한다
    const 볼곳 = 토큰 === undefined ? 'DEVICE_FARM_RUN_AS · Auth delegated-pats clients 를 확인하세요' : 'Auth 의 대신 PAT 를 Device VISION 이 받지 않았습니다';
    if (!목록.ok) return { reason: `Device VISION 이 디바이스 목록을 주지 않았습니다 (HTTP ${목록.status})${목록.status === 401 ? ` — ${볼곳}` : ''}` };
    // 주소가 틀려 다른 쪽이 200 으로 HTML 을 주면 「닿지 못했다」가 아니라 이 말이어야 주소를 다시 본다
    const 몸 = (await 목록.json().catch(() => null)) as { value?: { devices?: 기기[] } } | null;
    if (몸 === null) return { reason: 'Device VISION 의 디바이스 목록을 읽지 못했습니다 — DEVICE_FARM_URL 을 확인하세요' };
    const 기기들 = (몸.value?.devices ?? []).filter((d) => !PC기기인가(d));
    // 깔린 폰이 없으면 기다려도 안 생긴다 — 바쁜 것과 갈라 사람이 팜 「남길 앱」을 보게 한다
    if (패키지 !== undefined && 기기들.length === 0) return { reason: `Device VISION 에 ${패키지} 가 설치된 디바이스가 없습니다` };
    const 빈폰 = 기기들.find((d) => d.state === 'IDLE' && typeof d.serial === 'string' && d.serial !== '');
    if (빈폰 !== undefined) return { serial: 빈폰.serial as string, ...(typeof 빈폰.model === 'string' && 빈폰.model !== '' && { model: 빈폰.model }) };
    if (!기기들.some((d) => d.detail === 'cleaning') || Date.now() >= 끝) return { reason: 'Device VISION 에 빈 디바이스가 없습니다' };
    await 쉬기(다시_볼_ms);
  }
}

// 화면이 새 탭으로 여는 링크다 — javascript: · file: 같은 주소는 안 넘긴다
export function 웹주소(값: unknown): string | undefined {
  if (typeof 값 !== 'string') return undefined;
  try {
    const { protocol } = new URL(값);
    return protocol === 'http:' || protocol === 'https:' ? 값 : undefined;
  } catch {
    return undefined;
  }
}

/** 사용 시작 거절 문장의 앞부분 — 뒤에 VISION 의 거절 이유가 붙는다 */
export const 할당거절 = 'Device VISION 이 디바이스를 할당하지 않았습니다';

// 거절이면 그 문장, 잡았으면 그 폰 화면 보기 링크(held.screen — 옛 팜은 없다). 닿지 못하면 던진다.
// exclusive 는 늘 싣는다. 정기 실행 · 호환성 · 디바이스 성능 · 작성이 한 계정(qahub-runner)이라, 안 실으면 VISION 이 서로 쓰는 디바이스를 내줘 반납 때 상대를 끊는다 (AFX-F8-01 · Devicefarm ADR-066)
export async function 잡는다(팜: string, serial: string, 부르기: typeof fetch, 분: number, 토큰: string | undefined, 번호표: string, 표시?: 요청표시): Promise<{ 거절: string; 상태: number } | { 화면: string | undefined; 끝?: number; 시계차?: number }> {
  const 잡기 = await 부르기(`${팜}/api/devices/${encodeURIComponent(serial)}/hold`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...팜머리(process.env, 토큰) },
    body: JSON.stringify({ minutes: 분, exclusive: true, ticket: 번호표, ...표시 }),
    signal: AbortSignal.timeout(팜_제한_ms),
  });
  // 팜은 기기 목록처럼 잡기 답도 { value } 로 감싼다(WebDriver 형태). 감싸지 않은 형태로 읽어 링크를 늘 놓쳤다 (2026-11-06 운영 시험 F9-19 T1 · T2)
  const 몸 = ((await 잡기.json().catch(() => null)) as { value?: { refused?: unknown; held?: { screen?: unknown; until?: unknown; now?: unknown } } } | null)?.value;
  if (잡기.ok) return { 화면: 웹주소(몸?.held?.screen), ...사용끝(몸?.held) };
  // 목록을 본 사이에 남이 잡았을 때가 흔하다. 팜의 거절 문장이 이유를 다 말한다
  return { 거절: `${할당거절}: ${typeof 몸?.refused === 'string' ? 몸.refused : `HTTP ${잡기.status}`}`, 상태: 잡기.status };
}

/**
 * 사용 종료 시각(이 서버 시계 ms)과 시계차(이 서버 시계 − VISION 시계 ms). VISION 은 사용 시작 · 연장 답에 자기 시계의 끝(until)과 지금(now)을 준다 — 시계 차이를 빼려고 남은 시간으로 옮긴다.
 * 끝은 도는 사이에 할당이 종료됐는지 볼 때(farmAcquire.ts 할당끝난이유), 시계차는 호환성이 그림을 찍은 시각을 맞출 때(호환성 §3.13 "화면 찾기" "단계") 쓴다. 옛 VISION 은 안 준다
 */
export const 사용끝 = (held: { until?: unknown; now?: unknown } | undefined): { 끝?: number; 시계차?: number } =>
  typeof held?.until === 'number' && typeof held.now === 'number' ? { 끝: Date.now() + held.until - held.now, 시계차: Date.now() - held.now } : {};

// 놓아야 팜이 깐 앱 · 앱 데이터를 정리한다. 실패해도 던지지 않는다 — 이미 난 판정을 덮지 않고, 잡기는 30분 뒤 팜이 스스로 푼다.
// 번호표가 다르면 VISION 이 409 로 거절한다. 같은 계정의 다른 일이 쓰는 디바이스라 반납하지 않은 것이다
export async function 폰을돌려준다(팜: string, serial: string, 부르기: typeof fetch, 토큰: string | undefined, 번호표: string): Promise<void> {
  try {
    const 몸 = 번호표몸(번호표);
    const res = await 부르기(`${팜}/api/devices/${encodeURIComponent(serial)}/hold`, {
      method: 'DELETE',
      ...몸,
      headers: { ...몸.headers, ...팜머리(process.env, 토큰) },
      signal: AbortSignal.timeout(팜_제한_ms),
    });
    if (!res.ok) console.error(`[farm] 폰 ${serial} 을 놓지 못했다: HTTP ${res.status}`);
  } catch (err) {
    console.error(`[farm] 폰 ${serial} 을 놓지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
}

/**
 * 긴 실행(게임)이 잡기를 30분 더 늘린다. 끝나기 10분 전이 아니면 팜이 409 로 거절하는데 그건 정상이라 조용히 넘긴다.
 * 그 밖의 실패도 던지지 않는다 — 늘리지 못해도 지금 항목은 돌고, 할당이 종료돼 끊긴 케이스는 저장할 때 미실행으로 바꾼다(farmAcquire.ts 끊긴결과를고친다). 늘렸으면 새 사용 종료 시각이다
 */
export async function 잡기를늘린다(팜: string, serial: string, 부르기: typeof fetch, 토큰: string | undefined, 번호표: string): Promise<number | undefined> {
  try {
    const 몸 = 번호표몸(번호표);
    const res = await 부르기(`${팜}/api/devices/${encodeURIComponent(serial)}/hold/extend`, {
      method: 'POST',
      ...몸,
      headers: { ...몸.headers, ...팜머리(process.env, 토큰) },
      signal: AbortSignal.timeout(팜_제한_ms),
    });
    if (!res.ok && res.status !== 409) console.error(`[farm] 폰 ${serial} 잡기를 늘리지 못했다: HTTP ${res.status}`);
    if (res.ok) return 사용끝(((await res.json().catch(() => null)) as { value?: { held?: { until?: unknown; now?: unknown } } } | null)?.value?.held).끝;
  } catch (err) {
    console.error(`[farm] 폰 ${serial} 잡기를 늘리지 못했다: ${err instanceof Error ? err.message : String(err)}`);
  }
  return undefined;
}

const 닿지못함 = (err: unknown): string => `Device VISION 에 닿지 못했습니다: ${err instanceof Error ? err.message : String(err)}`;
/** 이 서버가 디바이스마다 잠금을 쥔 디바이스를 Device VISION 이 다시 내줬다 — 같은 주인의 잡기가 겹쳤다. 환경 오류로 집계되게 Device VISION 으로 시작한다 */
export const 이서버가쓰는중 = 'Device VISION 이 이 서버에서 쓰는 중인 디바이스를 할당했습니다';

/** 조건 잡기로 잡은 디바이스. 러너에 udid 로 보낸다. 이름은 진행 창 카드 머리의 모델 이름이다(목록에서 읽고 못 읽으면 없다). 번호표는 연장 · 반납에 싣는다 */
export interface 잡은디바이스 {
  serial: string;
  번호표: string;
  화면: string | undefined;
  이름: string | undefined;
  /** 사용 종료 시각(ms). 연장하면 바뀐다. 도는 사이에 할당이 종료됐는지 본다 */
  끝?: number;
}
export type 쥔할당 = Pick<잡은디바이스, 'serial' | '번호표' | '끝'>;

export async function 모델이름(팜: string, serial: string, 부르기: typeof fetch, 토큰: string | undefined): Promise<string | undefined> {
  try {
    const 목록 = await 부르기(`${팜}/api/devices`, { headers: 팜머리(process.env, 토큰), signal: AbortSignal.timeout(팜_제한_ms) });
    const 기기들 = ((await 목록.json().catch(() => null)) as { value?: { devices?: 기기[] } } | null)?.value?.devices ?? [];
    const 모델 = 기기들.find((d) => d.serial === serial)?.model;
    return typeof 모델 === 'string' && 모델 !== '' ? 모델 : undefined;
  } catch {
    return undefined;
  }
}

/**
 * 빈 폰 하나를 잡아 그 번호로 일을 맡기고, 일이 어떻게 끝나든 놓는다. 못 잡으면 이유를 넘긴다 — 던지지 않는다. 분은 팜이 받는 30 · 60 · 120.
 * 토큰은 고른 대신 PAT 다(farmToken.ts). 없으면 DEVICE_FARM_TOKEN — 고르기 · 잡기 · 놓기가 같은 주인이어야 팜이 받는다.
 * 일에 그 폰 화면 보기 링크도 넘긴다 — 테스트 모드가 누른 사람에게 새 탭으로 건넨다 (도메인/실행 §3.2 「테스트 모드」 「VISION 링크」). 할당은 도는 사이에 종료됐는지 볼 때 쓴다(E2E).
 * 패키지는 거를패키지 값이다 — 스토어 앱이면 그 앱이 깔린 빈 폰만 잡는다
 */
export async function 팜폰으로<T>(
  팜: string,
  일: (udid: string, 화면: string | undefined, 이름: string | undefined, 할당: 쥔할당) => Promise<T>,
  못잡음: (이유: string) => T,
  부르기: typeof fetch = fetch,
  쉬기: (ms: number) => Promise<void> = (ms) => new Promise((깨운다) => setTimeout(깨운다, ms)),
  분: number = 잡는_분,
  토큰?: string | (() => Promise<string | undefined>),
  패키지?: string,
  표시?: 요청표시,
  // 빈 폰 대신 이 디바이스를 이 번호표로 — 정기 실행이 예약한 디바이스다. 반납은 놓기가 정한다(예약이면 회차가 반납한다 · 정기실행 §3.16 "디바이스 예약")
  고정?: { serial: string; 번호표: string; 놓기: (토큰: string | undefined) => Promise<void> },
): Promise<T> {
  // 함수면 놓을 때 다시 고른다 — 몇 시간 도는 게임 실행은 잡을 때 받은 대신 PAT 가 놓을 때 끝났을 수 있다(주인은 같다, 러너 §5.2 「기억 · 수명」)
  const 지금토큰 = typeof 토큰 === 'function' ? 토큰 : async () => 토큰;
  const 처음 = await 지금토큰();
  let serial: string;
  let 이름: string | undefined;
  try {
    const 고른것 = 고정 !== undefined ? { serial: 고정.serial, model: await 모델이름(팜, 고정.serial, 부르기, 처음) } : await 빈폰을고른다(팜, 부르기, 쉬기, 처음, 패키지);
    if ('reason' in 고른것) return 못잡음(고른것.reason);
    serial = 고른것.serial;
    이름 = 고른것.model;
  } catch (err) {
    return 못잡음(닿지못함(err));
  }
  let 화면: string | undefined;
  let 끝: number | undefined;
  const 번호표 = 고정?.번호표 ?? 새번호표();
  const 놓기 = 고정?.놓기 ?? ((t: string | undefined) => 폰을돌려준다(팜, serial, 부르기, t, 번호표));
  try {
    const 잡음 = await 잡는다(팜, serial, 부르기, 분, 처음, 번호표, 표시);
    if ('거절' in 잡음) return 못잡음(잡음.거절);
    ({ 화면, 끝 } = 잡음);
  } catch (err) {
    // 답이 늦게 왔을 뿐 팜은 잡았을 수 있다. 안 놓으면 그 폰이 30분 동안 빈 폰이 아니다. 번호표가 같아야 반납돼 남의 할당은 풀지 않는다
    await 놓기(처음);
    return 못잡음(닿지못함(err));
  }
  // 이 서버의 디바이스마다 잠금을 먼저 쥔 요청만 쓰고 진 요청은 반납한다. exclusive 라 이 할당은 이번 요청 것뿐이고, 안 하면 할당 시간 내내 묶인다 (실행 §3.2 · LEFT-F1-08)
  if (!디바이스를바로잡는다(serial)) {
    await 놓기(처음);
    return 못잡음(이서버가쓰는중);
  }
  try {
    return await 일(serial, 화면, 이름, { serial, 번호표, 끝 });
  } finally {
    디바이스를놓는다(serial);
    await 놓기(await 지금토큰().catch(() => 처음));
  }
}

// VISION 이 Chrome 데이터를 지우고 켠 뒤 DevTools 가 열릴 때까지 15초를 기다린다 — 그보다 넉넉히
const Chrome_제한_ms = 40_000;

/** 러너가 실제 폰 Chrome 에 붙을 칸 (러너 §5.2 「모바일 웹 — 실제 폰 Chrome」) */
export interface 폰Chrome칸 {
  udid: string;
  cdpUrl: string;
  farmToken?: string;
}

// 잡은 폰의 Chrome 을 깨끗이 켜고 DevTools 연결 주소를 받는다. 거절 · 못 닿음은 이유 문장이다 (VISION 안내서 13절)
async function Chrome을켠다(팜: string, serial: string, 부르기: typeof fetch, 토큰: string | undefined): Promise<{ cdpUrl: string } | { 이유: string }> {
  try {
    const res = await 부르기(`${팜}/api/devices/${encodeURIComponent(serial)}/chrome`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...팜머리(process.env, 토큰) },
      body: '{}',
      signal: AbortSignal.timeout(Chrome_제한_ms),
    });
    const 값 = ((await res.json().catch(() => null)) as { value?: { cdpUrl?: unknown; message?: unknown } } | null)?.value;
    if (!res.ok) return { 이유: `Device VISION 이 디바이스 Chrome 을 켜지 못했습니다: ${typeof 값?.message === 'string' ? 값.message : `HTTP ${res.status}`}` };
    // 러너 입구도 ws(s) 만 받는다 — 여기서 걸러야 이유가 VISION 쪽으로 남는다
    if (typeof 값?.cdpUrl !== 'string' || !/^wss?:\/\//.test(값.cdpUrl)) return { 이유: 'Device VISION 이 디바이스 Chrome 연결 주소를 주지 않았습니다' };
    return { cdpUrl: 값.cdpUrl };
  } catch (err) {
    return { 이유: 닿지못함(err) };
  }
}

/**
 * 모바일 웹을 실제 폰 Chrome 에서 — 빈 폰을 잡아 그 폰 Chrome 을 켜고 러너가 붙을 칸을 일에 넘긴 뒤 놓는다.
 * 디바이스 줄은 안 쓴다 — 폰 다툼은 팜의 잡기가 가른다 (도메인/실행 §3.2 「모바일 웹 실행 위치」).
 * 잡은 토큰은 서버 계정이어도 늘 farmToken 으로 싣는다 — 러너는 자기 토큰을 같은 팜 호스트에만 싣는다 (러너 §5.2)
 */
export function 폰Chrome으로<T>(
  팜: string,
  일: (칸: 폰Chrome칸, 화면: string | undefined, 이름: string | undefined, 할당: 쥔할당) => Promise<T>,
  못잡음: (이유: string) => T,
  토큰?: string,
  분?: number,
  부르기: typeof fetch = fetch,
  표시?: 요청표시,
): Promise<T> {
  const farmToken = 토큰 ?? (process.env.DEVICE_FARM_TOKEN || undefined);
  return 팜폰으로(
    팜,
    async (udid, 화면, 이름, 할당) => {
      const 켬 = await Chrome을켠다(팜, udid, 부르기, 토큰);
      return '이유' in 켬 ? 못잡음(켬.이유) : 일({ udid, cdpUrl: 켬.cdpUrl, ...(farmToken !== undefined && { farmToken }) }, 화면, 이름, 할당);
    },
    못잡음,
    부르기,
    undefined,
    분,
    토큰,
    undefined,
    표시,
  );
}
