// API 애플리케이션 작성 — 집기 응답의 API 칸 떼기 · 판 원문 파일 · 자식 환경 · 프롬프트 절 · 원장의 API 줄 · 바뀐 API 만 다시 작성 (도메인/API §3.8 「작성」)
// 판정은 순수 함수다. 파일을 읽고 쓰는 것은 `API원장읽기` · `판파일쓰기` 둘뿐이다

import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { 어드민키역할 } from '@platform/kit/accounts';

import type { API반영, API반영작업 } from '../apps/admin/src/apidoc/rewrite.js';
import type { 원장항목 } from './authoring-ledger.js';
import { 새로쓰기 } from './authoring-ledger-io.js';
import type { 집은것 } from './authoring-rules.js';

/** 판 원문을 두는 자료 폴더 안 이름. 자식이 읽고 kit 이 응답 모양을 비교한다(PLATFORM_API_DOC_FILE) */
export const 판파일이름 = 'api-doc.json';
/** 「바뀐 API 만 다시 작성」 사본 — 자료 폴더 안. 자식이 맡을 API · 덮던 케이스 · 원장 번호가 든다 */
export const API반영사본이름 = 'api-apply.json';

export interface API인증 {
  name: string;
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
}

/** 에이전트가 집기 응답에서 뗀 API 묶음 — 비밀값 원문이 든다. 자식 환경에만 넘기고 가린다 */
export interface API작성 {
  env: string;
  baseUrl: string | null;
  인증들: API인증[];
  판: number;
  문서: unknown;
  /** 만든 뒤 「실서비스 서버」로 체크됐다 — 서버가 인증을 비워 보낸다 */
  isProd?: true;
  /** 「바뀐 API 만 다시 작성」 요청이면 행의 params.apiApply. 모양이 틀리면 null — `API점검` 이 막는다 */
  반영?: API반영 | null;
}


const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const 글들인가 = (v: unknown): v is string[] => Array.isArray(v) && v.every((x) => typeof x === 'string');

/** params.apiApply 읽기. 칸이 없으면 undefined, 한 줄이라도 모양이 틀리거나 비었으면 null */
function 반영읽기(params: unknown): API반영 | null | undefined {
  const v = 객체인가(params) ? params.apiApply : undefined;
  if (v === undefined) return undefined;
  if (!객체인가(v) || typeof v.fromVersion !== 'number' || typeof v.toVersion !== 'number' || !Array.isArray(v.operations)) return null;
  const 줄들 = v.operations.map((o: unknown): API반영작업 | null => {
    if (!객체인가(o)) return null;
    const { method, path, change, breaking, notes, tcIds } = o;
    return typeof method === 'string' && typeof path === 'string' && (change === 'NEW' || change === 'CHANGED' || change === 'REMOVED') &&
      typeof breaking === 'boolean' && 글들인가(notes) && 글들인가(tcIds)
      ? { method, path, change, breaking, notes, tcIds }
      : null;
  });
  return 줄들.length === 0 || 줄들.some((x) => x === null) ? null : { fromVersion: v.fromVersion, toVersion: v.toVersion, operations: 줄들 as API반영작업[] };
}

function 인증들읽기(v: unknown): API인증[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((a: unknown) => {
    if (!객체인가(a)) return [];
    const { name, tokenUrl, clientId, clientSecret } = a;
    return typeof name === 'string' && typeof tokenUrl === 'string' && typeof clientId === 'string' && typeof clientSecret === 'string'
      ? [{ name, tokenUrl, clientId, clientSecret }]
      : [];
  });
}

/**
 * 집기 응답에서 API 칸을 뗀다. **API 행이면 `target` 을 지운 것을 준다** — 에이전트는 `target` 이 있으면 역방향(화면 대조)으로 돈다.
 * 판(`apiDoc`)이 없는 행은 그대로다. 판은 있는데 대상 서버가 없으면 `api.env` 가 빈 글자라 `API점검` 이 막는다
 */
export function API떼기(것: 집은것): 집은것 {
  const 판: unknown = (것 as { apiDoc?: unknown }).apiDoc;
  const t: Record<string, unknown> = 객체인가(것.target) ? (것.target as unknown as Record<string, unknown>) : {};
  // 판 자료가 지워져 apiDoc 만 빠져도 target 의 apiAuths 로 API 행임을 안다 — 역방향으로 돌거나 비밀값을 안 가리면 안 된다
  if (!객체인가(판) && !Array.isArray(t.apiAuths)) return 것;
  const { target: _뗌, ...나머지 } = 것;
  const 반영 = 반영읽기(것.params);
  return {
    ...나머지,
    api: {
      env: typeof t.env === 'string' ? t.env : '',
      baseUrl: typeof t.baseUrl === 'string' ? t.baseUrl : null,
      인증들: 인증들읽기(t.apiAuths),
      판: 객체인가(판) && typeof 판.version === 'number' ? 판.version : 0,
      문서: 객체인가(판) ? 판.doc : undefined,
      ...(t.isProd === true ? { isProd: true as const } : {}),
      ...(반영 === undefined ? {} : { 반영 }),
    },
  };
}

/** 자식을 띄우기 전에 막을 이유. 없으면 null */
export function API점검(api: API작성): string | null {
  if (api.isProd === true) return `대상 서버 「${api.env}」 가 「실서비스 서버」로 체크돼 작성이 가지 않는다 — 다른 대상 서버로 새 요청을 넣어라`;
  if (api.env === '' || api.baseUrl === null || !/^https?:\/\//.test(api.baseUrl)) {
    return `대상 서버 「${api.env}」 줄이 없어졌거나 주소가 http·https 가 아니다 — 설정을 확인하고 새 요청으로 넣어라`;
  }
  if (!Number.isSafeInteger(api.판) || api.판 < 1 || !객체인가(api.문서)) return 'API 문서 버전 원문이 오지 않았다 — 버전이 지워졌으면 새 요청으로 넣어라';
  // 사본만 보고 자식이 엉뚱한 API 를 고치지 않게 — 서버가 채운 칸이라 틀리면 서버 쪽 문제다
  if (api.반영 === null) return '「바뀐 API 만 다시 작성」 칸(params.apiApply) 모양이 틀렸다 — 이 요청은 폐기하고 판 비교에서 다시 누른다';
  if (api.반영 !== undefined && api.반영.toVersion !== api.판) {
    return `「바뀐 API 만 다시 작성」의 새 버전(${String(api.반영.toVersion)})과 자료의 버전(${String(api.판)})이 다르다 — 이 요청은 폐기하고 버전 비교에서 다시 누른다`;
  }
  return null;
}

/** 판 원문(과 다시 작성이면 그 사본)을 자료 폴더에 쓴다. 비밀값이 없는 문서라 가리지 않는다. 못 쓰면 false */
export function 판파일쓰기(api: API작성, 자료폴더: string): boolean {
  if (!새로쓰기(join(자료폴더, 판파일이름), JSON.stringify(api.문서))) return false;
  return api.반영 == null || 새로쓰기(join(자료폴더, API반영사본이름), JSON.stringify(API반영사본(api.반영, api.문서), null, 2));
}

/**
 * 자식에게 주는 사본 — 서버 칸에 그 API 의 새 버전 원장 번호(`API POST /v1/pushes 201`)를 붙인다. 없어진 API 는 번호가 없다.
 * 덮던 케이스(`tcIds`)는 누를 때 그 API 를 부르던 활성 케이스다(api_call_seen) — 서버가 박아 둔 것을 그대로 준다
 */
export function API반영사본(반영: API반영, 문서: unknown) {
  const 번호들 = API원장항목(문서, 반영.operations).map((h) => h.번호);
  return {
    전판: 반영.fromVersion,
    새판: 반영.toVersion,
    작업: 반영.operations.map((o) => ({ ...o, 원장번호: 번호들.filter((n) => n.startsWith(`API ${o.method} ${o.path} `)) })),
  };
}

/**
 * 자식 환경 — 작성 중 돌려 보기가 정식 실행과 같은 길(러너가 넘기는 이름)로 돈다. **값을 프롬프트 · 인자에 싣지 않는다**
 * (역방향 `대상환경` 과 같은 규칙). 판 파일을 주면 kit 이 응답 모양도 비교한다 — 실행 때 깨질 케이스를 작성 중에 본다
 */
export function API환경(api: API작성, 자료폴더: string): Record<string, string> {
  return {
    PLATFORM_BASE_URL: api.baseUrl ?? '',
    PLATFORM_API_AUTHS: JSON.stringify(api.인증들),
    PLATFORM_API_DOC_FILE: join(자료폴더, 판파일이름),
  };
}

/** 줄 프롬프트의 API 절. 인증 이름만 싣고 비밀값은 환경 변수에만 둔다. 절차의 정본은 `tpx-cases` `references/api.md` 다 */
export function API절(api: API작성, 자료폴더: string, 어드민키있음 = false): string[] {
  const 이름들 = api.인증들.map((a) => `「${a.name}」`).join(' · ');
  return [
    '',
    '--- API 문서 ---',
    '이 애플리케이션은 종류 「API」다 — 화면이 없다. `.claude/skills/tpx-cases/references/api.md` 를 먼저 읽고 따라라. 화면 훑기 · 요소 찾기 · 화면 지도는 건너뛴다.',
    `- API 문서 버전 ${String(api.판)}: ${join(자료폴더, 판파일이름)} — OpenAPI 원문이다. 응답 코드 · 모양 · 경계 숫자의 근거다. 케이스 머리에 \`apiDoc: ${String(api.판)}\` 을 단다`,
    `- 돌려 볼 대상 서버: ${api.env} — ${api.baseUrl ?? ''}. 환경 변수 PLATFORM_BASE_URL · PLATFORM_API_AUTHS · PLATFORM_API_DOC_FILE 이 이미 있다 — 돌려 보기 명령을 그대로 부르면 그 서버로 돈다`,
    이름들 === ''
      ? '- 이 대상 서버에 API 인증이 없다. 토큰이 필요한 API 는 「인증 없이」 401 케이스만 쓰고, 나머지는 결과 요약에 「API 인증 없음」으로 적어라'
      : `- API 인증 이름: ${이름들} — 케이스는 \`api('<이름>')\` 로만 부른다. 값은 환경 변수에만 있다. 출력 · 인자 · 파일에 쓰지 마라`,
    // 키 값 · 머리 이름은 싣지 않는다 — 환경 변수 PLATFORM_ADMIN_KEY 에만 있다 (도메인/API §3.8 「API 인증」 「어드민 키」).
    // 머리 이름은 비밀이 아니라 틀린 키 케이스에 쓴다. 비밀로 알고 BRA 가 틀린 키 케이스 2건을 두 번 물었다(AHI-F2-06)
    어드민키있음
      ? `- 이 대상 서버 줄에 어드민 키가 있다(환경 변수 PLATFORM_ADMIN_KEY) — 서버 어드민 API 는 몸통 \`admin\` 으로 부른다. 키 값을 케이스 · 출력 · 파일에 쓰지 마라. 헤더 이름은 비밀이 아니다. 키가 틀렸을 때의 응답을 보는 케이스는 기획서 확정 항목 · API 문서에 적힌 헤더 이름으로 \`request\` 요청에 지어낸 틀린 값을 싣는다. 키가 없을 때는 헤더 없이 \`request\` 로 부른다. \`admin\` 요청에는 같은 헤더를 다시 붙이지 마라`
      : `- 이 대상 서버 줄에 어드민 키가 없다. 어드민 키가 있어야 부를 수 있는 요구는 케이스를 쓰지 말고 「제외」에 \`계정 미등록\`(사유 칸 \`${어드민키역할}\`)으로 적어라`,
    `- 요구 목록 사본에 \`API <메서드> <경로> <코드>\` 줄이 있다${api.반영 == null ? '' : '(바뀐 API 만 다시 작성이라 고른 API 의 줄만)'} — 표준 기획서 번호와 같이 케이스 줄의 출처나 「제외」로 덮는다`,
    ...(api.반영 == null ? [] : API반영절(api.반영, 자료폴더)),
  ];
}

const 셈 = (반영: API반영, c: API반영작업['change']) => 반영.operations.filter((o) => o.change === c).length;

/** 다시 작성 절 — 무엇을 어떻게 하는지는 `tpx-author` `references/apply.md` §6 이 정본이다 */
function API반영절(반영: API반영, 자료폴더: string): string[] {
  return [
    '',
    '--- 바뀐 API 만 다시 작성 ---',
    `이 요청은 API 문서 버전 ${String(반영.fromVersion)} → 버전 ${String(반영.toVersion)} 에서 사람이 고른 API 만 다시 쓴다 — 바뀜 ${String(셈(반영, 'CHANGED'))} · 새 API ${String(셈(반영, 'NEW'))} · 없어진 API ${String(셈(반영, 'REMOVED'))}. 자료(기획서)는 없다.`,
    `맡을 API · 덮던 케이스 · 원장 번호: ${join(자료폴더, API반영사본이름)}`,
    '`.claude/skills/tpx-author/references/apply.md` §6 을 먼저 읽고 따라라. 맡은 API 가 아닌 표 줄과 케이스는 손대지 마라. 없어진 API 의 케이스는 지우지 마라.',
  ];
}

/** PR 본문 머리 줄 — 판 비교와, 없어진 API 의 케이스 「지우기 제안」. 지우지 않고 보이기만 한다(사람이 케이스 고치기로 지운다) */
export function API반영줄(api: API작성 | undefined): string[] {
  const 반영 = api?.반영;
  if (반영 == null) return [];
  const 머리 = `API 문서 반영: 판 ${String(반영.fromVersion)} → 판 ${String(반영.toVersion)} · 바뀜 ${String(셈(반영, 'CHANGED'))} · 새 API ${String(셈(반영, 'NEW'))} · 없어진 API ${String(셈(반영, 'REMOVED'))}`;
  // 부르던 케이스가 없으면 지울 것도 없다
  const 제안 = 반영.operations.filter((o) => o.change === 'REMOVED' && o.tcIds.length > 0).map((o) => `지우기 제안 — ${o.method} ${o.path} 가 없어졌다: ${o.tcIds.join(' · ')}`);
  return [머리, ...제안];
}

const 메서드들 = ['get', 'put', 'post', 'delete', 'patch', 'head', 'options', 'trace'];
/** 케이스로 일부러 받을 수 있는 4xx — 빈 칸 · 형 다름 · 인증 없이 · 남의 것 · 없는 번호 · 중복 · 규칙 위반 */
const 만들수있는4xx = ['400', '401', '403', '404', '409', '422'];

/**
 * 판의 API 마다 성공 한 줄(2xx 가운데 가장 작은 것, 2xx 가 없으면 400 아래 가장 작은 것 — 101 · 302 가 같이 적혀도 2xx 가 성공이다) + 케이스로 만들 수 있는 4xx 줄 — 번호 형태 `API POST /v1/pushes 201` (도메인/API §3.8 「작성」 「원장」).
 * 429 · 5xx · 그 밖 4xx 는 줄이 없다 — 만들 수 없는 코드는 「제외」만 늘리고, 5xx 는 kit 이 모든 호출에서 본다(AUT-F4-11).
 * `4XX` · `default` 도 안 든다 — 어느 코드를 받아야 덮었는지 정해지지 않는다. 경로는 문서 차례, 코드는 작은 것부터.
 * 「바뀐 API 만 다시 작성」이면 고른 API 의 줄만 — 안 고른 새 API 의 줄이 main 표에 없어 관문 0 이 「빠짐」으로 막지 않게. 그 밖 줄을 단 표 줄은 「원장에 없는 번호」 경고로만 남는다
 */
export function API원장항목(문서: unknown, 고른?: readonly { method: string; path: string }[]): 원장항목[] {
  const 경로들 = 객체인가(문서) && 객체인가(문서.paths) ? 문서.paths : {};
  const 든다 = (m: string, 경로: string) => 고른 === undefined || 고른.some((o) => o.method === m && o.path === 경로);
  return Object.entries(경로들).flatMap(([경로, 줄]) =>
    // 빈칸 · 표 칸 · 백틱이 든 경로는 표 출처 칸에서 한 번호로 못 읽는다 — 덮을 수 없는 줄을 만들지 않는다
    !객체인가(줄) || /[\s|`]/.test(경로)
      ? []
      : 메서드들.flatMap((m) => {
          const 작업 = 줄[m];
          if (!객체인가(작업) || !객체인가(작업.responses) || !든다(m.toUpperCase(), 경로)) return [];
          const 숫자들 = Object.keys(작업.responses)
            .filter((c) => /^[1-5]\d\d$/.test(c))
            .sort();
          const 성공 = 숫자들.find((c) => c.startsWith('2')) ?? 숫자들.find((c) => c < '400');
          const 요약 = typeof 작업.summary === 'string' ? ` — ${작업.summary.slice(0, 60)}` : '';
          return [...(성공 === undefined ? [] : [성공]), ...숫자들.filter((c) => 만들수있는4xx.includes(c))].map((c) => {
            return { 번호: `API ${m.toUpperCase()} ${경로} ${c}`, 자료: 'API 문서', 문장: `${m.toUpperCase()} ${경로} 가 ${c} 로 응답한다${요약}` };
          });
        }),
  );
}

const 경로맞춤 = (p: string) => p.replace(/\?.*$/, '').replace(/[.,]+$/, '').replace(/\{[^}]*\}/g, '{}');
// 토큰 없이 부르면 막는다고 적은 문장은 공개가 아니다. 공개로 잘못 보면 써야 할 401 케이스를 제외하라고 알린다
const 막는말 = /토큰 없이[^.]*(401|403|422|거절|거부|오류|에러|실패|불가|수 없|못 |안 된|unauthorized|forbidden)/i;
const 부른API = (글: string) => [...글.matchAll(/\b(GET|POST|PUT|PATCH|DELETE) (\/[^\s,()·가-힣]+)/g)].map((m) => `${m[1]!} ${경로맞춤(m[2]!)}`);

/**
 * 기획서가 토큰 없이 부를 수 있다고 적은 API 의 `API … 401` 줄 — `<줄> (<그렇게 적은 기획서 번호>)`. 그 401 은 만들 수 없는 응답이다(tpx-cases references/api.md).
 * MDI 는 이 13곳에 401 을 기대해 모두 Fail 했다(2026-12-17 측정 C13). 원장 사본 하나에 기획서 줄과 API 줄이 같이 있다.
 * 문장에 "토큰 없이"가 있고 그 뒤 같은 문장에 401 · 403 · 422 나 거절 · 오류 · "수 없" 같은 막는 말이 없으면 그 문장의 API 를 공개로 본다. 다른 항목이 같은 API 를 401 과 같이 적었으면 뺀다.
 * 글자로만 찾아 다른 말로 쓴 기획서는 놓친다 — 그래서 막지 않고 알린다
 */
export function 공개API401줄들(원장: readonly Pick<원장항목, '번호' | '문장'>[]): string[] {
  const 공개 = new Map<string, string>();
  const 적은401 = new Set<string>();
  for (const { 번호, 문장 } of 원장) {
    if (번호.startsWith('API ') || 문장 === undefined) continue;
    if (/토큰 없이/.test(문장) && !막는말.test(문장)) for (const k of 부른API(문장)) if (!공개.has(k)) 공개.set(k, 번호);
    if (/\b401\b/.test(문장)) for (const k of 부른API(문장)) 적은401.add(k);
  }
  return 원장.flatMap(({ 번호 }) => {
    const m = /^API (\S+) (\S+) 401$/.exec(번호);
    const k = m === null ? '' : `${m[1]!} ${경로맞춤(m[2]!)}`;
    const 누가 = 공개.get(k);
    return 누가 === undefined || 적은401.has(k) ? [] : [`${번호} (${누가})`];
  });
}

/**
 * 자식의 `npm run prd:ledger` 가 원장을 다시 만들 때 — 자료 폴더에 판 파일이 있으면 그 API 줄, 없으면 빈 목록(화면 애플리케이션).
 * 다시 작성 사본이 있으면 에이전트처럼 고른 API 줄만이다. 에이전트는 파일을 다시 읽지 않고 메모리의 판으로 만든다 — 자식이 고친 파일로 판정이 흔들리지 않게
 */
export function API원장읽기(자료폴더: string): 원장항목[] {
  const 자리 = join(자료폴더, 판파일이름);
  if (!existsSync(자리)) return [];
  const 사본자리 = join(자료폴더, API반영사본이름);
  try {
    const 고른 = existsSync(사본자리) ? (JSON.parse(readFileSync(사본자리, 'utf8')) as { 작업: { method: string; path: string }[] }).작업 : undefined;
    return API원장항목(JSON.parse(readFileSync(자리, 'utf8')), 고른);
  } catch (e) {
    throw new Error(`API 문서 버전 파일이 JSON 이 아니다 — ${자리}`, { cause: e });
  }
}
