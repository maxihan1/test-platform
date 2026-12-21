// 실행 조회 응답의 모양 (SPEC 도메인/실행 §7). queries.ts 가 300줄을 넘어 떼어 냈다

import type { ItemStatus, Platform, StepResult } from '@platform/kit';

import type { 항목실패 } from '../reporting/itemFailure.js';
import type { RunKind } from './runKind.js';
import type { 시작방식 } from './runOrigin.js';

export interface RunCounts {
  total: number;
  pass: number;
  fail: number;
  na: number;
  // 그중 Blocked — 앞 케이스에 막혀 못 돈 미실행. na 에도 이미 들어 있다 (SPEC 실행 §3.2 「판정이 아닌 결과」)
  blocked: number;
  running: number;
  // 그중 미확정 항목 수(진행 중 포함). pass·fail·na·running 에도 이미 들어 있다 — 따로 묶지 않는다 (SPEC 실행 §3.2 · §7)
  unconfirmed: number;
}

export interface RunSummary {
  runId: number;
  title: string;
  triggeredBy: string;
  // 그때의 이름을 박제한 값. 계정 이름을 바꾸거나 지워도 과거 기록이 흔들리지 않는다 (SPEC §6 · §8.7)
  triggeredByName: string | null;
  env: string;
  // 그날 실제로 친 주소. env→주소 대응표가 바뀌어도 남는다 (SPEC §6 · §8.3 RUN 머리)
  baseUrl: string;
  // 실행 시점 서비스 이름. 설정에서 이름을 고쳐도 과거 기록은 그대로다 (SPEC §6 · §8.4)
  serviceName: string;
  status: string;
  // 실행 하나에 한 종류다 — UI · FN · SCENARIO (SPEC 공통/4-데이터모델 「실행 종류」)
  kind: RunKind;
  origin: 시작방식;
  /** RERUN 이 다시 돌린 원래 실행. RERUN 인데 원래 실행이 지워졌으면 null (공통/4-데이터모델 「실행 시작 방식」) */
  rerunOf: number | null;
  /** 실행을 만들 때 고정한 빌드 번호. 그 줄에 빌드가 없었으면 null (도메인/실행 §3.11) */
  buildNo: string | null;
  /** 준비 실패(status PREP_FAILED) 이유 한 줄 — 가린 뒤 300자. 준비에 성공했거나 준비 주소가 없으면 null (도메인/실행 §3.2 「실행 전 준비」) */
  prepNote: string | null;
  /** 그 실행에 든 디바이스, desktop → mobile → android → windows* 차례 */
  platforms: Platform[];
  startedAt: string;
  finishedAt: string | null;
  counts: RunCounts;
}

/**
 * 실행 목록 줄 — 직전 실행 대비 케이스 수(비교할 앞이 없거나 이번 실행이 도는 중이면 null)와
 * 디바이스마다 실패한 케이스 수 (SPEC 실행 §7 `GET /api/runs`)
 */
export type RunListRow = RunSummary & {
  change: { newFail: number; stillFail: number; fixed: number } | null;
  failCases: Partial<Record<Platform, number>>;
  /** 앱 · 게임 항목을 돌린 폰 모델(device.model), 글자 차례. 폰 연결이 안 열렸거나 웹뿐이면 빈 배열 (실행 §8.7 「줄」 실행 위치) */
  devices: string[];
  /** 실제 폰 Chrome 에서 돈 모바일 항목의 폰 모델, 글자 차례. 서버 흉내뿐이면 빈 배열 (실행 §3.2 「모바일 웹 실행 위치」) */
  mobileDevices: string[];
  /** 처음 실패 뒤 Issue Bunker 「테스트 수정」으로 고쳐 통과한 케이스 수. BTS 를 안 이었으면 0 (도메인/BTS §7 · §8.15 B) */
  autoFixed: number;
};

export interface RunItemSummary {
  historyId: number;
  tcId: string;
  tcName: string;
  platform: Platform;
  // 목록의 「어떤 값으로 돌린 결과인가」 한 줄이 쓴다 (SPEC §8.3).
  // 라벨은 항목에 박제된 스키마에서 읽는다 — 카탈로그를 읽으면 과거 증적의 라벨이 바뀐다 (§3.3)
  params: Record<string, unknown>;
  paramSchema: Record<string, unknown>;
  // 같은 케이스×디바이스를 몇 번째로 돌렸는지. 목록의 회차 요약이 이 값으로 센다 (SPEC §8.3)
  attempt: number;
  status: ItemStatus;
  durationMs: number | null;
  error: { message: string; stack?: string } | null;
  startedAt: string;
  finishedAt: string | null;
  // 실행을 만들 때 박제한 미확정 사유. 지금의 케이스를 읽으면 확정된 뒤 옛 실행이 바뀌어 보인다 (SPEC 실행 §8.3)
  unconfirmed: string | null;
  // 그 줄이 든 실행 단위와 그 안의 차례(1부터). 실행 단위 칸 전의 줄은 null (공통/4 「테스트 프로시저 표」)
  execId: number | null;
  execSeq: number | null;
  // 프로시저 안 케이스만 — 실행을 만들 때 박제한 프로시저 번호 · 이름. 옛 형태 케이스는 null
  procId: string | null;
  procName: string | null;
  // Blocked 줄만 — 막은 케이스 번호
  blockedBy: string | null;
}

export interface RunItemDetail extends RunItemSummary {
  runId: number;
  runTitle: string;
  precondition: string[];
  expected: Record<string, unknown>;
  // 기대결과 칸의 라벨. 카탈로그는 스캔 때마다 덮어쓰는 캐시라 못 믿는다 (SPEC §3.3 · §6).
  // params·paramSchema 는 RunItemSummary 에 있다 — 목록도 같은 값을 쓴다 (§8.3)
  expectedSchema: Record<string, unknown>;
  /** 실행을 만들 때 박제한 케이스 코드의 확인 문장 — 못 읽었거나 이 칸 전의 줄이면 null (도메인/실행 §7 항목 상세) */
  verifyStatements: string[] | null;
  steps: StepResult[];
  /** 실패 · 미실행 항목이 왜 통과하지 못했나 — 통과 · 안 끝남 · 멈춰 닫힌 미실행은 null (도메인/실행 §7 항목 상세) */
  failure: 항목실패 | null;
  /** 프로시저 줄만 — 케이스 판정 밖의 사유(run_exec.error). 케이스는 다 판정이 났는데 테스트 파일이 오류로 끝났거나 프로세스가 통째로 끊겼다. 없거나 옛 형태 케이스면 null (도메인/실행 §7 항목 상세) */
  execError: { message: string; stack?: string } | null;
}
