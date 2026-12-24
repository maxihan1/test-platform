// Admin API 호출 한 곳 (SPEC §7). 응답 모양은 WS-A·WS-B가 실제로 내보내는 것을 그대로 옮겼다
// 목 데이터는 두지 않는다 — 개발 서버도 /api를 진짜 admin으로 프록시한다 (vite.config.ts)

import type { CaseResult, DeviceInfo, DoneCase, ElementCheck, FpsSample, ItemStatus, JsonSchema, Platform, RunningStep, StepResult } from '@platform/kit';
import type { Technique } from '@platform/kit/types';

import type { 고칠것 } from '../authoring/edit.js';
import type { 펀QA리포트 } from '../authoring/funQa.js';
import type { 목록요약 } from '../authoring/listSummary.js';
import type { 나눈결과 } from '../authoring/rewrite.js';
import type { 네트워크줄, 조작줄, 콘솔줄 } from '../execution/traceParse.js';
import type { 대시보드응답 } from '../reporting/dashboardResults.js';
import type { 서비스판정, 화면차이 } from '../../../../scripts/authoring-crawl-viewport.js';

import type { 권한칸, 등급 } from './role.js';

export type { ItemStatus, JsonSchema, Platform, RunningStep, StepResult };

export interface Paged<T> {
  items: T[];
  /**
   * 총건수.
   *
   * SPEC §8.1 은 이것을 **안내로만** 쓰고 다음 페이지가 있는지는 응답이 주는 값으로
   * 판단하라고 한다. **아직 그렇게 안 되어 있다** — `CaseList` 와 `RunList` 가
   * 이 값으로 페이지 수를 계산한다. 킥오프 2·14 로 ② 덩이에서 고친다.
   * 그때 쓸 값이 아래 `totalIsExact` 다
   */
  total: number;
  /** 총건수가 정확한 값인가. 근사치가 되는 날 빈 페이지가 생기지 않게 한다 (SPEC §7) */
  totalIsExact?: boolean;
  page: number;
  pageSize: number;
}

export interface CaseRow {
  tcId: string;
  name: string;
  /** 스캐너가 케이스 코드에서 읽은 확인 문장 — 「기대 결과」다. 못 읽었거나 이 칸 전의 줄이면 null (도메인/카탈로그 §7) */
  verifyStatements?: string[] | null;
  platforms: Platform[];
  /** 실행 창이 PC 게임 값을 「Windows」 하나로 접기 전의 선언. 화면만 쓴다 — 시험 실행이 값마다 차례로 보낸다 (RunWindow 디바이스칸) */
  윈도우선언?: Platform[];
  precondition: string[];
  filePath: string;
  paramSchema: JsonSchema;
  expectedSchema: JsonSchema;
  isActive: boolean;
  scannedAt: string;
  /**
   * 미확정 사유 (도메인/카탈로그 §3.1). 없으면 확정 케이스다.
   * 표준 기획서에서 계산한 `확인 필요 — MKT-REQ-003 · MKT-REQ-007` 형태다
   */
  unconfirmed?: string | null;
  /** 다음 실행에 먼저 채울 저장값. 없으면 null 이고 칸은 코드 기본값으로 돈다 */
  savedInput?: SavedInput | null;
  /** 설계 기법 — kit `TECHNIQUES` 의 단어. 서버는 늘 배열을 준다 (도메인/카탈로그 §7) */
  techniques?: Technique[];
  /** 맥락 — 목록 응답에만 온다(단건에는 없다). 기능 묶음은 덮는 요구 가운데 PRD 차례가 가장 앞인 것의 묶음 (도메인/카탈로그 §8.1 「맥락」) */
  feature?: string | null;
  reqs?: CaseReq[];
  screens?: CaseScreen[];
  /** 케이스를 실행해서 부른 호스트에 붙은 API 서버 이름 — 목록 응답에만 온다. 없으면 [] (도메인/카탈로그 §8.1 「API 서버」) */
  apiServers?: string[];
  /** API 애플리케이션 케이스가 실행에서 부른 엔드포인트 `POST /api/orders` — 목록 응답에만 온다. 맨 앞이 묶음 머리다 (도메인/카탈로그 §8.1 「맥락」) */
  endpoints?: string[];
  /** 스모크 — 실제로 쓰는 값(사람이 고친 값, 없으면 코드 값)과 사람이 고친 값. 이 칸 전 가짜 응답을 안 고치려고 선택으로 둔다 (도메인/카탈로그 §7 · 실행 §3.11) */
  smoke?: boolean;
  smokeSet?: boolean | null;
  /** 가장 늦은 테스트 수정 줄 — state 가 PASSED 일 때만 「자동 수정」 표시. BTS 를 안 이었으면 null · 이 칸 전 가짜 응답은 없다 (도메인/BTS §7) */
  autoFix?: 자동수정줄 | null;
  /** 테스트 프로시저 — 그 케이스가 든 프로시저 번호 · 안 차례(1부터) · 이름 · 그 프로시저의 활성 케이스 수. 옛 형태 케이스는 넷 다 null 이고 비활성 케이스는 procCount 만 null 이다. 이 칸 전 가짜 응답을 안 고치려고 선택으로 둔다 (도메인/카탈로그 §7) */
  procId?: string | null;
  procSeq?: number | null;
  procName?: string | null;
  procCount?: number | null;
  /** 멀티 디바이스 케이스만 2 다. 없으면 한 대다 — E2E 조립 목록이 이것으로 뺀다 (도메인/시나리오 §3.7 · 카탈로그 §7) */
  devices?: 2;
}

// FLAKY 는 게임 실패 자동 수정의 「다시 돌리니 통과」 — 고칠 곳이 없어 고치지 않고 끝났다 (도메인/게임 §3.10 「실패 자동 수정」 3)
export type 바퀴상태 = 'QUEUED' | 'FIXING' | 'WAIT_MERGE' | 'RERUNNING' | 'PASSED' | 'FAILED' | 'GAVE_UP' | 'FLAKY';

export interface 자동수정줄 {
  /** null 이면 게임 실패 자동 수정 — 이슈 없이 서버가 조작 실패로 세웠다 (도메인/게임 §3.10 「실패 자동 수정」 7) */
  issueKey: string | null;
  state: 바퀴상태;
  at: string;
}

/** 서랍 「자동 수정 기록」 — 서버 bts/testFixView.ts 와 같은 형태 (도메인/BTS §7) */
export interface 자동수정상세 extends 자동수정줄 {
  issueUrl: string | null;
  /** 게임 실패 자동 수정만 — 그 조작 실패가 난 실행 · 실패 유형 · 고침 작성. Issue Bunker 줄은 null */
  failedRun: number | null;
  failure: 'notFound' | 'timeout' | null;
  requestId: number | null;
  /** 사람 확인이 필요한 이유 — 게임 실패 자동 수정은 이슈 댓글이 없어 화면에 싣는다 */
  personWhy: string[];
  movedBy: string | null;
  summary: string | null;
  merge: 'AUTO' | 'PERSON' | null;
  prUrl: string | null;
  /** 사람이 화면에서 찾는 실행 — 붙은 한 건이면 붙은 실행 · 새 RERUN 실행이면 그 실행 */
  rerunId: number | null;
  /** 결과 화면이 있나 — 붙을 곳이 없던 한 건은 번호만 */
  rerunPage: boolean;
  reason: string | null;
  needsPerson: boolean;
  devices: { platform: Platform; status: ItemStatus }[];
}

/** 지도 ① 의 축 칸 — 서버 `catalog/context.ts` 와 같은 다섯(「미션」은 게임 시나리오 줄). 값 목록은 주소에서 읽은 조건을 거를 때 쓴다 */
export const 케이스축들 = ['정상', '경계', '예외', 'UI', '미션'] as const;
export type 케이스축 = (typeof 케이스축들)[number];

export interface CaseReq {
  reqId: string;
  /** PRD 현재 버전에 없는 번호(옛 표의 원본 번호)면 null */
  text: string | null;
  axis: 케이스축;
}

export interface CaseScreen {
  /** `tests/<폴더>/pages/<이름>.page.ts` 또는 `components/<이름>.component.ts` */
  file: string;
  url: string | null;
  /** 화면 파일 클래스 이름(`게시판목록화면`). 못 읽었으면 null (PRD-F9-18) */
  name?: string | null;
}

/** 목록이 접는 자리 하나. 쪽이 아니라 조건에 맞은 전부의 번호를 든다 — 묶음 머리 건수가 쪽마다 안 바뀌게 */
export interface CaseGroup {
  feature: string | null;
  screen: string | null;
  screenUrl: string | null;
  /** 화면 · 화면 조각 파일의 클래스 이름 — 없으면 null (PRD-F9-18) */
  screenName?: string | null;
  part: string | null;
  partName?: string | null;
  /** API 애플리케이션의 2단 머리 — 화면 대신 엔드포인트 `POST /api/orders`. 없으면 null (도메인/카탈로그 §8.1 「맥락」) */
  endpoint?: string | null;
  tcIds: string[];
}

/**
 * 케이스에 저장해 둔 입력값 (계획 2026-09-29 게이트 1).
 *
 * 비밀값은 응답에 싣지 않는다 — `params`·`expected` 에 비밀값 칸은 없고 저장된 칸 이름만 `savedSecrets` 의 같은 자리에 온다.
 * 비밀값 원문은 서버가 실행을 만들 때 채운다.
 */
export interface SavedInput {
  params: Record<string, unknown>;
  expected: Record<string, unknown>;
  savedSecrets: { params: string[]; expected: string[] };
  savedBy: string;
  savedAt: string;
}

/** 케이스 목록 응답. 머리의 미확정 요약은 검색 조건을 안 따른다 — 서비스 전체다 (도메인/카탈로그 §7) */
export interface CasePage extends Paged<CaseRow> {
  unconfirmed?: { count: number };
  groups?: CaseGroup[];
  /** 서비스가 PRD 를 쓰나 — 검색 조건을 안 따른다. 「기능 묶음 없음」만 보기에서도 묶음 머리를 세운다 */
  hasFeatures?: boolean;
  /** 서비스에 살아 있는 앱 케이스가 있나 — 검색 조건을 안 따른다. 있을 때만 「Android 앱」 칩을 세운다 */
  hasApp?: boolean;
  /** 마지막 결과 칩의 건수 — last 를 뺀 조건에 맞은 전부다. 실행 read 가 없으면 null (도메인/카탈로그 §7) */
  lastCounts?: { total: number; pass: number; fail: number; na: number } | null;
  /** API 서버 칩 — 이름마다 하나, 건수는 apiServer 를 뺀 조건에 맞은 케이스 수. 이름이 없으면 [] 라 칩 줄을 안 그린다 (도메인/카탈로그 §7) */
  apiServers?: { name: string; count: number }[];
  /** 가장 늦은 테스트 수정 줄이 통과한 케이스 수 — 탭 「자동 수정 N」, 0 이면 탭을 안 그린다 (도메인/BTS §7) */
  autoFixCount?: number;
}

export interface LastScan {
  scannedAt: string;
  added: number;
  updated: number;
  deactivated: number;
  duplicates: { tcId: string; files: [string, string] }[];
  error?: string;
}

export interface LastResult {
  tcId: string;
  platform: Platform;
  status: ItemStatus;
  historyId: number;
  runId: number;
  durationMs: number | null;
  finishedAt: string;
  /** 최근 판정, 새 것부터. 맨 앞은 늘 위 `status` 와 같다 — 줄의 흐름 막대가 읽는다 (SPEC §8.1) */
  recent: ItemStatus[];
  /** Blocked — 판정값은 미실행(NA) 그대로이고 사유만 다르다. blockedBy 는 막은 케이스 번호인데 드물게 번호 없이 Blocked 인 줄이 있어 blocked 로 가른다. 이 칸 전 가짜 응답을 안 고치려고 선택으로 둔다 (도메인/실행 §7) */
  blockedBy?: string | null;
  blocked?: boolean;
  /** 마지막 결과가 못 읽음(UNREAD) — 판정값은 NA 그대로다. 선택으로 둔 이유는 blocked 와 같다 */
  unread?: boolean;
}

export interface RunSummary {
  runId: number;
  title: string;
  triggeredBy: string;
  // 그때의 이름을 박제한 값. 비면 '실행자 미상 (인증 도입 이전)' 으로 쓴다 (SPEC §3.5 · §8.7)
  triggeredByName: string | null;
  env: string;
  // 그날 실제로 친 주소와 그때의 서비스 이름 (SPEC §6 · §8.3 RUN 머리)
  baseUrl: string;
  serviceName: string;
  status: string;
  // 실행 하나에 한 종류다 (PR #131). 옛 가짜 응답을 안 고치려고 선택으로 둔다
  kind?: 'UI' | 'FN' | 'SCENARIO';
  /** 시작 방식과 「실패 다시」의 원래 실행 (도메인/실행 §7 · 공통/4-데이터모델 「실행 시작 방식」). 옛 가짜 응답을 안 고치려고 선택으로 둔다 */
  origin?: 'MANUAL' | 'SCHEDULED' | 'RERUN' | 'BUILD' | 'SINGLE';
  /** SINGLE 이면 붙은 실행(없으면 null)이다 (도메인/실행 §3.2 「★ 한 건 실행은 묶음 실행에 붙는다」) */
  rerunOf?: number | null;
  /** 실행에 고정한 빌드 번호(CI 가 준 글자). 빌드를 받은 적 없는 줄이면 null (도메인/실행 §3.11 「빌드는 실행에 고정한다」) */
  buildNo?: string | null;
  /** 준비 실패(status PREP_FAILED) 이유 한 줄. 그 밖에는 null — 옛 가짜 응답을 안 고치려고 선택으로 둔다 (도메인/실행 §3.2 「실행 전 준비」) */
  prepNote?: string | null;
  startedAt: string;
  finishedAt: string | null;
  counts: RunCounts;
}

/**
 * 실행 목록 줄 — 직전 실행 대비 케이스 수(비교할 앞이 없거나 도는 중이면 null)와 디바이스마다 실패한 케이스 수
 * (도메인/실행 §7 `GET /api/runs`). 옛 가짜 응답을 안 고치려고 선택으로 둔다
 */
export type RunListRow = RunSummary & {
  change?: { newFail: number; stillFail: number; fixed?: number } | null;
  failCases?: Partial<Record<Platform, number>>;
  /** 그 실행에 든 디바이스와 앱 · 게임 항목을 돌린 폰 모델(글자 차례) — 줄의 실행 위치 (도메인/실행 §8.7 「줄」) */
  platforms?: Platform[];
  devices?: string[];
  /** 실제 폰 Chrome 에서 돈 모바일 항목의 폰 모델 — 비면 그 실행의 모바일은 서버 흉내다 (도메인/실행 §3.2 「모바일 웹 실행 위치」) */
  mobileDevices?: string[];
  /** 처음 실패 뒤 Issue Bunker 「테스트 수정」으로 고쳐 통과한 케이스 수 — 판정 칸 「자동 수정 N」 (도메인/BTS §8.15 B) */
  autoFixed?: number;
};

/** 실행 창의 디바이스 대수 범위. min 은 멀티 디바이스 케이스가 들면 2, max 는 Device VISION 디바이스 수와 묶음 수 가운데 작은 수다 (도메인/실행 §7 `POST /api/runs/device-range`) */
export interface 대수범위 {
  min: number;
  max: number;
  groups: number;
  multiDevice: boolean;
}

/** 모바일 웹 실행 위치 — 서버 러너의 iPhone 14 흉내 · Device VISION 실제 폰 Chrome (도메인/실행 §3.2 「모바일 웹 실행 위치」) */
export type 모바일위치 = 'server' | 'vision';

/**
 * 실행 집계 (도메인/실행 §7). pass·fail·na·running 은 미확정까지 모든 항목이고, `unconfirmed` 는 그중 미확정 항목 수 하나다 (§3.2).
 * `unconfirmed` 를 선택으로 둔 것은 이 칸을 모르는 기존 화면 검사의 가짜 응답을 안 고치려고다 — 없으면 미확정 0 으로 읽는다
 */
export interface RunCounts {
  total: number;
  pass: number;
  fail: number;
  na: number;
  running: number;
  unconfirmed?: number;
  /** 미실행(na) 가운데 Blocked 수 — 「Not tested 3 (Blocked 2)」의 괄호다. 이 칸 전 가짜 응답을 안 고치려고 선택으로 둔다 (도메인/실행 §7) */
  blocked?: number;
}

/**
 * 알림 통로 `GET /api/notifications` (SPEC 공통/5-화면공통 §8 「알림」). 볼 수 있는 서비스 전체에서 도는 것과 최근 7일 끝난 것을 준다.
 * 읽음은 서버가 모른다 — 이 브라우저가 들고 있다 (`noticeRead.ts`)
 */
/** 알림 목록이 바뀌었으니 다음 주기를 기다리지 말고 다시 물으라는 신호. 알림 줄(Notice.tsx)이 받는다 */
export const 알림바뀜 = 'notice-changed';

export interface NoticeService {
  serviceId: number;
  prefix: string;
  serviceName: string;
}

export type NoticeRunning =
  | (NoticeService & {
      kind: 'run';
      runId: number;
      title: string;
      /** 대상 서버 이름 */
      env: string;
      /** 실행 종류 — UI 테스트 · 기능 테스트 */
      testKind: 'UI' | 'FN' | null;
      /** 시작 방식 — 실행명의 「무엇을」을 가르는 데 쓴다 (도메인/실행 §8.7 「실행명」) */
      origin: NonNullable<RunSummary['origin']>;
      total: number;
      done: number;
      counts: RunCounts;
      startedAt: string;
      remainingMs: number | null;
    })
  /** 도는 E2E 시나리오 실행 — 결과가 끝에 한꺼번에 와서 진척 · 남은 시간이 없다 */
  | (NoticeService & { kind: 'scenario'; runId: number; title: string; parts: number; startedAt: string })
  /** 도는 호환성 실행 — 점검 상태 · AI 점검 장 수가 진척이다 (도메인/호환성 §3.13 「실행」 7) */
  | (NoticeService & { kind: 'compat'; runId: number; title: string; states: { done: number; total: number }; checks: { done: number; total: number }; startedAt: string })
  | (NoticeService & {
      kind: 'authoring';
      requestId: number;
      title: string;
      status: 'PENDING' | 'RUNNING';
      stage: string | null;
      startedAt: string | null;
      expected: { ms: number; samples: number } | null;
      /** 작성 단계를 밟는 작성인가 — 반영 · 고치기는 안 밟아 「N / 전체 단계」를 붙이지 않는다 */
      fiveSteps: boolean;
    });

export type NoticeRecent =
  | (NoticeService & {
      kind: 'run';
      runId: number;
      title: string;
      env: string;
      testKind: 'UI' | 'FN' | null;
      origin: NonNullable<RunSummary['origin']>;
      status: string;
      counts: RunCounts;
      finishedAt: string;
    })
  /** 끝난 호환성 실행 — 집계 대신 미판정 · 미점검 화면 수다 */
  | (NoticeService & {
      kind: 'run';
      runId: number;
      title: string;
      env: string;
      testKind: 'COMPAT';
      status: string;
      compat: { pending: number; unchecked: number };
      finishedAt: string;
    })
  | (NoticeService & {
      kind: 'authoring';
      requestId: number;
      title: string;
      status: 'DONE' | 'FAILED' | 'STOPPED';
      finishedAt: string;
      caseFiles: number | null;
      prUrl: string | null;
      error: string | null;
      prdNeedsCheck: number;
      /** fun QA DONE 줄만 — 그 밖은 null. reportId 는 리포트 상세 번호 (공통/3-공유계약 §7.1) */
      funQa: { cleared: number; stages: number; plays: number; reportId: number } | null;
      /** 종료된 탐색적 테스트 줄만. notReproduced 는 재현 안 됨과 확인하지 못함을 합친 수다. 이전 서버의 응답에는 없다 (공통/3-공유계약 §7.1) */
      explore?: { reproduced: number; notReproduced: number } | null;
    });

/** 그 리포트를 지금 승인할 수 있는 admin 에게만 오는 「승인 전 QA 리포트」 줄 — 새것 먼저 (도메인/리포팅 §3.17 「승인 전 알림」) */
export type NoticeApproval = NoticeService & {
  kind: 'qa_report';
  reportId: number;
  buildNo: string | null;
  runId: number | null;
  perfRunId: number | null;
  version: number;
  updatedAt: string;
};

/** 정기 실행 디바이스 예약 실패 — 세트 · 날짜마다 한 줄, 날짜 빠른 것 먼저 (공통/3-공유계약 §7.1 · 도메인/정기실행 §3.16 "디바이스 예약") */
export interface NoticeReserveFail {
  kind: 'sched_reserve';
  projectId: number;
  projectName: string;
  setId: number;
  setName: string;
  plannedOn: string;
  at: string;
  serials: string[];
  reason: string;
}

export interface NoticeResponse {
  running: NoticeRunning[];
  recent: NoticeRecent[];
  /** 칸이 서기 전 서버의 응답에는 없다 — 읽을 때 `?? []` */
  approvals?: NoticeApproval[];
  reserveFails?: NoticeReserveFail[];
}

// 그 실행으로 만든 증적 문서 (SPEC §7 · §8.4). status 는 PENDING | READY | FAILED
export interface EvidenceRow {
  id: number;
  format: string;
  status: string;
  /** PENDING·FAILED 면 아직 파일이 없다 */
  filePath: string | null;
  error: string | null;
  generatedAt: string;
}

/** 직전 실행과 비교해 케이스마다 무엇이 달라졌는가 (SPEC §7 `/runs/:runId/insights`) */
export type 변화 = '새로깨짐' | '계속깨짐' | '고쳐짐' | '그대로';

/** 서버 reporting/failureType.ts 의 다섯 유형 — 화면 차례와 같다 */
export type 실패유형 = 'mismatch' | 'notFound' | 'timeout' | 'environment' | 'other';

/** 실패 케이스를 유형 하나로 묶은 것 — count 는 tcIds 길이(케이스 수) */
export interface 실패유형묶음 {
  type: 실패유형;
  count: number;
  tcIds: string[];
}

/** 실패 · 미실행 항목이 왜 통과하지 못했나 — 유형과 사람 말 한 줄 (도메인/실행 §7 항목 상세) */
export interface 항목실패 {
  type: 실패유형;
  reason: string;
}

/** 이번 실행의 실패를 같은 사유끼리 묶은 것. 비교할 앞 실행이 없어도 온다 */
export interface 실패덩어리 {
  대표문장: string;
  건수: number;
  항목들: { historyId: number; tcId: string; tcName: string; platform: Platform }[];
}

// 서버의 reporting/insights.ts 가 내는 `비교` 와 같은 모양이다. **그쪽에서 import 하지 않는다** —
// web 이 reporting 컨텍스트를 직접 가져오면 경계가 무너진다 (spec-review C2). 다른 응답도 같은 방식이다
export interface RunInsights {
  previous: { runId: number; startedAt: string } | null;
  /** 같은 env 뒤의 주소를 설정 화면에서 바꿨으면 사실은 다른 서버다. 막지 않고 사실만 알린다 */
  주소바뀜: boolean;
  /** 앞 실행에는 있었고 이번에 없는 (케이스, 디바이스)의 수 */
  빠진건수: number;
  케이스들: { tcId: string; tcName: string; platform: Platform; 판정: 변화 }[];
  실패덩어리들: 실패덩어리[];
  /** 실패 케이스를 유형으로 묶은 것 — 결과 화면 「실패 유형」 칩 줄. 있는 유형만 화면 차례로. 선택으로 둔 것은 이 칸을 모르는 기존 가짜 응답을 안 고치려고다 */
  실패유형들?: 실패유형묶음[];
  /** 글자는 다르지만 단어가 맞아 통과로 본 확인 문장 — 요약 띠 「통과 · 알림」. 선택인 이유는 실패유형들과 같다 */
  통과알림들?: 통과알림[];
  /** 상한에서 자르기 전 전체 수 */
  통과알림수?: number;
}

/** 확인 문장 하나의 「통과 · 알림」 (공통/2 §4 「글 비교」) */
export interface 통과알림 {
  historyId: number;
  tcId: string;
  tcName: string;
  platform: Platform;
  statement: string;
  notice: string;
}

export interface RunItemSummary {
  historyId: number;
  tcId: string;
  tcName: string;
  platform: Platform;
  // 같은 케이스×디바이스를 몇 번째로 돌렸는지. 회차 요약이 이 값으로 센다 (SPEC §8.3)
  attempt: number;
  // 목록의 「어떤 값으로 돌린 결과인가」 한 줄이 쓴다 (SPEC §8.3).
  // §8.1 의 「JSON 원문을 목록에 노출하지 않는다」는 케이스 목록 규칙이라 여기엔 적용되지 않는다
  params: Record<string, unknown>;
  paramSchema: JsonSchema;
  status: ItemStatus;
  durationMs: number | null;
  error: { message: string; stack?: string } | null;
  startedAt: string;
  finishedAt: string | null;
  /** 실행 때 박제한 미확정 사유. 지금의 케이스를 읽으면 확정된 뒤 옛 실행이 바뀌어 보인다 (도메인/실행 §8.3) */
  unconfirmed?: string | null;
  /** 한 건 실행이 덮은 항목 — 위 칸들은 그 한 건 항목 것이다. 상세는 `rerun.runId` 로 연다 (도메인/실행 §7 `GET /api/runs/:runId`) */
  rerun?: 다시실행 | null;
  /** 실행 단위 — 프로시저 하나가 한 번 돈 것이다. 옛 형태 케이스는 케이스 줄 번호와 같고 TP-F2-10 전 줄은 null 이다 (도메인/실행 §7) */
  execId?: number | null;
  /** 프로시저 안 실행 차례(1부터). 옛 형태 케이스는 null */
  execSeq?: number | null;
  procId?: string | null;
  procName?: string | null;
  /** Blocked 로 끝난 줄만 막은 케이스 번호. 판정값은 NA 그대로다 */
  blockedBy?: string | null;
  /** 끝난 Fail 줄의 실패 유형과 사람 말 한 줄 — 결과 표의 빨간 한 줄. 통과 · 안 끝남 · 멈춘 줄 · Blocked 는 null (도메인/실행 §7) */
  failure?: 항목실패 | null;
  /** 끝난 Fail 줄만 — 그 케이스가 든 가장 최근 완료 작성의 작성 중 실행 결과. 작성 기록이 없거나 그 밖의 줄은 null (도메인/실행 §7 · 2026-12-04 LEFT-F1-01) */
  authoringTrial?: 작성때칸 | null;
}

/** 작성 중 실행 결과 — last 는 가장 늦은 회차의 판정이다(broken · mismatch 는 Fail, skipped 는 입력이 필요해 건너뜀) */
export interface 작성때칸 {
  requestId: number;
  runs: number;
  pass: number;
  fail: number;
  blocked: number;
  /** 입력이 필요해 건너뛴 회차 — runs 는 pass · fail · blocked · skipped 의 합이다 */
  skipped: number;
  last: 'pass' | 'broken' | 'mismatch' | 'blocked' | 'skipped';
}

/** 한 건 실행이 덮은 항목에 붙는 칸. original 은 원래 실행의 원래 항목이다 */
export interface 다시실행 {
  runId: number;
  finishedAt: string;
  triggeredBy: string;
  original: { historyId: number; status: ItemStatus; finishedAt: string | null };
}

/**
 * 러너가 지금 어느 절차에 서 있는지. `timeoutMs` 는 러너가 아니라 admin 이 붙이는, 케이스가 실제로 끊기는 한도다 —
 * 절차 경과만으로는 「느린 것」과 「멈춘 것」을 가를 수 없어 화면이 비교할 상한이 같이 와야 한다
 */
/**
 * 러너가 첫 단계를 알리기 전 항목은 seq · title · elapsedMs 가 없다 — admin 이 보낸 항목도 싣는다 (2026-11-06 WEB-F9-14 · 도메인/실행 §7 `GET /api/runs/:runId/progress`)
 */
export type 항목진행 = Pick<RunningStep, 'historyId'> & Partial<Omit<RunningStep, 'historyId'>> & {
  timeoutMs: number;
  /** 러너에 보낸 뒤 흐른 시간(아직 폰을 잡는 중이면 그 시간) — 단계 경과는 단계마다 0으로 돌아간다. admin 이 다시 떠 잃은 항목은 없다 (점검표 B13) */
  itemElapsedMs?: number;
  /** 장면을 찍는 항목인가(브라우저를 여는 desktop · mobile). 옛 가짜 응답을 안 고치려고 선택으로 둔다 (도메인/실행 §7 `GET /api/runs/:runId/progress`) */
  live?: boolean;
  /** 그 항목이 잡은 폰의 Device VISION 화면과 모델 이름. 폰을 잡았을 때만 온다 · 이름은 팜이 안 주면 없다 (도메인/실행 §7 「폰 이름」) */
  vision?: { url: string; name?: string };
  /** 그 케이스의 단계 제목 전부 — 스캔이 못 센 케이스는 없다 (도메인/실행 §3.2 「단계 목록은 처음부터 다 보인다」) */
  stepTitles?: string[];
  /** 지금 도는 케이스가 시작한 뒤 흐른 시간 — 프로시저의 케이스 시계다. 러너를 다시 빌드하기 전에는 안 온다 (도메인/실행 §7) */
  caseElapsedMs?: number;
};

export interface RunItemDetail extends RunItemSummary {
  runId: number;
  runTitle: string;
  precondition: string[];
  expected: Record<string, unknown>;
  // 기대결과 칸의 라벨. 카탈로그가 아니라 이것을 읽는다 (SPEC §3.3).
  // params·paramSchema 는 RunItemSummary 에 있다 — 목록도 같은 값을 쓴다
  expectedSchema: JsonSchema;
  /** 실행을 만들 때 박제한 그 케이스의 확인 문장. 이 칸 전의 항목은 null — 화면이 돈 절차의 문장으로 대신한다 (도메인/실행 §7) */
  verifyStatements?: string[] | null;
  steps: StepResult[];
  /** 프로시저 판정이 다 난 뒤 프로세스가 실패로 끝난 사유 · 러너에 못 보내고 닫은 사유. 옛 형태 케이스와 사유가 없는 실행 단위는 null (도메인/실행 §3.2 「돌리기 · 저장」) */
  execError?: { message: string; stack?: string } | null;
}

/** 정식 실행 항목의 네트워크 · 조작 · 콘솔 (도메인/실행 §3.2 「trace」). 서버가 넣을 때 가린 값이다 */
export interface ItemTrace {
  status: 'DONE' | 'NONE' | 'FAILED';
  reason: string | null;
  network: 네트워크줄[];
  actions: Omit<조작줄, 'secretField'>[];
  console: 콘솔줄[];
}

/** 항목 상세 통로만 trace 를 싣는다 — 실패 카드의 item 은 없다. null 이면 아직 안 풀었거나 이 기능 전 항목 */
export interface RunItemPage extends RunItemDetail {
  trace: ItemTrace | null;
  farm: 팜파일[];
}

/** 러너가 받아 둔 디바이스 팜 화면 영상 · logcat. 앱 항목이 통과하지 못했을 때만 있다 (도메인/러너 §5.2) */
export interface 팜파일 {
  name: string;
  bytes: number;
}

/** 실패 카드의 디바이스 칸 하나 (SPEC §7 `GET /api/runs/:runId/failures`). change 는 새로깨짐 · 계속깨짐 만 오고 그 밖은 null */
export interface FailureDevice {
  platform: Platform;
  change: '새로깨짐' | '계속깨짐' | null;
  /** change 가 계속깨짐일 때만 recent 맨 앞에서 이어진 실패 수 */
  streak: number | null;
  /** 같은 대상 서버 · 이 실행까지의 판정 흐름. 맨 앞이 이번 실행이다 */
  recent: ItemStatus[];
  attempts: number;
  failedAttempts: number;
  /** 처음 실패한 회차. 항목 상세와 같은 함수가 읽은 값이라 비밀값이 이미 가려져 있다 */
  item: RunItemDetail;
  farm: 팜파일[];
  /** 한 건 실행이 덮은 디바이스 — item 은 그 한 건 항목이다 */
  rerun?: 다시실행 | null;
  /** 그 회차를 돌린 폰과 앱의 판 — android 만 온다. 선택으로 둔 것은 이 칸을 모르는 기존 가짜 응답을 안 고치려고다 */
  device?: DeviceInfo | null;
  /** 멀티 디바이스 케이스의 둘째 디바이스 — 그 밖에는 null (도메인/실행 §3.2 "멀티 디바이스 실행") */
  device2?: DeviceInfo | null;
  /** 그 회차가 데이터 대조로 읽은 게임 서버 값 — 게임 항목만 찬다. 「오브젝트」 탭이 읽는다 */
  elementChecks?: ElementCheck[];
  /** 그 회차 동안 러너가 1초마다 읽은 FPS — 게임 정식 실행 항목만 찬다. 시간축 띠 아래 FPS 선이 읽는다 */
  fps?: FpsSample[];
}

/** 실패 카드의 「실패 원인」 판정. SCREEN 이 BUG 를 이긴다 */
export type FailureJudgment =
  | { kind: 'SCREEN'; requestId: number; byName: string; at: string }
  | { kind: 'BUG'; byName: string; at: string }
  | null;

/** 다른 실행 · 작성 · Issue Bunker 에서 이미 판정한 Fail. 판정 때와 확인 문장 · 기대 결과 · 화면 값이 모두 같을 때만 온다 (도메인/리포팅 §7 priorJudgment) */
export interface 지난판정 {
  kind: 'BUG' | 'SCREEN' | 'TEST' | 'FLAKY' | 'ENV' | 'DUPLICATE';
  at: string;
  byName: string | null;
  runId: number | null;
  requestId: number | null;
  issueKey: string | null;
  url: string | null;
}

export interface FailureCase {
  tcId: string;
  tcName: string;
  devices: FailureDevice[];
  /** 그 케이스가 지도 ① 로 덮는 요구. text 가 null 이면 표준 기획서 현재 버전에 없는 번호 */
  reqs: { reqId: string; text: string | null }[];
  judgment: FailureJudgment;
  /** 이 실행의 판정이 없을 때만 찬다. 이전 버전 서버는 칸이 없다 */
  priorJudgment?: 지난판정 | null;
  /** 게임만 — 같은 빌드의 다른 실행에서 Pass 한 가장 늦은 실행. "흔들리는 테스트" 꼬리표가 이 실행으로 간다 */
  flakyPassRun?: number | null;
  /** BTS 를 이은 프로젝트만 칸이 있다. null 이면 올리지 않은 케이스(흔들림으로 닫힘) (도메인/BTS §7) */
  bts?: FailureBts | null;
  /** Issue Bunker 「테스트 수정」으로 고쳐 다시 실행에서 통과한 카드 — 「수정 후 통과」 (도메인/BTS §7 · §8.15 B). 이전 버전 서버는 칸이 없다 */
  autoFix?: 카드자동수정 | null;
  /** 게임 실패 자동 수정이 아직 돌거나 통과 못 하고 끝난 카드 — 카드는 실패 그대로이고 판정 줄 위에 한 줄을 더한다 (도메인/게임 §3.10 「실패 자동 수정」 7) */
  autoFixing?: 카드자동수정중 | null;
}

export interface 카드자동수정중 {
  state: Exclude<바퀴상태, 'PASSED'>;
  requestId: number | null;
  prUrl: string | null;
  needsPerson: boolean;
  personWhy: string[];
  rerunId: number | null;
  rerunPage: boolean;
  reason: string | null;
  at: string;
}

/** 실패 카드의 자동 수정 칸 — rerunId 는 사람이 화면에서 찾는 실행, devices 는 다시 실행의 디바이스마다 결과 */
export interface 카드자동수정 {
  issueKey: string | null;
  issueUrl: string | null;
  /** 게임 실패 자동 수정의 고침 작성 — Issue Bunker 줄은 null */
  requestId: number | null;
  movedBy: string | null;
  prUrl: string | null;
  merge: 'AUTO' | 'PERSON' | null;
  rerunId: number | null;
  /** 그 실행에 결과 화면이 있나 — 없으면 번호만 보인다 */
  rerunPage: boolean;
  at: string;
  devices: { platform: Platform; status: ItemStatus }[];
}

/** 실패 카드의 BTS 등록 상태 — state 는 그 카드의 등록 줄 상태다 */
export interface FailureBts {
  issueKey: string | null;
  url: string | null;
  state: 'SENT' | 'SENDING' | 'GAVE_UP';
  reason: string | null;
  resolution: string | null;
}

/** 케이스 한 건의 실행 이력 한 줄 (SPEC §7 `GET /api/cases/:tcId/history`) */
/** 실행 기록 화면 머리의 집계 (SPEC §8.7). **필터를 건 뒤의 집합**을 센다 */
export interface RunTally {
  runs: number;
  allPass: number;
  hasFail: number;
  /** 평균을 낸 실행 수. 도는 실행은 소요가 없어 빠진다 */
  durationOf: number;
  avgDurationMs: number;
  maxDurationMs: number;
}

/** 실행 목록을 좁히는 조건 (SPEC §8.7). **화면이 거르지 않는다** — 쪽으로 나뉘어 오기 때문이다 */
export interface RunQuery {
  q?: string;
  state?: 'running' | 'failed';
  env?: string;
  origin?: 'manual' | 'scheduled' | 'rerun' | 'build';
  /** 최근 며칠. 없으면 전체 */
  days?: number;
  /** 없으면 UI · 기능 둘 다 — 진행 카드가 그렇게 부른다 (실행 §7 `?kind=` · PR #131) */
  kind?: 'UI' | 'FN';
}

export interface HistoryRow {
  historyId: number;
  runId: number;
  runTitle: string;
  platform: Platform;
  status: ItemStatus;
  durationMs: number | null;
  startedAt: string;
  finishedAt: string | null;
  /** SINGLE 줄은 한 건 실행이고 rerunOf 가 붙은 실행(없으면 null)이다. 옛 가짜 응답을 안 고치려고 선택으로 둔다 */
  origin?: RunSummary['origin'];
  rerunOf?: number | null;
  /** 테스트 수정 바퀴가 수정 뒤 다시 돌린 실행이면 true — 「수정 후」 표시 (도메인/BTS §8.15 「자동 수정 표시」 A) */
  afterFix?: boolean;
  /** Blocked 줄 — LastResult 와 같은 뜻이다 (도메인/실행 §7) */
  blockedBy?: string | null;
  blocked?: boolean;
}

export interface ParamSetRow {
  id: number;
  tcId: string;
  name: string;
  params: Record<string, unknown>;
  expected: Record<string, unknown>;
  createdAt: string;
}

export interface Violation {
  path: string;
  message: string;
}

export interface EnvRow {
  env: string;
  baseUrl: string;
  /** 그 대상 서버의 API 인증 이름. `/auth/me` 만 준다 — E2E API 호출 단계의 「API 인증」 고르기 (도메인/시나리오 §3.7 결정 14) */
  apiAuthNames?: string[];
  /**
   * 대상 서버의 테스트 계정 (도메인/인증 §7 「envs[] 한 줄」). 설정 화면만 받는다 — `/auth/me` 에는 안 온다.
   * 비밀번호 원문은 오지 않고 설정됐는지만 온다
   */
  loginId?: string | null;
  hasLoginPassword?: boolean;
  /** 「운영 서버」 체크 — 작성 · 화면 탐색이 안 간다. 설정 화면만 받는다 */
  isProd?: boolean;
  /** 일반 회원 밖의 역할 계정. 설정 화면만 받는다 — 비밀번호는 설정됐는지만 온다 */
  accounts?: { role: string; loginId: string | null; hasLoginPassword: boolean }[];
  /** 크롤러가 정한 화면 크기 판정과 그 시각. 훑기 전 · 주소를 바꾼 줄은 null 이다. 설정 화면만 받는다 (PRD-F10-08) */
  viewportKind?: 서비스판정 | null;
  viewportJudgedAt?: string | null;
  /** Android 앱 파일 경로(러너가 도는 PC 기준). null 이면 러너 환경값 PLATFORM_APP. 설정 화면만 받는다 (APP-F1-03) */
  appPath?: string | null;
  /** API 인증 (도메인/API §3.8). 비밀값은 끝 4자리만 온다. API 종류 애플리케이션만 담긴다 — 설정 화면만 받는다 (API-F1-03) */
  apiAuths?: { name: string; tokenUrl: string; clientId: string; clientSecretLast4: string }[];
  /** 서버 어드민 API 머리 (도메인/게임 §3.10 · 도메인/API §3.8). 값은 끝 4자리만 온다. 네 종류 모두 담긴다(웹 · 앱은 2026-12-04) — 설정 화면만 받는다 (GAME-F1-07) */
  adminKey?: { header: string; valueLast4: string } | null;
  /** 실행 전 테스트 데이터 준비 주소 (도메인/실행 §3.2 「실행 전 준비」). 값은 끝 4자리만 온다 — 설정 화면만 받는다 (SEED-F1-02) */
  prep?: { url: string; header: string; valueLast4: string; timeoutSec: number } | null;
}

/** 설정 「화면 크기」 의 화면별 차이 — PC 와 모바일이 다른 화면만 앞 200장까지 오고 전체 수(differ) · 같은 화면 수(same)는 따로 온다 (도메인/인증 §7) */
export interface ViewportScreens {
  items: { state: string; url: string; name: string; viewport: 화면차이 }[];
  differ: number;
  same: number;
}

/**
 * 설정 저장 때 보내는 한 줄. 계정 칸은 **키를 안 보내면 서버가 지금 것을 유지**하고 null·빈 글자면 지운다 (도메인/인증 §7).
 * 비밀번호는 화면이 받은 적이 없으니 새로 넣을 때만 싣는다. isProd · accounts 도 키가 없으면 서버가 지금 것을 유지한다
 */
export interface EnvInput {
  env: string;
  baseUrl: string;
  loginId?: string | null;
  loginPassword?: string | null;
  isProd?: boolean;
  /** 보내면 그 목록으로 바꾼다. 역할 이름이 같은 줄은 서버가 옛 아이디 · 비밀번호를 같은 규칙으로 이어받는다 */
  accounts?: { role: string; loginId?: string | null; loginPassword?: string | null }[];
  /** 계정 칸과 같다 — 키가 없으면 지금 것을 유지하고 null · 빈 글자면 지운다 */
  appPath?: string | null;
  /** 보내면 그 목록으로 바꾼다. clientSecret 이 없는 줄은 같은 env · name · tokenUrl 의 옛 비밀값을 서버가 이어받는다. / 토큰 주소는 baseUrl 까지 같아야 한다 — 키를 안 보내도 같다 (도메인/인증 §7) */
  apiAuths?: { name: string; tokenUrl: string; clientId: string; clientSecret?: string }[];
  /** 키가 없으면 유지 · null 이면 지운다. value 가 없으면 같은 env · 같은 header 의 옛 값을 서버가 이어받는다. baseUrl 이 바뀌면 키가 없어도 안 잇는다 (도메인/인증 §7) */
  adminKey?: { header: string; value?: string } | null;
  /** 키가 없으면 유지 · null 이면 삭제한다. value 가 없으면 같은 env · url · header 의 옛 값을 서버가 이어받는다. 실서비스 서버 줄은 400 PREP_ON_PROD (도메인/인증 §7) */
  prep?: { url: string; header: string; value?: string; timeoutSec?: number } | null;
}

// 맨 위 띠의 서비스 목록이 이것이다. 배정받은 것만 온다 (SPEC §7 · §8)
export interface ServiceRow {
  id: number;
  prefix: string;
  name: string;
  color: string;
  /** 이 애플리케이션이 속한 프로젝트. 로그인 뒤 프로젝트 고르기가 여기서 프로젝트를 뽑는다 (도메인/인증 §7) */
  projectId: number;
  projectName: string;
  /** 자기 프로젝트의 대표 애플리케이션인가 — 목록 맨 위 · 처음 열 앱 (공통/5-화면공통 §8 「왼쪽 줄」). 선택으로 둔 건 기존 화면 검사의 가짜 응답 때문이다 — 없으면 대표가 아니다 */
  primary?: boolean;
  /** 실행 설정의 대상 서버 드롭다운이 읽는다. 화면이 이 값을 받을 통로가 여기뿐이다 (SPEC §8.2) */
  envs: EnvRow[];
  /** Slack 칸을 그릴지. 주소 자체는 오지 않는다 (SPEC §7) */
  hasSlackWebhook: boolean;
  /** 새 작성 요청 폼의 피그마 칸을 열지. 토큰 자체는 오지 않는다. 선택으로 둔 건 이 칸을 모르는 기존 화면 검사의 가짜 응답 때문이다 — 없으면 잠그지 않는다 (도메인/인증 §7) */
  hasFigmaToken?: boolean;
  /** 케이스 폴더 이름. 선택으로 둔 건 기존 화면 검사의 가짜 응답이 이 값을 안 담아서다 */
  testsDir?: string;
  /** 이 서비스에서의 기능별 칸. admin 은 서버가 전부 write 로 채운다 (도메인/인증 §3.5) */
  permissions: 권한칸;
  /** 애플리케이션 종류 — 헤더 묶음 · 케이스 목록 · 실행 창 · 작성 폼이 읽는다(kind.ts). 선택으로 둔 건 기존 화면 검사의 가짜 응답 때문이다 — 없으면 웹으로 읽는다 */
  kind?: 앱종류;
  /** 프로젝트가 이은 Issue Bunker 주소 — 사이드바 「결함 관리 ↗」가 연다. 선택으로 둔 건 kind 와 같은 이유다 — 없거나 null 이면 메뉴가 없다 (공통/5-화면공통 §8 「자리 목록」) */
  btsUrl?: string | null;
  /** 게임의 플랫폼 — 'android' 모바일 게임 · 'windows' PC 게임 · 게임이 아니면 null. 선택으로 둔 건 kind 와 같은 이유다 — 없으면 모바일로 읽는다 (도메인/게임 §3.10 결정 27) */
  gamePlatform?: 게임플랫폼 | null;
  /** PC 게임의 지원 패드 — 새 작성 첫 단계의 체크가 남긴 것. PC 게임이 아니면 [] */
  gamePads?: 패드[];
  /** PC 게임의 최신 Windows 빌드 번호(어느 대상 서버 줄이든). 없거나 PC 게임이 아니면 null — 새 작성이 PC 게임이면 시작을 막는다 (도메인/게임 §3.10 「윈도우 PC」) */
  latestBuildNo?: string | null;
  /**
   * 「프로시저 작성」 스위치 — Android 앱 · 게임만 켠다. 켜면 메뉴가 「기능 테스트」 한 줄이고 그 목록이 UI 번호 케이스까지 보인다 (화면공통 §8 「자리 목록」).
   * 선택으로 둔 건 kind 와 같은 이유다 — 없으면 꺼짐으로 읽는다
   */
  procedureMode?: boolean;
}

export type 게임플랫폼 = 'android' | 'windows';
export type 패드 = 'ps5' | 'ps4' | 'switch' | 'xbox';

/** 애플리케이션 종류 (도메인/러너 §5.2 「애플리케이션 종류 「Android 앱」」 · 도메인/API §3.8) */
export type 앱종류 = 'SCREEN' | 'APP' | 'GAME' | 'API';

export interface User {
  username: string;
  displayName: string;
  role: 등급;
  /** 대시보드는 서비스가 아니라 사람의 칸이다 (도메인/인증 §3.5) */
  dashboard: 'none' | 'read';
  mustChangePassword: boolean;
  services: ServiceRow[];
}

/**
 * 설정 화면이 보는 서비스 (SPEC §7 `/settings/services` · §8.8).
 *
 * 띠의 `ServiceRow` 와 다르다 — 그쪽은 **배정받은 것만** 오고 여기는 **전부** 온다.
 * 비활성까지 포함한다. 설정 화면은 내려 둔 것도 봐야 다시 올릴 수 있다.
 */
export interface SettingsServiceRow extends Omit<ServiceRow, 'permissions'> {
  /**
   * 토큰 칸을 「설정됨」으로 그릴지. 토큰 자체는 오지 않는다 (도메인/인증 §8.8).
   * 서버는 늘 싣는다. 선택으로 둔 것은 이 칸을 모르는 기존 화면 검사의 가짜 행을 안 고치려고다 — 없으면 「안 넣음」으로 읽는다
   */
  hasFigmaToken?: boolean;
  testsRepo: string;
  /** 플랫폼이 실제로 훑을 폴더. 서비스마다 폴더가 다르다 (SPEC §9.2) */
  testsDir: string;
  /** 실제 화면과 대조하는 작성(대조 · 화면만)이 크롤에서 뺄 경로 (도메인/인증 §7). 선택으로 둔 것은 hasFigmaToken 과 같은 이유 — 없으면 빈 목록으로 읽는다 */
  crawlExclude?: string[];
  isActive: boolean;
  caseCount: number;
  /** 애플리케이션 종류 (도메인/API §3.8). 선택으로 둔 것은 hasFigmaToken 과 같은 이유 — 없으면 SCREEN 으로 읽는다 */
  kind?: 앱종류;
  /** Swagger 문서를 받을 경로와 기준 서버. API 종류만 쓴다 */
  apiDocPath?: string | null;
  apiDocEnv?: string | null;
  /** 수정 AI 가 내려받을 코드 저장소 (도메인/BTS §7). 선택으로 둔 것은 hasFigmaToken 과 같은 이유 — 없으면 빈 목록으로 읽는다 */
  codeRepos?: { name: string; url: string }[];
}

/** 설정 화면이 보는 계정 (SPEC §7 `/settings/users` · §8.8). `services` 는 접두사 목록이다 */
/**
 * 작성 대기줄의 한 줄 (SPEC §7 · 공통/4-데이터모델 §6).
 *
 * 서버 `authoring/store.ts` 의 `요청` 과 같은 모양이다 — 거기가 정본이고 여기는 화면이 읽는 쪽이다.
 * 화면이 안 쓰는 칸(기획서 본문·소스 스냅샷·사진 폴더)은 싣지 않는다.
 */
/** 목록 줄의 사람이 할 일 (도메인/작성 §7 목록 todo · 2026-10-19 ⑫) */
export interface AuthoringTodoCount {
  heldOpen: number;
  conflictsOpen: number;
  apply: 'WAITING' | 'FAILED' | null;
}

/** 목록 줄 — 자료 배열 대신 서버가 계산한 줄 내용(summary)을 싣는다 (도메인/작성 §7 「목록 줄 summary」) */
export type AuthoringListRow = Omit<AuthoringRow, 'assets'> & {
  summary: 목록요약;
  todo: AuthoringTodoCount;
};

/** 서버 `authoring/funQaOptions.ts` 의 선택지다 — 시뮬레이션에서 고를 수 있는 맵 · 인원 */
export interface FunQa선택지 {
  maps: { key: string; name: string; level: string | null }[];
  players: number[];
}

/** [측정] 기록 한 줄 — 서버 `authoring/funQaStore.ts` `측정줄` 이 정본이다 */
export interface FunQa실행 {
  id: number;
  status: string;
  createdAt: string;
  finishedAt: string | null;
  buildNo: string | null;
  maps: string[];
  players: number[];
  requestedByName: string;
  /** 진행 중이면 지금 단계 표지 */
  stage: string | null;
  /** 실패한 측정의 이유 한 문장 */
  error: string | null;
  /** 실제 플레이만 하는 측정이면 원래 측정 번호 */
  replayOf: number | null;
  /** false 면 [측정]에서 실제 플레이까지를 끄고 건 측정 */
  play: boolean;
  /** 혼자(1P) 클리어한 맵 수. 시뮬레이션 전 버전이면 null */
  cleared1P: number | null;
  /** 인원마다 리포트 칸 수와 그중 실제로 플레이한(clear · fail) 칸 수. 리포트가 없으면 빈 목록 */
  playedByPlayers: { players: number; played: number; cells: number }[];
  /** 실패 · 중단 뒤 7일 안이고 아직 안 이어받은 측정 — [이어서 측정]으로 완료된 맵 결과를 다시 쓰고 남은 단계만 실행한다 */
  canResume: boolean;
  /** FAILED · STOPPED 이고 부른 사람이 삭제할 수 있다(작성 상세 canDiscard 와 같은 규칙) — [측정 기록]의 [삭제] */
  canDiscard: boolean;
}

/** 실제 플레이 칸의 PC 녹화 조각 — <video> 가 바로 읽는다. 녹화 번호는 서버가 리포트에서 읽고, Range 도 서버가 맞춘다 */
export const funQa영상주소 = (service: string, 번호: number, 칸키: string, 조각: number): string =>
  `/api/authoring/requests/${String(번호)}/funqa-video?service=${encodeURIComponent(service)}&cell=${encodeURIComponent(칸키)}&part=${String(조각)}`;

/** 서버 `authoring/funQa.ts` 의 리포트 검사를 지난 값이다 — 모양의 정본은 거기다 */
export interface FunQa응답 {
  /** 끝난 게임 기능 작성이 있어 fun QA 를 걸 수 있다 */
  canStart: boolean;
  options: FunQa선택지;
  request: { id: number; finishedAt: string | null; requestedByName: string; buildNo: string | null } | null;
  report: 펀QA리포트 | null;
  /** 번호로 읽을 때만 — 최선 작전이 저장된 칸 키(`<맵>@<n>P`). 이 칸만 [실제 플레이]로 다시 플레이할 수 있다 */
  plans?: string[];
}

export interface AuthoringRow {
  id: number;
  /** 다른 서비스의 요청을 고리로 열면 화면이 그 서비스로 옮긴다 (점검 12.14) */
  serviceId?: number;
  /** EDIT 는 케이스 고치기 (도메인/작성 §3.6 「★ 케이스 고치기」) — 작성 요청처럼 뿌리다 */
  kind: 'AUTHOR' | 'RERUN' | 'MERGE' | 'EDIT';
  sourceId: number | null;
  /**
   * 케이스 고치기와 그 다시 적용은 `{ edits: [...] }` 를 싣는다. 모양을 화면이 믿지 않는다 —
   * 읽는 쪽이 방어한다(`authoringView.ts` 의 `고칠것목록`). 옛 가짜 행을 안 고치려고 선택으로 둔다
   */
  params?: unknown;
  /** DRAFT 는 자료를 올리는 중 — 아직 줄에 안 섰다 (도메인/작성 §7 「자료」) */
  status: 'DRAFT' | 'PENDING' | 'RUNNING' | 'DONE' | 'FAILED' | 'STOPPED';
  stage: string | null;
  /** 그 한 줄이 마지막으로 바뀐 시각. **「도는 중」과 「거기서 맥이 죽었다」를 가른다** */
  stageAt: string | null;
  requestedByName: string;
  claimedBy: string | null;
  prUrl: string | null;
  error: string | null;
  createdAt: string;
  /** 맥이 집어 간 시각. 단계를 한 번도 안 올렸을 때 「멈췄나」를 재는 기준이 된다 */
  startedAt: string | null;
  finishedAt: string | null;
  /** 상세 응답에만 온다. 목록에는 없다 */
  assets?: AuthoringAsset[];
  /**
   * 역방향 칸 (도메인/작성 §3.6 「★ 역방향」). 계정은 오지 않는다 — 집기 응답에만 있다.
   * 선택으로 둔 것은 이 칸을 모르는 기존 화면 검사의 가짜 행을 안 고치려고다. 서버는 늘 싣는다
   */
  compare?: boolean;
  env?: string | null;
  startUrl?: string | null;
  /** 끝내기가 실은 결과. 모양을 서버가 검사하지 않는다 — 읽는 쪽이 방어한다 (`authoringView.ts` 의 `차이목록`) */
  result?: unknown;
  /**
   * 중단 · 폐기 칸 (도메인/작성 §7 「중단 · 폐기 · 진척」). 목록에는 이유·요청 시각·폐기 시각만 온다.
   * 선택으로 둔 이유는 역방향 칸과 같다 — 옛 가짜 행을 안 고치려고. 서버는 늘 싣는다
   */
  stopReason?: string | null;
  stopRequestedAt?: string | null;
  discardedAt?: string | null;
  /** 이 아래는 상세에만 온다 */
  progress?: AuthoringProgress | null;
  /** 사람 아이디 또는 'system' */
  stoppedBy?: string | null;
  stoppedByName?: string | null;
  /** 누를 수 있는지 서버가 잰다 — 화면은 요청한 사람을 모른다 */
  canStop?: boolean;
  canDiscard?: boolean;
  /** 이어하기 (도메인/작성 §7 「이어하기」). 이어받은 중단 요청 — 목록에도 온다 */
  resumeFrom?: number | null;
  /** 상세에만 — 지금 이어서 작성할 수 있나 · 언제까지 · 누가 이어받았나 */
  canResume?: boolean;
  /** 상세에만 — 같은 종류가 평소 걸린 시간(ms)과 센 건수. 모르면 null (남은 시간을 못 낸다) */
  expected?: { ms: number; samples: number } | null;
  resumeUntil?: string | null;
  resumedBy?: number | null;
  /** 상세에만. 대기 중인 작성이 기다리는 같은 애플리케이션의 실행 중인 탐색 번호 (도메인/탐색적테스트 §7) */
  waitingExplore?: number | null;
  /**
   * 남은 요구로 이어 작성 (도메인/작성 §3.6 「★ 원장」). continueFrom 은 이 요청이 남은 요구를 맡은 원본 뿌리 — 목록에는 뿌리 것이 온다.
   * 상세에만 — canContinue(서버가 뿌리 기준으로 잰다 · 권한은 화면이 본다) · continuedBy(남은 요구를 맡은 요청)
   */
  continueFrom?: number | null;
  /** 이 요청을 세운 대조 뿌리 번호 — 병합 뒤 서버가 세운 기획서에 없는 화면 작성(§3.6). 목록·상세 모두 뿌리 것 */
  uncoveredOf?: number | null;
  canContinue?: boolean;
  continuedBy?: number | null;
  /**
   * 실행 기록 (도메인/작성 §7 「실행 기록」). 보이는 번호는 뿌리 하나 — 목록 줄은 그 뿌리의 최신 실행이다.
   * 목록에는 rootId · runCount, 상세에는 rootId · runs 가 온다
   */
  rootId?: number;
  runCount?: number;
  /** 목록에만 — 뿌리의 종류. 줄의 kind 는 최신 실행 것이라 다시 적용 · 반영 뒤에는 고치기인지 안 보인다 */
  rootKind?: AuthoringRow['kind'];
  runs?: AuthoringRun[];
  /** 상세에만 — 그 뿌리 실행 전부의 AI 작업 기록 최신 50줄, 최신 먼저 */
  log?: AuthoringLogLine[];
  /** 보류 케이스 (도메인/작성 §3.6 「★ 보류 케이스」 · §7). 상세에만 — 끝난 결과의 held[] 에 사람 입력을 붙인 것 */
  held?: AuthoringHeld[];
  /** 값도 제거도 안 된 보류 수. 0 보다 크면 서버가 반영을 막는다(HELD_OPEN) */
  heldOpen?: number;
  /** 에이전트가 보류 목록을 못 읽었다. 참이면 서버가 반영을 막는다(HELD_UNKNOWN) */
  heldUnknown?: boolean;
  /** 반영 때 겹친 케이스 (도메인/작성 §3.6 「★ 반영 때 겹침 검사」). 상세에만 — 가장 최근 반영이 겹침으로 실패했을 때의 목록에 사람 결정을 붙인 것 */
  conflicts?: AuthoringConflict[];
  /** 아직 고르지 않은 겹침 수. 0 보다 크면 서버가 반영을 막는다(CONFLICT_OPEN) */
  conflictsOpen?: number;
  /** 반영 때 고를 수 있는 대상 서버 — 테스트 계정이 있는 줄 이름. 정방향 보류에만 온다 */
  mergeEnvs?: string[];
  /** 기획서 요구 셈 (도메인/작성 §3.6 「★ 원장」). 상세에만 — null 이면 셈을 싣기 전의 실행이다 */
  coverage?: AuthoringCoverage | null;
  /** 이 작성 실행이 새로 만들거나 바꾼 케이스 (도메인/작성 §7 finish result.cases). 상세에만 — null 이면 목록을 싣기 전의 에이전트다 */
  cases?: AuthoringMadeCase[] | null;
  /** 상세에만 — 머리 제목. 목록 줄과 같은 뿌리의 summary 다 */
  summary?: 목록요약;
}

/** 에이전트가 PR 브랜치 파일에서 센 케이스 한 건. reqs 는 요구사항 표 출처 칸의 요구 번호다 */
export interface AuthoringMadeCase {
  tcId: string;
  name: string;
  file: string;
  change: 'NEW' | 'CHANGED';
  verifies: string[];
  reqs: string[];
}

/**
 * 한 실행이 뽑은 원장 전체의 셈. `cased` 는 보류 케이스로 덮은 것까지 넣고 `held` 는 그중 보류로만 덮은 수다.
 * 원장을 못 만들면 `{ none: 이유 }` 만 온다
 */
export type AuthoringCoverage =
  | {
      total: number;
      cased: number;
      /** null 이면 모른다 — 보류는 DONE 때만 센다 */
      held: number | null;
      excluded: Record<string, number>;
      missing: string[];
      later: string[];
      unread?: string[];
      /** cased 가운데 그 종류 케이스가 덮은 요구 수. 둘이 같이 덮으면 둘 다에 든다 — 이 키 전 실행에는 없다 */
      casedFn?: number;
      casedUi?: number;
    }
  | { none: string };

export type AuthoringConflictKind = 'TCID' | 'REQUIREMENT' | 'NAME';
export type AuthoringConflictAction = 'KEEP' | 'DROP';

/** 서버 `authoring/conflicts.ts` 의 겹침 + input. `with` 는 main 에 이미 있는 케이스다 */
export interface AuthoringConflict {
  tcId: string;
  name: string;
  file: string;
  kinds: AuthoringConflictKind[];
  with: { tcId: string; name: string; file: string }[];
  requirements?: string[];
  input: { action: AuthoringConflictAction; by: string; at: string } | null;
}

export type AuthoringHeldValue = string | number | boolean;

/** 사람이 채울 칸 하나. 기본값 있는 칸 · 비밀값 칸은 서버가 싣지 않는다 */
export interface AuthoringHeldField {
  side: 'params' | 'expected';
  key: string;
  description: string;
  type: 'string' | 'number' | 'boolean' | 'enum';
  options?: string[];
}

export interface AuthoringHeldInput {
  params?: Record<string, AuthoringHeldValue>;
  expected?: Record<string, AuthoringHeldValue>;
  removed?: true;
  /** 「다음에 작성」 — 반영에서는 제거처럼 빼고 다음 이어 작성이 그 요구를 다시 쓴다 */
  later?: true;
  by: string;
  at: string;
}

/** 서버 `authoring/held.ts` 의 보류 + input. 케이스 이름 · 요구 번호는 오지 않는다 */
export interface AuthoringHeld {
  tcId: string;
  /** 케이스 이름 — 옛 결과에는 없다(그때는 파일 경로를 보인다) */
  name?: string;
  file: string;
  kind: 'UNDECIDABLE' | 'ON_HOLD';
  reason: string;
  fields: AuthoringHeldField[];
  input: AuthoringHeldInput | null;
}

/** 실행 기록 한 줄. 토큰은 그 실행이 쓴 것만 네 칸 — 앞 실행 것을 더하지 않는다 */
export interface AuthoringRun {
  id: number;
  kind: AuthoringRow['kind'];
  resumeFrom: number | null;
  status: AuthoringRow['status'];
  stopReason: string | null;
  error: string | null;
  createdAt: string;
  startedAt: string | null;
  finishedAt: string | null;
  caseFiles: number | null;
  tokens: { input: number; output: number; cacheRead: number; cacheWrite: number; partial: boolean } | null;
  prUrl: string | null;
}

/** 에이전트가 30초마다 올리는 진척. 모양은 서버가 가둔다 (도메인/작성 §7) */
export interface AuthoringProgress {
  childRunning: boolean;
  elapsedSec: number;
  limitSec: number;
  caseFiles: number;
  /** 입력+출력+캐시 읽기. 진행 중이라 하한값이다 */
  tokens: number;
  /** 역방향만 */
  screens?: number;
  lastAction?: string;
  lastActionAt?: string;
  /** 아래는 2026-12-01 작성 모니터링 (도메인/작성 §7 「작성 모니터링」) — 옛 에이전트는 안 보낸다 */
  /** 세션마다 걸린 초, 마지막이 지금 세션 */
  sessions?: number[];
  /** 단계 표지 차례대로(에이전트 이름 그대로), 마지막이 지금 단계 */
  steps?: { name: string; sec: number }[];
  /** 지금 세션 메인 AI 컨텍스트 사용량 0~100 */
  contextPct?: number;
  /** 메인 AI 마지막 말 첫 줄 */
  lastSaid?: string;
  lastSaidAt?: string;
  requirements?: { target: number; done: number; total: number; covered: number; excluded: number };
  /** 실행 확인 끝낸 회차와 마지막 회차 결과 */
  run?: { round: number; pass: number; fail: number; total: number };
  waiting?: { what: string; since: string };
}

/** AI 작업 기록 한 줄 (도메인/작성 §7 「작성 모니터링」). SAID 만 메인 AI 의 말이고 나머지는 에이전트 기록이다 */
export interface AuthoringLogLine {
  at: string;
  kind: 'SAID' | 'WAIT' | 'RESULT' | 'SESSION' | 'STOP' | 'SILENT';
  text: string;
  /** SILENT 만 — 출력이 다시 나온 때 */
  until: string | null;
}

/** 작성 요청의 자료 한 건. 피그마 자료의 `name` 은 정규화한 주소다 (도메인/작성 §7 「자료」) */
export interface AuthoringAsset {
  id: number;
  position: number;
  kind: 'FILE' | 'FIGMA' | 'API_DOC';
  name: string;
  figmaUrl: string | null;
  size: number | null;
  /** 사람이 넣은 입력인지 에이전트 산출물인지. 없으면 입력이다(옛 가짜 행) */
  role?: 'INPUT' | 'MARKED' | 'REVERSE_SPEC';
  /** 표시 사본(MARKED)이 어느 입력의 사본인지 */
  sourceAssetId?: number | null;
}

/** 계정 한 사람이 한 프로젝트에서 가진 칸 (도메인/인증 §3.5). 셋 다 none 인 줄은 서버가 받지 않는다 */
export interface 배정 {
  projectId: number;
  permissions: 권한칸;
}

/** 설정 화면이 보는 프로젝트 (도메인/인증 §7 `/settings/projects`) */
export interface SettingsProject {
  id: number;
  name: string;
  /** 대표 애플리케이션. 없으면 null (공통/4-데이터모델 「대표 애플리케이션」). 선택으로 둔 건 기존 화면 검사의 가짜 응답 때문이다 — 없으면 대표가 없다 */
  primaryServiceId?: number | null;
}

/** 설정 › 프로젝트 › API 서버 한 줄 — 케이스가 부른 호스트와 붙은 이름 (도메인/인증 §7 `…/api-servers`) */
export interface SettingsApiServer {
  host: string;
  name: string | null;
  cases: number;
}

export interface UserRow {
  username: string;
  displayName: string;
  role: 등급;
  dashboard: 'none' | 'read';
  isActive: boolean;
  // 옛 검사 fixture 가 없이 만든다. 서버는 늘 보낸다 — 없으면 승인된 것으로 읽는다
  isApproved?: boolean;
  /** 배정 전체. 고칠 때 이 목록이 통째로 바뀐다 (도메인/인증 §7). 옛 검사 fixture 가 없이 만든다 — 없으면 배정 없음으로 읽는다 */
  projects?: 배정[];
  // 옛 검사 fixture 가 이 둘 없이 UserRow 를 만든다. 서버는 늘 보낸다 — 없으면 false 로 읽는다
  hasAgentToken?: boolean;
  /** 서버 환경변수 AUTHORING_AGENT_USER 가 가리키는 계정만 true. 토큰은 이 계정만 가진다 */
  isAuthoringAgent?: boolean;
}

export interface SourceExcerpt {
  lines: { no: number; text: string }[];
  focus: number;
}

export interface RunRequestItem {
  tcId: string;
  platforms: Platform[];
  params: Record<string, unknown>;
  expected: Record<string, unknown>;
  timeoutMs?: number;
}

export interface TrialRequest {
  platform: Platform;
  /** 대상 서버 이름. 주소는 서버가 찾는다 — 서버 러너가 아무 주소나 열지 않게 (도메인/실행 §7 「케이스 테스트 실행」) */
  env: string;
  params: Record<string, unknown>;
  expected: Record<string, unknown>;
  /** mobile 만 — 실행 창의 「가상 기기 · 실제 기기」. 정식 실행 요청과 같은 이름 · 값이고 없으면 가상 기기다 (도메인/실행 §3.2 「테스트 모드」) */
  mobileOn?: 모바일위치;
}

export interface TrialResult {
  status: ItemStatus;
  durationMs: number;
  steps: StepResult[];
  error?: { message: string };
  /** 서버의 result 에는 없다 — 시험 큐가 답의 results 에서 자기 줄의 막은 케이스를 옮겨 담는다. Blocked 일 때만 찬다 */
  blockedBy?: string;
}

/** 폰을 잡은 동안 도는 중 응답에 그 폰 화면 주소가 실린다 (도메인/실행 §7 「테스트 모드 통로」) */
/** 지금 단계는 러너에 보낸 뒤 첫 단계부터 실린다 — 기다리는 중 · 폰을 여는 중 · 러너에 못 닿았을 때는 없다 (도메인/실행 §3.2 「시험 실행 지금 단계 · 중단 · 정식 실행 화면」) */
export interface TrialStep {
  seq: number;
  title: string;
  elapsedMs: number;
  /** 프로시저만. 지금 도는 케이스 (도메인/실행 §7 케이스 테스트 실행 · 2026-12-07 사용자 승인) */
  tcId?: string;
  /** 프로시저만. 판정이 이미 난 케이스 (도메인/실행 §7 케이스 테스트 실행 · 2026-12-09 사용자 승인) */
  doneCases?: DoneCase[];
}

export type TrialState =
  /** stepTitles 는 스캔이 센 그 케이스의 단계 제목 차례다. 못 센 케이스는 없다 (도메인/실행 §3.2 「단계 목록은 처음부터 다 보인다」) */
  | { status: 'RUNNING'; vision?: { url: string }; step?: TrialStep; stepTitles?: string[] }
  /** failure 는 정식 실행 실패 카드와 같은 유형 · 한 줄이다. 통과 · 중단이면 null (도메인/실행 §7 「케이스 테스트 실행」) */
  /** results 는 프로시저를 통째로 돌린 시험 실행의 케이스마다 한 건이다. 옛 형태 케이스는 없다 (도메인/실행 §3.2 「한 건 · 다시 돌리기 · 시험 실행」) */
  | { status: 'DONE'; result: TrialResult; failure?: 항목실패 | null; results?: CaseResult[] };

// 서버가 칸별 사유를 돌려준 것(400 INVALID_PARAMS)과 진짜 고장을 갈라야
// 화면이 오류를 칸 아래에 붙일지 위에 붙일지 정할 수 있다 (SPEC §8.2)
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly violations: Violation[] = [],
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface ErrorBody {
  error?: string;
  detail?: string;
  // 문이 등급 부족을 알릴 때 필요한 등급을 여기 싣는다 (gate.ts 의 FORBIDDEN).
  // 안 읽으면 화면이 아래 기본 문구를 등급 이름으로 착각해 헛문장을 낸다 (2026-09-19 실측)
  need?: string;
  message?: string;
  violations?: Violation[];
}

/** 세션이 끊겼을 때 돌아올 자리. 로그인이 끝나면 여기로 돌려보낸다 (SPEC §8.6) */
const 돌아갈자리키 = '돌아갈자리';

// 인증 세 통로는 401 이 정상 답이라 가로채지 않는다.
// 로그인 — 가로채면 로그인 화면에서 또 로그인 화면으로 보내는 무한이 된다
// 나는 누구인가 — 처음 열 때의 401 이 사고처럼 보인다
// 나가기 — 이미 끊긴 세션으로 나가면 돌아갈 자리가 남아 다음 로그인이 엉뚱한 화면으로 간다
const 끊김을가로채지않는곳 = ['/auth/login', '/auth/me', '/auth/logout'];

// 세션이 끊겼다고 화면에 알리는 자리.
// **주소만 바꾸면 안 된다** — 화면은 「로그인했다」를 자기 상태로 들고 있어서
// 해시가 #/login 이 되어도 그 상태가 그대로면 곧장 집으로 되돌려 버린다.
// 그러면 로그인 화면이 끝내 안 뜨고 사람은 옛 화면에 갇힌다
let 세션끊김: (() => void) | null = null;

export function 세션끊김을받는다(fn: () => void): void {
  세션끊김 = fn;
}

// 로그인 화면으로 가는 길. 기본은 새 칸이고, 앱 뿌리가 현재 칸을 바꿔 끼우는 길로 갈아 끼운다 —
// 쌓으면 로그인 뒤 그 칸을 원래 주소로 바꿀 때 같은 주소 칸이 둘이 돼 첫 뒤로 가기가 아무 일도 안 한다
let 로그인으로간다 = (주소: string): void => {
  location.hash = 주소;
};

export function 로그인으로가는길을정한다(fn: (주소: string) => void): void {
  로그인으로간다 = fn;
}

// 해시 주소(`#/…`)만 돌아갈 자리다. 로그인 · 가입 · 비밀번호 화면은 로그인한 사람에게 쓸 데가 없고, 그 밖의 글자는 저장소에서 읽은 값이라 믿지 않는다
const 돌아갈만한가 = (값: string): boolean => /^#\/(?!(?:login|signup|password)(?:[/?]|$))/.test(값);

/** 로그인 화면으로 보내기 전(세션 끊김 · 링크로 연 로그인 화면 · SSO 로 떠나기 전)에 보던 주소를 이 탭에 적는다 */
export function 돌아갈자리를적는다(해시: string, 덮는다 = true): void {
  if (!돌아갈만한가(해시)) return;
  try {
    // 세션이 끊길 때는 먼저 적힌 것이 이긴다 — 화면 하나가 요청 여럿을 보내 401 이 여러 번 온다. 로그인 화면이 사람 이동을 따라 고쳐 적는 것은 덮는다
    if (!덮는다 && sessionStorage.getItem(돌아갈자리키) !== null) return;
    sessionStorage.setItem(돌아갈자리키, 해시);
  } catch {
    // 저장이 막혀도 로그인 화면은 뜬다. 돌아갈 자리를 잃을 뿐이다
  }
}

export function 돌아갈자리를지운다(): void {
  try {
    sessionStorage.removeItem(돌아갈자리키);
  } catch {
    // 위와 같다
  }
}

export function 돌아갈자리를꺼낸다(): string | null {
  try {
    const 값 = sessionStorage.getItem(돌아갈자리키);
    if (값 !== null) sessionStorage.removeItem(돌아갈자리키);
    return 값 !== null && 돌아갈만한가(값) ? 값 : null;
  } catch {
    // 브라우저가 저장을 막아도 로그인 자체는 되어야 한다
    return null;
  }
}

/**
 * 세션이 도중에 끊기면 로그인 화면으로 보낸다.
 *
 * `auth/identify.ts` 가 세션이 살아 있어도 계정이 비활성이면 그 자리에서 끊는다.
 * 여기서 안 받으면 화면은 「요청이 실패했다 (401)」 빨간 글자만 띄우고 멈춘다 —
 * 새로고침해도 같아서 사람이 도구가 고장난 줄 안다.
 *
 * 화면 다섯 곳에 각각 넣지 않는다. call() 이 모든 요청의 길목이다.
 */
// 로그아웃 중에는 다른 요청(목록 새로 읽기 등)의 401 을 가로채지 않는다 — 출입증을 지운 뒤라 401 이 정상이다.
// 가로채면 로그아웃 답이 오기 전엔 로그인 화면이 Auth_platform 으로 다시 보내고, 온 뒤엔 해시를 바꿔 Auth 로그아웃으로 떠나는 이동이 끊긴다 (도메인/인증 §8.6)
let 나가는중 = false;
export function 나가는중이다(값: boolean): void {
  나가는중 = 값;
}

function 로그인으로보낸다(): void {
  if (나가는중) return;
  // 화면 하나가 요청 셋을 동시에 보낸다 (케이스 목록이 cases·scan·last-by-case).
  // 먼저 온 401 이 이미 자리를 적었으면 덮지 않고, 해시가 '#/login' 으로 바뀐 뒤 온 것은 적지 않는다 — 원래 가려던 화면을 잃지 않게
  돌아갈자리를적는다(location.hash, false);
  로그인으로간다('#/login');
  세션끊김?.();
}

export async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api${path}`, init);
  await 거절이면던진다(res, path);
  if (res.status === 204) return undefined as T;
  // 202 는 본문이 없을 수 있다 — 실행 중단이 그렇다 (도메인/성능 §7)
  if (res.status === 202) {
    const 글 = await res.text();
    return (글 === '' ? undefined : JSON.parse(글)) as T;
  }
  return (await res.json()) as T;
}

/** JSON 이 아닌 답(케이스 엑셀 · PRD 워드)을 받는다. 머리는 Content-Disposition — 파일 이름이 거기 온다 */
export async function 파일받기(path: string): Promise<{ 파일: Blob; 머리: string | null }> {
  const res = await fetch(`/api${path}`, { credentials: 'same-origin' });
  await 거절이면던진다(res, path);
  return { 파일: await res.blob(), 머리: res.headers.get('content-disposition') };
}

// JSON 이 아닌 답을 받는 통로도 세션 끊김·오류 문장을 같은 길로 받는다
async function 거절이면던진다(res: Response, path: string): Promise<void> {
  if (res.status === 401 && !끊김을가로채지않는곳.some((열린곳) => path.startsWith(열린곳))) {
    로그인으로보낸다();
  }

  if (!res.ok) {
    let body: ErrorBody = {};
    try {
      body = (await res.json()) as ErrorBody;
    } catch {
      // 본문이 JSON이 아니면 상태 코드만으로 알린다
    }
    throw new ApiError(
      res.status,
      body.error ?? String(res.status),
      // 여기서 한국어를 지어내지 않는다. 비워 두면 `errorText.ts` 가 번역된 폴백 문장을 낸다 —
      // 통신 계층이 화면 글자를 만들면 그 문장만 영어로 안 바뀐다
      body.detail ?? body.need ?? body.message ?? '',
      body.violations ?? [],
    );
  }
}

export const json = (body: unknown): RequestInit => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
});

export interface CaseQuery {
  /** 맨 위 띠에서 고른 서비스의 접두사. 서버가 늘 적용한다 — 검색 조건이 아니다 (SPEC §8 · §8.1) */
  service: string;
  q?: string;
  platform?: Platform;
  /** 생략하면 활성만. 비활성 케이스는 기본으로 감춘다 (SPEC §8.1) */
  active?: boolean;
  page?: number;
  /** 사이드바 하위 메뉴의 종류. 서버가 거른다 (카탈로그 §7 `?kind=` · PR #132) */
  kind?: 'UI' | 'FN';
  /** 설계 기법. `none` 은 기법이 안 적힌 케이스다 (도메인/카탈로그 §7 `?technique=`) */
  technique?: Technique | 'none';
  /** 맥락 거르기 (도메인/카탈로그 §7). feature 의 빈 글자는 「기능 묶음 없음」이다 */
  feature?: string;
  screen?: string;
  part?: string;
  axis?: 케이스축;
  req?: string;
  /** API 서버 이름. 그 이름이 붙은 호스트를 실행해서 부른 케이스만 (도메인/카탈로그 §7 `?apiServer=`) */
  apiServer?: string;
  /** 묶인 엔드포인트 `POST /api/orders` (도메인/카탈로그 §7 `?endpoint=`) */
  endpoint?: string;
  /** 마지막 결과. 서버가 전체에서 거른다 (도메인/카탈로그 §7 `?last=`) */
  last?: ItemStatus;
  /** 스모크만(true) · 스모크 아닌 것만(false). 없으면 안 거른다 (도메인/카탈로그 §7 `?smoke=`) */
  smoke?: boolean;
  /** 게임 미션(-GS-)만(true) · 뺀 것(false). 없으면 안 거른다 — 게임 메뉴 「게임 미션」 · 「기능 테스트」 (도메인/카탈로그 §7 `?mission=`) */
  mission?: boolean;
  /** 가장 늦은 테스트 수정 줄이 통과한 케이스만 — 탭 「자동 수정 N」 (도메인/BTS §7 `?autoFix=1`) */
  autoFix?: boolean;
}

// 목록과 엑셀이 같은 조건을 쓴다 — 두 벌이면 버튼 건수와 받은 파일 건수가 갈린다
function 케이스조건(query: CaseQuery): URLSearchParams {
  const params = new URLSearchParams({ service: query.service });
  if (query.q !== undefined && query.q !== '') params.set('q', query.q);
  if (query.platform !== undefined) params.set('platform', query.platform);
  if (query.active === false) params.set('active', 'false');
  if (query.kind !== undefined) params.set('kind', query.kind === 'UI' ? 'ui' : 'fn');
  if (query.technique !== undefined) params.set('technique', query.technique);
  // feature 는 빈 글자도 보낸다 — 「기능 묶음 없음」이다
  if (query.feature !== undefined) params.set('feature', query.feature);
  for (const 칸 of ['screen', 'part', 'axis', 'req', 'apiServer', 'endpoint'] as const) {
    const 값 = query[칸];
    if (값 !== undefined) params.set(칸, 값);
  }
  if (query.last !== undefined) params.set('last', query.last.toLowerCase());
  if (query.smoke !== undefined) params.set('smoke', query.smoke ? '1' : '0');
  if (query.mission !== undefined) params.set('mission', query.mission ? '1' : '0');
  if (query.autoFix === true) params.set('autoFix', '1');
  return params;
}

export const api = {
  login: (username: string, password: string) =>
    call<{ user: User }>('/auth/login', json({ username, password })),

  /** maxihan 계정(SSO) 출입증이면 Auth_platform 세션까지 끊을 주소가 온다. 비밀번호 로그인 · 옛 출입증은 빈 답(204)이다 (도메인/인증 §7) */
  logout: () => call<{ redirect?: string } | undefined>('/auth/logout', { method: 'POST' }),

  /** 로그인 화면이 그릴 모양 — maxihan 계정 버튼인가, 아이디 · 비밀번호 칸인가 (도메인/인증 §8.6) */
  methods: () => call<{ sso: boolean }>('/auth/methods'),

  me: () => call<{ user: User }>('/auth/me'),

  /** 승인 대기 계정을 만든다. 세션은 안 생긴다 — 운영자가 수락해야 로그인된다 (도메인/인증 §7) */
  signup: (body: { username: string; displayName: string; password: string }) =>
    call<{ status: 'PENDING' }>('/auth/signup', json(body)),

  /** 본인 비밀번호를 바꾼다. 세션은 그대로다 — 다시 로그인하게 하지 않는다 (도메인/인증 §8.6) */
  changePassword: (body: { currentPassword: string; newPassword: string }) =>
    call<void>('/auth/password', json(body)),

  cases: (query: CaseQuery) => {
    const params = 케이스조건(query);
    params.set('page', String(query.page ?? 1));
    return call<CasePage>(`/catalog/cases?${params.toString()}`);
  },

  /** 목록과 같은 조건의 케이스 전부를 엑셀로 받는다. 쪽은 없다 (도메인/카탈로그 §7 `GET /api/catalog/export`) */
  caseExport: (query: CaseQuery) => 파일받기(`/catalog/export?${케이스조건(query).toString()}`),

  caseOf: (tcId: string) => call<CaseRow>(`/catalog/cases/${encodeURIComponent(tcId)}`),

  /** 같은 케이스 상세에 ?autoFix=1 을 붙여 「자동 수정 기록」 재료를 싣는다 — 목록 줄의 autoFix 보다 칸이 많다 (도메인/BTS §7) */
  caseFix: (tcId: string) => call<{ autoFix?: 자동수정상세 | null }>(`/catalog/cases/${encodeURIComponent(tcId)}?autoFix=1`),

  // 지금 보는 서비스 것만 받는다 — 다른 서비스의 경고가 목록에 섞이지 않게 (도메인/카탈로그 §7)
  lastScan: (service: string) => call<LastScan | null>(`/catalog/scan?service=${encodeURIComponent(service)}`),

  rescan: (service: string) => call<LastScan>(`/catalog/scan?service=${encodeURIComponent(service)}`, { method: 'POST' }),

  source: (tcId: string, line: number) =>
    call<SourceExcerpt>(`/cases/${encodeURIComponent(tcId)}/source?line=${line}`),

  lastByCase: () => call<{ items: LastResult[] }>('/runs/last-by-case'),

  /**
   * 케이스 한 건의 이력 (SPEC §7).
   *
   * **목록이 부르지 않는다.** 사람이 상세를 폈을 때만 부른다 —
   * 목록에서 케이스마다 부르면 §8.1 의 「이력을 따로 부르지 않는다」를 어긴다
   */
  caseHistory: (tcId: string) => call<Paged<HistoryRow>>(`/cases/${encodeURIComponent(tcId)}/history`),

  /** 서비스를 가로지른 품질 현황. `only=running` 이면 실행 중 줄만 온다. `service` 는 서비스 번호 · `days` 는 7 · 14 · 30 · `project` 는 프로젝트 번호 (도메인/리포팅 §7 · §8.12) */
  dashboard: <무엇 extends 'running' | undefined = undefined>(
    tz: string,
    only?: 무엇,
    조건: { service?: number; days?: number; project?: number } = {},
  ) => {
    const 쿼리 = new URLSearchParams({ tz });
    if (only === 'running') 쿼리.set('only', 'running');
    if (조건.service !== undefined) 쿼리.set('service', String(조건.service));
    if (조건.days !== undefined) 쿼리.set('days', String(조건.days));
    if (조건.project !== undefined) 쿼리.set('project', String(조건.project));
    return call<무엇 extends 'running' ? Pick<대시보드응답, 'running'> : 대시보드응답>(`/dashboard?${쿼리.toString()}`);
  },

  runs: (service: string, page: number, 조건: RunQuery = {}) => {
    const params = new URLSearchParams({ service, page: String(page) });
    if (조건.q !== undefined && 조건.q !== '') params.set('q', 조건.q);
    if (조건.state !== undefined) params.set('state', 조건.state);
    if (조건.env !== undefined && 조건.env !== '') params.set('env', 조건.env);
    if (조건.kind !== undefined) params.set('kind', 조건.kind === 'UI' ? 'ui' : 'fn');
    if (조건.origin !== undefined) params.set('origin', 조건.origin);
    if (조건.days !== undefined) params.set('days', String(조건.days));
    return call<Paged<RunListRow> & { summary: RunTally }>(`/runs?${params.toString()}`);
  },

  run: (runId: number) =>
    call<RunSummary & { items: RunItemSummary[]; evidence: EvidenceRow[]; apiDocVersion?: number | null; apiDocNote?: 'DIFFERS' | 'FETCH_FAILED' | null; installedApps?: 폰에깔린앱[]; mobileDevices?: string[]; devices?: string[]; deviceSerials?: string[]; autoFixedCases?: string[] }>(
      `/runs/${runId}`,
    ),

  /** 그 실행의 앞뒤 실행 번호 — 조건글은 실행 기록 목록에 걸어 둔 조건(`q=…&state=…`) 그대로다 (도메인/실행 §7 `GET /api/runs/:runId/neighbors`) */
  runNeighbors: (runId: number, query: string) => call<{ prev: number | null; next: number | null }>(`/runs/${runId}/neighbors${query === '' ? '' : `?${query}`}`),

  /** 직전 실행과 비교한 결과. 실행 상세 응답과 별개의 조회다 (SPEC §7) */
  insights: (runId: number) => call<RunInsights>(`/runs/${runId}/insights`),

  /** 지금 도는 절차들. 상세 조회와 별개다 — 상세는 DB 를, 이쪽은 러너의 지금을 본다 (SPEC §7) */
  progress: (runId: number) => call<{ items: 항목진행[]; remainingMs: number | null }>(`/runs/${runId}/progress`),

  /** 도는 정식 실행 항목의 장면 한 장 주소 — 화면 카드가 되풀이해 받는다 (도메인/실행 §7) */
  itemLive: (runId: number, historyId: number) => `/api/runs/${runId}/items/${historyId}/live`,
  /** 도는 윈도우 PC 항목의 화면 영상 흐름 주소 — 장면 사진 대신이다 (도메인/게임 §3.10 「증적 · 결과」) */
  itemPcScreen: (runId: number, historyId: number) => `/api/runs/${runId}/items/${historyId}/pc-screen`,

  /** 본문 위 알림 줄과 서랍의 재료. 서비스 고르개와 상관없이 볼 수 있는 서비스 전체다 */
  notifications: () => call<NoticeResponse>('/notifications'),

  /** 증적을 만든다. 실행까지 등급부터다 (SPEC §3.5) */
  makeEvidence: (runId: number, format: string) =>
    call<EvidenceRow>(`/runs/${runId}/evidence`, json({ format })),

  /** 만든 문서를 받는 주소. 받기는 보기만 등급도 할 수 있다 (SPEC §3.5) */
  evidenceUrl: (id: number) => `/api/evidence/${id}`,

  item: (runId: number, historyId: number) => call<RunItemPage>(`/runs/${runId}/items/${historyId}`),

  /** 끝난 실행의 확정 실패를 케이스 카드로 쪽 단위로 준다. 디바이스 거르기는 서버가 한다 (SPEC §7) */
  /** 자동수정만 이면 「수정 후 통과」 카드만 — autoFixCount 는 그 조건을 뺀 셈이다 (도메인/BTS §7) */
  /** btsReviewUrl 은 Issue Bunker 에서 판정할 이슈 목록 주소다. 잇지 않았거나 "QA 검토" 짝이 비면 없다 (도메인/리포팅 §7) */
  failures: (runId: number, page: number, platform?: Platform, 자동수정만 = false, tc?: string) =>
    call<Paged<FailureCase> & { autoFixCount?: number; btsReviewUrl?: string }>(
      `/runs/${runId}/failures?page=${page}${platform === undefined ? '' : `&platform=${platform}`}${자동수정만 ? '&autoFix=1' : ''}${tc === undefined ? '' : `&tc=${encodeURIComponent(tc)}`}`,
    ),
  /** 그만둔 BTS 등록을 처음부터 다시 보낸다 (도메인/BTS §7) */
  resendBts: (runId: number, tcId: string, env: string) => call<void>(`/runs/${runId}/bts/resend`, json({ tcId, env })),

  createRun: (body: {
    /** 대상 서버 키. **기본값을 두지 않는다** — 안 고르면 빈 칸이 아니라 틀린 값이 증적에 남는다 (SPEC §8.2) */
    env: string;
    /** 회차 수. 요청 최상위에 하나다 (SPEC §3.2) */
    repeat?: number;
    /** 끝났을 때 Slack 으로 알릴지. 기본 꺼짐 (SPEC §8.9) */
    notifySlack?: boolean;
    /** 「실패 N건 다시 실행」의 원래 실행. 그 실행에서 실패한 케이스만 담아야 한다 — 아니면 400 BAD_RERUN (도메인/실행 §7) */
    rerunOf?: number;
    /** android 항목을 나눠 실행할 Device VISION 디바이스(serial). 안 실으면 서버가 비어 있는 디바이스 1대(멀티 디바이스 케이스가 들면 2대)를 쓴다 (도메인/실행 §7) */
    devices?: string[];
    items: RunRequestItem[];
    // 실행자는 싣지 않는다. 로그인한 세션에서 서버가 채운다 —
    // 보내는 쪽이 정할 수 있으면 아무 이름이나 적을 수 있어 증적이 증적이 아니게 된다 (SPEC §3.5)
  }) => call<{ runId: number; attachedTo?: number | null }>('/runs', json(body)),

  /** 대기 중인 것과 돌고 있는 것을 둘 다 끊는다 (SPEC §8.3) */
  abortRun: (runId: number) => call<{ aborted: number }>(`/runs/${runId}/abort`, { method: 'POST' }),

  /** 실행 기록에 남기지 않는 테스트 실행. 서버 러너에서 돈다. 이미 하나 돌면 409 TRIAL_BUSY */
  startTrial: (tcId: string, body: TrialRequest) =>
    call<{ trialId: string }>(`/cases/${encodeURIComponent(tcId)}/test-run`, json(body)),

  getTrial: (tcId: string, trialId: string) =>
    call<TrialState>(`/cases/${encodeURIComponent(tcId)}/test-run/${encodeURIComponent(trialId)}`),

  /** 시작한 사람만 멈춘다. 이미 끝났으면 오류가 아니라 false — 끝나는 것과 누르는 것이 겹친다 (도메인/실행 §7 「케이스 테스트 실행」) */
  abortTrial: (tcId: string, trialId: string) =>
    call<{ aborted: boolean }>(`/cases/${encodeURIComponent(tcId)}/test-run/${encodeURIComponent(trialId)}/abort`, { method: 'POST' }),

  /** 실행 창의 디바이스 대수 범위 — 고른 케이스로 묶음을 세기만 하고 실행을 만들지 않는다 (도메인/실행 §7 `POST /api/runs/device-range`) */
  deviceRange: (env: string, tcIds: string[]) => call<대수범위>('/runs/device-range', json({ env, items: tcIds.map((tcId) => ({ tcId })) })),

  /** 지금 이 케이스 한 건을 걸면 붙을 실행 — 정식 실행 시작 확인 창 (도메인/실행 §7 `rerun-target` · §8.10) */
  rerunTarget: (tcId: string, env: string, platforms: Platform[], mobileOn: 모바일위치 = 'server') =>
    call<{ target: { runId: number; title: string; startedAt: string } | null }>(
      `/cases/${encodeURIComponent(tcId)}/rerun-target?${new URLSearchParams({ env, platforms: platforms.join(','), mobileOn }).toString()}`,
    ),

  // 장면은 오른쪽 실시간 칸이 0.25초마다 직접 받는다. 글자만 돌려준다
  trialLive: (tcId: string, trialId: string) => `/api/cases/${encodeURIComponent(tcId)}/test-run/${encodeURIComponent(trialId)}/live`,
  trialPcScreen: (tcId: string, trialId: string) => `/api/cases/${encodeURIComponent(tcId)}/test-run/${encodeURIComponent(trialId)}/pc-screen`,

  paramSets: (tcId: string) => call<{ items: ParamSetRow[] }>(`/cases/${encodeURIComponent(tcId)}/param-sets`),

  saveParamSet: (tcId: string, body: { name: string; params: Record<string, unknown>; expected: Record<string, unknown> }) =>
    call<ParamSetRow>(`/cases/${encodeURIComponent(tcId)}/param-sets`, json(body)),

  deleteParamSet: (id: number) => call<void>(`/param-sets/${id}`, { method: 'DELETE' }),

  /** 모든 칸이 코드 기본값과 같으면 서버가 행을 지우고 null 을 준다. 안 보낸 비밀값 칸은 앞 저장값을 이어받는다 */
  saveInput: (tcId: string, body: { params: Record<string, unknown>; expected: Record<string, unknown> }) =>
    call<SavedInput | null>(`/cases/${encodeURIComponent(tcId)}/saved-input`, { ...json(body), method: 'PUT' }),

  clearInput: (tcId: string) => call<void>(`/cases/${encodeURIComponent(tcId)}/saved-input`, { method: 'DELETE' }),

  /** device 2 는 멀티 디바이스 케이스가 실패한 절차에서 둘째 디바이스를 찍은 사진이다 (도메인/러너 §5.2 "멀티 디바이스 케이스") */
  screenshot: (runId: number, historyId: number, seq: number, device?: 2) => `/api/screenshots/${runId}/${historyId}/${seq}.png${device === 2 ? '?device=2' : ''}`,
  farmFile: (runId: number, historyId: number, name: string) =>
    `/api/runs/${runId}/items/${historyId}/farm/${encodeURIComponent(name)}`,
  farmVideo: (runId: number, historyId: number) => `/api/runs/${runId}/items/${historyId}/farm-video`,

  // 작성 대기줄 (SPEC §7 · 도메인/작성 §7). 넣기·읽기는 화면이 부르고
  // 집기·단계·끝내기는 맥이 부른다 — 화면은 그 넷을 안 부른다
  authoringRequests: (service: string, page: number) =>
    call<{ items: AuthoringListRow[]; total: number; page: number; pageSize: number }>(
      `/authoring/requests?service=${encodeURIComponent(service)}&page=${page}`,
    ),

  authoringRequest: (service: string, id: number) =>
    call<AuthoringRow>(`/authoring/requests/${id}?service=${encodeURIComponent(service)}`),

  /**
   * 요청자는 싣지 않는다. 로그인한 세션에서 서버가 채운다 (도메인/작성 §7).
   * AUTHOR 는 DRAFT 로 선다 — 파일을 다 올린 뒤 `submitAuthoringRequest` 로 줄에 세운다
   */
  createAuthoringRequest: (
    service: string,
    body:
      | { kind: 'AUTHOR'; figma: string[]; compare?: true; env?: string; startUrl?: string; gamePads?: 패드[]; params?: { devices: string[] } }
      | { kind: 'AUTHOR'; figma: string[]; apiDoc: number; env: string }
      | { kind: 'RERUN'; sourceId: number; resume?: true }
      | { kind: 'AUTHOR'; continueFrom: number }
      | { kind: 'AUTHOR'; params: { funQa: true; maps: string[]; players: number[]; play?: false; replayOf?: number } },
  ) => call<{ id: number }>(`/authoring/requests?service=${encodeURIComponent(service)}`, json(body)),

  /** 게임 fun QA — 리포트(번호를 주면 그 측정, 없으면 가장 늦은 것)와 새 측정을 걸 수 있는지 (도메인/작성-통로 §7 `GET /api/authoring/funqa`) */
  getFunQa: (service: string, id?: number) => call<FunQa응답>(`/authoring/funqa?service=${encodeURIComponent(service)}${id === undefined ? '' : `&id=${String(id)}`}`),
  /** fun QA 측정 기록 — 최근 것부터 50개. 진행 중이면 stage 가 지금 단계다 (도메인/작성-통로 §7 `GET /api/authoring/funqa/runs`) */
  listFunQaRuns: (service: string, 리포트만 = false) => call<{ runs: FunQa실행[] }>(`/authoring/funqa/runs?service=${encodeURIComponent(service)}${리포트만 ? '&reports=1' : ''}`),

  /** 누르면 세울 남은 Fail 수정 케이스 · 대상 서버가 달라 다음으로 미룬 수 · 열린 작성이 있는지 (도메인/작성-케이스 "남은 Fail 수정" `GET /api/authoring/held-fail`) */
  getHeldFail: (service: string) =>
    call<{ cases: { tcId: string; name: string; reason: string; env: string }[]; rest: number; open: boolean }>(`/authoring/held-fail?service=${encodeURIComponent(service)}`),
  /** 위 cases 를 다시 수정하는 작성을 세운다. 열린 작성이 있으면 409 AUTHORING_OPEN · 대상이 없으면 409 NO_HELD_FAIL */
  startHeldFail: (service: string) => call<{ id: number; count: number }>(`/authoring/held-fail?service=${encodeURIComponent(service)}`, json({})),

  /** 파일 바이트를 그대로 보낸다. 이름은 본문에 자리가 없어 주소에 싣는다 */
  uploadAuthoringAsset: (service: string, id: number, file: File) =>
    call<{ id: number }>(
      `/authoring/requests/${id}/assets?service=${encodeURIComponent(service)}&name=${encodeURIComponent(file.name)}`,
      { method: 'POST', headers: { 'content-type': 'application/octet-stream' }, body: file },
    ),

  /** 본문이 없다. JSON 머리글을 달면 서버가 빈 JSON 이라며 400 을 낸다 — 그래서 json() 을 안 쓴다 */
  submitAuthoringRequest: (service: string, id: number) =>
    call<{ ok: true }>(`/authoring/requests/${id}/submit?service=${encodeURIComponent(service)}`, {
      method: 'POST',
    }),

  /** 본문이 없다 — submit 과 같은 이유로 json() 을 안 쓴다 */
  stopAuthoring: (service: string, id: number) =>
    call<{ status: 'STOPPED' | 'RUNNING' }>(`/authoring/requests/${id}/stop?service=${encodeURIComponent(service)}`, {
      method: 'POST',
    }),

  // 폐기한 요청은 서버 알림 목록에서 빠진다. 알림 줄은 20초마다 물어 그동안 「끝났습니다」가 남았다 — 바로 다시 묻게 알린다 (GAME-F2-17)
  discardAuthoring: (service: string, id: number) =>
    call<{ ok: true }>(`/authoring/requests/${id}/discard?service=${encodeURIComponent(service)}`, { method: 'POST' }).then((답) => {
      window.dispatchEvent(new Event(알림바뀜));
      return 답;
    }),

  authoringAssetUrl: (id: number, assetId: number) => `/api/authoring/requests/${id}/assets/${assetId}`,

  /**
   * 머지를 줄에 세운다 — **운영 계정만**.
   *
   * 경로가 갈린 이유는 등급 때문이다. 같은 경로에 `kind: 'MERGE'` 로 얹으면 등급이
   * **본문 값**에 따라 갈려야 하고, 그러려면 문이 본문을 읽어야 한다 (도메인/작성 §7).
   */
  createAuthoringMerge: (service: string, sourceId: number, env?: string) =>
    call<{ id: number }>(`/authoring/merges?service=${encodeURIComponent(service)}`, json({ sourceId, env })),

  /** 케이스 고치기 — 값과 동작만 보낸다. 코드는 작성 에이전트가 PR 로 고친다 (도메인/작성 §3.6 「★ 케이스 고치기」) */
  createAuthoringEdit: (service: string, edits: 고칠것[]) =>
    call<{ id: number }>(`/authoring/edits?service=${encodeURIComponent(service)}`, json({ edits })),

  /** 기획서대로 다시 쓰기 — dryRun 은 나눈 결과만 받고, 아니면 작성 요청을 세워 번호를 채워 받는다 (도메인/작성-케이스 「★ 기획서대로 다시 쓰기」) */
  authoringRewrite: (service: string, tcIds: string[], dryRun: boolean) =>
    call<나눈결과>(`/authoring/rewrites?service=${encodeURIComponent(service)}`, json({ tcIds, dryRun })),

  /** 보류 케이스 한 건의 입력을 통째로 바꾼다 — 값이거나 제거. 누가 · 언제는 서버가 붙인다 */
  putAuthoringHeld: (
    service: string,
    id: number,
    tcId: string,
    body: { params?: Record<string, AuthoringHeldValue>; expected?: Record<string, AuthoringHeldValue> } | { removed: true; later?: true },
  ) =>
    call<{ ok: true }>(`/authoring/requests/${id}/held/${encodeURIComponent(tcId)}?service=${encodeURIComponent(service)}`, {
      ...json(body),
      method: 'PUT',
    }),

  /** 겹친 케이스를 남기거나 뺀다 — 누가 · 언제는 서버가 붙인다. `id` 는 반영하려는 작성 실행 번호 */
  putAuthoringConflict: (service: string, id: number, tcId: string, action: AuthoringConflictAction) =>
    call<{ ok: true }>(`/authoring/requests/${id}/conflicts/${encodeURIComponent(tcId)}?service=${encodeURIComponent(service)}`, {
      ...json({ action }),
      method: 'PUT',
    }),

  deleteAuthoringConflict: (service: string, id: number, tcId: string) =>
    call<{ ok: true }>(`/authoring/requests/${id}/conflicts/${encodeURIComponent(tcId)}?service=${encodeURIComponent(service)}`, {
      method: 'DELETE',
    }),

  deleteAuthoringHeld: (service: string, id: number, tcId: string) =>
    call<{ ok: true }>(`/authoring/requests/${id}/held/${encodeURIComponent(tcId)}?service=${encodeURIComponent(service)}`, {
      method: 'DELETE',
    }),

  // 설정 (SPEC §7 · §8.8). 전부 운영(admin) 등급만 닿는다 — 서버 auth/gate.ts 가 막는다
  settingsProjects: () => call<{ items: SettingsProject[] }>('/settings/projects'),

  createProject: (name: string) => call<{ id: number }>('/settings/projects', json({ name })),

  updateProject: (id: number, body: { name: string; primaryServiceId?: number | null }) =>
    call<{ ok: true }>(`/settings/projects/${id}`, { ...json(body), method: 'PATCH' }),

  projectApiServers: (id: number) => call<{ items: SettingsApiServer[] }>(`/settings/projects/${id}/api-servers`),

  /** 준 호스트의 이름만 갈아 끼운다. 빈 이름은 지우기다 */
  saveProjectApiServers: (id: number, items: { host: string; name: string }[]) =>
    call<{ ok: true }>(`/settings/projects/${id}/api-servers`, { ...json({ items }), method: 'PUT' }),

  settingsServices: () => call<{ items: SettingsServiceRow[] }>('/settings/services'),

  createService: (body: {
    prefix: string;
    name: string;
    color: string;
    projectId: number;
    testsRepo: string;
    testsDir: string;
    envs: EnvInput[];
    slackWebhook?: string;
    figmaToken?: string;
    crawlExclude?: string[];
    /** 만들 때만 보낸다 — 고칠 때 보내면 400 KIND_IMMUTABLE. 안 보내면 SCREEN */
    kind?: 앱종류;
    /** 게임만 보낸다 — 게임이 아닌 종류가 보내면 400 NOT_GAME_SERVICE. 만든 뒤에는 바꿀 수 없다 */
    gamePlatform?: 게임플랫폼;
    /** API 종류만 받는다. API 가 아닌 종류가 보내면 400 NOT_API_SERVICE */
    apiDocPath?: string | null;
    apiDocEnv?: string | null;
  }) => call<{ id: number }>('/settings/services', json(body)),

  /**
   * 서비스를 고친다. **접두사는 안 보낸다** — 보내면 서버가 400 PREFIX_IMMUTABLE 을 낸다.
   * `tcId` 안에 이미 박혀 있어 바꾸면 기존 케이스가 어느 서비스 것도 아니게 된다 (SPEC §8.8)
   */
  updateService: (
    id: number,
    body: {
      name?: string;
      color?: string;
      /** 보내면 그 프로젝트로 옮긴다. 안 보내면 그대로 */
      projectId?: number;
      testsRepo?: string;
      testsDir?: string;
      isActive?: boolean;
      envs?: EnvInput[];
      /** 빈 글자를 보내면 알림을 끈다. 안 보내면 지금 것을 그대로 둔다 */
      slackWebhook?: string;
      /** 웹훅과 같다 — 빈 글자는 지우고, 안 보내면 그대로 둔다 */
      figmaToken?: string;
      /** 안 보내면 그대로 두고 `[]` 면 비운다 */
      crawlExclude?: string[];
      /** API 종류만. 안 보내면 그대로 두고 null 이면 비운다 */
      apiDocPath?: string | null;
      apiDocEnv?: string | null;
      /** 안 보내면 그대로 두고 `[]` 면 비운다 (도메인/BTS §7) */
      codeRepos?: { name: string; url: string }[];
      /** 「프로시저 작성」 스위치. 안 보내면 그대로 둔다. 켜는 것은 Android 앱 · 게임만이다 */
      procedureMode?: boolean;
    },
  ) => call<{ ok: true }>(`/settings/services/${id}`, { ...json(body), method: 'PATCH' }),

  settingsViewport: (id: number, env: string) =>
    call<ViewportScreens>(`/settings/services/${id}/viewport?env=${encodeURIComponent(env)}`),

  settingsUsers: () => call<{ items: UserRow[] }>('/settings/users'),

  /** 임시 비밀번호가 **이 응답에만** 있다. 다음부터는 다시 만들 수만 있다 (SPEC §8.8) */
  createUser: (body: {
    username: string;
    displayName: string;
    role: 등급;
    dashboard: 'none' | 'read';
    projects: 배정[];
  }) =>
    call<{ username: string; tempPassword: string }>('/settings/users', json(body)),

  updateUser: (
    username: string,
    body: {
      displayName?: string;
      role?: 등급;
      dashboard?: 'none' | 'read';
      isActive?: boolean;
      projects?: 배정[];
    },
  ) =>
    call<{ ok: true }>(`/settings/users/${encodeURIComponent(username)}`, {
      ...json(body),
      method: 'PATCH',
    }),

  /** 승인 대기 계정을 쓸 수 있게 한다. 권한은 수락하는 운영자가 정한다 (도메인/인증 §3.5) */
  approveUser: (username: string, body: { role?: 등급; dashboard: 'none' | 'read'; projects: 배정[] }) =>
    call<{ ok: true }>(`/settings/users/${encodeURIComponent(username)}/approve`, json(body)),

  /** 승인 대기 계정만 지운다 — 거절이다. 승인된 계정이면 서버가 409 로 돌려보낸다 */
  rejectUser: (username: string) =>
    call<void>(`/settings/users/${encodeURIComponent(username)}`, { method: 'DELETE' }),

  resetPassword: (username: string) =>
    call<{ tempPassword: string }>(`/settings/users/${encodeURIComponent(username)}/password`, {
      method: 'POST',
    }),

  /** 토큰이 **이 응답에만** 있다. 다시 발급하면 옛 토큰은 그 자리에서 죽는다 */
  issueAgentToken: (username: string) =>
    call<{ agentToken: string }>(`/settings/users/${encodeURIComponent(username)}/agent-token`, {
      method: 'POST',
    }),

  revokeAgentToken: (username: string) =>
    call<void>(`/settings/users/${encodeURIComponent(username)}/agent-token`, { method: 'DELETE' }),

  /** 사람이 고친 스모크 값. null 은 코드 값으로 되돌리기 (도메인/카탈로그 §7 `PUT /api/cases/:tcId/smoke`) */
  setSmoke: (tcId: string, smoke: boolean | null) =>
    call<void>(`/cases/${encodeURIComponent(tcId)}/smoke`, { ...json({ smoke }), method: 'PUT' }),

  /** 애플리케이션의 CI 토큰 (도메인/실행 §7 「빌드마다 돌리기」). 원문은 만들 때 응답에만 있다 */
  /** publicUrl 은 서버의 PLATFORM_PUBLIC_URL — CI 예시 주소의 바탕이다. 비었으면 null */
  serviceTokens: (serviceId: number) => call<{ tokens: CI토큰[]; publicUrl: string | null }>(`/settings/services/${serviceId}/tokens`),
  createServiceToken: (serviceId: number, name: string) =>
    call<{ tokenId: number; token: string }>(`/settings/services/${serviceId}/tokens`, json({ name })),
  revokeServiceToken: (serviceId: number, tokenId: number) =>
    call<void>(`/settings/services/${serviceId}/tokens/${tokenId}`, { method: 'DELETE' }),
};

/** CI 토큰 한 줄. createdBy 는 만든 사람의 지금 이름 · lastUsedAt 은 안 썼으면 null */
export interface CI토큰 {
  tokenId: number;
  name: string;
  createdBy: string;
  createdAt: string;
  lastUsedAt: string | null;
}

/** 실행의 앱 항목이 폰에서 읽은 앱 판 · 빌드 코드(versionCode) — 겹침 없이. 브라우저 실행은 [] (도메인/실행 §7 `GET /api/runs/:runId`) */
export interface 폰에깔린앱 {
  appVersion: string | null;
  appBuild: string | null;
}
