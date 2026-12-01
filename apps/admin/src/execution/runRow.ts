// 실행 묶음 한 줄 — 칸 목록과 응답 모양으로 옮기기. queries.ts 가 300줄을 넘어 떼어 냈다 (SPEC 도메인/실행 §7)

import { PC_PLATFORMS, type ItemStatus, type Platform } from '@platform/kit';

import { Blocked줄 } from './notVerdict.js';
import type { RunKind } from './runKind.js';
import type { 시작방식 } from './runOrigin.js';
import type { 시나리오실행줄 } from './runSummary.js';
import type { RunSummary } from './runTypes.js';

const iso = (v: Date | null): string | null => (v === null ? null : v.toISOString());
// 윈도우 PC 값 다섯은 폰 뒤다 (도메인/게임 §3.10 「윈도우 PC」)
const 디바이스차례: Platform[] = ['desktop', 'mobile', 'android', ...PC_PLATFORMS];

// 실행 묶음 한 줄에 판정 개수까지 붙인다. 없으면 목록 화면이 실행마다 항목을 또 불러야 한다.
// 통과·실패·미실행은 미확정 여부와 상관없이 모든 항목을 센다. 미확정은 「그중 N건」 하나로만 따로 센다 (SPEC 실행 §3.2)
export const RUN_COLUMNS = `
  r.run_id, r.title, r.triggered_by, r.triggered_by_name, r.env, r.base_url, r.service_name,
  r.status, r.started_at, r.finished_at, r.kind, r.origin, r.rerun_of, r.build_no, r.prep_note,
  -- 디바이스 차례는 화면 차례(desktop → mobile → android → windows*)다. 시나리오 실행은 항목이 없어 빈 배열이다
  COALESCE(array_agg(DISTINCT i.platform::text) FILTER (WHERE i.history_id IS NOT NULL), '{}') AS platforms,
  count(i.history_id)::int AS total,
  count(i.history_id) FILTER (WHERE i.finished_at IS NOT NULL AND i.status = 'PASS')::int AS pass,
  count(i.history_id) FILTER (WHERE i.finished_at IS NOT NULL AND i.status = 'FAIL')::int AS fail,
  count(i.history_id) FILTER (WHERE i.finished_at IS NOT NULL AND i.status = 'NA')::int AS na,
  -- 미실행 가운데 앞 케이스에 막힌 것 — na 에 이미 들어 있다 (SPEC 실행 §3.2 「판정이 아닌 결과」)
  count(i.history_id) FILTER (WHERE i.finished_at IS NOT NULL AND ${Blocked줄('i')})::int AS blocked,
  count(i.history_id) FILTER (WHERE i.finished_at IS NULL)::int AS running,
  count(i.history_id) FILTER (WHERE i.unconfirmed IS NOT NULL)::int AS u_total`;

// 디바이스마다 실패한 케이스 수 — 회차를 접어 tc_id 로 센다. 결과 칸의 「실패 케이스 N건」과 같은 단위라 목록 줄만 싣는다 (SPEC 실행 §8.7 「줄」)
export const FAIL_CASE_COLUMNS = 디바이스차례
  .map((p) => `count(DISTINCT i.tc_id) FILTER (WHERE i.finished_at IS NOT NULL AND i.status = 'FAIL' AND i.platform = '${p}')::int AS "fail_${p}"`)
  .join(',\n  ');

export type RawFailCases = Record<`fail_${Platform}`, number>;

// 실행 위치 「디바이스 팜 · 모델」 — 앱 · 게임 항목(devices)과 실제 폰에서 돈 모바일 항목(mobile_devices)이 남긴 device 에서 따로 읽는다.
// 한 실행에 둘이 섞이면 화면이 가를 수 없어서다. 흉내로 돈 모바일 · PC 항목 · 연결이 안 열린 항목은 NULL 이라 빠진다 (실행 §8.7 「줄」)
// android 는 멀티 디바이스 케이스의 둘째 디바이스(device2)도 모은다 — 같은 실행에 든 폰이다 (도메인/실행 §3.2 "멀티 디바이스 실행")
const 폰모델들 = (platform: 'android' | 'mobile', 칸: string): string => {
  const 모으기 = (열: string): string => `array_agg(i.${열}->>'model') FILTER (WHERE i.platform = '${platform}')`;
  const 모델들 = platform === 'android' ? `${모으기('device')} || ${모으기('device2')}` : 모으기('device');
  return `ARRAY(SELECT DISTINCT m FROM unnest(${모델들}) m WHERE m <> '' ORDER BY m) AS ${칸}`;
};
export const DEVICE_COLUMN = `${폰모델들('android', 'devices')}, ${폰모델들('mobile', 'mobile_devices')}`;

/** 그 실행에 든 디바이스만 키로 싣는다. 실패가 없으면 0 이다 (SPEC 실행 §7 `GET /api/runs`) */
export function toFailCases(row: Pick<RawRun, 'platforms'> & RawFailCases): Partial<Record<Platform, number>> {
  return Object.fromEntries(디바이스차례.filter((p) => row.platforms.includes(p)).map((p) => [p, row[`fail_${p}`]]));
}

export interface RawRun {
  run_id: string;
  title: string;
  triggered_by: string;
  triggered_by_name: string | null;
  env: string;
  base_url: string;
  service_name: string;
  status: string;
  kind: RunKind;
  origin: 시작방식;
  rerun_of: string | null;
  build_no: string | null;
  prep_note: string | null;
  platforms: string[];
  started_at: Date;
  finished_at: Date | null;
  total: number;
  pass: number;
  fail: number;
  na: number;
  blocked: number;
  running: number;
  u_total: number;
  grand_total?: number;
}

export function toRun(row: RawRun): RunSummary {
  return {
    runId: Number(row.run_id),
    title: row.title,
    triggeredBy: row.triggered_by,
    triggeredByName: row.triggered_by_name,
    env: row.env,
    baseUrl: row.base_url,
    serviceName: row.service_name,
    status: row.status,
    kind: row.kind,
    origin: row.origin,
    rerunOf: row.rerun_of === null ? null : Number(row.rerun_of),
    buildNo: row.build_no,
    prepNote: row.prep_note,
    platforms: 디바이스차례.filter((p) => row.platforms.includes(p)),
    startedAt: row.started_at.toISOString(),
    finishedAt: iso(row.finished_at),
    counts: {
      total: row.total,
      pass: row.pass,
      fail: row.fail,
      na: row.na,
      blocked: row.blocked,
      running: row.running,
      unconfirmed: row.u_total,
    },
  };
}

export function to시나리오줄(
  row: RawRun & { scenario_id: string; scenario_version: number; part_count: number; stopped_at: number | null; unconfirmed: boolean; verdict: ItemStatus | null },
): 시나리오실행줄 {
  const { counts: _counts, ...머리 } = toRun(row);
  return {
    ...머리,
    scenarioId: Number(row.scenario_id),
    version: row.scenario_version,
    partCount: row.part_count,
    stoppedAt: row.stopped_at,
    unconfirmed: row.unconfirmed,
    verdict: row.verdict,
  };
}
