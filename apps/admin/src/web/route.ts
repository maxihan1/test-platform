// 주소창의 해시를 화면 한 개로 푼다. 서버 라우팅을 건드리지 않으려고 해시를 쓴다
// app.ts의 정적 서빙은 Phase 0가 고정한 공용 골격이라 history API용 되돌림 규칙을 넣을 수 없다

import { 게임시나리오인가, UI케이스인가 } from '@platform/kit/protocol';

import type { User } from './api.js';
import { 기능보나, 케이스서비스, type 기능 } from './role.js';

// 사이드바 하위 메뉴(UI 테스트 · 기능 테스트). 종류 없는 옛 주소는 기능이다 — 지금 케이스가 전부 기능이라서 (화면공통 §8 · PR #132)
export type 케이스종류 = 'UI' | 'FN';
const 종류글자: Record<string, 케이스종류> = { ui: 'UI', fn: 'FN' };
// 케이스 목록에는 옛 게임 미션(-GS-) 주소 `#/cases/gs` 가 하나 더 있다. 실행 종류로는 기능이라 실행 기록에는 따로 없다 (화면공통 §8 「자리 목록」 · 도메인/게임 "케이스 형태")
export type 목록종류 = 케이스종류 | 'GS';
const 목록종류글자: Record<string, 목록종류> = { ...종류글자, gs: 'GS' };
// 실행 기록에만 셋째 하위가 있다 — 케이스 목록에는 시나리오가 없다 (도메인/실행 §8.7)
export type 실행종류 = 케이스종류 | 'E2E';
const 실행종류글자: Record<string, 실행종류> = { ...종류글자, e2e: 'E2E' };

export type Route =
  | { name: 'dashboard' }
  | { name: 'login' }
  | { name: 'signup' }
  | { name: 'password' }
  /** 자리 — 설정 안에서 고른 것. 서비스 접두사 · `users` · `pending` · `new`. 없으면 첫 서비스다 (도메인/인증 §8.8) */
  | { name: 'settings'; 자리?: string }
  /** req — 「PRD 관리」에서 넘어온 요구 번호. 그 요구를 덮는 케이스만 거른다 (도메인/카탈로그 §8.1 「맥락」) */
  | { name: 'cases'; kind: 목록종류; req?: string }
  | { name: 'setup'; tcId: string }
  | { name: 'runs'; kind: 실행종류 }
  | { name: 'scenarios' }
  /** 새 시나리오 마법사. 빈 조립 화면은 scenarioNewBuild 다 (도메인/시나리오 §8.11 「마법사」) */
  | { name: 'scenarioNew' }
  | { name: 'scenarioNewBuild' }
  | { name: 'scenario'; id: number }
  /** 호환성 테스트 — 세트 목록과 세트 하나. 새 세트는 `new` 다 (도메인/호환성 §8.17) */
  | { name: 'compatSets' }
  | { name: 'compatSet'; id: number | 'new' }
  /** 실행 기록 › 호환성과 실행 하나의 결과(도는 중이면 실행 창이 같이 뜬다) (도메인/호환성 §8.17 ④ · ⑤) */
  | { name: 'compatRuns' }
  | { name: 'compatRun'; runId: number }
  /** 성능 테스트 › 시나리오. 마법사는 새것과 고칠 것이 같은 화면이다 (도메인/성능 §8.14) */
  | { name: 'perfScenarios' }
  | { name: 'perfScenarioNew' }
  | { name: 'perfScenario'; id: number }
  /** 성능 테스트 › 페이지 성능. run — 실행 기록에서 넘어온 페이지 측정 번호(`?run=`). 없으면 가장 최근 측정 */
  | { name: 'perfPages'; run?: number }
  | { name: 'perfDevices'; run?: number }
  /** 실행 기록 › 성능과 실행 한 건(도는 중이면 실행 중, 끝났으면 결과 — 같은 주소) */
  | { name: 'perfRuns' }
  | { name: 'perfRun'; runId: number }
  /** 안정화 지표. run — 날짜 고르개로 고른 집계 줄(`?run=`). 없으면 가장 최근 집계 (도메인/안정화 §8.19) */
  | { name: 'stability'; run?: number; days?: 30 }
  /** 정기 실행 — 프로젝트 공통 세트 · 달력 (도메인/정기실행 §8.20) */
  /** project · on — 알림 서랍의 디바이스 예약 실패 줄이 그 프로젝트 · 날짜로 연다 (공통/5-화면공통 §8 "알림") */
  | { name: 'sched'; project?: number; on?: string }
  /** 결과 분석 › QA 리포트 — 화면 안 탭 둘이 주소다(`#/qa-reports` · `#/qa-reports/project`) (도메인/리포팅 §8.21 「자리」) */
  | { name: 'qaReports'; tab: 'app' | 'project' }
  /** QA 리포트 하나 — 버전마다 번호가 달라 주소가 곧 버전이다 (도메인/리포팅 §8.21 「자리」) */
  | { name: 'qaReport'; id: number }
  /** 프로젝트 QA 리포트 하나 — 만들 때마다 새 번호다 (도메인/리포팅 §8.21 「자리」) */
  | { name: 'qaProjectReport'; id: number }
  /** 안정화 지표 오류 상세. run — 목록에서 고른 날의 집계 줄(`?run=`). 없으면 그 종류가 남은 가장 최근 실행 (도메인/안정화 §8.19 「상세」) */
  | { name: 'stabilityError'; id: number; run?: number }
  /** reqId — 케이스 목록의 요구 번호에서 왔다. 그 항목을 펴서 보인다 */
  | { name: 'prd'; reqId?: string }
  | { name: 'prdGuide' }
  /** [PRD 관리] › [기능 그래프] — 기능 묶음 · 요구사항 · 케이스 관계 그림 (2026-12-18 사용자) */
  | { name: 'prdGraph' }
  /** [Fun QA] › [리포트] 목록 — 측정마다 한 줄 (2026-12-09 사용자) */
  | { name: 'funQa' }
  /** [Fun QA] › [측정] — 맵 · 인원 선택 · 진행 · 측정 기록 (2026-12-09 사용자) */
  | { name: 'funQaRun' }
  /** [Fun QA] › [리포트] 상세 — id 는 원래 측정 번호 */
  | { name: 'funQaReport'; id: number }
  /** [탐색적 테스트] › [탐색] · [결과] 와 결과 하나. 번호는 작성 요청 번호이고 finding 은 열 결함 의심이다 (도메인/탐색적테스트 §8.22) */
  | { name: 'explore' }
  | { name: 'exploreRuns' }
  | { name: 'exploreRun'; id: number; finding?: number }
  /** version — 작성 상세의 「API 문서 버전 N」 자료에서 왔다. 그 버전 원문을 펴서 보인다 (도메인/API §8.13) */
  | { name: 'apiDocs'; version?: number }
  | { name: 'authoring' }
  | { name: 'authoringItem'; id: number }
  | { name: 'run'; runId: number }
  | { name: 'item'; runId: number; historyId: number }
  | { name: 'unknown'; hash: string };

// 케이스 번호가 말하는 종류 — 서버 catalog/rules `tcId종류` 와 같은 함수다(kit 에 한 벌)
export { UI케이스인가 };

/**
 * 실행 결과 화면 주소. 결과 화면은 이 주소 하나다 — 실행 기록의 줄 · 알림 · 대시보드 · 다른 화면의 고리가 모두 이리로 온다 (도메인/실행 §8.7 「목록 화면과 결과 화면을 따로」).
 * `펼칠` 을 주면 그 케이스 줄이 펼쳐진 채 열린다 — 대시보드 · 항목 상세에서 원인까지 곧장 내려가려고 (도메인/실행 §8.3).
 * `목록` 은 실행 기록에서 넘어올 때 걸어 둔 조건이다 — 「← 실행 기록」과 「이전 · 다음 실행」이 그 조건을 쓴다
 */
export function 실행결과주소(runId: number, { 펼칠, 목록 }: { 펼칠?: string; 목록?: string } = {}): string {
  const 조건 = new URLSearchParams();
  if (펼칠 !== undefined) 조건.set('tc', 펼칠);
  if (목록 !== undefined && 목록 !== '') 조건.set('list', 목록);
  const 글 = 조건.toString();
  return 글 === '' ? `#/runs/${String(runId)}` : `#/runs/${String(runId)}?${글}`;
}

/**
 * 실행 기록에서 실행을 고른 옛 주소(`#/runs/fn?run=130&state=failed&tc=…` — 2026-11-24 전의 좌우 칸)를 결과 화면 주소로 옮긴다.
 * 이미 붙여 둔 고리가 썩지 않게 한다. 결과 화면의 칸(판정 · 디바이스 · 쪽 · 펼친 줄)은 그대로 넘기고 목록 조건은 `list=` 로 접는다. 고른 실행이 없으면 null
 */
export function 옛실행주소(조건: URLSearchParams): string | null {
  const run = 조건.get('run');
  if (run === null || !/^\d{1,10}$/.test(run)) return null;
  const 결과칸 = new Set(['tc', 'status', 'device', 'change', 'rowpage', 'open']);
  const 결과 = new URLSearchParams();
  const 목록 = new URLSearchParams();
  for (const [칸, 값] of 조건) {
    if (칸 === 'run') continue;
    (결과칸.has(칸) ? 결과 : 목록).set(칸, 값);
  }
  if (목록.toString() !== '') 결과.set('list', 목록.toString());
  const 글 = 결과.toString();
  return 글 === '' ? `#/runs/${run}` : `#/runs/${run}?${글}`;
}

/**
 * 케이스 목록에서 그 케이스 상세를 편 주소 (CaseListFilter 의 `case` 조건).
 * 그 번호로 찾아(`q`) 연다 — 목록은 받은 쪽 안에서만 연 줄을 찾아 첫 쪽(50건) 밖 케이스는 칸이 안 열렸다.
 * 번호의 접두사를 `service=` 로 단다 — 다른 애플리케이션을 고른 사람이 열어도 그 케이스의 애플리케이션으로 연다 (공통/5-화면공통 §8 「링크에 애플리케이션이 담긴다」)
 */
export const 케이스주소 = (tcId: string) => {
  const 번호 = encodeURIComponent(tcId);
  const 접두사 = 케이스서비스(tcId);
  const 앱 = 접두사 === null ? '' : '&service=' + encodeURIComponent(접두사);
  return `#/cases/${UI케이스인가(tcId) ? 'ui' : 게임시나리오인가(tcId) ? 'gs' : 'fn'}?q=${번호}&case=${번호}${앱}`;
};

/** 「PRD 관리」의 그 항목 주소. 거기서 묶음을 펴고 그 줄로 간다 (도메인/카탈로그 §8.1 「맥락」) */
export const PRD항목주소 = (reqId: string) => `#/prd/${encodeURIComponent(reqId)}`;

/**
 * 그 애플리케이션의 「결정 필요」 주소. 실패 카드는 다른 애플리케이션 실행에서도 판정하러 보낸다 — 띠로 열면 띠 애플리케이션의 결정 목록이라 그 실패가 없다.
 * 띠는 routeService.ts 주소의서비스 가 맞추고, 목록은 그 칸을 지금 애플리케이션으로 남긴다
 */
export const 결정필요주소 = (접두사: string) => `#/authoring?todo=1&service=${encodeURIComponent(접두사)}`;

/**
 * 주소 조각을 푼다. 깨진 % 형태(`%` · `%E0`)이면 null — 그 주소는 「없는 주소」다.
 * decodeURIComponent 가 던지면 그리는 도중이라 앱 전체가 빈 화면이 됐다 (2026-10-09 코드 검토)
 */
function 풀기(조각: string): string | null {
  try {
    return decodeURIComponent(조각);
  } catch (err) {
    if (err instanceof URIError) return null;
    throw err;
  }
}

export function route(hash: string): Route {
  // `?` 뒤는 목록 조건이다 — 화면을 고르지 않는다 (leaveGuard 주소고치기 · 공통/5-화면공통 §8 「화면을 오가도 하던 일이 풀리지 않는다」)
  const parts = hash.replace(/^#\/?/, '').split('?')[0]!.split('/').filter((part) => part !== '');

  if (parts.length === 1 && parts[0] === 'login') return { name: 'login' };
  if (parts.length === 1 && parts[0] === 'signup') return { name: 'signup' };
  if (parts.length === 1 && parts[0] === 'password') return { name: 'password' };
  if (parts.length === 1 && parts[0] === 'settings') return { name: 'settings' };
  // 고른 자리를 주소에 남긴다 — 새로고침 · 뒤로 가기에 서비스 고른 것이 풀리면 처음 서비스로 튄다
  if (parts.length === 2 && parts[0] === 'settings') {
    const 자리 = 풀기(parts[1]!);
    if (자리 !== null) return { name: 'settings', 자리 };
  }

  // 빈 주소는 집이다. 집이 대시보드가 된 뒤로 route 가 먼저 대시보드로 푼다 — 그 자리가 없는 사람은 `갈자리` 가 다음 집으로 보낸다
  if (parts.length === 0 || (parts.length === 1 && parts[0] === 'dashboard')) return { name: 'dashboard' };

  if (parts[0] === 'cases' && parts.length === 1) return { name: 'cases', kind: 'FN' };
  if (parts[0] === 'cases' && parts.length === 2 && 목록종류글자[parts[1]!] !== undefined) {
    return { name: 'cases', kind: 목록종류글자[parts[1]!]! };
  }

  if (parts[0] === 'cases' && parts.length === 4 && 목록종류글자[parts[1]!] !== undefined && parts[2] === 'req') {
    const req = 풀기(parts[3]!);
    if (req !== null) return { name: 'cases', kind: 목록종류글자[parts[1]!]!, req };
  }

  if (parts[0] === 'cases' && parts.length === 3 && parts[2] === 'run') {
    const tcId = 풀기(parts[1]!);
    if (tcId !== null) return { name: 'setup', tcId };
  }

  if (parts.length === 1 && parts[0] === 'prd') return { name: 'prd' };
  if (parts.length === 2 && parts[0] === 'prd' && parts[1] === 'guide') return { name: 'prdGuide' };
  if (parts.length === 2 && parts[0] === 'prd' && parts[1] === 'graph') return { name: 'prdGraph' };
  if (parts.length === 1 && parts[0] === 'funqa') return { name: 'funQa' };
  if (parts.length === 2 && parts[0] === 'funqa' && parts[1] === 'run') return { name: 'funQaRun' };
  if (parts.length === 2 && parts[0] === 'funqa' && /^\d+$/.test(parts[1]!)) return { name: 'funQaReport', id: Number(parts[1]) };
  if (parts[0] === 'explore') {
    if (parts.length === 1) return { name: 'explore' };
    if (parts.length === 2 && parts[1] === 'runs') return { name: 'exploreRuns' };
    if (parts.length === 3 && parts[1] === 'runs' && /^\d{1,10}$/.test(parts[2]!)) {
      const 의심 = new URLSearchParams(hash.split('?')[1] ?? '').get('finding') ?? '';
      return { name: 'exploreRun', id: Number(parts[2]), ...(/^\d{1,15}$/.test(의심) ? { finding: Number(의심) } : {}) };
    }
  }
  if (parts[0] === 'api' && parts[1] === 'docs') {
    if (parts.length === 2) return { name: 'apiDocs' };
    // 번호는 숫자 글자만 받는다 — 작성 상세와 같은 규칙
    if (parts.length === 3 && /^[1-9]\d{0,8}$/.test(parts[2]!)) return { name: 'apiDocs', version: Number(parts[2]) };
  }
  // PRD 항목 번호는 늘 `<접두사>-REQ-<3자리>` 다(도메인/작성 §3.6 「칸과 번호」). 그 밖의 형태는 없는 주소다
  if (parts.length === 2 && parts[0] === 'prd' && /^[A-Z][A-Z0-9]{0,11}-REQ-\d{3}$/.test(parts[1]!)) {
    return { name: 'prd', reqId: parts[1]! };
  }

  // 번호는 숫자 글자만 받는다. 서버도 같은 모양으로 거른다 (도메인/작성 §7) —
  // 문과 라우트가 다른 값을 읽으면 그 틈으로 남의 행을 부르는 주소가 만들어진다
  if (parts[0] === 'authoring') {
    if (parts.length === 1) return { name: 'authoring' };
    if (parts.length === 2 && /^\d{1,10}$/.test(parts[1]!)) {
      return { name: 'authoringItem', id: Number(parts[1]) };
    }
  }

  // 번호 규칙은 작성과 같다 — 서버도 열 자리 숫자 글자만 받는다 (도메인/시나리오 §7)
  if (parts[0] === 'scenarios') {
    if (parts.length === 1) return { name: 'scenarios' };
    if (parts.length === 2 && parts[1] === 'new') return { name: 'scenarioNew' };
    if (parts.length === 3 && parts[1] === 'new' && parts[2] === 'build') return { name: 'scenarioNewBuild' };
    if (parts.length === 2 && /^\d{1,10}$/.test(parts[1]!)) return { name: 'scenario', id: Number(parts[1]) };
  }

  // 번호 규칙은 E2E 시나리오와 같다 — 서버도 숫자 글자만 받는다 (도메인/호환성 §7)
  if (parts[0] === 'compat') {
    if (parts.length === 1) return { name: 'compatSets' };
    if (parts.length === 2 && parts[1] === 'new') return { name: 'compatSet', id: 'new' };
    if (parts.length === 2 && /^\d{1,10}$/.test(parts[1]!)) return { name: 'compatSet', id: Number(parts[1]) };
    if (parts.length === 3 && parts[1] === 'runs' && /^\d{1,10}$/.test(parts[2]!)) return { name: 'compatRun', runId: Number(parts[2]) };
  }

  // 번호 규칙은 E2E 시나리오와 같다 — 서버도 숫자 글자만 받는다 (도메인/성능 §7)
  if (parts[0] === 'perf' && parts[1] === 'scenarios') {
    if (parts.length === 2) return { name: 'perfScenarios' };
    if (parts.length === 3 && parts[2] === 'new') return { name: 'perfScenarioNew' };
    if (parts.length === 3 && /^\d{1,10}$/.test(parts[2]!)) return { name: 'perfScenario', id: Number(parts[2]) };
  }

  if (parts[0] === 'perf' && parts[1] === 'pages' && parts.length === 2) {
    // `?run=` 은 목록 조건과 달리 화면을 바꾼다 — 실행 기록에서 같은 화면의 다른 실행을 열 때 다시 그려야 해서 주소에서 푼다
    const 번호 = new URLSearchParams(hash.split('?')[1] ?? '').get('run');
    return 번호 !== null && /^\d{1,10}$/.test(번호) ? { name: 'perfPages', run: Number(번호) } : { name: 'perfPages' };
  }

  if (parts[0] === 'perf' && parts[1] === 'devices' && parts.length === 2) {
    // 페이지 성능과 같다 — 실행 기록에서 기기 실행을 누르면 `?run=` 으로 그 실행을 연다
    const 번호 = new URLSearchParams(hash.split('?')[1] ?? '').get('run');
    return 번호 !== null && /^\d{1,10}$/.test(번호) ? { name: 'perfDevices', run: Number(번호) } : { name: 'perfDevices' };
  }

  if (parts[0] === 'perf' && parts[1] === 'runs') {
    if (parts.length === 2) return { name: 'perfRuns' };
    if (parts.length === 3 && /^\d{1,10}$/.test(parts[2]!)) return { name: 'perfRun', runId: Number(parts[2]) };
  }

  if (parts[0] === 'sched' && parts.length === 1) {
    const 조건 = new URLSearchParams(hash.split('?')[1] ?? '');
    const project = 조건.get('project');
    const on = 조건.get('on');
    return {
      name: 'sched',
      ...(project !== null && /^\d{1,10}$/.test(project) ? { project: Number(project) } : {}),
      ...(on !== null && /^\d{4}-\d{2}-\d{2}$/.test(on) ? { on } : {}),
    };
  }

  if (parts[0] === 'qa-reports') {
    if (parts.length === 1) return { name: 'qaReports', tab: 'app' };
    if (parts.length === 2 && parts[1] === 'project') return { name: 'qaReports', tab: 'project' };
    if (parts.length === 2 && /^\d{1,10}$/.test(parts[1]!)) return { name: 'qaReport', id: Number(parts[1]) };
    if (parts.length === 3 && parts[1] === 'project' && /^\d{1,10}$/.test(parts[2]!)) return { name: 'qaProjectReport', id: Number(parts[2]) };
  }

  if (parts[0] === 'stability' && parts.length === 1) {
    // 고른 날과 30일 창은 주소에 남는다 — 다른 화면에 다녀와도 풀리지 않게 (공통/5-화면공통 §8 「화면을 오가도 하던 일이 풀리지 않는다」)
    const 조건 = new URLSearchParams(hash.split('?')[1] ?? '');
    const 번호 = 조건.get('run');
    return {
      name: 'stability',
      ...(번호 !== null && /^\d{1,10}$/.test(번호) ? { run: Number(번호) } : {}),
      ...(조건.get('days') === '30' ? { days: 30 as const } : {}),
    };
  }

  if (parts[0] === 'stability' && parts[1] === 'errors' && parts.length === 3 && /^\d{1,10}$/.test(parts[2]!)) {
    const 번호 = new URLSearchParams(hash.split('?')[1] ?? '').get('run');
    return { name: 'stabilityError', id: Number(parts[2]), ...(번호 !== null && /^\d{1,10}$/.test(번호) ? { run: Number(번호) } : {}) };
  }

  if (parts[0] === 'runs') {
    if (parts.length === 1) return { name: 'runs', kind: 'FN' };
    // 호환성은 케이스 실행 목록과 줄 모양이 달라 따로 선다 — 실행종류에 넣지 않는다 (도메인/호환성 §8.17 ⑤)
    if (parts.length === 2 && parts[1] === 'compat') return { name: 'compatRuns' };
    if (parts.length === 2 && 실행종류글자[parts[1]!] !== undefined) return { name: 'runs', kind: 실행종류글자[parts[1]!]! };

    const runId = Number(parts[1]);
    if (Number.isInteger(runId)) {
      if (parts.length === 2) return { name: 'run', runId };

      const historyId = Number(parts[3]);
      if (parts.length === 4 && parts[2] === 'items' && Number.isInteger(historyId)) {
        return { name: 'item', runId, historyId };
      }
    }
  }

  return { name: 'unknown', hash };
}

/**
 * 목록 화면이 어느 기능에 매였나. 목록만 띠의 서비스를 따른다.
 * 한 건 주소(실행·항목·실행 설정·작성 상세)는 그 건의 서비스가 따로 있어 화면이 판정한다 —
 * 띠로 가르면 B 서비스 실행 알림을 A 를 고른 채 열 때 판정 전에 집으로 튕긴다. 서버가 다시 막는다
 */
export const 기능자리: Partial<Record<Route['name'], 기능>> = {
  cases: 'cases',
  // 리포트는 작성 결과다 — 읽는 API 가 작성 read 라 화면도 작성 칸을 따른다 (도메인/게임 결정 42)
  funQa: 'authoring',
  // 표준 기획서는 작성 칸을 쓴다 (화면공통 §8 · 도메인/작성 §3.6 「★ 표준 기획서」)
  prd: 'authoring',
  prdGuide: 'authoring',
  prdGraph: 'authoring',
  // API 문서도 작성이 읽는 기준 문서다 (화면공통 §8 「자리 목록」)
  apiDocs: 'authoring',
  authoring: 'authoring',
  runs: 'runs',
  // 시나리오는 실행 칸을 쓴다 (도메인/시나리오 §7). 새 시나리오는 띠의 서비스에 만든다
  scenarios: 'runs',
  scenarioNew: 'runs',
  scenarioNewBuild: 'runs',
  // 성능 테스트도 실행 칸을 쓴다 (공통/5-화면공통 §8 「자리 목록」)
  perfScenarios: 'runs',
  perfScenarioNew: 'runs',
  perfPages: 'runs',
  perfDevices: 'runs',
  perfRuns: 'runs',
  // 안정화 지표도 실행 칸을 쓴다 (도메인/인증 §7 「등급으로 갈리는 자리」 안정화 두 줄)
  stability: 'runs',
  // 정기 실행도 실행 칸을 쓴다 — 프로젝트의 칸은 서버가 다시 본다 (도메인/정기실행 §7)
  sched: 'runs',
  // QA 리포트도 실행 칸을 쓴다 (도메인/인증 §7 「등급으로 갈리는 자리」 QA 리포트 줄들)
  qaReports: 'runs',
  // 리포트 하나(qaReport · qaProjectReport)는 그 리포트의 애플리케이션 · 프로젝트가 따로 있어 띠로 가르지 않는다 — 알림 · 공유 주소로 다른 애플리케이션 리포트를 연다. 서버가 다시 막는다
  stabilityError: 'runs',
  // 호환성은 실행 칸을 쓴다 (도메인/호환성 §7). 세트 주소는 `?service=` 로 그 세트의 애플리케이션을 담는다
  compatSets: 'runs',
  compatSet: 'runs',
  // 결과 한 건(compatRun)은 그 실행의 애플리케이션이 따로 있어 띠로 가르지 않는다 — 알림에서 다른 애플리케이션 실행을 열 수 있다. 서버가 다시 막는다
  compatRuns: 'runs',
  // 탐색적 테스트도 실행 칸을 쓴다. 결과 하나(exploreRun)는 compatRun 과 같은 이유로 띠로 가르지 않는다 (도메인/탐색적테스트 §8.22)
  explore: 'runs',
  exploreRuns: 'runs',
};

/**
 * 대시보드 자리가 있나. 고른 서비스가 아니라 배정 서비스 **전체**의 실행 칸을 본다 —
 * 여러 서비스를 가로지르는 화면이라 한 서비스의 칸으로 가르면 서비스를 바꿀 때 자리가 깜빡인다 (도메인/리포팅 §8.12)
 */
export function 대시보드보나(user: User | null): boolean {
  return user?.services.some((서비스) => 서비스.permissions.runs !== 'none') ?? false;
}

/**
 * 집. 사이드바 순서와 따로 정한다 (화면공통 §8 「자리 목록」 · 2026-10-13). 대시보드 → 케이스 → 작성 → 실행 기록 순이다.
 * PRD 관리는 같은 작성 칸이라 집이 되지 않는다 — 작성 칸이 있으면 테스트 작성이 집이다.
 *
 * 다 막혔으면 `#/cases` 로 둔다 — 그 사람에게는 껍데기가 「권한을 받지 않았습니다」를 덮어 그린다.
 */
export function 집(user: User, prefix: string | null): string {
  if (대시보드보나(user)) return '#/dashboard';
  const 순서: [기능, string][] = [['cases', '#/cases'], ['authoring', '#/authoring'], ['runs', '#/runs']];
  return 순서.find(([어느]) => 기능보나(user, prefix, 어느))?.[1] ?? '#/cases';
}

/**
 * 이 주소로 가도 되나. `none` 인 자리를 직접 치면 집으로 보낸다 (화면공통 §8).
 * 이유를 띄우지 않는다 — 서비스를 바꾸면 열릴 수 있는 자리라 안내보다 옮기는 편이 덜 헷갈린다
 */
export function 갈자리(hash: string, user: User, prefix: string | null): string {
  if (route(hash).name === 'dashboard') return 대시보드보나(user) ? hash : 집(user, prefix);
  const 어느 = 기능자리[route(hash).name];
  return 어느 === undefined || 기능보나(user, prefix, 어느) ? hash : 집(user, prefix);
}

/**
 * 로그인이 끝나면 어디로 돌려보낼까 (SPEC §8.6).
 *
 * 로그인 화면 자체를 기억하면 로그인 뒤 또 로그인 화면으로 간다. 가입 화면도 로그인한 사람에게는 쓸 데가 없다.
 */
export function 돌아갈자리(hash: string, user: User, prefix: string | null): string {
  const 이름 = route(hash).name;
  if (hash === '' || 이름 === 'login' || 이름 === 'signup') return 집(user, prefix);
  return 갈자리(hash, user, prefix);
}
