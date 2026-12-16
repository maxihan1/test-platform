// 호환성 화면이 서버를 부르는 호출 모음. 응답 모양은 admin compat/routes.ts 통로를 그대로 옮겼다 (도메인/호환성 §7)

import { call, json, type Paged, type RunSummary } from './api.js';

/** 세트에 저장한 디바이스 사본. name 은 기종명이고 없으면 모델이다 */
export interface CompatSetDevice {
  serial: string;
  model: string;
  name: string;
}

export interface CompatCoverage {
  covered: number;
  /** covered 가운데 확인됨(최근 실행에서 찍힌 화면) 수. 추정은 covered − captured. 칸이 없는 옛 서버면 나누지 않는다 (§3.13 "지나는 화면") */
  captured?: number;
  total: number;
  /** 전체 화면 목록이 없어 케이스가 아는 화면으로 셌는지 */
  fallback: boolean;
}

export interface CompatSetRow {
  id: number;
  name: string;
  onePerModel: boolean;
  devices: CompatSetDevice[];
  addedCases: string[];
  coverage: CompatCoverage;
  lastRun: { runId: number; startedAt: string; state: string; confirmed: number; pending: number; unchecked: number } | null;
}

/** 자동 선택 한 줄 — 프로시저를 골랐으면 procId · procName · tcIds 가 있고 tcId · name 은 첫 케이스 것이다 (§3.13 「테스트 프로시저」) */
export interface CompatAuto {
  tcId: string;
  name: string;
  adds: number;
  procId?: string;
  procName?: string;
  tcIds?: string[];
}

/** 자동 선택이 실제로 돌리는 케이스 — 프로시저를 골랐으면 그 케이스 전부다. 그 안의 직접 추가는 자동 선택 쪽으로 센다 */
export const 자동케이스 = (auto: readonly CompatAuto[]): string[] => auto.flatMap((a) => a.tcIds ?? [a.tcId]);

export interface CompatScreen {
  key: string;
  name: string;
}

export interface CompatSetDetail extends CompatSetRow {
  auto: CompatAuto[];
  uncovered: CompatScreen[];
  estimate: { runs: number; testMinutes: number; checkMinutes: number };
}

export interface CompatPreview {
  auto: CompatAuto[];
  coverage: CompatCoverage;
  uncovered: CompatScreen[];
}

export type 디바이스상태 = 'IDLE' | 'OCCUPIED' | 'MAINTENANCE' | 'OFFLINE';

/** 팜 폰 한 대. ? 칸은 비전이 못 읽었으면 없다 (비전 안내서 11절) */
export interface CompatDevice {
  serial: string;
  model: string;
  manufacturer: string;
  os: string;
  resolution: string;
  state: 디바이스상태;
  marketName?: string;
  density?: number;
  inches?: number;
  formFactor?: 'phone' | 'foldable' | 'tablet' | 'pc';
  platform?: 'android' | 'windows';
  displays?: { size: string; inches: number }[];
  fold?: 'unfolded' | 'folded';
  /** 지금부터 24시간 안에 걸친 가장 이른 Device VISION 예약 구간(ISO 시각). 30분 안으로 붙은 예약은 이어서 한 구간이다 (호환성 §7 · DRS-F2-06).
   * mine 은 구간이 모두 내가 Device VISION 에서 한 예약이다 (LEFT-F1-55) */
  reservation?: { from: string; to: string; mine?: true };
}

export interface CompatSetBody {
  serviceId: number;
  name: string;
  onePerModel: boolean;
  devices: { serial: string }[];
  addedCases: string[];
}

/** 실행의 점검 상태 하나 — 폴더블은 상태마다 한 줄이다 (§7 「결과」) */
export interface CompatRunDevice {
  seq: number;
  /** 실제로 돈 폰 — 모델별 1대로 바꿔 잡았으면 고른 것과 다르다 */
  serial: string;
  model: string;
  name: string;
  os: string | null;
  fold: 'OPEN' | 'FOLDED' | null;
  state: 'WAIT' | 'RUNNING' | 'CHECKING' | 'DONE' | 'SKIPPED' | 'STOPPED';
  cases: { done: number; total: number };
  checks: { done: number; total: number };
  skipReason: string | null;
  now: { tcId: string; name: string; startedAt: string | null } | null;
  vision: string | null;
  /** 연결 하나의 화면 수 상한에 걸린 케이스 — 여기부터 그 연결(프로시저)의 끝까지 AI 점검을 하지 못했다. 안 걸렸으면 빈 목록 */
  capped: { tcId: string; max: number }[];
  /** 케이스가 완료되고 AI 점검만 남은 연결 — screens 는 점검할 화면 수(아직 모르면 null), since 는 그 연결의 마지막 케이스가 완료된 시각.
   * 옛 서버는 이 필드를 싣지 않는다 (§3.13 "점검 진행 표시" · CUX) */
  checking?: { tcId: string; screens: number | null; since: string }[];
}

export type 칸값 = 'OK' | 'PENDING' | 'CONFIRMED' | 'NOT_DEFECT' | 'UNCHECKED';

/** 비전 의심 하나. box 는 원본 픽셀 [x, y, 가로, 세로] 근사값이다 (비전 안내서) */
export interface CompatIssue {
  kind: string;
  box: number[];
  note: string;
}

export interface CompatCard {
  key: string;
  seq: number;
  screenId: number;
  tcId: string;
  step: number | null;
  before: string;
  issues: CompatIssue[];
  verdict: 'CONFIRMED' | 'NOT_DEFECT' | null;
  judgedBy: string | null;
  judgedAt: string | null;
  /** 짝 그림이 있으면 그 그림 시각 − 첫 그림 시각(ms). 음수면 앞에 찍은 그림이다. 옛 서버는 싣지 않는다 (§3.13 "두 장 판정" · CUX) */
  second?: { ms: number } | null;
}

export interface CompatRow {
  key: string;
  name: string;
  cells: { seq: number; value: 칸값; reason?: string }[];
}

export interface CompatRunResult {
  /** platform — 세트 애플리케이션의 플랫폼. 디바이스 OS 를 `Android 14` · `Windows 10.0.26100` 으로 적는다 (§7 "결과" · CWX-F6-01) */
  run: { runId: number; setId: number; platform: 'android' | 'windows'; title: string; env: string; buildNo: string | null; startedAt: string; finishedAt: string | null; state: string; startedBy: string };
  devices: CompatRunDevice[];
  counts: { screens: number; devices: number; states: number; confirmed: number; pending: number; notDefect: number; unchecked: number };
  rows: CompatRow[];
  hiddenOk: number;
  cards: CompatCard[];
  uncovered: CompatScreen[];
}

/** 실행 기록 › 호환성 한 줄. 통과 · 실패 수(counts)는 없다 — 결과에 안 넣는다 (결정 1) */
export type CompatRunRow = Omit<RunSummary, 'counts'> & {
  compat: { setName: string; devices: number; screens: number; confirmed: number; pending: number; affected: { states: number; total: number }; unchecked: number; stopReason: string | null };
};

export const compatApi = {
  sets: (serviceId: number) => call<{ sets: CompatSetRow[] }>(`/compat-sets?serviceId=${String(serviceId)}`),
  set: (id: number) => call<CompatSetDetail>(`/compat-sets/${String(id)}`),
  /** 케이스를 더하거나 뺄 때 저장 전에 다시 센다. 저장하지 않는다 */
  preview: (serviceId: number, addedCases: string[]) => call<CompatPreview>('/compat-sets/preview', json({ serviceId, addedCases })),
  create: (body: CompatSetBody) => call<{ id: number }>('/compat-sets', json(body)),
  update: (id: number, body: CompatSetBody) => call<{ id: number }>(`/compat-sets/${String(id)}`, { ...json(body), method: 'PUT' }),
  /** 쿼리를 안 주면 서버가 android 로 본다 — 실행 창 · 신규 작성 · 정기 실행 마법사는 그대로 Android 만 받는다 (§7 · CWX) */
  devices: (platform?: 'android' | 'windows') => call<{ devices: CompatDevice[] }>(platform === 'windows' ? '/compat-devices?platform=windows' : '/compat-devices'),
  start: (setId: number, env: string) => call<{ runId: number }>(`/compat-sets/${String(setId)}/runs`, json({ env })),
  run: (runId: number) => call<CompatRunResult>(`/compat-runs/${String(runId)}`),
  /** null 은 미판정으로 되돌린다 */
  verdict: (runId: number, key: string, seq: number, verdict: 'CONFIRMED' | 'NOT_DEFECT' | null) =>
    call<unknown>(`/compat-runs/${String(runId)}/verdicts`, { ...json({ key, seq, verdict }), method: 'PUT' }),
  runs: (service: string, page: number, q: string) => {
    const params = new URLSearchParams({ service, page: String(page), kind: 'compat' });
    if (q !== '') params.set('q', q);
    return call<Paged<CompatRunRow>>(`/runs?${params.toString()}`);
  },
};

/** 의심 화면 그림. 쿠키로 가니 img 에 그대로 건다. 둘째는 짝 그림이다 (§7 "?second=1") */
export const 그림주소 = (runId: number, screenId: number, 둘째 = false) => `/api/compat-runs/${String(runId)}/screens/${String(screenId)}/image${둘째 ? '?second=1' : ''}`;
