// 앱 준비 도우미를 디바이스 없이 불러 보는 명령 — 앱 작성 AI 가 tests/<폴더>/helpers/*.helper.ts 의 request 형태 함수를 하나 불러 돌려준 값이나 오류를 본다
// 케이스를 폰에서 돌리기 전에 준비 API 가 맞는지 보려는 것이다. 게임 쪽 authoring-game-state.ts 는 첫 인자가 admin 이고, 앱 도우미는 첫 인자가 Playwright request 이거나 계정 같은 값이다
// 쓰는 법: npx tsx scripts/authoring-app-state.ts <테스트 폴더> <함수 이름> ['<인자 JSON 배열>'] [--admin] — 대상 서버는 앱 돌려 보기와 같은 주소(앱 줄)다
// --admin 은 첫 인자가 케이스 몸통 admin 인 관리 API 도우미다. kit 처럼 같은 request 에 어드민 키 헤더만 싣는다(2026-12-04 PRP-F3-01). 주소는 키 JSON 의 키 줄 주소뿐이다(LEFT-F1-34)
// request 는 도우미의 첫 매개변수 이름이 request · admin 이거나 타입이 APIRequestContext 일 때만 넣는다. 계정을 첫 인자로 받는 도우미(MTA `글쓰기(누구, 본문)`)는 준 인자 그대로 부른다.
// 계정 값은 인자에 "$loginId" · "$loginPassword"(다른 역할은 "$loginId:<역할>")로 적으면 PLATFORM_ACCOUNTS 의 앱 줄 계정 값으로 채운다. 값을 명령 줄에 적지 않는다(2026-12-04 PRP-F3 리뷰)

import { lstatSync, mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { type APIRequestContext, request } from '@playwright/test';
import { 기본역할, 출처 } from '@platform/kit/accounts';
import ts from 'typescript';

import { 환경비밀번호들 } from './authoring-accounts.js';
import { 앱자료환경 } from './authoring-check-app-held.js';
import { 도우미읽기 } from './authoring-check-app-helpers.js';
import { 결과글, 어드민키 } from './authoring-game-state.js';
import { 비밀가리기, 비밀최소 } from './authoring-reverse.js';
import { 앱줄주소 } from './authoring-run3-env.js';
import { 폴더인가 } from './authoring-screens-keep-io.js';

/** 앱 자료 폴더 안 불러 보기 기록 자리. 도우미 목록(authoring-helper-list)이 함수마다 가장 새 기록을 읽는다 */
export const 앱기록자리 = 'app-state';

/** 반환값의 형태만 남긴다. 준비 도우미가 돌려주는 토큰 · 쿠키가 파일에 남지 않게 글은 길이만 적는다 */
export function 값모양(값: unknown, 깊이 = 0): unknown {
  if (typeof 값 === 'string') return `<글 ${값.length}자>`;
  if (typeof 값 === 'bigint' || typeof 값 === 'function' || typeof 값 === 'symbol') return `<${typeof 값}>`;
  if (값 === null || typeof 값 !== 'object') return 값;
  if (깊이 >= 4) return Array.isArray(값) ? `<목록 ${값.length}개>` : '<객체>';
  if (Array.isArray(값)) return 값.slice(0, 3).map((v) => 값모양(v, 깊이 + 1)).concat(값.length > 3 ? [`<외 ${값.length - 3}개>`] : []);
  return Object.fromEntries(Object.entries(값).map(([k, v]) => [k, 값모양(v, 깊이 + 1)]));
}

/**
 * 불러 본 결과를 `<자료>/app-state/<시각 17자리>-<함수>.json` 으로 남긴다(게임 플레이 기록과 같은 이름 형태). 반환값은 형태만, 오류 글의 비밀번호는 가린다.
 * 자료 폴더가 없거나 링크면 남기지 않는다. 남기지 못해도 부르기 결과는 그대로라 이유만 돌려준다
 */
export function 앱기록남기기(자료: string | undefined, 기록: { 함수: string; 인자: unknown[]; 걸린ms: number; 값?: unknown; 오류?: string }, 비밀들: readonly string[], 지금 = new Date()): string | null {
  try {
    if (!자료 || !폴더인가(자료)) return null;
    const 폴더 = join(자료, 앱기록자리);
    mkdirSync(폴더, { recursive: true, mode: 0o755 });
    if (!폴더인가(폴더)) return '기록 자리가 폴더가 아니다';
    const { 값, ...나머지 } = 기록;
    const 글 = JSON.stringify({ ...나머지, ...('값' in 기록 ? { 값: 값모양(값) } : {}) }, null, 2);
    // wx. 자식이 만든 링크를 따라 쓰지 않는다
    writeFileSync(join(폴더, `${지금.toISOString().replace(/\D/g, '').slice(0, 17)}-${기록.함수}.json`), 비밀가리기(글, 비밀들), { flag: 'wx' });
    return null;
  } catch (e) {
    return e instanceof Error ? e.message : String(e);
  }
}

/** 글이 그 이름을 내보내나 — 선언(`export const|let|var|function|async function|function*`)과 목록(`export { 이름 }` · `export { 안 as 이름 }`). 밖에서 부르는 이름은 `as` 뒤다 */
export function 내보내나(글: string, 이름: string): boolean {
  const 선언 = new RegExp(`export\\s+(?:(?:async\\s+)?function\\s*\\*?\\s*|(?:const|let|var)\\s+)${이름.replace(/\$/g, '\\$')}(?![\\p{L}\\p{N}_$])`, 'u');
  if (선언.test(글)) return true;
  return [...글.matchAll(/export\s*(?:type\s+)?\{([^}]*)\}/g)].some((m) => m[1]!.split(',').some((칸) => 칸.trim().replace(/^type\s+/, '').split(/\s+as\s+/).pop() === 이름));
}

/**
 * 함수가 선언된 도우미 파일 — tests/<폴더>/helpers 아래 `*.helper.ts` 가운데 그 이름을 내보내는 첫 파일.
 * 둘 이상이 내보내면 API 를 부르고 디바이스 없이 부를 수 있는 쪽(`도우미읽기` 의 갈린)을 고른다. 빠른 검사가 근거를 요구하는 쪽과 같은 파일이다(2026-12-04 LEFT-F1-34).
 * 파일을 부르기 전에 글로 먼저 찾는다(도우미마다 import 하면 부르지 않을 파일의 부수 효과까지 돈다). 폴더 · 파일이 링크면 트리 밖 코드를 돌릴 수 있어 일반 파일만 본다
 */
export function 도우미찾기(트리: string, 폴더: string, 이름: string): string | null {
  if (!/^[A-Za-z0-9._-]+$/.test(폴더) || 폴더.startsWith('.')) return null;
  const 자리 = join(트리, 'tests', 폴더, 'helpers');
  try {
    if (realpathSync(자리) !== join(realpathSync(join(트리, 'tests')), 폴더, 'helpers')) return null;
    const 글들 = readdirSync(자리)
      .filter((f) => f.endsWith('.helper.ts') && lstatSync(join(자리, f)).isFile())
      .sort()
      .map((f) => ({ 경로: `tests/${폴더}/helpers/${f}`, 글: readFileSync(join(자리, f), 'utf8') }));
    const 맞는 = 글들.filter((g) => 내보내나(g.글, 이름));
    if (맞는.length === 0) return null;
    const API파일들 = 맞는.length > 1 ? 도우미읽기(글들).갈린.get(이름) : undefined;
    return join(트리, (맞는.find((g) => API파일들?.has(g.경로)) ?? 맞는[0]!).경로);
  } catch {
    return null;
  }
}

/**
 * 도우미의 첫 매개변수 이름과 타입 글. 이름을 변경해 내보낸 것(`export { 안 as 이름 }`)은 안쪽 선언을 본다.
 * 선언을 못 찾으면(감싼 함수) undefined, 매개변수가 없거나 이름 하나가 아니면 null
 */
export function 첫매개변수(글: string, 이름: string): { 이름: string; 타입: string } | null | undefined {
  const sf = ts.createSourceFile('x.ts', 글, ts.ScriptTarget.Latest, true);
  for (const s of sf.statements) {
    let 함수: ts.SignatureDeclaration | undefined;
    if (ts.isFunctionDeclaration(s) && s.name?.text === 이름) 함수 = s;
    else if (ts.isVariableStatement(s)) {
      const 식 = s.declarationList.declarations.find((d) => ts.isIdentifier(d.name) && d.name.text === 이름)?.initializer;
      if (식 !== undefined && (ts.isArrowFunction(식) || ts.isFunctionExpression(식))) 함수 = 식;
    } else if (ts.isExportDeclaration(s) && s.exportClause !== undefined && ts.isNamedExports(s.exportClause)) {
      const 안 = s.exportClause.elements.find((e) => e.name.text === 이름 && e.propertyName !== undefined)?.propertyName?.text;
      if (안 !== undefined) return 첫매개변수(글, 안);
    }
    if (함수 === undefined) continue;
    const 첫 = 함수.parameters[0];
    return 첫 !== undefined && ts.isIdentifier(첫.name) ? { 이름: 첫.name.text, 타입: 첫.type?.getText(sf) ?? '' } : null;
  }
  return undefined;
}

const 계정자리표 = /^\$(loginId|loginPassword)(?::(.+))?$/;

/**
 * 인자 안의 계정 자리표를 그 역할 계정 값으로 채운다. 계정들은 부르는 쪽이 앱 줄과 대상 서버가 같은 것만 준다.
 * 없는 역할이면 던진다. 빈 값으로 부르면 도우미가 엉뚱한 오류를 낸다. `$login` 으로 시작하는데 자리표가 아닌 글도 던진다(`$loginId:` · `$loginid`).
 * 채운 값은 `채운` 에 모은다. 아이디도 출력 · 기록에서 가리려는 것이다
 */
export function 계정채우기(값: unknown, 계정들: readonly { role?: unknown; loginId?: unknown; loginPassword?: unknown }[], 채운: string[] = []): unknown {
  if (typeof 값 === 'string') {
    const m = 계정자리표.exec(값);
    if (m === null) {
      if (/^\$login/i.test(값)) throw new Error(`"${값}" 은 계정 자리표가 아니다. "$loginId" · "$loginPassword" · "$loginId:<역할>" 로 적는다`);
      return 값;
    }
    const 역할 = m[2] ?? 기본역할;
    const 찾은값 = 계정들.find((a) => (a.role ?? 기본역할) === 역할)?.[m[1] as 'loginId' | 'loginPassword'];
    if (typeof 찾은값 !== 'string' || 찾은값 === '') throw new Error(`"${역할}" 계정이 없다(PLATFORM_ACCOUNTS 의 앱 줄)`);
    채운.push(찾은값);
    return 찾은값;
  }
  if (Array.isArray(값)) return 값.map((v) => 계정채우기(v, 계정들, 채운));
  if (값 !== null && typeof 값 === 'object') return Object.fromEntries(Object.entries(값).map(([k, v]) => [k, 계정채우기(v, 계정들, 채운)]));
  return 값;
}

const HTTP방법 = new Set(['get', 'post', 'put', 'patch', 'delete', 'head', 'fetch']);
// 물음표 뒤(토큰이 실릴 수 있다)는 기록 · 출력에 안 남긴다
const 경로만 = (주소: string): string => {
  try {
    return new URL(주소).pathname;
  } catch {
    return 주소.split(/[?#]/)[0]!;
  }
};

/**
 * 도우미가 받은 4xx · 5xx 응답을 모은다 — request 의 메서드와 전역 fetch 를 감싼다. 던지지 않는 도우미의 불러 본 기록이 근거가 되던 구멍이다(PR #1212 남은 것).
 * 되돌리기를 꼭 불러 전역 fetch 를 원래대로 둔다.
 * ponytail: 받은 request 와 전역 fetch 만 본다. 도우미가 request.newContext · node:http 로 따로 부르면 못 본다. 그런 도우미가 나오면 newContext 도 감싼다
 */
export function 응답지켜보기(): { 감싸기: (r: APIRequestContext) => APIRequestContext; 틀린: string[]; 되돌리기: () => void } {
  const 틀린: string[] = [];
  const 적기 = (코드: number, 방법: string, 주소: string): void => void (코드 >= 400 && 틀린.push(`${String(코드)} ${방법.toUpperCase()} ${경로만(주소)}`));
  const 원래 = globalThis.fetch;
  globalThis.fetch = async (입력, 설정) => {
    const res = await 원래(입력, 설정);
    적기(res.status, 설정?.method ?? (입력 instanceof Request ? 입력.method : 'GET'), res.url);
    return res;
  };
  const 감싸기 = (r: APIRequestContext): APIRequestContext =>
    new Proxy(r, {
      get(t, k) {
        const v = Reflect.get(t, k, t) as unknown;
        if (typeof v !== 'function') return v;
        if (typeof k !== 'string' || !HTTP방법.has(k)) return (v as (...a: unknown[]) => unknown).bind(t);
        return async (주소: unknown, 설정?: { method?: string }) => {
          const res = await (v as (u: unknown, o?: unknown) => Promise<{ status(): number; url(): string }>).call(t, 주소, 설정);
          // request.fetch(요청 객체) 는 방법이 그 객체에 있다
          const 객체방법 = typeof (주소 as { method?: unknown } | null)?.method === 'function' ? (주소 as { method: () => string }).method() : 'GET';
          적기(res.status(), k === 'fetch' ? (설정?.method ?? 객체방법) : k, res.url());
          return res;
        };
      },
    });
  return { 감싸기, 틀린, 되돌리기: () => void (globalThis.fetch = 원래) };
}

/** 0 불렀다 · 1 도우미가 던졌거나 4xx · 5xx 를 받았다 · 2 부를 수 없다 */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const [폴더, 이름, 인자글] = 인자.filter((x) => x !== '--admin');
  if (폴더 === undefined || 이름 === undefined || !/^[\p{L}\p{N}_$]+$/u.test(이름)) {
    console.error("쓰는 법: npx tsx scripts/authoring-app-state.ts <테스트 폴더> <함수 이름> ['<인자 JSON 배열>'] [--admin]");
    return 2;
  }
  const 자리 = 도우미찾기(트리, 폴더, 이름);
  if (자리 === null) {
    console.error(`[앱 상태 도우미] tests/${폴더}/helpers/*.helper.ts 에 "${이름}" 을 내보내는 도우미가 없다`);
    return 2;
  }
  // request 는 첫 매개변수 이름이 request · admin 이거나 타입이 APIRequestContext 일 때 넣는다. 선언을 못 읽은 도우미는 전처럼 넣는다
  const 첫 = 첫매개변수(readFileSync(자리, 'utf8'), 이름);
  const 넣나 = 첫 === undefined || (첫 !== null && (첫.이름 === 'request' || 첫.이름 === 'admin' || /APIRequestContext/.test(첫.타입)));
  const 관리 = 인자.includes('--admin');
  if (관리 && !넣나) {
    console.error(`[앱 상태 도우미] "${이름}" 은 request 를 받지 않아 --admin 을 못 쓴다. 어드민 키는 request 를 받는 도우미에만 실린다`);
    return 2;
  }
  // 어드민 키는 --admin 을 적을 때만 보낸다. 키 없이 부르면 401 이 원인을 가린다
  if (!관리 && 첫?.이름 === 'admin') {
    console.error(`[앱 상태 도우미] "${이름}" 은 첫 매개변수가 admin 인 관리 API 도우미다. 끝에 --admin 을 붙여 부른다`);
    return 2;
  }
  const 키 = 관리 ? 어드민키(env.PLATFORM_ADMIN_KEY) : null;
  if (관리 && 키 === null) {
    console.error('[앱 상태 도우미] 어드민 키 없음 — 대상 서버 줄에 어드민 키가 없어 관리 API 도우미를 못 부른다. 그 준비뿐인 케이스는 보류다(머리 "어드민 키 없음")');
    return 2;
  }
  // 관리 API 는 키가 붙은 대상 서버 줄 주소로만. PLATFORM_BASE_URL 은 AI 가 다른 서버를 보려고 명령 앞에 흔히 붙여서 안 쓰고 키 JSON 의 주소(어드민키환경)를 쓴다.
  // ponytail: 실수로 붙인 주소만 막는다. 셸에서 키 JSON 자체를 고치는 것까지는 막지 않는다(자식 셸이 환경값을 쥐는 한 못 막는다)
  const 주소 = 관리 ? 키!.baseUrl : 앱줄주소(env, true);
  if (넣나 && 주소 === null) {
    console.error(`[앱 상태 도우미] 대상 서버 주소를 모른다(${관리 ? '어드민 키에 키 줄 주소가 없다. 키를 넘긴 작성 에이전트가 이 명령보다 옛 버전이다. 보류하지 말고 결과 요약에 이 줄을 그대로 적는다' : 'PLATFORM_BASE_URL · 계정의 baseUrl 이 없다'}) — 도우미를 못 부른다`);
    return 2;
  }
  let 받은: unknown[];
  try {
    const 값 = JSON.parse(인자글 ?? '[]') as unknown;
    if (!Array.isArray(값)) throw new Error('배열이 아니다');
    받은 = 값;
  } catch (e) {
    console.error(`[앱 상태 도우미] 인자는 JSON 배열로 준다 — ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
  let 넘길: unknown[];
  const 채운: string[] = [];
  try {
    // kit 이 케이스 계정을 채울 때처럼 앱 줄과 대상 서버(출처)가 같은 계정만 쓴다. 다른 서버 줄의 계정을 앱 서버 도우미에 넘기지 않는다
    const 앱줄 = 출처(앱줄주소(env, true));
    const 계정들 = (JSON.parse(env.PLATFORM_ACCOUNTS || '[]') as { baseUrl?: unknown; role?: unknown }[]).filter((a) => 앱줄 === null || a.baseUrl == null || 출처(a.baseUrl) === 앱줄);
    넘길 = 계정채우기(받은, 계정들, 채운) as unknown[];
  } catch (e) {
    console.error(`[앱 상태 도우미] 계정 자리표를 못 채웠다 — ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
  let 비밀들: string[];
  try {
    // 자리표로 채운 값(아이디 포함)도 출력 · 기록에서 가린다. 짧은 값은 다른 글자까지 가려 뺀다
    비밀들 = [...new Set([...환경비밀번호들(env), ...채운.filter((v) => v.length >= 비밀최소)])].sort((a, b) => b.length - a.length);
  } catch (e) {
    console.error(`[앱 상태 도우미] 가릴 값 목록을 못 만들었다 — ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
  const 함수 = ((await import(pathToFileURL(자리).href)) as Record<string, unknown>)[이름];
  if (typeof 함수 !== 'function') {
    console.error(`[앱 상태 도우미] "${이름}" 은 함수가 아니다 — ${자리}`);
    return 2;
  }
  const 요청 = 넣나 ? await request.newContext({ baseURL: 주소!, ...(키 === null ? {} : { extraHTTPHeaders: { [키.header]: 키.value } }) }) : null;
  const 시작 = Date.now();
  // 기록에는 받은 인자(자리표 그대로)를 남긴다. 채운 계정 값은 파일에 안 남는다
  const 남기기 = (칸: { 값?: unknown; 오류?: string }) => {
    const 못남김 = 앱기록남기기(env[앱자료환경], { 함수: 이름, 인자: 받은, 걸린ms: Date.now() - 시작, ...칸 }, 비밀들);
    if (못남김 !== null) console.error(`[앱 상태 도우미] 기록을 못 남겼다. ${못남김}`);
  };
  let 값: unknown;
  const 응답 = 응답지켜보기();
  try {
    값 = await (함수 as (...a: unknown[]) => unknown)(...(요청 === null ? [] : [응답.감싸기(요청)]), ...넘길);
  } catch (e) {
    // 4xx 뒤 본문 읽기에서 던지면 던진 글만으로는 원인을 모른다. 받은 응답을 같이 적는다
    const 글 = `${e instanceof Error ? e.message : String(e)}${응답.틀린.length > 0 ? ` (응답 ${응답.틀린.slice(0, 5).join(' · ')})` : ''}`;
    남기기({ 오류: 글 });
    const 안넣음 = 요청 === null ? '첫 매개변수가 request · admin 이 아니라 request 를 넣지 않고 준 인자 그대로 불렀다. ' : '';
    console.error(`[앱 상태 도우미] ${이름} 이 던졌다 — ${비밀가리기(글, 비밀들)}\n${안넣음}driver · page · 화면 객체를 받는 도우미는 이 명령으로 못 부른다. 아니면 경로 · 본문을 가이드와 다시 맞춘다`);
    return 1;
  } finally {
    응답.되돌리기();
    await 요청?.dispose();
  }
  if (응답.틀린.length > 0) {
    const 글 = `응답 ${응답.틀린.slice(0, 5).join(' · ')}`;
    남기기({ 오류: 글 });
    console.error(`[앱 상태 도우미] ${이름} 이 던지지 않았지만 ${비밀가리기(글, 비밀들)} 을 받았다 — 실패로 남긴다. 경로 · 본문을 가이드와 다시 맞추고 4xx 를 받으면 던지게 쓴다. 있나 확인 · 비우기는 404 · 409 를 받는 부르기 대신 목록을 조회해 있는 것만 지우고 없는 것만 만든다`);
    return 1;
  }
  남기기({ 값 });
  console.log(`[앱 상태 도우미] ${이름} 불렀다${요청 === null ? '' : ` · ${주소!}`}\n${결과글(값, 비밀들)}`);
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await 실행(process.argv.slice(2));
}
