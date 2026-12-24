// 성능 AI 일 — 결과 모양 검사 · 동시 사용자 계산 · 일 표 읽고 쓰기 (도메인/성능 §7 「AI 일」 · PERF-F1-04)

import type { PoolClient } from 'pg';
import { z } from 'zod';

import { 검토모양, 탐색결과다듬기, 후보모양 } from '../explore/shape.js';
import { 리스크거르기, 리스크모양, type 리스크결과 } from '../reporting/qaReportAiShape.js';
import { 요약거르기, 요약모양, type 요약재료뼈대 } from '../stability/summaryShape.js';
import { 시리얼 } from './devices.js';
import { 페이지 } from './pages.js';
import { 목표, 트랜잭션 } from './scenarios.js';
import { 풀 } from './store.js';

export type AI일종류 = 'DRAFT_RECORD' | 'DRAFT_SWAGGER' | 'DRAFT_FILE' | 'SUGGEST_LOAD' | 'SUGGEST_TARGETS' | 'SUGGEST_PAGES' | 'SUGGEST_DEVICES' | 'ANALYZE_RUN' | 'SUGGEST_FLOWS' | 'STAB_SUMMARY' | 'REPORT_RISK' | 'EXPLORE_GOALS' | 'EXPLORE_REVIEW';

// 피크 시간은 1시간으로 둔다 (PERF-F1-04 시작 질문). 스트레스 테스트의 최대는 피크의 5배가 기본이다 (§3.9 「부하 설정」)
export const 피크분 = 60;
export const 스트레스배수 = 5;
// 작성 에이전트가 집고 이만큼 끝내지 않으면 실패로 닫는다 (PERF-F1-04 시작 질문)
export const 일제한분 = 20;

const 트랜잭션목록 = z.array(트랜잭션).min(1).max(200)
  .refine((txs) => new Set(txs.map((t) => t.name)).size === txs.length, '트랜잭션 이름이 중복됩니다');
const 설명 = z.record(z.string().max(100), z.string().max(2000)).default({});
const 근거 = z.array(z.string().max(500)).max(30).default([]);

const 출력: Record<AI일종류, z.ZodType> = {
  DRAFT_RECORD: z.object({
    transactions: 트랜잭션목록,
    excluded: z.array(z.object({ url: z.string().max(2000), reason: z.string().max(500) })).max(1000).default([]),
    notes: 설명,
  }),
  DRAFT_SWAGGER: z.object({ transactions: 트랜잭션목록, notes: 설명 }),
  DRAFT_FILE: z.object({
    transactions: 트랜잭션목록,
    unconverted: z.array(z.object({ what: z.string().max(500), why: z.string().max(1000) })).max(200).default([]),
    notes: 설명,
  }),
  SUGGEST_LOAD: z.object({
    dailyVisitors: z.number().min(0).nullable(),
    peakRatio: z.number().min(0).max(1).nullable(),
    avgStayMin: z.number().min(0).nullable(),
    reqIds: z.array(z.string().max(50)).max(50).default([]),
    basis: 근거,
  }),
  SUGGEST_TARGETS: z.object({
    // 직접 입력은 사람이 고칠 때만 붙는 꼬리표다. 기획서 근거는 요구 번호를 든다 (§3.9 「성능 목표」)
    targets: z.array(목표.refine((t) => t.source !== 'MANUAL' && (t.source !== 'PRD' || t.reqId !== undefined), '근거 꼬리표가 틀렸습니다')).min(1).max(50),
    basis: 근거,
  }),
  // 화면 기록에서 고른 주요 페이지 (§3.9 「잴 페이지」). 저장 · 측정과 같은 검사다
  SUGGEST_PAGES: z.object({
    pages: z.array(페이지.extend({ why: z.string().max(500).default('') })).min(1).max(10)
      .refine((ps) => new Set(ps.map((p) => p.url)).size === ps.length, '경로가 중복됩니다'),
    basis: 근거,
  }),
  // 팜 기기 목록에서 고른 기기 (§7 「기기 추천」). 목록에 없는 기기는 결과를 다듬을 때 버린다
  SUGGEST_DEVICES: z.object({
    devices: z.array(z.object({ serial: z.string().regex(시리얼), why: z.string().max(500).default('') })).min(1).max(5)
      .refine((ds) => new Set(ds.map((d) => d.serial)).size === ds.length, '디바이스가 중복됩니다'),
    basis: 근거,
  }),
  // 결과 화면 「AI 분석」 — 제목 한 줄과 개조식 항목. perf_run.ai 에 그대로 쓰고 PDF 가 같은 형태로 읽는다.
  // 페이지 단독 측정은 페이지별 항목(pages)을 더 낸다 — 화면 워터폴 아래 「AI 분석」
  ANALYZE_RUN: z.object({
    title: z.string().trim().min(1).max(200),
    items: z.array(z.string().trim().min(1).max(500)).min(1).max(10),
    pages: z.array(z.object({ url: z.string().min(1).max(500), items: z.array(z.string().trim().min(1).max(500)).min(1).max(5) })).max(10).optional(),
    // 기기 실행의 「AI가 표시한 장면」 — 많이 와도 앞 20개만 쓴다
    markers: z.array(z.object({ serial: z.string().min(1).max(64), sec: z.number().int().min(0), label: z.string().trim().min(1).max(200) })).optional(),
  }),
  // E2E 마법사의 AI 흐름 후보 (도메인/시나리오 §3.7 결정 15). 재료에 없는 번호 · 값 연결 짐작은 scenario/flowSuggest.ts 가 다듬는다
  SUGGEST_FLOWS: z.object({
    candidates: z.array(z.object({
      name: z.string().trim().min(1).max(60),
      why: z.string().trim().min(1).max(300),
      tcIds: z.array(z.string().min(1).max(100)).min(2).max(15),
      reqIds: z.array(z.string().max(50)).max(50).default([]),
      links: z.array(z.object({
        toSeq: z.number().int().min(1),
        fromSeq: z.number().int().min(1),
        param: z.string().max(100).optional(),
        jsonPath: z.string().max(200),
      }).refine((l) => l.fromSeq < l.toSeq, '가져올 단계가 받는 단계보다 앞이어야 합니다')).max(30).default([]),
    })).min(1).max(3),
  }),
  // 안정화 AI 실행 요약 (도메인/안정화 §3.15 「AI 실행 요약」). 화면 읽기와 같은 정의다
  STAB_SUMMARY: 요약모양,
  // QA 리포트 남은 리스크 (도메인/리포팅 §3.17 「남은 리스크 — AI」). 두 묶음을 admin 이 개조식 글 하나로 짓는다
  REPORT_RISK: 리스크모양,
  // 탐색 목표 후보 · 직접 추가한 목표의 검토 (도메인/탐색적테스트 §7 "성능 AI 일")
  EXPLORE_GOALS: 후보모양,
  EXPLORE_REVIEW: 검토모양,
};

/** 피크 동시 사용자 = 일 방문자 × 피크 집중률 × 평균 체류 시간(분) ÷ 피크 시간(분). 셋 중 하나라도 없으면 null — 화면이 묻는다 */
export function 피크동시사용자(일방문자: number | null, 집중률: number | null, 체류분: number | null): number | null {
  if (일방문자 === null || 집중률 === null || 체류분 === null) return null;
  return Math.ceil((일방문자 * 집중률 * 체류분) / 피크분);
}

/** 모양이 맞으면 admin 이 센 칸을 붙인 결과, 틀리면 이유 */
export function 결과다듬기(kind: string, input: unknown, output: unknown): { output: Record<string, unknown> } | { error: string } {
  const 모양 = 출력[kind as AI일종류];
  if (모양 === undefined) return { error: `모르는 일 종류다: ${kind}` };
  const p = 모양.safeParse(output);
  if (!p.success) return { error: `결과 모양이 틀렸습니다: ${p.error.message.slice(0, 1500)}` };
  const 값 = p.data as Record<string, unknown>;
  if (kind === 'SUGGEST_LOAD') {
    const v = 값 as { dailyVisitors: number | null; peakRatio: number | null; avgStayMin: number | null };
    const 피크 = 피크동시사용자(v.dailyVisitors, v.peakRatio, v.avgStayMin);
    return { output: { ...값, peakMinutes: 피크분, peakVus: 피크, maxVus: 피크 === null ? null : 피크 * 스트레스배수 } };
  }
  if (kind === 'DRAFT_RECORD') {
    // 화면 AI 줄 「녹화 요청 23건 중 API 6건 사용 · 정적 리소스 17건 제외」의 숫자는 admin 이 센다
    const 재료 = input as { total?: number; staticExcluded?: number };
    const v = 값 as { transactions: unknown[]; excluded: unknown[] };
    return { output: { ...값, recorded: { total: 재료.total ?? 0, staticExcluded: 재료.staticExcluded ?? 0, used: v.transactions.length, excluded: v.excluded.length } } };
  }
  if (kind === 'SUGGEST_DEVICES') {
    const 목록 = new Set(((input as { devices?: { serial: string }[] }).devices ?? []).map((d) => d.serial));
    const 남김 = (값 as { devices: { serial: string }[] }).devices.filter((d) => 목록.has(d.serial));
    return 남김.length === 0 ? { error: 'Device VISION 디바이스 목록에 있는 디바이스가 하나도 없습니다' } : { output: { ...값, devices: 남김 } };
  }
  if (kind === 'ANALYZE_RUN' && (값 as { markers?: unknown }).markers !== undefined) {
    // 그 실행의 기기이고 잰 초 안인 표시만 남긴다
    const 재료 = input as { kind?: string; devices?: { serial: string; firstSec: number; lastSec: number }[] };
    const 기기 = new Map((재료.kind === 'DEVICE' ? (재료.devices ?? []) : []).map((d) => [d.serial, d]));
    const 남김 = (값 as { markers: { serial: string; sec: number }[] }).markers
      .filter((m) => { const d = 기기.get(m.serial); return d !== undefined && m.sec >= d.firstSec && m.sec <= d.lastSec; })
      .slice(0, 20);
    return { output: { ...값, markers: 남김 } };
  }
  if (kind === 'STAB_SUMMARY') {
    // 재료는 가져갈 때 굳는다 — 굳기 전에 관리 서버가 다시 켜진 일은 거를 재료가 없다
    const 재료 = input as Partial<요약재료뼈대> | null;
    if (!Array.isArray(재료?.errors) || !Array.isArray(재료.cases)) return { error: '요약 재료가 굳기 전의 일입니다' };
    return { output: 요약거르기(값 as z.infer<typeof 요약모양>, 재료 as 요약재료뼈대) };
  }
  if (kind === 'REPORT_RISK') {
    // 애플리케이션 리포트 재료는 summary, 프로젝트 리포트 재료는 body 다 (도메인/리포팅 §3.17)
    const 재료 = input as { summary?: unknown; body?: unknown } | null;
    if (재료?.summary === undefined && 재료?.body === undefined) return { error: '리스크 재료가 굳기 전의 일입니다' };
    return 리스크거르기(값 as 리스크결과);
  }
  if (kind === 'EXPLORE_GOALS' || kind === 'EXPLORE_REVIEW') return 탐색결과다듬기(kind, input, 값);
  return { output: 값 };
}

/** 녹화 중인 일 — admin 이 다시 켜지면 이 목록이 비어 그 일들을 실패로 닫는다 */
export const 녹화중 = new Set<number>();

/** 작성 에이전트가 집고 오래 쥔 일과, admin 이 다시 켜져 끊긴 녹화를 실패로 닫는다 */
export async function 오래된일닫기(): Promise<void> {
  const pool = await 풀();
  await pool.query(
    `UPDATE perf_ai_job SET status = 'FAILED', error = $1, finished_at = now()
      WHERE status = 'RUNNING' AND claimed_at < now() - make_interval(mins => $2)`,
    [`작성 에이전트가 ${일제한분}분 안에 완료하지 못했습니다`, 일제한분],
  );
  // 막 만든 녹화 일은 번호를 목록에 넣기 전일 수 있어 1분은 기다린다
  await pool.query(
    `UPDATE perf_ai_job SET status = 'FAILED', error = '녹화가 끊겼습니다 — admin 이 다시 켜졌습니다', finished_at = now()
      WHERE status = 'RUNNING' AND claimed_at IS NULL AND created_at < now() - interval '1 minute' AND NOT (id = ANY($1::bigint[]))`,
    [[...녹화중]],
  );
}

/** 손을 주면 그 연결(트랜잭션)에서 세운다 */
export async function 일만들기(kind: AI일종류, serviceId: number, input: unknown, who: string, 녹화 = false, runId: number | null = null, 손?: Pick<PoolClient, 'query'>): Promise<number> {
  // 녹화를 기다리는 일은 집히지 않게 RUNNING(집은 시각 없음)으로 둔다 — 녹화가 끝나면 QUEUED 로 바꾼다
  const r = await (손 ?? (await 풀())).query<{ id: string }>(
    'INSERT INTO perf_ai_job (kind, service_id, input, status, created_by, run_id) VALUES ($1, $2, $3, $4, $5, $6) RETURNING id',
    [kind, serviceId, JSON.stringify(input), 녹화 ? 'RUNNING' : 'QUEUED', who, runId],
  );
  return Number(r.rows[0]?.id);
}

export async function 녹화끝(jobId: number, 결과: { input: unknown } | { error: string }): Promise<void> {
  if ('error' in 결과) {
    await (await 풀()).query(`UPDATE perf_ai_job SET status = 'FAILED', error = $2, finished_at = now() WHERE id = $1 AND status = 'RUNNING' AND claimed_at IS NULL`, [jobId, 결과.error.slice(0, 2000)]);
    return;
  }
  await (await 풀()).query(`UPDATE perf_ai_job SET status = 'QUEUED', input = $2 WHERE id = $1 AND status = 'RUNNING' AND claimed_at IS NULL`, [jobId, JSON.stringify(결과.input)]);
}

/** 그 애플리케이션들의 가장 오래된 대기 일 하나를 집는다. 흐름 후보와 탐색 목표는 사람이 화면 앞에서 기다려 먼저 준다 (도메인/시나리오 §3.7 결정 15 · 도메인/탐색적테스트 §7) */
export async function 집기(접두사들: string[]): Promise<{ id: number; kind: string; serviceId: number; input: unknown } | null> {
  const r = await (await 풀()).query<{ id: string; kind: string; service_id: string; input: unknown }>(
    `UPDATE perf_ai_job SET status = 'RUNNING', claimed_at = now()
      WHERE id = (SELECT j.id FROM perf_ai_job j JOIN service s ON s.id = j.service_id
                   WHERE j.status = 'QUEUED' AND s.prefix = ANY($1::text[])
                   ORDER BY j.kind IN ('SUGGEST_FLOWS', 'EXPLORE_GOALS', 'EXPLORE_REVIEW') DESC, j.id LIMIT 1 FOR UPDATE OF j SKIP LOCKED)
      RETURNING id, kind, service_id, input`,
    [접두사들],
  );
  const row = r.rows[0];
  return row === undefined ? null : { id: Number(row.id), kind: row.kind, serviceId: Number(row.service_id), input: row.input };
}

/** 집힌 일만 끝낸다. 끝났거나 집히지 않은 일이면 false. 손을 주면 그 연결(트랜잭션)에서 한다 */
export async function 끝내기(id: number, 결과: { output: unknown } | { error: string }, 손?: Pick<PoolClient, 'query'>): Promise<boolean> {
  const r = await (손 ?? (await 풀())).query(
    `UPDATE perf_ai_job SET status = $2, output = $3, error = $4, finished_at = now()
      WHERE id = $1 AND status = 'RUNNING' AND claimed_at IS NOT NULL`,
    'error' in 결과 ? [id, 'FAILED', null, 결과.error.slice(0, 2000)] : [id, 'DONE', JSON.stringify(결과.output), null],
  );
  return (r.rowCount ?? 0) > 0;
}

export async function 일하나(id: number): Promise<{ kind: string; serviceId: number; runId: number | null; status: string; input: unknown; output: unknown; error: string | null } | null> {
  const r = await (await 풀()).query<{ kind: string; service_id: string; run_id: string | null; status: string; input: unknown; output: unknown; error: string | null }>(
    'SELECT kind, service_id, run_id, status, input, output, error FROM perf_ai_job WHERE id = $1',
    [id],
  );
  const row = r.rows[0];
  return row === undefined ? null : { kind: row.kind, serviceId: Number(row.service_id), runId: row.run_id === null ? null : Number(row.run_id), status: row.status, input: row.input, output: row.output, error: row.error };
}
