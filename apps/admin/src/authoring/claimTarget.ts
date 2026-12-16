// 작성 집기 응답의 target · accounts · adminKey 칸 — 대조 행 · 계정 줄 · 어드민 키 줄 고르기 (SPEC 도메인/작성 §3.6 「★ 역할별 계정」 · §7 claim)
// reverse.ts 가 300줄을 넘어 뗐다 (2026-12-11 TFB 시험 · 테스트 수정 요청의 어드민 키)

import { 문서설정읽기 } from '../apidoc/store.js';
import type { 어드민키 } from '../settings/envs.js';
import { type 대상, type 대상줄, 대상줄들읽기, 대상줄읽기, 작성계정줄고르기, 작성에실을줄, 줄로작성하나, 집기대상 } from './reverse.js';

const 풀 = async () => (await import('../db/index.js')).pool;

/** 테스트 수정 요청(params.testFix)이면 케이스가 실패한 대상 서버, 아니면 null — 묶음의 케이스는 대상 서버가 하나다 (도메인/BTS §7 "테스트 수정 묶음") */
function 테스트고침env(params: Record<string, unknown>): string | null {
  const 건들 = (params.testFix as { cases?: unknown } | null | undefined)?.cases;
  const 첫 = Array.isArray(건들) ? (건들[0] as { env?: unknown } | null | undefined) : undefined;
  return typeof 첫?.env === 'string' && 첫.env !== '' ? 첫.env : null;
}

/** 제외한 화면 + 이 요청에서 고르지 않은 화면. params 는 통로가 막지 않아 사람이 낸 값이 올 수 있다 — 글자만 받는다 */
async function 건너뛸화면(서비스: number, 요청것: unknown): Promise<string[]> {
  const r = await (await 풀()).query<{ skip_screens: string[] }>('SELECT skip_screens FROM service WHERE id = $1', [서비스]);
  const 요청 = Array.isArray(요청것) ? 요청것.filter((x): x is string => typeof x === 'string') : [];
  return [...new Set([...(r.rows[0]?.skip_screens ?? []), ...요청])];
}

/** 집기 응답 accounts 한 줄 (§7 claim) */
export interface 집기계정 {
  env: string;
  baseUrl: string;
  role: string;
  loginId: string;
  loginPassword: string;
}

/** 줄마다 일반 회원 다음 역할 계정 — 아이디 · 비밀번호가 둘 다 있는 것만 */
const 실을계정 = (줄들: 대상줄[]): 집기계정[] =>
  줄들.flatMap((줄) =>
    줄.계정들.flatMap(({ role, loginId, loginPassword }) =>
      (loginId ?? '') !== '' && (loginPassword ?? '') !== ''
        ? [{ env: 줄.env, baseUrl: 줄.baseUrl, role, loginId: loginId ?? '', loginPassword: loginPassword ?? '' }]
        : [],
    ),
  );

/** 집기 응답 adminKey — 앱 · 게임의 앱 줄 · API 의 작성 행 대상 서버 줄 · 웹의 작성 · 다시 작성 행(반영 행 빼고) 계정 줄 · API · 웹 테스트 수정 요청은 케이스가 실패한 대상 서버 줄 어드민 키와 그 줄 (§7 claim · 도메인/게임 §3.10 「작성 — 한 바퀴」) */
export interface 집기어드민키 extends 어드민키 {
  env: string;
  baseUrl: string;
}

/**
 * 집기 응답의 `target` 과 `accounts` · `adminKey`. 실을 것이 없으면 그 키 자체를 안 싣는다(피그마 토큰과 같은 규칙).
 *
 * target 은 대조 행에만 — **줄이 지워졌어도 싣는다**(서버·계정 칸이 null). 키가 없으면 에이전트가 정방향으로 오인한다.
 * 만든 뒤 설정이 바뀌었는지(계정 빠짐 · 출처 어긋남) 가려 실패시키는 것은 **에이전트**다 (§7).
 *
 * accounts 는 자식 · 3회 실행이 갈 줄의 계정이다 (§3.6 「★ 역할별 계정」) — 대조 행은 그 줄, 값을 채운 보류가 있는 머지는
 * `머지env`(머지집기칸 의 target) 줄, 반영 행(`params.prdApply` — 화면이 맞음 포함)은 운영 아닌 줄 전부.
 * Android 앱 · 게임은 어느 행이든 앱 줄(`앱줄고르기`)을, API 는 작성 행의 대상 서버 줄을 맨 앞에 둔다. 웹은 작성 · 다시 작성 행만 그 줄(`계정줄고르기`)을 싣는다.
 * adminKey 는 그 맨 앞 줄 키다(네 종류 · 웹은 작성 · 다시 작성 행만 맨 앞 줄이 있고 반영 행은 키를 안 싣는다. 테스트 수정 요청은 예외로 케이스 대상 서버 줄 키를 싣는다) — 작성 AI 가 상태 도우미 · 어드민 API 를 불러 보고 케이스를 돌려 볼 때 kit 이 몸통 admin 의 머리로 쓴다
 */
export async function 집기대상칸(
  서비스: number,
  행: { kind: string; compare: boolean; env: string | null; startUrl: string | null; params: Record<string, unknown> },
  머지env: string | null | undefined,
): Promise<{ target?: 대상; accounts?: 집기계정[]; adminKey?: 집기어드민키 }> {
  // PRD 초안도 대조처럼 그 줄의 화면을 훑는다 — 대상 서버 · 계정을 같은 길로 싣는다 (도메인/BTS 「PRD 초안 → 결정 필요」)
  const 대조env = 행.compare || 행.kind === 'PRD_DRAFT' ? 행.env : null;
  const 원줄 = 대조env !== null ? await 대상줄읽기(서비스, 대조env) : null;
  const 건너뛸 = 대조env !== null ? await 건너뛸화면(서비스, 행.params.skipScreens) : [];
  const target = 대조env !== null ? { ...집기대상(대조env, 원줄, 행.startUrl), ...(건너뛸.length === 0 ? {} : { skipScreens: 건너뛸 }) } : undefined;
  const 줄 = 작성에실을줄(원줄);
  const 머지줄 = 대조env === null && typeof 머지env === 'string' ? 작성에실을줄(await 대상줄읽기(서비스, 머지env)) : null;
  const 그밖 =
    행.params.prdApply === true
      ? (await 대상줄들읽기(서비스)).filter((z) => !z.isProd)
      : [줄, 머지줄].filter((z): z is 대상줄 => z !== null);
  // 정방향 Android 앱 · 게임 · API · 웹은 대조 줄이 없어 이 길이 아니면 AI 가 로그인할 계정을 받을 곳이 없다 (2026-10-22 · 2026-11-03 · 2026-11-11 사용자).
  // 앱 대조는 요청 env 가 곧 앱 줄이라(앱줄고르기가 그 줄을 먼저 고른다) 같은 줄이 한 번만 실린다 (§3.6 「앱 · 게임 역방향」 8)
  // 앞줄(앱은 앱 줄, API 는 작성 행의 대상 서버 줄)을 맨 앞에 둔다 — 자식은 첫 「일반 회원」으로 로그인하는데 반영 · 머지 행은 다른 줄도 싣는다
  const 종류 = (await 문서설정읽기(서비스))?.kind;
  // 웹은 작성 · 다시 작성 행에만 — 머지 · 케이스 고치기 · PRD 초안은 위에서 고른 줄만 싣는다. 대조 · 반영 행은 같은 줄이 이미 실려 있어 차례만 바뀐다 (§3.6 「★ 역할별 계정」 표 「작성 · 반영 때」)
  const 웹작성행 = 행.kind === 'AUTHOR' || 행.kind === 'RERUN';
  // 테스트 수정 요청은 요청 env 가 비어 있다 — 행 env 를 채우면 API 행이 API 작성으로 읽힌다(scripts/authoring-api.ts API떼기). 케이스가 실패한 대상 서버가 그 줄이고 한 묶음에 하나다 (도메인/BTS §3.12 "테스트 수정 묶음" 2)
  const 고침env = 종류 === 'API' || 종류 === 'SCREEN' ? 테스트고침env(행.params) : null;
  const 줄env = 고침env ?? 행.env; // 테스트 수정 행은 케이스 대상 서버가 이긴다 — 요청 env 가 다른 줄이면 다른 서버 키가 실린다
  const 앞줄 = 줄로작성하나(종류, 줄env) && (종류 !== 'SCREEN' || 웹작성행) ? await 작성계정줄고르기(서비스, 종류, await 대상줄들읽기(서비스), 줄env) : undefined;
  const 줄들 = 앞줄 === undefined ? 그밖 : [앞줄, ...그밖.filter((z) => z.env !== 앞줄.env)];
  const accounts = 실을계정(줄들);
  // 앞줄만 — 계정 · 게임 첫 화면과 같은 서버라야 도우미가 AI 가 로그인한 그 캐릭터를 바꾼다. 앞줄은 「실서비스 서버」가 아니다(앱줄고르기)
  // 웹 반영 행은 운영 아닌 줄 전부를 싣고 서버를 하나로 정하지 않는다 — 키를 실으면 에이전트가 그 줄 주소를 PLATFORM_BASE_URL 로 박아 한 서버로만 돈다.
  // 테스트 수정은 케이스가 실패한 그 서버에서만 돌아야 해서 그 줄 키를 싣는다
  const 키 = 종류 === 'SCREEN' && 행.params.prdApply === true && 고침env === null ? undefined : 앞줄?.adminKey;
  const adminKey = 앞줄 === undefined || 키 === undefined || 키 === null ? undefined : { env: 앞줄.env, baseUrl: 앞줄.baseUrl, ...키 };
  return { ...(target === undefined ? {} : { target }), ...(accounts.length === 0 ? {} : { accounts }), ...(adminKey === undefined ? {} : { adminKey }) };
}
