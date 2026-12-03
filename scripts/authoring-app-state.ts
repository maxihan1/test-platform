// 앱 준비 도우미를 디바이스 없이 불러 보는 명령 — 앱 작성 AI 가 tests/<폴더>/helpers/*.helper.ts 의 request 꼴 함수를 하나 불러 돌려준 값이나 오류를 본다
// 케이스를 폰에서 돌리기 전에 준비 API 가 맞는지 보려는 것이다. 게임 쪽 authoring-game-state.ts 는 첫 인자가 admin 이고, 앱 도우미는 첫 인자가 Playwright request 다
// 쓰는 법: npx tsx scripts/authoring-app-state.ts <테스트 폴더> <함수 이름> ['<인자 JSON 배열>'] — 대상 서버는 앱 돌려 보기와 같은 주소(앱 줄)다

import { lstatSync, readdirSync, readFileSync, realpathSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { request } from '@playwright/test';

import { 환경비밀번호들 } from './authoring-accounts.js';
import { 결과글 } from './authoring-game-state.js';
import { 비밀가리기 } from './authoring-reverse.js';
import { 앱줄주소 } from './authoring-run3-env.js';

/** 글이 그 이름을 내보내나 — 선언(`export const|let|var|function|async function|function*`)과 목록(`export { 이름 }` · `export { 안 as 이름 }`). 밖에서 부르는 이름은 `as` 뒤다 */
export function 내보내나(글: string, 이름: string): boolean {
  const 선언 = new RegExp(`export\\s+(?:(?:async\\s+)?function\\s*\\*?\\s*|(?:const|let|var)\\s+)${이름.replace(/\$/g, '\\$')}(?![\\p{L}\\p{N}_$])`, 'u');
  if (선언.test(글)) return true;
  return [...글.matchAll(/export\s*(?:type\s+)?\{([^}]*)\}/g)].some((m) => m[1]!.split(',').some((칸) => 칸.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop() === 이름));
}

/**
 * 함수가 선언된 도우미 파일 — tests/<폴더>/helpers 아래 `*.helper.ts` 가운데 그 이름을 내보내는 첫 파일.
 * 파일을 부르기 전에 글로 먼저 찾는다(도우미마다 import 하면 부르지 않을 파일의 부수 효과까지 돈다). 폴더 · 파일이 링크면 트리 밖 코드를 돌릴 수 있어 일반 파일만 본다
 */
export function 도우미찾기(트리: string, 폴더: string, 이름: string): string | null {
  if (!/^[A-Za-z0-9._-]+$/.test(폴더) || 폴더.startsWith('.')) return null;
  const 자리 = join(트리, 'tests', 폴더, 'helpers');
  try {
    if (realpathSync(자리) !== join(realpathSync(join(트리, 'tests')), 폴더, 'helpers')) return null;
    for (const 파일 of readdirSync(자리).filter((f) => f.endsWith('.helper.ts')).sort()) {
      const 길 = join(자리, 파일);
      if (lstatSync(길).isFile() && 내보내나(readFileSync(길, 'utf8'), 이름)) return 길;
    }
  } catch {
    return null;
  }
  return null;
}

/** 0 불렀다 · 1 도우미가 던졌다 · 2 부를 수 없다 */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const [폴더, 이름, 인자글] = 인자;
  if (폴더 === undefined || 이름 === undefined || !/^[\p{L}\p{N}_$]+$/u.test(이름)) {
    console.error("쓰는 법: npx tsx scripts/authoring-app-state.ts <테스트 폴더> <함수 이름> ['<인자 JSON 배열>']");
    return 2;
  }
  const 주소 = 앱줄주소(env, true);
  if (주소 === null) {
    console.error('[앱 상태 도우미] 대상 서버 주소를 모른다(PLATFORM_BASE_URL · 계정의 baseUrl 이 없다) — 도우미를 못 부른다');
    return 2;
  }
  let 넘길: unknown[];
  try {
    const 값 = JSON.parse(인자글 ?? '[]') as unknown;
    if (!Array.isArray(값)) throw new Error('배열이 아니다');
    넘길 = 값;
  } catch (e) {
    console.error(`[앱 상태 도우미] 인자는 JSON 배열로 준다 — ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
  const 자리 = 도우미찾기(트리, 폴더, 이름);
  if (자리 === null) {
    console.error(`[앱 상태 도우미] tests/${폴더}/helpers/*.helper.ts 에 "${이름}" 을 내보내는 도우미가 없다`);
    return 2;
  }
  let 비밀들: string[];
  try {
    비밀들 = 환경비밀번호들(env);
  } catch (e) {
    console.error(`[앱 상태 도우미] 가릴 값 목록을 못 만들었다 — ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
  const 함수 = ((await import(pathToFileURL(자리).href)) as Record<string, unknown>)[이름];
  if (typeof 함수 !== 'function') {
    console.error(`[앱 상태 도우미] "${이름}" 은 함수가 아니다 — ${자리}`);
    return 2;
  }
  const 요청 = await request.newContext({ baseURL: 주소 });
  let 값: unknown;
  try {
    값 = await (함수 as (...a: unknown[]) => unknown)(요청, ...넘길);
  } catch (e) {
    console.error(`[앱 상태 도우미] ${이름} 이 던졌다 — ${비밀가리기(e instanceof Error ? e.message : String(e), 비밀들)}\n첫 인자가 request 가 아닌 도우미(driver · page 를 받는 것)는 이 명령으로 못 부른다. 아니면 경로 · 본문을 가이드와 다시 맞춘다`);
    return 1;
  } finally {
    await 요청.dispose();
  }
  console.log(`[앱 상태 도우미] ${이름} 불렀다 · ${주소}\n${결과글(값, 비밀들)}`);
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await 실행(process.argv.slice(2));
}
