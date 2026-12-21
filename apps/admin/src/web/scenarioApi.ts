// E2E 시나리오 화면이 서버를 부르는 호출 모음. 응답 모양은 admin 의 scenario/ · execution/ 통로가 내보내는 것을 그대로 옮겼다

import type { DeviceInfo, ScenarioCleanup, ScenarioExecuteResponse, ScenarioLink, ScenarioPart, ScenarioPartResult } from '@platform/kit';

import {
  call,
  json,
  type EvidenceRow,
  type ItemStatus,
  type ItemTrace,
  type 항목실패,
  type 모바일위치,
  type JsonSchema,
  type Paged,
  type Platform,
  type RunSummary,
  type RunTally,
  type StepResult,
  type 팜파일,
} from './api.js';

/** 프로시저 단계의 케이스 한 건. 목록 · 상세는 지금 그 프로시저의 케이스(tcId · name)만, 결과 · 시험 실행 결과는 박제한 판정까지 싣는다 — status 가 없으면 안 돈 것이다 (도메인/시나리오 §3.7 결정 17).
 * name 은 시험 실행 결과 타입이 kit 의 ScenarioCaseResult(이름 칸이 없다)를 그대로 받는 검사들 때문에 선택이다 — 서버는 늘 싣는다 */
export interface 프로시저케이스 {
  tcId: string;
  name?: string;
  status?: ItemStatus;
  durationMs?: number;
  /** Blocked 는 status 'NA' · message 'BLOCKED' 다 */
  error?: { message: string };
  blockedBy?: string;
}

/** 프로시저 안 케이스를 고른 case 부품에만 붙는 칸. 옛 형태 케이스 · 웹 · API 부품에는 키가 없다 */
export interface 프로시저칸 {
  procId?: string;
  procName?: string | null;
  cases?: 프로시저케이스[];
}

export interface ScenarioRow {
  id: number;
  name: string;
  platform: Platform;
  version: number;
  partCount: number;
  isActive: boolean;
  needsCheck: boolean;
  runnable: boolean;
  lastRun: {
    runId: number;
    status: string;
    verdict: ItemStatus | null;
    finishedAt: string | null;
    unconfirmed: boolean;
  } | null;
}

export interface ScenarioDetail {
  id: number;
  service: string;
  name: string;
  platform: Platform;
  version: number;
  parts: (ScenarioPart & 프로시저칸)[];
  isActive: boolean;
  versions: { version: number; savedBy: string; savedByName: string; savedAt: string }[];
  checks: { seq: number; reason: 'STEP_GONE' | 'CASE_INACTIVE' | 'PROC_DUP' | 'PROC_SKIP' }[];
}

export interface ScenarioVersionBody {
  platform: Platform;
  parts: ScenarioPart[];
}

export interface CasePartMaterial extends 프로시저칸 {
  tcId: string;
  name: string;
  platforms: Platform[];
  precondition: string[];
  paramSchema: JsonSchema;
  expectedSchema: JsonSchema;
  steps: { title: string; skippable: boolean }[];
  r16: boolean;
  unconfirmed: string | null;
}

export interface ScenarioRunPart extends 프로시저칸 {
  seq: number;
  kind: ScenarioPart['kind'];
  tcId: string | null;
  tcName: string | null;
  part: ScenarioPart;
  status: ItemStatus;
  durationMs: number | null;
  skippedSteps: string[];
  mocks: string[];
  paramSchema: JsonSchema | null;
  expectedSchema: JsonSchema | null;
  precondition: string[];
  unconfirmed: string | null;
  bound: Record<string, unknown>;
  cleanup: Omit<ScenarioCleanup, 'fromSeq'>[];
  steps: StepResult[];
  error: { message: string; stack?: string } | null;
  /** 실패한 case 부품만 찬다 — 서버가 넣을 때 가린 네트워크 · 조작 · 콘솔 (도메인/시나리오 §7 「실패 기록」) */
  trace: ItemTrace | null;
  /** 실패 · 미실행 부품의 유형과 한 줄. 통과 · 멈춤 · 안 돈 부품(앞 부품 실패 · 사람이 멈춰 시작도 못 함)은 null (도메인/시나리오 §7) */
  failure?: 항목실패 | null;
  /** case · API 단계가 돈 애플리케이션 접두사와 주소. 그 밖은 null (도메인/시나리오 §7 결정 13) */
  service?: string | null;
  baseUrl?: string | null;
}

export interface ScenarioRunResult {
  scenarioId: number;
  version: number;
  status: string;
  platform: Platform;
  title: string;
  env: string;
  baseUrl: string;
  triggeredBy: string;
  triggeredByName: string | null;
  startedAt: string;
  finishedAt: string | null;
  /** 준비 실패(status PREP_FAILED) 이유 한 줄. 그 밖에는 null — 옛 응답에는 없다 (도메인/실행 §3.2 「실행 전 준비」) */
  prepNote?: string | null;
  parts: ScenarioRunPart[];
  /** 폰 모델 · Android 판 — 앱 · 게임 단계가 있고 폰 연결이 열렸을 때만 찬다. 폰 연결이 하나라 시나리오에 한 벌이다 (도메인/시나리오 §3.7 결정 16) */
  device?: DeviceInfo | null;
  /** 팜 증적(화면 영상 · logcat · 게임 실패 파일) — 통과하지 못한 정식 실행만. 옛 응답에는 없다 */
  farm?: 팜파일[];
  /** 만든 증적 문서 — 케이스 결과 응답과 같은 모양이라 증적 칸(EvidenceSection.tsx)을 그대로 쓴다 (도메인/시나리오 §7) */
  evidence: EvidenceRow[];
  /** 도는 동안 장면이 있나 — 웹 단계가 있는 실행만. 끝났거나 서버가 다시 떴으면 false. 옛 응답에는 없다 (도메인/실행 §3.2 「시험 실행 지금 단계 · 중단 · 정식 실행 화면」) */
  live?: boolean;
  /** 앱 · 게임 단계 · 실제 폰 모바일 시나리오가 폰을 잡은 동안만 — 그 폰의 Device VISION 화면 주소와 모델 이름(팜이 안 주면 없다) */
  vision?: { url: string; name?: string };
}

/** 시험 실행 결과 — 실패한 case 부품에만 trace 가 붙는다 */
export type TrialResult = Omit<ScenarioExecuteResponse, 'parts'> & { parts: (Omit<ScenarioPartResult, 'cases'> & 프로시저칸 & { trace?: ItemTrace })[] };

/** 폰을 잡은 동안 도는 중 응답에 그 폰 화면 주소가 실린다 (도메인/실행 §7 「테스트 모드 통로」) */
export type TrialState =
  | { status: 'RUNNING'; vision?: { url: string; name?: string }; step?: { seq: number; elapsedMs: number } }
  | { status: 'FINISHED'; result: TrialResult };

export type ScenarioRunRow = Omit<RunSummary, 'counts'> & {
  scenarioId: number;
  version: number;
  partCount: number;
  stoppedAt: number | null;
  unconfirmed: boolean;
  verdict: ItemStatus | null;
};

export type ScenarioRunList = Paged<ScenarioRunRow> & { summary: RunTally };

interface TrialBody {
  service: string;
  env: string;
  platform: Platform;
  parts: ScenarioPart[];
}

/** 이어지는 화면은 크롤러 같은 틀(숫자 마디는 `:n`)이다 */
export interface NextCase {
  tcId: string;
  screen: string;
  /** 프로시저 안 케이스만 — 그 케이스가 든 프로시저 */
  procId?: string;
}

/** 값 연결 제안 한 줄. toSeq 는 값 연결을 달 단계(1부터)다 (도메인/시나리오 §7 「마법사 통로」) */
export interface LinkSuggestion {
  toSeq: number;
  link: ScenarioLink;
  needs: ('jsonPath' | 'param')[];
  why: string;
}

export interface FlowCandidate {
  name: string;
  why: string;
  reqIds: string[];
  steps: { tcId: string; name: string }[];
  links: LinkSuggestion[];
}

/** AI 흐름 후보 일. candidates 는 DONE 일 때만 찬다 */
export interface FlowJob {
  status: 'QUEUED' | 'RUNNING' | 'DONE' | 'FAILED';
  candidates: FlowCandidate[] | null;
  error: string | null;
  material: { reqs: number; cases: number; links: number; truncated: boolean };
}

export const scenarioApi = {
  /** `uses` 를 주면 그 케이스를 쓰는 시나리오만. 빈 `uses` 는 서버가 「전부」로 읽어 묻지 않고 빈 목록이다 */
  list: (service: string, uses?: string[]) => {
    if (uses !== undefined && uses.length === 0) return Promise.resolve({ items: [] as ScenarioRow[] });
    const params = new URLSearchParams({ service });
    if (uses !== undefined) params.set('uses', uses.join(','));
    return call<{ items: ScenarioRow[] }>(`/scenarios?${params.toString()}`);
  },

  detail: (id: number) => call<ScenarioDetail>(`/scenarios/${id}`),

  version: (id: number, v: number) => call<ScenarioVersionBody>(`/scenarios/${id}/versions/${v}`),

  create: (body: { service: string; name: string; platform: Platform; parts: ScenarioPart[] }) =>
    call<{ id: number; version: number }>('/scenarios', json(body)),

  update: (id: number, body: { name: string; platform: Platform; parts: ScenarioPart[]; baseVersion: number }) =>
    call<{ version: number }>(`/scenarios/${id}`, { ...json(body), method: 'PUT' }),

  restore: (id: number, version: number) =>
    call<{ version: number }>(`/scenarios/${id}/restore`, json({ version })),

  /** 목록에서 치운다. 지우지 않는다 — 지난 실행이 가리킨다. 되살리는 통로는 없다 */
  archive: (id: number) => call<void>(`/scenarios/${id}/archive`, { method: 'POST' }),

  caseParts: (tcId: string) => call<CasePartMaterial>(`/scenarios/case-parts/${encodeURIComponent(tcId)}`),

  /** 다음 단계 추천 — after 케이스가 머무는 화면에서 이어지는 화면에 닿는 케이스. after 를 빼면 첫 단계 후보다. 정상 쪽 거르기는 부르는 쪽이 한다 */
  nextCases: (service: string, after?: string) =>
    call<{ items: NextCase[] }>(`/scenarios/next-cases?${new URLSearchParams(after === undefined ? { service } : { service, after }).toString()}`),

  /** 값 연결 제안 — 저장 안 한 초안을 본다. 지도를 못 읽는 사람이면 빈 목록이다 */
  linkSuggestions: (body: { service: string; parts: ScenarioPart[] }) =>
    call<{ items: LinkSuggestion[] }>('/scenarios/link-suggestions', json(body)),

  /** AI 흐름 후보를 맡긴다. 같은 조건의 안 끝난 일이 있으면 그 번호가 온다 */
  suggestFlows: (body: { service: string; platform: Platform; wish?: string }) =>
    call<{ jobId: number }>('/scenarios/flow-suggestions', json(body)),

  flowJob: (jobId: number) => call<FlowJob>(`/scenarios/flow-suggestions/${jobId}`),

  /** mobileOn 은 모바일 시나리오만 읽는다 — 그 밖은 서버가 버린다 (도메인/실행 §3.2 「모바일 웹 실행 위치」) */
  run: (id: number, env: string, mobileOn: 모바일위치 = 'server') => call<{ runId: number }>(`/scenarios/${id}/runs`, json({ env, mobileOn })),

  result: (runId: number) => call<ScenarioRunResult>(`/runs/${runId}/scenario`),

  startTrial: (body: TrialBody) => call<{ trialId: string }>('/scenario-trials', json(body)),

  trial: (trialId: string) => call<TrialState>(`/scenario-trials/${encodeURIComponent(trialId)}`),

  /** 사람이 멈춘다. 끝나는 것과 겹치면 오류가 아니라 false 다 (도메인/실행 §3.2 「E2E 도 지금 단계를 알리고 끊는다」) */
  abortTrial: (trialId: string) => call<{ aborted: boolean }>(`/scenario-trials/${encodeURIComponent(trialId)}/abort`, { method: 'POST' }),

  /** 정식 실행의 지금 단계 — 진행 응답 맨 위의 step 만 읽는다. E2E 실행이 아니거나 러너가 아직 안 알렸으면 없다 */
  step: async (runId: number): Promise<{ seq: number; elapsedMs: number } | null> =>
    (await call<{ step?: { seq: number; elapsedMs: number } }>(`/runs/${runId}/progress`)).step ?? null,

  // 사진은 <img src> 가 직접 부른다. 글자만 돌려준다
  runShot: (runId: number, seq: number) => `/api/runs/${runId}/scenario/screenshots/${seq}`,
  runLive: (runId: number) => `/api/runs/${runId}/scenario/live`,
  runFarm: (runId: number, name: string) => `/api/runs/${runId}/scenario/farm/${encodeURIComponent(name)}`,

  trialShot: (trialId: string, seq: number) => `/api/scenario-trials/${encodeURIComponent(trialId)}/screenshots/${seq}`,

  // 장면은 오른쪽 실시간 칸이 0.25초마다 직접 받는다
  trialLive: (trialId: string) => `/api/scenario-trials/${encodeURIComponent(trialId)}/live`,

  runs: (service: string, page: number, 조건: { q?: string; state?: 'running' | 'failed' } = {}) => {
    const params = new URLSearchParams({ service, page: String(page), kind: 'scenario' });
    if (조건.q !== undefined && 조건.q !== '') params.set('q', 조건.q);
    if (조건.state !== undefined) params.set('state', 조건.state);
    return call<ScenarioRunList>(`/runs?${params.toString()}`);
  },
};
