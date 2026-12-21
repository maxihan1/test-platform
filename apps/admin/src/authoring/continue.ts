// 남은 요구로 이어 작성 — 원본 뿌리의 상태 판정 · 상세 칸 (SPEC 도메인/작성 §3.6 「★ 원장」 「남은 요구로 이어 작성」 · §7)
// 반영 끝난 작성 요청의 「다음 요청」 · 「빠짐」 번호를 새 작성 요청(새 번호 · 새 PR)이 맡는다

import type { FastifyReply } from 'fastify';
import type { PoolClient } from 'pg';

import { rm } from 'node:fs/promises';

import { type 보류재료, 등록역할표, 보류줄들, 준비줄들, 줄에등록된보류있나 } from '../prd/heldQuery.js';
import { 이어작성준비, 초안지우기 } from './assetStore.js';
import { 자료파일복사, 자료폴더 } from './assets.js';
import { 행케이스 } from './cases.js';
import { 행커버리지 } from './coverage.js';
import { 사슬식, 뿌리잠그고, 최신식 } from './history.js';
import { 막고제출, 열린작성 } from './openRoots.js';
import { 재실행API } from './apiDoc.js';
import { 대상줄들읽기, 역방향칸판정, 작성계정줄고르기, 줄로작성하나 } from './reverse.js';
import { db, type 요청 } from './store.js';

/**
 * 반영된 실행의 셈이 말하는 남은 요구. `모름` 은 셈이 없는 옛 요청이다 — 막지 않고 에이전트가 main 표로 다시 센다.
 * 셈은 사본이라 사람이 표를 고치면 낡는다 — 여기서는 「남은 것이 없다」가 확실할 때만 막는다
 */
export type 남은요구 = '있음' | '없음' | '원장없음' | '모름';

export interface 이어작성상태 {
  /** 뿌리의 최신 실행(실패한 머지는 뺀다)이 성공한 반영인가 — GitHub 에서 직접 병합한 것은 반영을 한 번 눌러야 선다(게이트 0) */
  병합됨: boolean;
  남음: 남은요구;
  /** 원본에 사람이 넣은 자료가 있나 — 본문만 있는 옛 행 · 화면만은 원장을 못 만들어 이어 작성할 번호가 없다 */
  입력있음: boolean;
  /** 원본이 화면 대조인가 — 화면만(자료 없는 대조)도 「다음에 작성」 보류는 이어 작성이 맡는다(제출도 대조는 자료 없이 받는다) */
  대조: boolean;
  /** 셈이 「남은 것 없음」이어도 뿌리의 대상 서버 줄에 계정을 넣은 역할의 보류 요구가 있나 — 그 번호는 이어 작성이 맡는다 (§3.6 「★ 역할별 계정」 「이어 작성」) */
  보류등록: boolean;
  /**
   * 준비 경로 없음 요구가 있고 뿌리의 마지막 반영 실행이 받은 가이드 버전보다 지금 가이드가 높은가 — 가이드를 그 뒤에 저장했다.
   * 그 뿌리가 그 요구를 다뤘어야 한다(`준비다뤘나`).
   * 참이면 셈이 "남은 것 없음"이어도 이어 작성이 그 요구를 다시 맡고(params.prepRetry), 아니면 또 같은 제외만 나와 안 맡긴다 (작성-케이스 "★ 준비 경로 요청")
   */
  준비풀림: boolean;
  /** 폐기 안 된 이어 작성 요청 번호 — 한 원본에 하나뿐이다(유일 색인) */
  이은것: number | null;
  /** 반영 때 사람이 「다음에 작성」으로 뺀 보류 tcId — 셈은 「남은 것 없음」이어도 이어 작성이 그 요구를 다시 쓴다 (§3.6 「★ 보류 케이스」 · 2026-11-30 사용자) */
  다시쓸: string[];
}

function 남은것(result: unknown): 남은요구 {
  const 셈 = 행커버리지(result);
  if (셈 === null) return '모름';
  if ('none' in 셈) return '원장없음';
  return 셈.later.length + 셈.missing.length > 0 ? '있음' : '없음';
}

/**
 * 뿌리 번호로 읽는다. 어느 실행 번호로 상세를 읽어도 같은 값이 나와야 한다 — 화면은 최신 실행 상세로 버튼을 그린다.
 * **한 문장으로 묻는다** — 통로는 뿌리 잠금을 쥔 연결(`손`)로 부른다. 잠금 안에서 풀 연결을 또 잡지 않게
 */
export async function 이어작성상태읽기(뿌리번호: number, 손?: PoolClient, 미리?: 보류재료): Promise<이어작성상태> {
  const r = await (손 ?? (await db())).query<{
    kind: string;
    status: string;
    반영결과: unknown;
    입력: boolean;
    이은것: string | null;
    보류입력: Record<string, { later?: unknown }> | null;
    서비스: string;
    대조env: string | null;
    뿌리env: string | null;
    종류: string;
    받은가이드: number | null;
    지금가이드: number | null;
  }>(
    // 최신은 실패한 머지를 뺀다(`최신식`). 셈은 반영된 그 실행(머지의 원본) 것이다 — 머지 행에는 셈이 없다 (LEARNINGS 2026-09-30)
    `WITH RECURSIVE ${사슬식('id = $1')}
     SELECT l.kind, l.status, s.result AS "반영결과", s.held_input AS "보류입력",
            EXISTS (SELECT 1 FROM authoring_asset WHERE request_id = $1 AND role = 'INPUT') AS "입력",
            (SELECT id FROM authoring_request WHERE continue_from = $1 AND discarded_at IS NULL) AS "이은것",
            l.service_id AS "서비스",
            (SELECT env FROM authoring_request WHERE id = $1 AND compare) AS "대조env",
            (SELECT env FROM authoring_request WHERE id = $1) AS "뿌리env",
            (SELECT kind FROM service WHERE id = l.service_id) AS "종류",
            s.guide_version AS "받은가이드",
            (SELECT max(version) FROM service_guide_version WHERE service_id = l.service_id) AS "지금가이드"
       FROM authoring_request l LEFT JOIN authoring_request s ON s.id = l.source_id
      WHERE l.id = ${최신식('사슬')}`,
    [뿌리번호],
  );
  const 줄 = r.rows[0];
  const 병합됨 = 줄 !== undefined && 줄.kind === 'MERGE' && 줄.status === 'DONE';
  const 남음 = 병합됨 ? 남은것(줄.반영결과) : '모름';
  // 받은 버전이 NULL 이면 이 필드 전 실행이라 0(가이드 없음)으로 본다 — 그 뒤 저장한 가이드가 하나라도 있으면 다시 맡긴다
  const 가이드저장됨 = 병합됨 && (줄.지금가이드 ?? 0) > (줄.받은가이드 ?? 0);
  // 그 뿌리의 마지막 반영 집계에 준비 경로 없음 제외가 있어야 맡길 번호가 있다 — 애플리케이션 전체 줄만 보면 상관없는 뿌리까지 열린다
  const 반영셈 = 병합됨 ? 행커버리지(줄.반영결과) : null;
  const 준비제외 = 반영셈 !== null && !('none' in 반영셈) && (반영셈.excluded['준비 경로 없음'] ?? 0) > 0;
  return {
    병합됨,
    남음,
    입력있음: 줄?.입력 === true,
    대조: 줄?.대조env != null,
    // 에이전트는 뿌리의 대상 서버 줄 계정만 받는다 — 그 줄에 계정이 있는 역할만 센다(2026-10-12 코드 검토)
    보류등록:
      병합됨 &&
      남음 === '없음' &&
      줄에등록된보류있나(
        미리 ?? (await 보류재료읽기(Number(줄.서비스), 손)),
        await 계정줄env(Number(줄.서비스), { 대조env: 줄.대조env, 뿌리env: 줄.뿌리env }, 줄.종류, 손),
      ),
    준비풀림: 가이드저장됨 && (await 준비다뤘나(뿌리번호, 준비제외, (미리 ?? (await 보류재료읽기(Number(줄.서비스), 손))).준비, 손)),
    이은것: 줄?.이은것 == null ? null : Number(줄.이은것),
    다시쓸: 병합됨 ? Object.entries(줄.보류입력 ?? {}).flatMap(([tcId, e]) => (e.later === true ? [tcId] : [])).sort() : [],
  };
}

/**
 * 그 뿌리가 지금 준비 줄을 다뤘나. 그 뿌리의 마지막 반영 집계에 준비 경로 없음이 있거나(`준비제외`), 그 뿌리나 continue_from 으로 거슬러 올라간 앞 뿌리의
 * 반영 가운데 하나가 지금 준비 번호에 케이스를 썼으면 다룬 것이다. 케이스가 있는 번호는 집계에서 빠져 집계만 보면 안 열리고, 그 뿌리만 보면 준비 줄을 남긴 뿌리를
 * 가이드 저장 전에 다른 이유로 이어 간 뒤에는 안 열린다. 집계는 건수뿐이라 그 뿌리 것만 본다 — 앞 뿌리의 옛 건수를 보면 그 줄을 다 다룬 뒤에도 상관없는 준비 줄에 열린다.
 * 케이스는 그 반영 실행이 변경한 파일뿐이라 반영을 다 본다 — 같은 뿌리를 다시 작성해 또 반영하면 마지막 반영에는 앞 반영의 케이스가 없다
 * (작성-케이스 "★ 준비 경로 요청" 표 "가이드를 그 뒤에 저장했나" · 2026-12-19 AHI-F1-06 끝 검사)
 */
async function 준비다뤘나(뿌리번호: number, 준비제외: boolean, 준비: readonly { reqId: string }[], 손?: PoolClient): Promise<boolean> {
  if (준비.length === 0) return false;
  if (준비제외) return true;
  const 준비번호 = new Set(준비.map((x) => x.reqId));
  const r = await (손 ?? (await db())).query<{ 반영결과: unknown }>(
    `WITH RECURSIVE 계보(id) AS (
       SELECT $1::bigint
        UNION
       SELECT a.continue_from FROM authoring_request a JOIN 계보 ON a.id = 계보.id WHERE a.continue_from IS NOT NULL
     ), ${사슬식('id IN (SELECT id FROM 계보)')}
     SELECT s.result AS "반영결과"
       FROM 사슬 JOIN authoring_request m ON m.id = 사슬.id JOIN authoring_request s ON s.id = m.source_id
      WHERE m.kind = 'MERGE' AND m.status = 'DONE'`,
    [뿌리번호],
  );
  return r.rows.some(({ 반영결과 }) => (행케이스(반영결과) ?? []).some((c) => c.reqs.some((b) => 준비번호.has(b))));
}

/**
 * 이어 작성 요청이 집기에서 계정을 받을 줄 — 대조 뿌리는 그 줄, Android 앱 · 게임은 앱 줄, API 는 뿌리의 대상 서버 줄,
 * 웹 정방향은 뿌리 env 줄 · 없으면 일반 회원 계정이 있는 첫 줄(실서비스 서버 줄 제외 · 집기 accounts 맨 앞과 같다).
 * 대조가 아닌 뿌리는 이 길이 아니면 계정을 나중에 넣은 보류를 이어 쓸 수 없다 (§3.6 「★ 역할별 계정」 표 「이어 작성」 · 2026-10-22 · 2026-11-03 · 2026-11-11 사용자)
 */
export async function 계정줄env(
  서비스: number,
  뿌리: { 대조env: string | null; 뿌리env: string | null },
  종류: string,
  손?: PoolClient,
): Promise<string | null> {
  if (뿌리.대조env !== null) return 뿌리.대조env;
  if (!줄로작성하나(종류, 뿌리.뿌리env)) return null;
  return (await 작성계정줄고르기(서비스, 종류, await 대상줄들읽기(서비스, 손), 뿌리.뿌리env, 손))?.env ?? null;
}

export async function 보류재료읽기(서비스: number, 손?: PoolClient): Promise<보류재료> {
  const 보류 = await 보류줄들(서비스, 손);
  const 준비 = await 준비줄들(서비스, 손);
  // 계정 줄은 이어 갈 뿌리를 고를 때 쓴다(일반 회원 계정이 있는 줄). 맡길 보류가 없으면 읽지 않는다
  return { 보류, 표: 보류.length === 0 && 준비.length === 0 ? new Map() : await 등록역할표(서비스, 손), 준비 };
}

/** 이어 작성을 막는 이유. 없으면 null — 통로의 409 와 상세의 canContinue 가 같은 판정을 쓴다 */
export function 막는까닭(상태: 이어작성상태): 'NOT_MERGED' | 'ALREADY_CONTINUED' | 'NOTHING_LEFT' | null {
  if (!상태.병합됨) return 'NOT_MERGED';
  if (상태.이은것 !== null) return 'ALREADY_CONTINUED';
  // 화면만의 이어 작성은 막힌 채다 — 「다음에 작성」 보류만 연다(2026-11-30 사용자 · CGP 16046 은 자료 없는 게임 대조다)
  if (!(상태.입력있음 || (상태.대조 && 상태.다시쓸.length > 0)) || (상태.남음 === '없음' && !상태.보류등록 && !상태.준비풀림 && 상태.다시쓸.length === 0) || 상태.남음 === '원장없음') return 'NOTHING_LEFT';
  return null;
}

/** 상세에 싣는 두 칸. 권한은 화면이 본다 — canResume 과 같다 */
export async function 이어작성상세(뿌리번호: number): Promise<{ canContinue: boolean; continuedBy: number | null }> {
  const 상태 = await 이어작성상태읽기(뿌리번호);
  return { canContinue: 막는까닭(상태) === null, continuedBy: 상태.이은것 };
}

/**
 * 본문에 같이 오면 안 되는 칸. 자료 · 대조 설정은 원본 것을 물려받는다 — 재실행이 역방향 칸을 거절하는 것과 같은 코드다.
 * 원본 확인보다 먼저 본다 — 모양이 틀린 요청에 DB 를 읽지 않는다
 */
export function 같이온칸(본문: Record<string, unknown>): 'BAD_FIGMA_URL' | 'BAD_ENV' | null {
  const 피그마 = 본문.figma;
  if (피그마 !== undefined && !(Array.isArray(피그마) && 피그마.length === 0)) return 'BAD_FIGMA_URL';
  if (['compare', 'env', 'startUrl'].some((칸) => 본문[칸] !== undefined)) return 'BAD_ENV';
  return null;
}

/**
 * 원본(이미 서비스 경계를 본 행)에서 이어 작성 요청을 세운다. 병합 · 한 번만 · 남은 것 판정은 뿌리 잠금 안에서 —
 * 판정과 넣기 사이에 다른 누름이나 원본의 다시 작성이 끼면 두 요청이 같은 남은 번호를 맡는다
 */
export async function 이어작성세우기(
  reply: FastifyReply,
  입력: { 서비스: number; 원본: 요청; 누가: string; 이름: string },
): Promise<FastifyReply> {
  const { 원본 } = 입력;
  // 뿌리(작성 요청)만 받는다 — 화면은 rootId 를 보낸다. 실행 번호를 받아 주면 무엇을 물려받는지가 흐려진다
  if (원본.kind !== 'AUTHOR' || 원본.status === 'DRAFT' || 원본.discardedAt !== null) {
    return reply.code(409).send({ error: 'BAD_SOURCE', detail: `${원본.kind} ${원본.status}` });
  }
  // 대조 원본이면 같은 대상 서버 · 시작 주소를 물려받는다. 그 사이 계정이 빠졌을 수 있어 다시 판정한다 — 재실행과 같다.
  // 판정은 잠금 **밖**에서(풀을 쓴다), 거절은 잠금 안 판정 뒤에 — 409 가 400 보다 먼저라는 순서는 그대로다
  const 대조 = 원본.compare
    ? await 역방향칸판정({ compare: true, env: 원본.env, startUrl: 원본.startUrl }, 입력.서비스)
    : ({ compare: false } as const);
  // API 애플리케이션 원본은 대조가 아니어도 env 를 물려받는다 — 재실행과 같은 판정 (§7 「AUTHOR API 문서 버전」)
  const api = await 재실행API(입력.서비스, 원본);
  const 결과 = await 뿌리잠그고(원본.id, async (손): Promise<{ code: number; error: string; detail?: number[] } | Awaited<ReturnType<typeof 이어작성준비>>> => {
    const 상태 = await 이어작성상태읽기(원본.id, 손);
    const 까닭 = 막는까닭(상태);
    if (까닭 !== null) return { code: 409, error: 까닭 };
    // 반영 안 된 다른 작성이 있으면 안 세운다 — 원본은 병합이 끝나 열린 것이 아니다 (§3.6 「★ 결정 목록」 「서버 막기」)
    const 열린 = await 열린작성(입력.서비스, 손);
    if (열린.length > 0) return { code: 409, error: 'AUTHORING_OPEN', detail: 열린 };
    if ('error' in 대조) return { code: 400, error: 대조.error };
    if ('error' in api) return { code: 400, error: api.error };
    try {
      // 행은 잠금을 쥔 연결의 트랜잭션 안에서 — 다음 누름이 이 초안을 「이미 이어 작성함」으로 본다
      return await 이어작성준비(
        {
          서비스: 입력.서비스,
          원본,
          누가: 입력.누가,
          이름: 입력.이름,
          ...(대조.compare ? { 대조: { env: 대조.env, startUrl: 대조.startUrl } } : {}),
          ...(api.env === undefined ? {} : { apiEnv: api.env }),
          heldLater: 상태.다시쓸,
          prepRetry: 상태.준비풀림,
        },
        손,
      );
    } catch (e) {
      // 잠금은 한 서버 안의 순서다 — 유일 색인이 마지막 그물이다
      if ((e as { constraint?: string }).constraint === 'authoring_request_continue_from_once') {
        return { code: 409, error: 'ALREADY_CONTINUED' };
      }
      throw e;
    }
  });
  if ('error' in 결과) return reply.code(결과.code).send({ error: 결과.error, detail: 결과.detail });
  // 파일은 잠금 밖에서 복사한다 — 스무 개 · 20MB 를 잠금 안에서 옮기면 같은 뿌리의 다른 누름이 그만큼 선다.
  // DRAFT 라 복사가 끝나기 전에는 에이전트가 안 집는다. 실패하면 초안을 지워 원본을 다시 풀어 준다
  let 세움: number[] | boolean;
  try {
    await 자료파일복사(원본.id, 결과.id, 결과.파일);
    세움 = await 막고제출(결과.id, 입력.서비스);
    // 원본에 입력 자료가 있어야 여기 온다(NOTHING_LEFT) — 자료 0 이면 제출이 거짓이라 초안이 남는다
    if (세움 === false) throw new Error(`이어 작성 요청 ${String(결과.id)} 을 줄에 세우지 못했다`);
  } catch (원래) {
    await 초안치우기(결과.id, 원래);
    throw 원래;
  }
  // 복사하는 사이 다른 작성이 열렸다 — 초안을 치우고 그 번호로 거절한다
  if (Array.isArray(세움)) {
    await 초안치우기(결과.id);
    return reply.code(409).send({ error: 'AUTHORING_OPEN', detail: 세움 });
  }
  return reply.code(201).send({ id: 결과.id });
}

/**
 * 실패한 이어 작성 초안을 행 · 자료 폴더째 치운다 — 남으면 폐기 안 된 이어 작성으로 쳐 원본이 막히고 디스크에 파일이 남는다.
 * 치우기마저 실패하면 두 오류를 함께 던진다 — 원래 오류를 덮지 않는다(CLAUDE.md 「에러」)
 */
async function 초안치우기(요청: number, 원래?: unknown): Promise<void> {
  try {
    await 초안지우기(요청);
    await rm(자료폴더(요청), { recursive: true, force: true });
  } catch (정리오류) {
    if (원래 === undefined) throw new Error(`이어 작성 요청 ${String(요청)} 의 초안을 삭제하지 못했다`, { cause: 정리오류 });
    throw new AggregateError([원래, 정리오류], `이어 작성 요청 ${String(요청)} 이 실패했고 초안도 삭제하지 못했다`);
  }
}
