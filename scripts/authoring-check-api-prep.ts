// API 준비 검사. admin 으로 부르거나 도우미가 부르는 경로가 API 문서 원문 · 애플리케이션 가이드에 있나 · 원문에 만들기 API 가 있는데 보류했나 (도메인/API §3.8 "작성" · 2026-12-04 PRP-F5-01)
// API 는 원문이 지도다. 지침만 두면 관리 API 경로를 짐작해도 못 본다(2026-12-03 사용자 "검사도구도 있어야해")
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import ts from 'typescript';

import { API반영사본이름, 판파일이름 } from './authoring-api.js';
import { 경로형태, 주소값, 줄번호, 파싱 } from './authoring-check-app-helpers.js';
import { 가이드경로들, 같은길, 경로칸, 기획서경로들 } from './authoring-check-app-prep.js';
import { 제외안내 } from './authoring-check-precondition.js';
import { type 감싼API, 감싼API들, 부르는경로들, 폴더도우미글들 } from './authoring-check-prep-paths.js';
import { 백틱벗기기, 표읽기 } from './authoring-md-table.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 에이전트가 API 작성의 자식에게 주는 자료 폴더. API 문서 원문(api-doc.json) · 가이드 원본 · 도우미 목록 표시가 있다 */
export const API자료환경 = 'AUTHORING_API_DIR';

const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const 메서드들 = ['get', 'put', 'post', 'delete', 'patch', 'head', 'options'];

/** servers[0].url 의 앞 경로(`/v2`). 서버 변수는 기본값으로 채운다(kit apiShape 틀찾기와 같다). 없거나 못 읽으면 빈 글자 */
export function 서버앞(문서: unknown): string {
  if (!객체인가(문서)) return '';
  const 서버 = Array.isArray(문서.servers) && 객체인가(문서.servers[0]) ? 문서.servers[0] : {};
  const 변수들 = 객체인가(서버.variables) ? 서버.variables : {};
  let 앞 = '';
  try {
    if (typeof 서버.url === 'string') {
      const 채운 = 서버.url.replace(/\{([^}]*)\}/g, (_, 이름: string) => {
        const 변수 = 변수들[이름];
        return 객체인가(변수) && ['string', 'number'].includes(typeof 변수.default) ? String(변수.default) : '0';
      });
      앞 = new URL(채운, 'http://x').pathname.replace(/\/+$/, '');
    }
  } catch {
    // 못 읽는 서버 주소면 앞을 안 붙인다
  }
  return 앞;
}

/** 경로 틀 그대로의 칸과 서버 앞 경로를 붙인 칸 */
const 두칸 = (틀: string, 앞: string): string[][] => [경로칸(틀), 앞 === '' ? null : 경로칸(앞 + 틀)].filter((x): x is string[] => x !== null);

/** 문서 안 `$ref`(`#/…`)를 따라간다. OpenAPI 3.1 은 경로 항목도 `$ref` 로 적는다(kit apiShape 풀린과 같다) */
function 풀린(문서: Record<string, unknown>, v: unknown): unknown {
  let 지금 = v;
  for (let i = 0; i < 10 && 객체인가(지금) && typeof 지금.$ref === 'string' && 지금.$ref.startsWith('#/'); i++) {
    지금 = 지금.$ref.slice(2).split('/').reduce<unknown>((o, k) => (객체인가(o) ? o[k.replace(/~1/g, '/').replace(/~0/g, '~')] : undefined), 문서);
  }
  return 지금;
}

/** 원문의 (메서드 · 경로 틀 · 경로 칸). servers[0].url 에 경로가 있으면 그 앞을 붙인 칸도 든다 */
export function 원문경로들(문서: unknown): { 메서드: string; 틀: string; 칸: string[] }[] {
  if (!객체인가(문서) || !객체인가(문서.paths)) return [];
  const 앞 = 서버앞(문서);
  return Object.entries(문서.paths).flatMap(([틀, 날줄]) => {
    const 줄 = 풀린(문서, 날줄);
    return (객체인가(줄) ? 메서드들.filter((m) => m in 줄) : []).flatMap((m) => 두칸(틀, 앞).map((칸) => ({ 메서드: m.toUpperCase(), 틀, 칸 })));
  });
}

/**
 * 케이스 파일에서 몸통 `admin` 으로 부른 경로. `admin.post(…)` 처럼 바로 부르면 글자로 적은 주소만 본다(도우미 파일의 부르는경로들은 const · 감싼 주소도 읽는다).
 * 감싼 API 함수(그 파일에서 부를 수 있는 것. 감싼API들 이 케이스 파일 안에 만든 것과 import 한 도우미 것을 준다)에 `admin` 과 같이 넘긴 경로(`관리지우기(admin, '/v1/…', 대상)`)도 본다.
 * 이때는 const 주소도 따라간다. `request` 로만 넘기면 시험 대상이라 안 본다(2026-12-04 LEFT-F1-50).
 * admin 은 요청 도구 자리로 넘겼을 때만 본다. `복사(request, '/v1/…', admin)` 는 시험 대상 요청이다. 요청 도구 자리를 못 읽은 함수는 아무 자리나 본다(2026-12-05 LEFT-F1-59)
 */
export function admin경로들(글: string, 감싼: 감싼API = 감싼API들([{ 경로: 'x.ts', 글 }]).get('x.ts')!): { 주소: string; 줄: number }[] {
  const 들: { 주소: string; 줄: number }[] = [];
  for (const m of 글.matchAll(/\badmin\s*\.\s*(?:get|post|put|patch|delete|head|fetch)\s*\(\s*(['"`])((?:\/|https?:\/\/|\$\{[^}]*\}\/)[^'"`\n]*?)\1/g)) {
    들.push({ 주소: m[2]!, 줄: 글.slice(0, m.index).split('\n').length });
  }
  if (감싼.size === 0) return 들;
  const sf = 파싱(글);
  const 걷기 = (n: ts.Node): void => {
    const 항목 = ts.isCallExpression(n) && ts.isIdentifier(n.expression) ? 감싼.get(n.expression.text) : undefined;
    const 도구들 = 항목 === undefined || !ts.isCallExpression(n) ? [] : 항목.도구 < 0 ? n.arguments : [n.arguments[항목.도구]];
    if (항목 !== undefined && ts.isCallExpression(n) && 도구들.some((a) => a !== undefined && ts.isIdentifier(a) && a.text === 'admin')) {
      const { 자리, 앞 } = 항목;
      const a = n.arguments[자리];
      const 값 = a === undefined ? null : 주소값(a, sf);
      if (a !== undefined && 값 !== null && 경로형태.test(앞 + 값)) 들.push({ 주소: 앞 + 값, 줄: 줄번호(a, sf) });
    }
    ts.forEachChild(n, 걷기);
  };
  걷기(sf);
  return 들;
}

export interface 파일글 {
  경로: string;
  글: string;
}

/**
 * 원문 · 가이드에 없는 경로. 케이스 파일은 `admin` 으로 부른 것(감싼 함수에 admin 과 같이 넘긴 것도)만, 도우미 파일(helpers/)은 부르는 경로 전부를 본다.
 * 도우미는 받은 요청 도구가 admin 인지 인증 이름인지 몰라서다. 도우미가 감싼 API 함수(`관리지우기(admin, '/…', 대상)`)에 넘긴 경로도 본다(2026-12-04 LEFT-F1-39).
 * 케이스가 `api(…)` 로 부르는 경로는 시험 대상이라 kit 모양 확인이 본다
 */
export function 원문밖경로(파일들: readonly 파일글[], 아는: readonly string[][], 기준?: ReadonlyMap<string, string> | null, 도우미들: readonly 파일글[] = []): string[] {
  const 바뀐 = new Set(파일들.map((f) => f.경로));
  const 지금글들 = [...도우미들.filter((d) => !바뀐.has(d.경로)), ...파일들];
  const 지금 = 감싼API들(지금글들);
  // 기준 글은 기준 시점의 감싼 함수로 읽는다. 감싼 함수의 앞 경로만 변경해도 이번 작성 몫이다(2026-12-04 LEFT-F1-51)
  const 옛감싼 = 감싼API들(지금글들.flatMap((f) => {
    const 글 = 바뀐.has(f.경로) ? 기준?.get(f.경로) : f.글;
    return 글 === undefined ? [] : [{ 경로: f.경로, 글 }];
  }));
  return 파일들.flatMap((f) => {
    const 도우미 = /\/helpers\//.test(f.경로);
    const 뽑기 = (글: string, 감싼: 감싼API | undefined) => (도우미 ? 부르는경로들(글, 감싼) : admin경로들(글, 감싼));
    // 앞 작성이 쓴 경로는 이번 작성 몫이 아니다 — 기준 글에 같은 주소가 있으면 안 본다
    const 옛 = new Set(뽑기(기준?.get(f.경로) ?? '', 옛감싼.get(f.경로)).map((x) => x.주소));
    return 뽑기(f.글, 지금.get(f.경로)).flatMap(({ 주소, 줄 }) => {
      const 칸 = 경로칸(주소);
      if (칸 === null || 옛.has(주소) || 아는.some((a) => 같은길(칸, a))) return [];
      return [`${f.경로}:${String(줄)} ${주소.slice(0, 80)}. ${도우미 ? '도우미가 부르는' : 'admin 으로 부른'} 경로가 API 문서 원문에도 애플리케이션 가이드에도 기획서 확정 항목에도 없다. 경로를 짐작하지 않는다. 원문 · 가이드 · 기획서에 있는 경로로 변경하거나, 만들 경로가 없으면 ${제외안내}`];
    });
  });
}

/** "바뀐 API 만 다시 작성" 의 없어진 API 경로. 새 버전 원문에는 없지만 그 API 를 부르던 케이스는 지우지 않고 남긴다(references/apply.md §6 의 3) */
export function 없어진경로들(사본글: string | null, 앞 = ''): string[][] {
  try {
    const 작업 = (JSON.parse(사본글 ?? '{}') as { 작업?: { change?: unknown; path?: unknown }[] }).작업 ?? [];
    return 작업.filter((o) => o.change === 'REMOVED' && typeof o.path === 'string').flatMap((o) => 두칸(String(o.path), 앞));
  } catch {
    return [];
  }
}

/**
 * 경고. 이번에 바뀐 보류 줄인데 원문에 만들기 API(POST)가 있다. 그 데이터를 만드는 API 인지 프로그램은 못 가려 짚기만 한다(2026-10-26 결정. 남은 보류는 막지 않는다).
 * 계정 미등록(인증 · 어드민 키 · 역할)과 서버 오류(5xx) · 끊김 보류는 만들기 API 로 풀 수 없어 뺀다
 */
export function 만들기있는보류(표글: string, 원문: readonly { 메서드: string; 틀: string }[], 볼?: ReadonlySet<string>): string[] {
  const 만들기 = [...new Set(원문.filter((r) => r.메서드 === 'POST').map((r) => r.틀))];
  if (만들기.length === 0) return [];
  const 보기 = `${만들기.slice(0, 5).join(' · ')}${만들기.length > 5 ? ` 외 ${String(만들기.length - 5)}개` : ''}`;
  return 표읽기(표글, '요구사항').flatMap((줄) => {
    const tcId = 백틱벗기기(줄['tcId'] ?? '');
    const 까닭 = /보류 — (.+)$/.exec(줄['출처'] ?? '')?.[1];
    if (까닭 === undefined || /계정 미등록|서버 오류|끊김/.test(까닭) || (볼 !== undefined && !볼.has(tcId))) return [];
    return [`요구 ${줄['요구'] ?? '?'}(${tcId}). 보류 전에 API 문서 원문의 만들기 API(${보기})로 그 데이터를 만들 수 있는지 확인한다. 만들 수 있으면 시드 · 보류로 가지 않고 준비에서 만든 뒤 finally 에서 지운다`];
  });
}

interface 결과 {
  이름: string;
  ok: boolean;
  줄들: string[];
  경고?: boolean;
}

/**
 * 빠른 검사 `마지막` 의 API 줄 둘. 바뀐 파일을 못 읽으면 앞 작성 것이 섞여 건너뛴다.
 * 원문을 못 읽어 원문 경로가 하나도 없거나 기준 글을 못 읽으면 경로 대조는 경고로만 낸다. 기준 글에 이미 있던 주소(앞 작성 몫)는 안 본다
 */
export function API준비결과(
  트리: string,
  바뀐: string[] | { 까닭: string } | null,
  폴더: string,
  접두사: string,
  자료: string,
  기준읽기: (경로들: string[]) => Map<string, string> | { 까닭: string },
  볼?: ReadonlySet<string>,
): 결과[] {
  if (바뀐 === null || '까닭' in 바뀐) return [{ 이름: 'API admin · 도우미 경로', ok: true, 경고: true, 줄들: [`바뀐 파일을 못 읽어 건너뛰었다${바뀐 === null ? '' : `. ${바뀐.까닭}`}`] }];
  let 문서: unknown = null;
  try {
    문서 = JSON.parse(안전히읽기(자료, 판파일이름, 16_000_000) ?? 'null');
  } catch {
    // 원문이 깨졌으면 아는 경로가 가이드뿐이다
  }
  const 원문 = 원문경로들(문서);
  const 가이드 = join(트리, 'docs', 'cases', `${접두사}.guide.md`);
  const 아는 = [...원문.map((r) => r.칸), ...가이드경로들(자료, existsSync(가이드) ? readFileSync(가이드, 'utf8') : null), ...기획서경로들(자료), ...없어진경로들(안전히읽기(자료, API반영사본이름, 4_000_000), 서버앞(문서))];
  const 파일들 = 바뀐
    .filter((f) => f.startsWith(`tests/${폴더}/`) && f.endsWith('.ts') && !f.endsWith('.test.ts') && existsSync(join(트리, f)))
    .map((f) => ({ 경로: f, 글: readFileSync(join(트리, f), 'utf8') }));
  const 기준 = 기준읽기(파일들.map((f) => f.경로));
  const 밖 = 원문밖경로(파일들, 아는, 기준 instanceof Map ? 기준 : null, 폴더도우미글들(트리, 폴더));
  // 원문을 못 읽었거나 기준 글을 못 읽어 앞 작성 경로를 못 가리면 경고로만 낸다
  const 경고만 = 원문.length === 0 || !(기준 instanceof Map);
  const 결과들: 결과[] = [];
  if (파일들.length > 0) 결과들.push({ 이름: 'API admin · 도우미 경로', ok: 밖.length === 0 || 경고만, 경고: 밖.length > 0 && 경고만, 줄들: 밖 });
  const 표 = join(트리, 'docs', 'cases', `${접두사}.md`);
  const 보류 = existsSync(표) ? 만들기있는보류(readFileSync(표, 'utf8'), 원문, 볼) : [];
  if (보류.length > 0) 결과들.push({ 이름: 'API 보류 전 만들기 API', ok: true, 경고: true, 줄들: 보류 });
  return 결과들;
}
