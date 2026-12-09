// GET /api/prd 의 held — 계정이 없어 테스트를 못 쓴 요구 · 가이드에 준비 경로가 없어 못 쓴 요구와 이어 작성 뿌리 (도메인/작성 §7 「표준 기획서 통로」 · §3.6 「★ 역할별 계정」 · "★ 준비 경로 요청")
// 비밀번호 원문은 싣지 않는다 — 역할 이름과 「넣었나」만 나간다

import { 기본역할, 어드민키역할 } from '@platform/kit/accounts';

import { 계정줄env, 막는까닭, 보류재료읽기, 이어작성상태읽기 } from '../authoring/continue.js';
import { 줄로작성종류 } from '../authoring/reverse.js';
import { db } from '../authoring/store.js';
import { type 보류재료, 어디든등록, 줄에등록된보류있나 } from './heldQuery.js';

export interface 보류응답 {
  reqs: Record<string, string[]>;
  roles: { role: string; count: number; registered: boolean }[];
  continueFrom: number | null;
  /** 번호 → 만들 상태. guideSaved 는 이어 갈 뿌리의 마지막 반영 실행이 받은 가이드보다 지금 가이드가 높은가 */
  prep: { reqs: Record<string, string>; guideSaved: boolean };
}

/** 뿌리 후보를 훑는 상한 — 서비스가 오래돼 작성 뿌리(대조 · 정방향)가 많아도 한 번 읽을 때 질의가 늘지 않게 */
const 후보상한 = 20;

interface 뿌리후보 { id: string; env: string | null; compare: boolean; kind: string }

async function 뿌리후보들(서비스: number): Promise<뿌리후보[]> {
  const r = await (await db()).query<뿌리후보>(
    `SELECT a.id, a.env, a.compare, s.kind FROM authoring_request a JOIN service s ON s.id = a.service_id
      WHERE a.service_id = $1 AND a.kind = 'AUTHOR' AND (a.compare OR s.kind = ANY($2::text[])) AND a.discarded_at IS NULL
        AND NOT (a.params ? 'prdApply') AND NOT (a.params ? 'edits')
      ORDER BY a.id DESC LIMIT ${String(후보상한)}`,
    [서비스, 줄로작성종류],
  );
  return r.rows;
}

// 정방향 뿌리도 그 종류의 계정 줄(앱 줄 · 대상 서버 줄 · 웹은 일반 회원 계정이 있는 첫 줄)로 이어 간다 (§3.6 「★ 역할별 계정」 표 「이어 작성」 · 2026-10-22 · 2026-11-03 · 2026-11-11)
const 뿌리줄env = (서비스: number, 행: 뿌리후보): Promise<string | null> => 계정줄env(서비스, { 대조env: 행.compare ? 행.env : null, 뿌리env: 행.env }, 행.kind);

/** 이어 작성이 갈 수 있는 가장 최근 뿌리(반영됐고 아직 안 이어 간 뿌리)와 그 상태. 진행 중인 새 작성은 건너뛴다. 없으면 null */
async function 최근뿌리(후보: 뿌리후보[], 재료: 보류재료): Promise<{ 행: 뿌리후보; 상태: Awaited<ReturnType<typeof 이어작성상태읽기>> } | null> {
  for (const 행 of 후보) {
    const 상태 = await 이어작성상태읽기(Number(행.id), undefined, 재료);
    const 까닭 = 막는까닭(상태);
    if (까닭 === 'NOT_MERGED' || 까닭 === 'ALREADY_CONTINUED') continue;
    return { 행, 상태 };
  }
  return null;
}

/**
 * 이어 작성 판정이 막지 않는 가장 최근 작성 뿌리 — 대조 뿌리와 정방향 뿌리(줄로작성종류 — 2026-11-11 부터 웹도) 모두. 케이스 고치기(edits)는 표준 기획서를 안 읽어 뿌리가 못 된다.
 * 뿌리의 대상 서버 줄이 작성이 갈 수 있는 줄(운영 아님 · 일반 회원 계정)이고 그 줄에 계정을 넣은 역할의 보류가 있어야 한다 —
 * 아니면 버튼이 열렸다가 400 BAD_ENV 이거나 에이전트가 남은 번호를 못 센다. 서비스 전체 재료는 한 번만 읽어 넘긴다(2026-10-12 코드 검토)
 */
async function 이어갈뿌리(서비스: number, 후보: 뿌리후보[], 재료: 보류재료): Promise<{ 번호: number; 준비풀림: boolean } | null> {
  for (const 행 of 후보) {
    const env = await 뿌리줄env(서비스, 행);
    const 줄 = { id: 행.id, env };
    // API 는 로그인 대신 API 인증으로 돌아 일반 회원 계정이 없는 줄도 작성이 간다(API대상줄인가)
    const 로그인됨 = 행.kind === 'API' || (재료.표.get(줄.env ?? '')?.has(기본역할) ?? false);
    if (!로그인됨) continue;
    const 번호 = Number(줄.id);
    const 상태 = await 이어작성상태읽기(번호, undefined, 재료);
    // 계정을 넣은 역할의 보류가 있거나, 가이드를 그 뒤에 저장한 준비 경로 없음 요구가 있어야 맡길 번호가 있다
    if (!줄에등록된보류있나(재료, 줄.env) && !상태.준비풀림) continue;
    if (막는까닭(상태) === null) return { 번호, 준비풀림: 상태.준비풀림 };
  }
  return null;
}

export async function 보류읽기(서비스: number): Promise<보류응답> {
  const 재료 = await 보류재료읽기(서비스);
  const 줄들 = 재료.보류;
  if (줄들.length === 0 && 재료.준비.length === 0) return { reqs: {}, roles: [], continueFrom: null, prep: { reqs: {}, guideSaved: false } };
  const 등록 = 어디든등록(재료.표);
  const 후보 = await 뿌리후보들(서비스);
  const 최근 = await 최근뿌리(후보, 재료);
  const 준비reqs = Object.fromEntries(재료.준비.map((x) => [x.reqId, x.need]));
  // 어드민 키는 작성이 가져가는 줄 키만 등록으로 본다. 집기는 그 줄 키만 싣기 때문에 다른 줄에만 넣으면 화면은 등록됨인데 작성은 키를 못 받는다(LEFT-F1-12).
  // 그 줄을 못 정하면(이어 갈 뿌리가 없거나 계정 줄이 없다) 지금처럼 어느 줄이든 등록으로 본다
  if (등록.has(어드민키역할)) {
    const 키줄 = 최근 === null ? null : await 뿌리줄env(서비스, 최근.행);
    if (키줄 !== null && !(재료.표.get(키줄)?.has(어드민키역할) ?? false)) 등록.delete(어드민키역할);
  }
  const reqs: Record<string, string[]> = {};
  const 건수 = new Map<string, number>();
  for (const { reqId, role } of 줄들) {
    (reqs[reqId] ??= []).push(role);
    건수.set(role, (건수.get(role) ?? 0) + 1);
  }
  const roles = [...건수].sort(([a], [b]) => a.localeCompare(b, 'ko')).map(([role, count]) => ({ role, count, registered: 등록.has(role) }));
  const 이어갈 = roles.some((x) => x.registered) || (최근?.상태.준비풀림 ?? false) ? await 이어갈뿌리(서비스, 후보, 재료) : null;
  // 카드 버튼은 continueFrom 으로 간다 — 가이드 저장 여부도 그 뿌리 것이어야 prepRetry 가 실린다. 이어 갈 뿌리가 없으면 가장 최근 뿌리 것을 보인다
  const prep = { reqs: 준비reqs, guideSaved: 이어갈 === null ? (최근?.상태.준비풀림 ?? false) : 이어갈.준비풀림 };
  return { reqs, roles, continueFrom: 이어갈?.번호 ?? null, prep };
}
