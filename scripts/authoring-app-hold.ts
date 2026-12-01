// 앱 작성이 잡은 폰을 작성이 끝날 때까지 쥐게 팜 잡기를 늘린다 (도메인/작성 §3.6 「★ 앱 탐색」 결정 7 · APP-F4-06)
// appium-cli hold 는 30 · 60 · 120분만 받는다. 놓았다 다시 잡으면 팜이 앱 데이터를 지우고 그 사이 다른 실행이 폰을 가져갈 수 있어 늘린다
import { lstatSync, lutimesSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const 폰번호꼴 = /^[A-Za-z0-9._:-]{1,64}$/;

/** 잡은 폰 기록 이름 — held 는 AI 가, held-<번호> 는 폰 돌려 보기가 나눠 돌리려고 더 잡은 폰이다. 폴더가 보통 폴더가 아니면 null */
export function 잡은기록들(폴더: string): string[] | null {
  try {
    if (!lstatSync(폴더).isDirectory()) return null;
    return readdirSync(폴더).filter((n) => n === 'held' || /^held-[A-Za-z0-9._:-]{1,64}$/.test(n));
  } catch {
    return [];
  }
}

/** 자식이 쓴 기록 — 링크는 따라가지 않고 폰 번호 꼴만 받는다. 못 받으면 까닭 */
export function 기록읽기(기록: string): { serial: string; mtimeMs: number } | { 까닭: string } | null {
  try {
    const 정보 = lstatSync(기록);
    if (!정보.isFile() || 정보.size > 100) return { 까닭: '보통 파일이 아니라' };
    const serial = readFileSync(기록, 'utf8').trim();
    return 폰번호꼴.test(serial) ? { serial, mtimeMs: 정보.mtimeMs } : { 까닭: '디바이스 번호 형태가 아니라' };
  } catch {
    return null;
  }
}

// 지침이 잡는 시간으로 정한 30분(references/app.md §5 · game.md 「폰 잡기」). 기록 시각은 할당했거나 마지막으로 늘린 때다 — 팜은 끝나기 10분 전부터만 30분을 더하므로 늘린 때부터 30분은 산다.
// 그보다 오래된 기록의 할당은 VISION 이 이미 풀었다 — 그 디바이스를 지금 같은 계정의 다른 일이 할당했을 수 있고 VISION 은 계정만 보고 연장 · 반납 · 세션을 받아 준다
export const 잡기_수명_ms = 30 * 60_000;

/**
 * 살아 있는 잡기 기록의 디바이스 번호. 30분 넘은 기록은 지우고 null — 작성 컨테이너를 다시 켠 뒤 이어 걸면 기록이 남아 남의 할당을 늘리고 반납했다(AFX-F10-01 3-1).
 * 이어 걸기 · 에이전트 연장 · 돌려 보기 명령 · 도우미 명령 · 게임 할당 명령이 모두 이 기준을 본다. 지우면 AI 의 release 도 그 디바이스를 반납하지 않는다
 */
export function 살아있는기록(기록: string, 지금 = Date.now()): string | null {
  const 읽음 = 기록읽기(기록);
  if (읽음 === null || '까닭' in 읽음) return null;
  if (지금 - 읽음.mtimeMs <= 잡기_수명_ms) return 읽음.serial;
  rmSync(기록, { force: true });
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
      headers: 토큰 ? { authorization: `Bearer ${토큰}` } : {},
      signal: AbortSignal.timeout(10_000),
    });
    // 늘린 때를 기록 시각으로 남긴다 — 에이전트를 다시 켜도 놓기 · 이어 걸기가 같은 시각을 본다. 링크는 따라가지 않는다(자식 파일)
    if (res.ok) {
      try {
        lutimesSync(기록, 지금 / 1000, 지금 / 1000);
      } catch {
        // 그 사이 AI 가 놓아 기록을 지웠다
      }
    } else if (res.status !== 409) console.error(`[작성] ${번호}번 — 잡아 둔 폰 ${serial} 을 더 쥐지 못했다: HTTP ${res.status}`);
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
