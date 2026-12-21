// 앱 대시보드(GET /api/dashboard)가 부르는 질의 — 접은 줄 · 앞 실행 · 실행 중 · 요구사항 커버리지를 읽어 집계 함수에 넘긴다 (도메인/리포팅 §8.12)
// 읽기 전용이다. 서비스 경계는 호출부가 넘긴 id 목록이 전부다 — 여기서는 그 밖의 서비스 행을 읽지 않는다

import type { Pool } from 'pg';

import { 뿌리 } from '../authoring/history.js';
import type { AI품질 } from '../bts/quality.js';
import type { 시작방식 } from '../execution/runOrigin.js';
import type { 케이스종류 } from '../execution/runKind.js';
import {
  창날수,
  커버리지날수,
  날짜더하기,
  대시보드집계,
  type 셈,
  type 앞판정,
  type 접은줄,
} from './dashboardShape.js';
import { 고른종류칸, type 종류칸 } from './dashboardKind.js';
import type { 펀QA요약, 프로젝트요약 } from './dashboardProjectRead.js';
import { 접은줄SQL, 앞판정SQL, 붙지않은한건SQL, 실행중SQL, 커버리지SQL } from './dashboardSql.js';
import { 원인을가른다, type 원인재료, type 실패유형 } from './failureType.js';
import { db, 가려서자른다, 줄단위비밀들 } from './insights.js';

/** 부르는 쪽이 400 INVALID_REQUEST 로 바꾼다 */
export class 틀린시간대 extends Error {
  constructor(readonly 받은값: string) {
    super(`시간대를 알 수 없다: ${받은값}`);
  }
}

// 이름표 목록은 서버가 도는 동안 안 바뀐다. 연결마다 처음 한 번만 읽는다
const 시간대들 = new WeakMap<Pool, Promise<Set<string>>>();

export async function 시간대확인(pool: Pool, tz: string): Promise<void> {
  let 목록 = 시간대들.get(pool);
  if (목록 === undefined) {
    // 실패한 promise 를 캐시에 두면 DB 가 잠깐 끊긴 뒤에도 재기동 때까지 500 이라 실패하면 비운다
    목록 = pool
      .query<{ name: string }>('SELECT name FROM pg_timezone_names')
      .then((r) => new Set(r.rows.map((row) => row.name)))
      .catch((e: unknown) => {
        시간대들.delete(pool);
        throw e;
      });
    시간대들.set(pool, 목록);
  }
  if (!(await 목록).has(tz)) throw new 틀린시간대(tz);
}

export interface 건수 {
  pass: number;
  fail: number;
  notRun: number;
}

const 건수로 = (셈값: 셈): 건수 => ({ pass: 셈값.통과, fail: 셈값.실패, notRun: 셈값.미실행 });

export interface 실행중 {
  runId: number;
  serviceId: number;
  serviceName: string;
  title: string;
  /** 실행명의 「무엇을」을 가르는 칸 — 박제 제목은 맨 앞 케이스 번호만 보인다 (도메인/실행 §8.7 「실행명」). 도는 줄은 케이스 실행뿐이다 */
  origin: 시작방식;
  kind: 케이스종류;
  doneItems: number;
  totalItems: number;
  failedItems: number;
  startedAt: string;
}

export interface 커버리지 {
  serviceId: number;
  serviceName: string;
  cased: number;
  total: number;
  /** 요구가 0 이면 null */
  ratio: number | null;
  /** cased 가운데 그 종류 케이스가 덮은 요구 수. 종류를 못 센 실행(이 칸 전)이면 null (도메인/작성 §3.6 「셈을 남긴다」) */
  casedFn: number | null;
  casedUi: number | null;
  finishedAt: string;
  /** 작성 화면에서 보이는 요청 번호(뿌리) */
  requestId: number;
}

export interface 대시보드응답 {
  window: { tz: string; today: string; days: number; from: string; previousFrom: string };
  services: { id: number; name: string }[];
  passRate: { current: 건수; previous: 건수 };
  /** ui — 그날 수 가운데 UI 테스트 실행 부분. 기능 부분은 전체에서 뺀 값이다 (도메인/리포팅 §7 · §8.12) */
  daily: ({ day: string; ui: 건수 } & 건수)[];
  newFailures: {
    runId: number;
    serviceId: number;
    serviceName: string;
    env: string;
    kind: 'UI' | 'FN';
    tcId: string;
    tcName: string;
    platform: 'desktop' | 'mobile';
    finishedAt: string;
    reason: string | null;
    type: 실패유형;
  }[];
  byService: {
    serviceId: number;
    serviceName: string;
    current: 건수;
    /** 이번 창 가운데 UI 테스트 실행 부분 — daily 의 ui 와 같은 쓰임 */
    currentUi: 건수;
    previous: 건수;
    lastRun: ({ runId: number; finishedAt: string } & 건수) | null;
    flow: ('F' | 'P' | 'N')[];
    newFailureCount: number;
    resolvedCount: number;
    /** 이번 창 실행 중 하나라도 앞 실행과 비교했나 — 아니면 화면이 "비교할 앞 실행이 없습니다" */
    compared: boolean;
  }[];
  heatmap: { tcId: string; tcName: string; failCount: number; cells: (0 | 1 | 2)[] }[];
  coverage: 커버리지[];
  running: 실행중[];
  unconfirmed: number;
  /** 이번 창 실패 · 미실행 줄을 원인으로 나눈 것. types 는 다섯 유형 전부 · 화면 차례대로, stopped 는 실행이 멈춰 닫힌(ABORTED) 미실행 수, blocked 는 앞 케이스에 막힌 미실행 수, unread 는 값을 못 읽어 종료된 미실행 수 */
  failureTypes: { types: { type: 실패유형; fail: number; notRun: number }[]; stopped: number; blocked: number; unread: number };
  /** 작성 read 인 서비스마다 테스트 작성 「결정 필요」 수 — 사람마다 달라 라우트가 센다 (§8.12 「검토할 것」) */
  decisions: { serviceId: number; count: number }[];
  /** 서비스 하나를 골랐을 때만 찬다 (§8.12 「종류별 칸」) */
  byKind: 종류칸 | null;
  /** 작성 read 인 범위에 BTS 를 이은 프로젝트가 있을 때만 찬다 — 라우트가 센다 (도메인/BTS 「품질 숫자」) */
  aiQuality: AI품질 | null;
  /** 프로젝트 요약 — 고른 서비스로 좁히지 않는다. decisionItems 는 결정 필요 앞 줄 · funQa 는 게임마다 가장 최근 fun QA(라우트가 센다) (§8.12 「프로젝트 요약」 · 「fun QA」) */
  project: 프로젝트요약 & { decisionItems: { serviceId: number; kind: string; text: string | null }[]; funQa: 펀QA요약[] };
}

interface 줄행 {
  run_id: string;
  service_id: string;
  service_name: string;
  env: string;
  kind: 'UI' | 'FN';
  day: string;
  started_at: Date;
  finished_at: Date;
  tc_id: string;
  tc_name: string;
  platform: 'desktop' | 'mobile';
  verdict: 접은줄['verdict'];
  unconfirmed: boolean;
  // 사유를 가릴 비밀 목록을 그 항목의 박제값으로 만든다 (공통/2 §4.1)
  reason: { text: string | null; params: unknown; expected: unknown; param_schema: unknown; expected_schema: unknown; exec_id: number | null } | null;
  cause: 원인재료 | null;
}

async function 실행중읽기(pool: Pool, ids: number[]): Promise<실행중[]> {
  if (ids.length === 0) return [];
  const { rows } = await pool.query<{
    run_id: string;
    service_id: string;
    service_name: string;
    title: string;
    origin: 시작방식;
    kind: 케이스종류;
    started_at: Date;
    total: string;
    done: string;
    failed: string;
  }>(실행중SQL, [ids]);
  return rows.map((r) => ({
    runId: Number(r.run_id),
    serviceId: Number(r.service_id),
    serviceName: r.service_name,
    title: r.title,
    origin: r.origin,
    kind: r.kind,
    doneItems: Number(r.done),
    totalItems: Number(r.total),
    failedItems: Number(r.failed),
    startedAt: r.started_at.toISOString(),
  }));
}

async function 커버리지읽기(pool: Pool, ids: number[]): Promise<커버리지[]> {
  if (ids.length === 0) return [];
  const { rows } = await pool.query<{
    id: string;
    service_id: string;
    name: string;
    coverage_cased: number;
    coverage_total: number;
    coverage_cased_fn: number | null;
    coverage_cased_ui: number | null;
    finished_at: Date;
  }>(커버리지SQL, [ids, 커버리지날수]);
  return Promise.all(
    rows.map(async (r) => ({
      serviceId: Number(r.service_id),
      serviceName: r.name,
      cased: r.coverage_cased,
      total: r.coverage_total,
      ratio: r.coverage_total === 0 ? null : r.coverage_cased / r.coverage_total,
      casedFn: r.coverage_cased_fn,
      casedUi: r.coverage_cased_ui,
      finishedAt: r.finished_at.toISOString(),
      requestId: (await 뿌리(Number(r.id))) ?? Number(r.id),
    })),
  );
}

async function 줄읽기(pool: Pool, ids: number[], tz: string, 오늘: string, 날수: number): Promise<접은줄[]> {
  if (ids.length === 0) return [];
  const 하한 = 날짜더하기(오늘, -(날수 * 2 - 1));
  const 이번시작 = 날짜더하기(오늘, -(날수 - 1));
  const { rows } = await pool.query<줄행>(접은줄SQL, [ids, tz, 하한, 이번시작]);
  const 비밀들 = await 줄단위비밀들(rows.map((r) => r.reason?.exec_id ?? null));
  return rows.map((r) => ({
    runId: Number(r.run_id),
    serviceId: Number(r.service_id),
    serviceName: r.service_name,
    env: r.env,
    kind: r.kind,
    day: r.day,
    startedAt: r.started_at.toISOString(),
    finishedAt: r.finished_at.toISOString(),
    tcId: r.tc_id,
    tcName: r.tc_name,
    platform: r.platform,
    verdict: r.verdict,
    unconfirmed: r.unconfirmed,
    reason:
      r.reason === null || r.reason.text === null
        ? null
        : 가려서자른다(r.reason.text, r.reason, r.reason.exec_id === null ? undefined : 비밀들.get(r.reason.exec_id)) || null,
    cause: r.cause === null ? null : 원인을가른다(r.cause),
  }));
}

async function 앞판정읽기(pool: Pool, runIds: number[]): Promise<Map<number, 앞판정[]>> {
  const 결과 = new Map<number, 앞판정[]>();
  if (runIds.length === 0) return 결과;
  const { rows } = await pool.query<{
    this_run: string;
    tc_id: string;
    platform: 앞판정['platform'];
    verdict: 앞판정['verdict'];
  }>(앞판정SQL, [runIds]);
  for (const r of rows) {
    const 목록 = 결과.get(Number(r.this_run)) ?? [];
    목록.push({ tcId: r.tc_id, platform: r.platform, verdict: r.verdict });
    결과.set(Number(r.this_run), 목록);
  }
  return 결과;
}

/** 시각을 그 시간대의 'YYYY-MM-DD' 로 — sv-SE 형태가 곧 그 형태다 */
const 그날 = (t: Date, tz: string): string => new Intl.DateTimeFormat('sv-SE', { timeZone: tz }).format(t);

// 고른 서비스가 볼 수 있는 목록에 없으면 빈 목록이 된다 — 남의 서비스 번호를 줘도 아무것도 안 읽힌다
export const 좁힌다 = (ids: number[], 서비스: number | undefined): number[] => (서비스 === undefined ? ids : ids.filter((id) => id === 서비스));

/** 화면이 15초마다 부르는 가벼운 쪽 — 집계는 안 돌고 실행 중 줄만 읽는다. tz 는 안 쓰지만 같은 통로라 틀린 이름은 똑같이 거절한다 */
export async function 대시보드실행중(tz: string, 실행서비스ids: number[], 서비스?: number): Promise<{ running: 실행중[] }> {
  const pool = await db();
  await 시간대확인(pool, tz);
  return { running: await 실행중읽기(pool, 좁힌다(실행서비스ids, 서비스)) };
}

/**
 * 앱 대시보드 숫자 한 번에. `실행서비스ids` 는 실행 read 인 배정 서비스, `작성서비스ids` 는 작성 read 인 배정 서비스다.
 * tz 는 pg_timezone_names 에 있는 이름만 받는다 — 아니면 `틀린시간대` 를 던진다
 */
export async function 대시보드(
  tz: string,
  볼수있는실행ids: number[],
  볼수있는작성ids: number[],
  { 서비스: 고른서비스, 날수 = 창날수, 끝 }: { 서비스?: number; 날수?: number; 끝?: string } = {},
): Promise<Omit<대시보드응답, 'decisions' | 'aiQuality' | 'project'>> {
  const 실행서비스ids = 좁힌다(볼수있는실행ids, 고른서비스);
  const 작성서비스ids = 좁힌다(볼수있는작성ids, 고른서비스);
  const pool = await db();
  await 시간대확인(pool, tz);

  // 끝 — 프로젝트 QA 리포트가 지난 기간을 셀 때 그 기간 마지막 날을 「오늘」 자리에 둔다 (§3.17 「프로젝트 QA 리포트」)
  const 오늘 =
    끝 ??
    (await pool.query<{ today: string }>(`SELECT to_char((now() AT TIME ZONE $1::text)::date, 'YYYY-MM-DD') AS today`, [tz])).rows[0]!.today;
  // 끝날 뒤 줄은 버린다 — 지난 기간을 셀 때 그 뒤 실행이 「마지막 판정」이 되어 회귀 실패를 해결로 바꾸면 안 된다(질의는 아래 끝이 없다)
  const 줄들 = (await 줄읽기(pool, 실행서비스ids, tz, 오늘, 날수)).filter((줄) => 줄.day <= 오늘);
  const 이번시작 = 날짜더하기(오늘, -(날수 - 1));
  const [앞판정들, running, coverage, 서비스, 한건] = await Promise.all([
    앞판정읽기(pool, [...new Set(줄들.filter((줄) => 줄.day >= 이번시작 && 줄.day <= 오늘).map((줄) => 줄.runId))]),
    실행중읽기(pool, 실행서비스ids),
    커버리지읽기(pool, 작성서비스ids),
    // 고르개의 재료라 고른 서비스로 좁히지 않는다 — 좁히면 다른 서비스로 바꿀 길이 사라진다
    pool.query<{ id: string; name: string }>('SELECT id, name FROM service WHERE id = ANY($1::bigint[]) ORDER BY id', [
      볼수있는실행ids,
    ]),
    pool.query<{ service_id: string; env: string; run_id: string; tc_id: string; platform: 접은줄['platform']; verdict: 'PASS' | 'FAIL'; finished_at: Date }>(
      붙지않은한건SQL,
      [실행서비스ids, tz, 날짜더하기(오늘, -(날수 * 2 - 1))],
    ),
  ]);

  // 여러 종류가 섞이면 줄 단위가 서로 맞지 않아 하나를 골랐을 때만 짓는다. 세는 줄은 통과율과 같은 이번 창 줄이다
  const byKind = 고른서비스 === undefined || !실행서비스ids.includes(고른서비스)
    ? null
    : await 고른종류칸(pool, 고른서비스, 줄들.filter((줄) => 줄.serviceId === 고른서비스 && 줄.day >= 이번시작 && 줄.day <= 오늘), {
        tz,
        from: 이번시작,
        today: 오늘,
      });
  const 서비스목록 = 서비스.rows.map((r) => ({ id: Number(r.id), name: r.name }));
  const 집계 = 대시보드집계(
    줄들,
    앞판정들,
    오늘,
    서비스목록.filter((s) => 실행서비스ids.includes(s.id)),
    날수,
    한건.rows.filter((r) => 그날(r.finished_at, tz) <= 오늘).map((r) => ({
      serviceId: Number(r.service_id),
      env: r.env,
      runId: Number(r.run_id),
      tcId: r.tc_id,
      platform: r.platform,
      verdict: r.verdict,
      startedAt: r.finished_at.toISOString(),
    })),
  );
  return {
    window: {
      tz,
      today: 오늘,
      days: 날수,
      from: 이번시작,
      previousFrom: 날짜더하기(오늘, -(날수 * 2 - 1)),
    },
    services: 서비스목록,
    passRate: { current: 건수로(집계.이번), previous: 건수로(집계.직전) },
    daily: 집계.일별.map((d) => ({ day: d.day, ...건수로(d), ui: 건수로(d.ui) })),
    newFailures: 집계.신규실패,
    byService: 집계.서비스별.map((s) => ({
      serviceId: s.serviceId,
      serviceName: s.serviceName,
      current: 건수로(s.이번),
      currentUi: 건수로(s.이번UI),
      previous: 건수로(s.직전),
      lastRun: s.마지막실행 === null ? null : { runId: s.마지막실행.runId, finishedAt: s.마지막실행.finishedAt, ...건수로(s.마지막실행) },
      flow: s.흐름,
      newFailureCount: s.신규실패수,
      resolvedCount: s.해결수,
      compared: s.견줌,
    })),
    heatmap: 집계.히트맵.map((h) => ({ tcId: h.tcId, tcName: h.tcName, failCount: h.실패수, cells: h.칸 })),
    coverage,
    running,
    unconfirmed: 집계.미확정건수,
    failureTypes: {
      types: 집계.실패유형.유형별.map((u) => ({ type: u.type, fail: u.실패, notRun: u.미실행 })),
      stopped: 집계.실패유형.멈춤,
      blocked: 집계.실패유형.막힘,
      unread: 집계.실패유형.못읽음,
    },
    byKind,
  };
}
