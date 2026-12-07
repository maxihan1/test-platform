// 성능 실행의 AI 분석 — 재료 표 만들기 · ANALYZE_RUN 일 세우기 · 결과 쓰기 (도메인/성능 §7 「실행 · 결과」 AI 분석)

import type { PoolClient } from 'pg';

import { 끝내기, 일만들기 } from './ai.js';
import { 구간표별, 기기요약하기, 누수의심, 열상태바뀜, 회차끊김, 회차메모리 } from './deviceStats.js';
import { 줄읽기 as 기기줄읽기 } from './deviceStore.js';
import type { SecRow } from './judge.js';
import { 페이지목표 } from './pageScript.js';
import { 부하중가장느린, 페이지줄읽기 } from './pages.js';
import { 실행보기 } from './runView.js';
import * as 표 from './store.js';
import type { DeviceRunConfig, PageRunConfig } from './types.js';

type 실행raw = {
  service_id: string; status: string; verdict: string | null; stop_reason: string | null; test_type: string | null; targets: unknown;
  peak_vus: number | null; max_tps: string | null; p95_ms: number | null; error_rate: string | null;
};

const 숫자 = (v: string | null) => (v === null ? null : Number(v));
const 한자리 = (v: number) => Math.round(v * 10) / 10;

/** 서버 모니터링 요약 — 에이전트마다 CPU · 메모리의 최대와 평균. AI 가 그래프를 못 보니 admin 이 센 숫자만 준다 */
async function 서버요약(runId: number) {
  const r = await (await 표.풀()).query<{ agent_name: string; cpu_max: number; cpu_avg: number; mem_max: number; mem_avg: number }>(
    `SELECT agent_name, max(cpu)::float AS cpu_max, avg(cpu)::float AS cpu_avg, max(mem)::float AS mem_max, avg(mem)::float AS mem_avg
       FROM perf_host_metric WHERE run_id = $1 GROUP BY agent_id, agent_name ORDER BY agent_name`,
    [runId],
  );
  return r.rows.map((x) => ({ agent: x.agent_name, cpuMax: 한자리(x.cpu_max), cpuAvg: 한자리(x.cpu_avg), memMax: 한자리(x.mem_max), memAvg: 한자리(x.mem_avg) }));
}

// 워터폴은 오래 걸린 리소스 15개만 — 고칠 곳을 짚는 데 그 밖은 쓸모가 적고 재료만 길어진다
const 리소스몇 = 15;

/** 페이지 단독 측정의 재료 — 페이지마다 가운데 값 · 판정 · LCP 요소 · 오래 걸린 리소스 */
async function 페이지재료(run: 표.실행행): Promise<unknown> {
  const cfg = run.config as unknown as PageRunConfig;
  const rows = await 페이지줄읽기(run.id, cfg.pages);
  return {
    kind: 'PAGE', device: cfg.device, network: cfg.network, targets: 페이지목표,
    pages: rows.map((r) => ({
      url: r.url, name: r.name, verdict: r.verdict, lcpMs: r.lcpMs, fcpMs: r.fcpMs, cls: r.cls, ttfbMs: r.ttfbMs, lcpElement: r.lcpElement,
      resources: [...r.resources].sort((a, b) => b.durationMs - a.durationMs).slice(0, 리소스몇),
    })),
  };
}

/** 기기 성능의 재료 — 기기마다 요약 · 판정 · 구간마다 · 회차별 메모리 최대 · 메모리 누수 의심. 표시할 수 있는 초 범위(firstSec · lastSec)도 싣는다 */
async function 기기재료(run: 표.실행행, 판정줄: unknown): Promise<unknown> {
  const cfg = run.config as unknown as DeviceRunConfig;
  const rows = await 기기줄읽기(run.id);
  const 판정 = (판정줄 ?? []) as { scope: string; verdict: string }[];
  const 메모리목표 = cfg.targets.find((t) => t.metric === 'MAX_MEM')?.value ?? null;
  return {
    kind: 'DEVICE', drive: cfg.drive, package: cfg.package, repeat: cfg.repeat, targets: cfg.targets,
    devices: cfg.devices.map((d) => {
      const 내것 = rows.filter((r) => r.serial === d.serial);
      const 회차 = 회차메모리(d.serial, 내것);
      const 끊김 = 회차끊김(내것, cfg.intervalSec);
      const 내판정 = 판정.filter((t) => t.scope === d.serial);
      return {
        serial: d.serial, model: d.model, where: d.where, launchMs: d.launchMs, spec: d.spec ?? null, summary: 기기요약하기(내것, cfg.intervalSec),
        verdict: 내판정.length === 0 ? null : 내판정.every((t) => t.verdict === 'PASS') ? 'PASS' : 'FAIL',
        firstSec: 내것[0]?.sec ?? 0, lastSec: 내것[내것.length - 1]?.sec ?? 0,
        segments: 구간표별(내것), loops: 회차.map(({ loop, maxMemMb }) => ({ loop, maxMemMb, jankPerMin: 끊김.find((x) => x.loop === loop)?.jankPerMin ?? null })),
        thermal: 열상태바뀜(내것), leak: 누수의심(d.serial, 회차, 메모리목표, d.relaunchedLoops),
      };
    }),
  };
}

/** 부하 중 페이지 측정 요약 (분석 항목 「페이지 로딩」의 재료) */
async function 부하중요약(run: 표.실행행): Promise<Awaited<ReturnType<typeof 부하중가장느린>>> {
  return run.config.pageCheck ? 부하중가장느린(run.id, run.config.pages?.pages ?? []) : [];
}

/** 이 재료 밖의 숫자는 AI 가 쓰지 못한다 — 판정 · 요약 · 목표별 측정값 · 트랜잭션별 · 서버 · 이전 실행 대비를 모두 여기서 센다 */
export async function 분석재료(run: 표.실행행, 전체줄?: SecRow[]): Promise<{ serviceId: number; input: unknown } | null> {
  const pool = await 표.풀();
  const r = await pool.query<실행raw>(
    `SELECT service_id, status, verdict, stop_reason, test_type, targets, peak_vus, max_tps, p95_ms, error_rate FROM perf_run WHERE id = $1`,
    [run.id],
  );
  const x = r.rows[0];
  if (x === undefined) return null;
  if (run.kind === 'PAGE') return { serviceId: Number(x.service_id), input: await 페이지재료(run) };
  if (run.kind === 'DEVICE') return { serviceId: Number(x.service_id), input: await 기기재료(run, x.targets) };
  const 보기 = await 실행보기(run, x.status, x.stop_reason, 전체줄);
  const prevId = run.scenarioId === null ? null : await 표.이전실행(run);
  const prev = prevId === null ? null : (await pool.query<{ verdict: string | null; peak_vus: number | null; max_tps: string | null; p95_ms: number | null; error_rate: string | null }>(
    'SELECT verdict, peak_vus, max_tps, p95_ms, error_rate FROM perf_run WHERE id = $1',
    [prevId],
  )).rows[0] ?? null;
  return {
    serviceId: Number(x.service_id),
    input: {
      summary: {
        testType: x.test_type, status: x.status, verdict: x.verdict, stopReason: x.stop_reason,
        peakVus: x.peak_vus, maxTps: 숫자(x.max_tps), p95Ms: x.p95_ms, errorRate: 숫자(x.error_rate),
      },
      targets: x.targets ?? [],
      transactions: 보기.transactions,
      comparePoint: 보기.comparePoint,
      servers: await 서버요약(run.id),
      pageLoads: await 부하중요약(run),
      previous: prev === null ? null : {
        verdict: prev.verdict, peakVus: prev.peak_vus, maxTps: 숫자(prev.max_tps), p95Ms: prev.p95_ms, errorRate: 숫자(prev.error_rate),
      },
    },
  };
}

/** 1초 숫자나 단독 측정 줄이 하나라도 있나 — 없으면 분석할 재료가 없다 */
export async function 숫자있나(runId: number): Promise<boolean> {
  const r = await (await 표.풀()).query(
    `SELECT 1 FROM perf_series WHERE run_id = $1 AND tx = '' UNION ALL SELECT 1 FROM perf_page_metric WHERE run_id = $1 AND sec IS NULL UNION ALL SELECT 1 FROM perf_device_metric WHERE run_id = $1 LIMIT 1`,
    [runId],
  );
  return (r.rowCount ?? 0) > 0;
}

/**
 * 그 실행의 ANALYZE_RUN 일을 세운다. 같은 실행의 일이 이미 대기·진행 중이면 새로 만들지 않고 그 번호를 준다.
 * 실행이 없으면 null
 */
export async function 분석일세우기(runId: number, who: string, 전체줄?: SecRow[]): Promise<number | null> {
  const run = await 표.실행하나(runId);
  if (run === null) return null;
  const pool = await 표.풀();
  const 진행 = await pool.query<{ id: string }>(
    `SELECT id FROM perf_ai_job WHERE run_id = $1 AND kind = 'ANALYZE_RUN' AND status IN ('QUEUED', 'RUNNING') ORDER BY id DESC LIMIT 1`,
    [runId],
  );
  if (진행.rows[0] !== undefined) return Number(진행.rows[0].id);
  const 재료 = await 분석재료(run, 전체줄);
  if (재료 === null) return null;
  return 일만들기('ANALYZE_RUN', 재료.serviceId, 재료.input, who, false, runId);
}

/** 끝난 분석 일의 결과를 그 실행에 쓴다 — 결과 화면과 PDF 가 perf_run.ai 를 읽는다 */
export async function 분석결과쓰기(runId: number, output: unknown, 손?: Pick<PoolClient, 'query'>): Promise<void> {
  const q = 손 ?? (await 표.풀());
  await q.query('UPDATE perf_run SET ai = $2 WHERE id = $1', [runId, JSON.stringify(output)]);
  // 단독 측정의 페이지별 분석은 그 페이지 줄에도 쓴다 — 화면이 줄을 고르면 그 항목만 보인다. 다시 만들면 새 결과에 없는 페이지의 옛 분석은 지운다
  const pages = (output as { pages?: { url: string; items: string[] }[] }).pages ?? [];
  await q.query(
    `UPDATE perf_page_metric p SET ai = x.items FROM (
       SELECT m.id, n.items FROM perf_page_metric m LEFT JOIN jsonb_to_recordset($2::jsonb) AS n(url text, items jsonb) ON n.url = m.url
        WHERE m.run_id = $1 AND m.sec IS NULL) x
      WHERE p.id = x.id`,
    [runId, JSON.stringify(pages)],
  );
}

/**
 * ANALYZE_RUN 일을 닫으며 결과를 그 실행에 쓴다 — 한 트랜잭션이라 쓰기가 실패하면 일도 닫히지 않는다.
 * 따로 하면 일은 DONE 인데 실행엔 분석이 없는 채로 남는다. 집힌 일이 아니어서 못 닫으면 false (쓴 것도 되돌린다)
 */
export async function 분석끝내기(jobId: number, runId: number, output: unknown): Promise<boolean> {
  const c = await (await 표.풀()).connect();
  try {
    await c.query('BEGIN');
    await 분석결과쓰기(runId, output, c);
    const 닫음 = await 끝내기(jobId, { output }, c);
    await c.query(닫음 ? 'COMMIT' : 'ROLLBACK');
    return 닫음;
  } catch (e) {
    await c.query('ROLLBACK');
    throw e;
  } finally {
    c.release();
  }
}
