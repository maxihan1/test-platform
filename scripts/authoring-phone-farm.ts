// 폰 돌려 보기가 디바이스 팜에서 덤 폰을 잡고 놓는다 — 목록 · 조건 잡기 · 놓기 (SPEC 도메인/작성 §3.6 「앱 화면」 「폰 여러 대로 나눠 돌린다」)
// authoring-phone-split 에서 떼어 냈다 — 나누는 규칙(순수 함수)과 팜 부르기를 가른다

import { randomUUID } from 'node:crypto';
import { rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { 패키지이름인가 } from '@platform/kit/protocol';

import type { 요청표시 } from '../apps/admin/src/execution/farm.js';

import { 기록번호표, 기록시각맞추기, 남은할당, 살아있는기록 } from './authoring-app-hold.js';

// 잡기 주소는 Appium 주소에서 /wd/hub 를 뗀 곳이다(Devicefarm docs/guides/test-platform.md §4 · §11)

export interface 팜 {
  부르기: typeof fetch;
  주소: string;
  토큰?: string | undefined;
  /** 사용 시작 본문의 요청한 사람 · 용도 — 자식 환경값에서 다듬어 온다 (러너 §5.2 "요청한 사람 · 용도") */
  표시?: 요청표시;
}

export interface 팜폰 {
  serial: string;
  state?: string;
  marketName?: string;
  model?: string;
}

async function 팜부르기(팜: 팜, 방법: string, 길: string, 몸?: unknown): Promise<unknown> {
  const res = await 팜.부르기(`${팜.주소}${길}`, {
    method: 방법,
    headers: { ...(팜.토큰 ? { authorization: `Bearer ${팜.토큰}` } : {}), ...(몸 === undefined ? {} : { 'content-type': 'application/json' }) },
    ...(몸 === undefined ? {} : { body: JSON.stringify(몸) }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json().catch(() => null);
}

/** 폰 목록 — 못 읽으면 null(나눠 돌리지 않고 잡은 폰 하나로 간다). 스토어 앱이면 그 앱이 남는 폰만 */
export async function 폰목록(팜: 팜, 질의 = ''): Promise<팜폰[] | null> {
  try {
    const v = (await 팜부르기(팜, 'GET', `/api/devices${질의}`)) as { value?: { devices?: 팜폰[] }; devices?: 팜폰[] } | null;
    const 폰들 = v?.value?.devices ?? v?.devices;
    return Array.isArray(폰들) ? 폰들.filter((p) => typeof p.serial === 'string') : null;
  } catch {
    return null;
  }
}

export const 빈폰질의 = (앱: string | undefined): string => (앱 !== undefined && 패키지이름인가(앱) ? `?app=${encodeURIComponent(앱)}&status=idle` : '?status=idle');

/** 끊긴 폰 — 뽑혔거나 adb 가 답이 없거나 팜이 빼 뒀다. 목록에 없거나 목록을 못 읽었으면 끊겼다고 하지 않는다 */
export const 끊겼나 = (목록: readonly 팜폰[] | null, 폰: string): boolean => ['OFFLINE', 'MAINTENANCE'].includes(목록?.find((p) => p.serial === 폰)?.state ?? '');

/** 사람이 읽을 폰 이름 — 판매명이 먼저 */
export const 폰이름 = (목록: readonly 팜폰[] | null, 폰: string): string => {
  const p = 목록?.find((x) => x.serial === 폰);
  return p?.marketName ?? p?.model ?? 폰;
};

export const 폰번호형태 = /^[A-Za-z0-9._:-]{1,64}$/;

/**
 * 더 할당한 디바이스의 기록. 번호표를 먼저 쓰고 그다음 디바이스 번호를 쓴다. held-<번호> 가 있으면 ticket-<번호> 도 있다.
 * 연장 · 반납이 그 번호표를 실어야 VISION 이 받는다 (러너 §5.2 "번호표" · 이름은 authoring-app-hold 번호표파일)
 */
function 덤기록쓰기(폴더: string, 폰: string, 번호표: string): void {
  writeFileSync(join(폴더, `ticket-${폰}`), 번호표);
  writeFileSync(join(폴더, `held-${폰}`), 폰);
}

function 덤기록삭제(폴더: string, 폰: string): void {
  rmSync(join(폴더, `held-${폰}`), { force: true });
  rmSync(join(폴더, `ticket-${폰}`), { force: true });
}

/**
 * 조건 할당의 답을 못 받았으면 VISION 이 할당했을 수 있다. 같은 번호표로 다시 보내면 VISION 이 새 디바이스를 고르지 않고 그 할당을 돌려줘 번호를 알고 반납한다 (러너 §5.2 "번호표" · LEFT-F1-47)
 * ponytail: 첫 요청이 VISION 에 안 닿았으면 다시 보낸 요청이 빈 디바이스를 새로 할당해 반납하므로 그 디바이스가 정리 동안 빠진다.
 * 첫 요청을 VISION 이 아직 처리하는 중이라 다시 보낸 요청이 먼저 거절되면 그 할당은 못 찾는다. 둘 다 드물어 그대로 둔다
 */
async function 다시받아반납(팜: 팜, 조건: object, 번호표: string): Promise<void> {
  const 받은 = ((await 팜부르기(팜, 'POST', '/api/devices/acquire', 조건).catch(() => null)) as { value?: { held?: { serial?: unknown } } } | null)?.value?.held?.serial;
  if (typeof 받은 === 'string' && 받은 !== '') await 팜부르기(팜, 'DELETE', `/api/devices/${encodeURIComponent(받은)}/hold`, { ticket: 번호표 }).catch(() => undefined);
}

/**
 * 빈 폰을 `몇` 대까지 잡는다(30분) — 팜의 조건 잡기(`POST /api/devices/acquire`)가 고르고 잡는 것을 한 번에 해 동시에 도는 작성끼리 같은 폰을 두고 다투지 않는다.
 * 잡은 폰마다 `<CLI 폴더>/held-<번호>` 와 번호표 `ticket-<번호>` 를 남긴다. 이 명령이 죽어도 에이전트의 잡은폰놓기가 놓는다. 빈 폰이 없다고 하면(409) 거기서 멈춘다.
 * 번호가 폰 번호 형태가 아니거나 기록을 못 쓰면 바로 놓는다 — 기록 이름 · 놓기가 그 번호를 못 다룬다
 */
export async function 덤폰잡기(팜: 팜, 몇: number, 앱: string | undefined, 폴더: string): Promise<string[]> {
  const 잡은: string[] = [];
  while (잡은.length < 몇) {
    const 번호표 = randomUUID();
    const 조건 = { minutes: 30, ticket: 번호표, ...(앱 !== undefined && 패키지이름인가(앱) ? { app: 앱 } : {}), ...팜.표시 };
    let 폰: unknown;
    try {
      // 팜은 잡기 답을 { value } 로 감싼다(admin farm.ts 와 같다). 감싸지 않은 형태로 읽어 받은 디바이스를 못 받은 것으로 처리했다 (AFX-F0-01 R1)
      폰 = ((await 팜부르기(팜, 'POST', '/api/devices/acquire', 조건)) as { value?: { held?: { serial?: unknown } } } | null)?.value?.held?.serial;
    } catch (err) {
      // 4xx 는 VISION 의 거절이라 할당한 것이 없다. 그 밖(끊김 · 중간 서버의 5xx)은 답을 못 받은 것이다
      if (!(err instanceof Error && /^HTTP 4/.test(err.message))) await 다시받아반납(팜, 조건, 번호표);
      break;
    }
    if (typeof 폰 !== 'string') {
      // 200 인데 번호가 없으면(본문을 읽다 끊김) 답을 못 받은 것과 같다
      await 다시받아반납(팜, 조건, 번호표);
      break;
    }
    try {
      if (!폰번호형태.test(폰)) throw new Error('디바이스 번호 형태가 아니다');
      덤기록쓰기(폴더, 폰, 번호표);
      잡은.push(폰);
    } catch {
      await 팜부르기(팜, 'DELETE', `/api/devices/${encodeURIComponent(폰)}/hold`, { ticket: 번호표 }).catch(() => undefined);
      if (폰번호형태.test(폰)) 덤기록삭제(폴더, 폰);
      break;
    }
  }
  return 잡은;
}

/**
 * 작성에 쓸 디바이스를 골라 둔 작성(`params.devices` — 에이전트가 `AUTHORING_DEVICES` 로 넘긴다)은 그 가운데서만 잡는다. 조건 잡기는 번호를 못 받아 번호마다 잡아 본다(30분).
 * 빈 줄 알았던 디바이스를 남이 먼저 잡았으면(409) 다음 번호로 간다. 기록 · 놓기는 덤폰잡기와 같다 (도메인/작성 §3.6 "★ 멀티 디바이스" "디바이스 고르기").
 * exclusive 를 실어 같은 계정(qahub-runner)의 정기 실행 · 다른 작성이 쓰는 디바이스도 409 로 받는다. 안 실으면 VISION 이 그 디바이스를 내줘 끝에 반납할 때 그쪽이 끊긴다 (AFX-F8-01 · Devicefarm ADR-066)
 */
export async function 고른폰잡기(팜: 팜, 후보: readonly string[], 몇: number, 폴더: string): Promise<string[]> {
  const 잡은: string[] = [];
  for (const 폰 of 후보) {
    if (잡은.length >= 몇) break;
    if (!폰번호형태.test(폰)) continue;
    const 번호표 = randomUUID();
    try {
      await 팜부르기(팜, 'POST', `/api/devices/${encodeURIComponent(폰)}/hold`, { minutes: 30, exclusive: true, ticket: 번호표, ...팜.표시 });
    } catch (err) {
      // 답을 못 받았으면 VISION 은 할당했을 수 있다 — 기록이 없어 에이전트도 못 반납하니 반납을 한 번 보낸다. 거절(HTTP 409)은 남의 할당이라 보내지 않는다.
      // 같은 번호표를 실어 같은 계정의 다른 일이 쓰는 디바이스면 VISION 이 반납을 거절한다 (러너 §5.2 "번호표")
      if (!(err instanceof Error && err.message.startsWith('HTTP '))) await 팜부르기(팜, 'DELETE', `/api/devices/${encodeURIComponent(폰)}/hold`, { ticket: 번호표 }).catch(() => undefined);
      continue;
    }
    try {
      덤기록쓰기(폴더, 폰, 번호표);
      잡은.push(폰);
    } catch {
      await 팜부르기(팜, 'DELETE', `/api/devices/${encodeURIComponent(폰)}/hold`, { ticket: 번호표 }).catch(() => undefined);
      덤기록삭제(폴더, 폰);
      break;
    }
  }
  return 잡은;
}

/** 주 디바이스가 바쁘거나 끊겼을 때 기다리는 시간 · 다시 보는 간격 (작성 §3.6 "주 디바이스와 서브 디바이스" 4) */
export const 주기다림_ms = 10 * 60_000;
const 주다시봄_ms = 30_000;

/**
 * AI 가 한 대로 하는 화면 훑기 · 배우기가 쥘 디바이스 — 맨 처음 선택한 주 디바이스다. 안 골랐으면 null(지금처럼 아무 빈 디바이스를 잡는다).
 * 주가 바쁘거나 끊겼으면 10분 동안 30초마다 다시 본다. 그래도 안 비면 고른 차례의 다음 빈 서브로 전환한다(전환: true).
 * 빈 서브도 없거나 처음부터 목록을 못 읽었거나 중단했으면 주 — 고른 것 밖은 잡지 않는다. 바쁘면 잡기가 거절돼 지금처럼 빈 디바이스가 없다고 끝나 다시 부른다.
 * 그 전에는 그 순간 빈 첫 대를 골라 VISION 재시작 · 이어하기 뒤 주가 달라졌다(MDA #16248 · 작성 §3.6 "주 디바이스와 서브 디바이스").
 * 같은 계정의 정기 실행이 쓰는 디바이스여도 거절된다. appium-cli(v0.18.0~) · control-cli(v0.19.0~)의 hold 가 exclusive 를 싣는다 (AFX-F8-01)
 */
export async function 주디바이스(
  팜: 팜,
  고른: readonly string[],
  앱: string | undefined,
  { 쉬기 = (ms: number) => new Promise<void>((r) => setTimeout(r, ms)), 그만 = () => false, 지금 = Date.now }: { 쉬기?: (ms: number) => Promise<void>; 그만?: () => boolean; 지금?: () => number } = {},
): Promise<{ 폰: string; 전환: boolean } | null> {
  const 주 = 고른[0];
  if (주 === undefined) return null;
  // 한 대뿐이면 전환할 서브가 없어 기다리지 않는다 — 게임 할당 명령과 같다
  if (고른.length === 1) return { 폰: 주, 전환: false };
  const 끝 = 지금() + 주기다림_ms;
  for (let 처음 = true; ; 처음 = false) {
    const 목록 = await 폰목록(팜, 빈폰질의(앱));
    // 처음부터 못 읽으면 VISION 이 없는 것이라 기다리지 않는다. 기다리는 도중 못 읽은 것은 VISION 재시작일 수 있어 계속 기다린다
    if ((목록 === null && 처음) || 그만()) return { 폰: 주, 전환: false };
    const 빈번호 = new Set((목록 ?? []).filter((p) => p.state === undefined || p.state === 'IDLE').map((p) => p.serial));
    if (빈번호.has(주)) return { 폰: 주, 전환: false };
    if (지금() >= 끝) {
      const 다음 = 고른.find((p) => 빈번호.has(p));
      return 다음 === undefined ? { 폰: 주, 전환: false } : { 폰: 다음, 전환: true };
    }
    await 쉬기(주다시봄_ms);
  }
}

/** 작성에 쓸 디바이스 목록 — 에이전트가 쉼표로 넘긴 값. 디바이스 번호 형태만 받는다. 안 골랐으면 빈 목록(팜의 아무 빈 디바이스나 쓴다) */
export const 고른폰들 = (값: string | undefined): string[] => [...new Set((값 ?? '').split(',').map((x) => x.trim()).filter((x) => 폰번호형태.test(x)))];

/** 그 디바이스 할당이 끝나기까지 남은 ms — VISION 목록의 할당 끝(session.until)에서 VISION 시계(now)를 뺀다. 할당이 없거나 못 읽으면 null */
export async function 남은할당ms(팜: 팜, 폰: string): Promise<number | null> {
  try {
    const v = (await 팜부르기(팜, 'GET', '/api/devices')) as { value?: { now?: unknown; devices?: { serial?: unknown; session?: { until?: unknown } }[] } } | null;
    const 끝 = v?.value?.devices?.find((p) => p.serial === 폰)?.session?.until;
    const 지금 = v?.value?.now;
    return typeof 끝 === 'number' && typeof 지금 === 'number' ? 끝 - 지금 : null;
  } catch {
    return null;
  }
}

/**
 * 잡은 폰 · PC 의 잡기를 늘리고 늘린 번호와 할당 끝까지 남은 ms(못 읽으면 null)를 돌려준다. 팜은 끝나기 10분 전부터만 30분을 더한다(그 전은 409). 던지지 않는다 — 못 늘리면 30분 뒤 팜이 푼다.
 * 번호표는 할당할 때 실은 값이다. 없으면(옛 CLI 의 할당) 싣지 않는다
 */
export async function 폰잡기늘리기(팜: 팜, 폰들: readonly string[], 번호표: (폰: string) => string | undefined = () => undefined): Promise<[string, number | null][]> {
  const 몸 = (폰: string): { ticket: string } | undefined => {
    const 값 = 번호표(폰);
    return 값 === undefined ? undefined : { ticket: 값 };
  };
  const 늘림 = await Promise.all(폰들.map((폰) => 팜부르기(팜, 'POST', `/api/devices/${encodeURIComponent(폰)}/hold/extend`, 몸(폰)).then((답) => ({ 남은: 남은할당(답) }), () => null)));
  return 폰들.flatMap((폰, i): [string, number | null][] => (늘림[i] === null ? [] : [[폰, 늘림[i]!.남은]]));
}

// 팜은 끝나기 10분 전부터만 늘려 준다 — 5분마다 부르면 그 창을 놓치지 않는다
const 늘리기_ms = 5 * 60_000;

/**
 * 오래 도는 돌려 보기 동안 잡기를 바로 한 번, 그 뒤 5분마다 늘린다. 토큰은 부를 때마다 받는다(authoring-farm-token 이 1분마다 갈아 끼운다).
 * 늘린 폰의 잡기 기록(AI 가 잡은 폰은 `held`, 더 잡은 폰은 `held-<번호>`)의 시각도 고친다 — 에이전트의 잡은폰놓기 · 10판 확인이 그 시각으로 잡기가 살아 있는지 본다.
 * 더 잡은 폰 기록을 안 고치면 이 명령이 강제로 꺼졌을 때 에이전트가 30분 지난 기록으로 보고 놓지 않아 팜이 풀 때까지 남는다(AFX-F4-01).
 * 기록이 없거나 30분 넘은 디바이스는 늘리지 않는다 — VISION 이 이미 풀어 같은 계정의 다른 일이 할당했을 수 있다(AFX-F10-01 3-1). 묵은 기록은 지운다.
 * 끄는 함수는 도는 중인 늘리기를 기다린다 — 끈 뒤에 놓은 기록의 시각을 고치지 않게
 */
export function 잡기계속늘리기(팜: 팜, 토큰: () => string | undefined, 폰들: readonly string[], 기록들: ReadonlyMap<string, string>): () => Promise<void> {
  let 도는중: Promise<void> | undefined;
  const 한번 = () => {
    const 살아있는 = 폰들.filter((폰) => {
      const 기록 = 기록들.get(폰);
      return 기록 !== undefined && 살아있는기록(기록) !== null;
    });
    도는중 ??= 폰잡기늘리기({ ...팜, 토큰: 토큰() }, 살아있는, (폰) => 기록번호표(기록들.get(폰)!))
      .then((늘린) => {
        // 할당 끝의 30분 전으로 맞춘다 — 놓았으면 넘기고, AI 가 잡은 폰이면 다음 부름이 "잡은 폰 없음"으로 알린다
        const 지금 = Date.now();
        for (const [폰, 남은] of 늘린) 기록시각맞추기(기록들.get(폰)!, 지금, 남은);
      })
      .finally(() => (도는중 = undefined));
  };
  한번();
  const 타이머 = setInterval(한번, 늘리기_ms);
  return async () => {
    clearInterval(타이머);
    await 도는중;
  };
}

/** 덤 폰을 놓는다 — 실패해도 던지지 않는다(30분이면 팜이 스스로 푼다) */
export async function 덤폰놓기(팜: 팜, 폰들: readonly string[], 폴더: string): Promise<void> {
  await Promise.all(
    폰들.map(async (폰) => {
      const 번호표 = 기록번호표(join(폴더, `held-${폰}`));
      await 팜부르기(팜, 'DELETE', `/api/devices/${encodeURIComponent(폰)}/hold`, 번호표 === undefined ? undefined : { ticket: 번호표 }).catch(() => undefined);
      덤기록삭제(폴더, 폰);
    }),
  );
}
