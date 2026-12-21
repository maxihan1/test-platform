// 앱 작성이 잡은 폰을 작성이 끝날 때까지 쥐게 팜 잡기를 늘린다 (도메인/작성 §3.6 「★ 앱 탐색」 결정 7 · APP-F4-06)
// appium-cli hold 는 30 · 60 · 120분만 받는다. 놓았다 다시 잡으면 팜이 앱 데이터를 지우고 그 사이 다른 실행이 폰을 가져갈 수 있어 늘린다
import { lstatSync, lutimesSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';

const 폰번호형태 = /^[A-Za-z0-9._:-]{1,64}$/;
/** 기록읽기가 디바이스 번호 형태가 아닌 기록에 주는 이유. 작성 끝 반납이 이 값과 비교해 그 파일을 삭제한다 */
export const 번호형태아님 = '디바이스 번호 형태가 아니라';

/**
 * 잡은 폰 기록 이름 — held 는 AI 가, held-<번호> 는 폰 돌려 보기가 나눠 돌리려고 더 잡은 폰이다. 폴더가 보통 폴더가 아니면 null.
 * held-session 은 control-cli 가 PC 녹화 id 를 두는 파일이라 디바이스 기록이 아니다(반납하면 녹화 id 로 반납을 보냈다)
 */
export function 잡은기록들(폴더: string): string[] | null {
  try {
    if (!lstatSync(폴더).isDirectory()) return null;
    return readdirSync(폴더).filter((n) => n === 'held' || (n !== 'held-session' && /^held-[A-Za-z0-9._:-]{1,64}$/.test(n)));
  } catch {
    return [];
  }
}

/** 자식이 쓴 기록 — 링크는 따라가지 않고 폰 번호 형태만 받는다. 못 받으면 이유 */
export function 기록읽기(기록: string): { serial: string; mtimeMs: number } | { 까닭: string } | null {
  try {
    const 정보 = lstatSync(기록);
    if (!정보.isFile() || 정보.size > 100) return { 까닭: '보통 파일이 아니라' };
    const serial = readFileSync(기록, 'utf8').trim();
    return 폰번호형태.test(serial) ? { serial, mtimeMs: 정보.mtimeMs } : { 까닭: 번호형태아님 };
  } catch {
    return null;
  }
}

/** 할당 기록 옆의 번호표 파일. held 는 ticket(appium-cli · control-cli 가 쓴다), held-<번호> 는 ticket-<번호>(폰 돌려 보기가 쓴다) */
export const 번호표파일 = (기록: string): string => join(dirname(기록), basename(기록).replace(/^held/, 'ticket'));

/**
 * 할당 기록의 번호표. 없거나 읽지 못하면 undefined. 번호표 없이 시작한 옛 할당(옛 CLI)이라 번호표 없이 보낸다.
 * 연장 · 반납에 같은 번호표를 실어야 VISION 이 받는다. 같은 계정의 다른 일이 쓰는 디바이스는 거절된다 (러너 §5.2 "번호표")
 */
export function 기록번호표(기록: string): string | undefined {
  try {
    const 파일 = 번호표파일(기록);
    const 정보 = lstatSync(파일);
    if (!정보.isFile() || 정보.size > 100) return undefined;
    const 값 = readFileSync(파일, 'utf8').trim();
    return 폰번호형태.test(값) ? 값 : undefined;
  } catch {
    return undefined;
  }
}

/** 연장 · 반납 요청의 머리와 본문. 번호표가 있으면 본문에 싣는다 */
export function 번호표요청(토큰: string | undefined, 번호표: string | undefined): { headers: Record<string, string>; body?: string } {
  const 인증: Record<string, string> = 토큰 ? { authorization: `Bearer ${토큰}` } : {};
  return 번호표 === undefined ? { headers: 인증 } : { headers: { ...인증, 'content-type': 'application/json' }, body: JSON.stringify({ ticket: 번호표 }) };
}

// 지침이 잡는 시간으로 정한 30분(references/app.md §5 · game.md 「폰 잡기」). 기록 시각 + 30분이 할당 끝이다 — 할당하면 할당한 때, 늘리면 기록시각맞추기가 연장 응답으로 맞춘다.
// 그보다 오래된 기록의 할당은 VISION 이 이미 풀었다 — 그 디바이스를 지금 같은 계정의 다른 일이 할당했을 수 있고 VISION 은 계정만 보고 연장 · 반납 · 세션을 받아 준다
export const 잡기_수명_ms = 30 * 60_000;

/**
 * 살아 있는 잡기 기록의 디바이스 번호. 30분 넘은 기록은 지우고 null — 작성 컨테이너를 다시 켠 뒤 이어 걸면 기록이 남아 남의 할당을 늘리고 반납했다(AFX-F10-01 3-1).
 * 이어 걸기 · 에이전트 연장 · 돌려 보기 명령 · 도우미 명령 · 게임 할당 명령이 모두 이 기준을 본다. 지우면 AI 의 release 도 그 디바이스를 반납하지 않는다
 */
/** 할당 · 연장 응답(`{ value: { held: { until, now } } }` — 둘 다 VISION 시계)에서 할당 끝까지 남은 ms. 못 읽으면 null */
export function 남은할당(답: unknown): number | null {
  const 잡음 = (답 as { value?: { held?: { until?: unknown; now?: unknown } } } | null)?.value?.held;
  return typeof 잡음?.until === 'number' && typeof 잡음.now === 'number' ? 잡음.until - 잡음.now : null;
}

/**
 * 늘린 뒤 기록 시각을 할당 끝의 30분 전으로 맞춘다 — 기록 시각 + 30분이 VISION 의 할당 끝이라 어디서 보든 30분 기준이 곧 VISION 이 할당을 풀었는지다.
 * 늘린 때로 찍으면 끝나기 10분 전에 늘린 할당은 다음 연장이 정확히 30분 뒤라 타이머가 조금만 늦어도 살아 있는 기록을 지웠다(AFX-F10-01 코드 리뷰).
 * 남은 시간을 모르면 지금 — 늘린 할당은 적어도 30분 산다. 그 사이 놓아 기록이 없으면 넘긴다. 링크는 따라가지 않는다(자식 파일)
 */
export function 기록시각맞추기(기록: string, 지금: number, 남은: number | null): void {
  const 때 = (남은 === null ? 지금 : 지금 + 남은 - 잡기_수명_ms) / 1000;
  try {
    lutimesSync(기록, 때, 때);
  } catch {
    // 그 사이 AI 가 놓아 기록을 지웠다
  }
}

export function 살아있는기록(기록: string, 지금 = Date.now()): string | null {
  const 읽음 = 기록읽기(기록);
  if (읽음 === null || '까닭' in 읽음) return null;
  if (지금 - 읽음.mtimeMs <= 잡기_수명_ms) return 읽음.serial;
  rmSync(기록, { force: true });
  rmSync(번호표파일(기록), { force: true });
  return null;
}

/**
 * 한 번 — 작업 폴더 `.appium-cli/held`(AI 가 잡은 폰 · 게임 학습은 `.control-cli/held` 의 폰이나 PC)만 팜 `/hold/extend`. 409(아직 10분 넘게 남음 · 이미 풀림)는 조용히 넘긴다.
 * `held-<번호>`(폰 돌려 보기가 더 잡은 폰)는 그 명령이 죽어 남은 것이라 늘리지 않는다 — 30분 뒤 팜이 풀어 다른 실행이 쓴다.
 * 던지지 않는다 — 못 늘리면 30분 뒤 팜이 풀고, AI 의 다음 명령이 「잡은 폰 없음」으로 알게 된다
 */
export async function 잡기한번늘리기(트리: string, 팜: string, 토큰: string | undefined, 번호: number, 부르기: typeof fetch = fetch, 지금 = Date.now(), 기록폴더 = '.appium-cli'): Promise<void> {
  const 폴더 = join(트리, 기록폴더);
  if (잡은기록들(폴더)?.includes('held') !== true) return;
  const 기록 = join(폴더, 'held');
  const serial = 살아있는기록(기록, 지금);
  if (serial === null) return;
  try {
    const res = await 부르기(`${팜}/api/devices/${encodeURIComponent(serial)}/hold/extend`, {
      method: 'POST',
      ...번호표요청(토큰, 기록번호표(기록)),
      signal: AbortSignal.timeout(10_000),
    });
    // 할당 끝을 기록 시각으로 남긴다 — 에이전트를 다시 켜도 놓기 · 이어 걸기가 같은 시각을 본다
    if (res.ok) 기록시각맞추기(기록, 지금, 남은할당(await res.json().catch(() => null)));
    else if (res.status !== 409) console.error(`[작성] ${번호}번 — 잡아 둔 폰 ${serial} 을 더 쥐지 못했다: HTTP ${res.status}`);
  } catch (err) {
    console.error(`[작성] ${번호}번 — 잡아 둔 폰 ${serial} 을 더 쥐지 못했다: ${err instanceof Error ? err.name : '알 수 없는 오류'}`);
  }
}

// 팜은 끝나기 10분 전부터만 늘려 준다 — 5분마다 부르면 그 창을 놓치지 않는다
const 늘리기_ms = 5 * 60_000;

/** 자식이 도는 동안(세션 사이 · 크레딧→구독 이어 띄우기 포함) 5분마다 늘린다 — 끄는 함수를 돌려준다. 토큰은 부를 때마다 받는다(30분마다 갈아 끼운다) */
export function 잡기늘리기(트리: string, 팜: string, 토큰: () => string | undefined, 번호: number, 기록폴더?: string): () => void {
  const 타이머 = setInterval(() => void 잡기한번늘리기(트리, 팜, 토큰(), 번호, fetch, Date.now(), 기록폴더), 늘리기_ms);
  return () => clearInterval(타이머);
}
