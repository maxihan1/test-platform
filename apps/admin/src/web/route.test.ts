// 주소 해시가 어떤 화면으로 풀리는지

import { describe, expect, it } from 'vitest';

import type { ServiceRow, User } from './api.js';
import type { 권한칸 } from './role.js';
import { route, 갈자리, 돌아갈자리, 집, 케이스주소 } from './route.js';

function 서비스(prefix: string, permissions: 권한칸): ServiceRow {
  return { id: 1, prefix, name: prefix, color: '#000000', projectId: 1, projectName: '데모마켓', envs: [], hasSlackWebhook: false, permissions };
}

function 사람(services: ServiceRow[]): User {
  return { username: 'kim', displayName: '김철수', role: 'member', dashboard: 'read', mustChangePassword: false, services };
}

const 다봄 = 사람([서비스('PAY', { cases: 'read', runs: 'read', authoring: 'read' })]);
// 케이스가 none 이라 집이 작성으로 내려간다
const 케이스없음 = 사람([서비스('PAY', { cases: 'none', runs: 'read', authoring: 'write' })]);
const 실행만 = 사람([서비스('PAY', { cases: 'none', runs: 'read', authoring: 'none' })]);
// 실행 칸 read 인 서비스가 없으면 대시보드 자리가 없다 (화면공통 §8)
const 대시보드없음 = 사람([서비스('PAY', { cases: 'read', runs: 'none', authoring: 'read' })]);
const 작성만 = 사람([서비스('PAY', { cases: 'none', runs: 'none', authoring: 'write' })]);

describe('route', () => {
  // 빈 주소는 집이다 — 집이 대시보드가 된 뒤로 route 가 먼저 대시보드로 푼다 (2026-10-07 사용자 · 화면공통 §8)
  it('빈 주소와 대시보드 주소는 대시보드다', () => {
    expect(route('')).toEqual({ name: 'dashboard' });
    expect(route('#/')).toEqual({ name: 'dashboard' });
    expect(route('#/dashboard')).toEqual({ name: 'dashboard' });
    expect(route('#/dashboard/x')).toMatchObject({ name: 'unknown' });
  });

  it('케이스 주소', () => {
    expect(route('#/cases')).toEqual({ name: 'cases', kind: 'FN' });
    // 사이드바 하위 메뉴 — 종류가 주소에 남아 새로고침에도 안 풀린다 (화면공통 §8 · PR #132)
    expect(route('#/cases/fn')).toEqual({ name: 'cases', kind: 'FN' });
    expect(route('#/cases/ui')).toEqual({ name: 'cases', kind: 'UI' });
    // 옛 게임 미션 주소 — 메뉴는 없어졌어도 -GS- 목록을 연다 (화면공통 §8 「자리 목록」)
    expect(route('#/cases/gs')).toEqual({ name: 'cases', kind: 'GS' });
    expect(route('#/cases/gs/req/BRP-REQ-001')).toEqual({ name: 'cases', kind: 'GS', req: 'BRP-REQ-001' });
    expect(route('#/cases/zz')).toMatchObject({ name: 'unknown' });
  });

  it('fun QA 리포트 목록 · 상세와 측정 주소', () => {
    expect(route('#/funqa')).toEqual({ name: 'funQa' });
    expect(route('#/funqa/16252')).toEqual({ name: 'funQaReport', id: 16252 });
    expect(route('#/funqa/run')).toEqual({ name: 'funQaRun' });
    expect(route('#/funqa/x')).toMatchObject({ name: 'unknown' });
  });

  it('탐색적 테스트의 탐색 · 결과 · 결과 하나 주소', () => {
    expect(route('#/explore')).toEqual({ name: 'explore' });
    expect(route('#/explore/runs')).toEqual({ name: 'exploreRuns' });
    // 이슈 본문의 링크 형태다 (도메인/탐색적테스트 §8.22)
    expect(route('#/explore/runs/17021?service=CAT&finding=3')).toEqual({ name: 'exploreRun', id: 17021, finding: 3 });
    expect(route('#/explore/runs/17021?service=CAT&finding=x')).toEqual({ name: 'exploreRun', id: 17021 });
    expect(route('#/explore/runs/x')).toMatchObject({ name: 'unknown' });
    expect(route('#/explore/17021')).toMatchObject({ name: 'unknown' });
  });

  it('`?` 뒤의 목록 조건은 화면을 고르지 않는다 (공통/5-화면공통 §8 「화면을 오가도 하던 일이 풀리지 않는다」)', () => {
    expect(route('#/cases/fn?q=로그인&page=2')).toEqual({ name: 'cases', kind: 'FN' });
    expect(route('#/cases/ui/req/ZCA-REQ-001?page=3')).toEqual({ name: 'cases', kind: 'UI', req: 'ZCA-REQ-001' });
    expect(route('#/authoring?page=2')).toEqual({ name: 'authoring' });
    expect(route('#/prd/ZCA-REQ-001?q=비밀번호')).toEqual({ name: 'prd', reqId: 'ZCA-REQ-001' });
  });

  it('케이스 실행 설정', () => {
    expect(route('#/cases/DEMO-003/run')).toEqual({ name: 'setup', tcId: 'DEMO-003' });
  });

  it('설정 안에서 고른 것이 주소에 남는다 — 새로고침에 첫 애플리케이션으로 튀지 않게 (도메인/인증 §8.8)', () => {
    expect(route('#/settings')).toEqual({ name: 'settings' });
    expect(route('#/settings/PAY')).toEqual({ name: 'settings', 자리: 'PAY' });
    expect(route('#/settings/users')).toEqual({ name: 'settings', 자리: 'users' });
    expect(route('#/settings/PAY/x')).toMatchObject({ name: 'unknown' });
  });

  it('깨진 % 형태 주소는 던지지 않고 없는 주소다 — 그리는 도중에 던지면 앱 전체가 빈 화면이 됐다', () => {
    expect(route('#/settings/%')).toMatchObject({ name: 'unknown' });
    expect(route('#/settings/%E0')).toMatchObject({ name: 'unknown' });
    expect(route('#/cases/%/run')).toMatchObject({ name: 'unknown' });
  });

  it('실행 묶음 목록과 실행 1건', () => {
    expect(route('#/runs')).toEqual({ name: 'runs', kind: 'FN' });
    expect(route('#/runs/ui')).toEqual({ name: 'runs', kind: 'UI' });
    expect(route('#/runs/fn')).toEqual({ name: 'runs', kind: 'FN' });
    expect(route('#/runs/123')).toEqual({ name: 'run', runId: 123 });
  });

  // 실행 기록 셋째 하위 메뉴 (도메인/실행 §8.7 · 화면공통 §8) — 시나리오 실행만 모아 본다
  it('실행 기록 E2E', () => {
    expect(route('#/runs/e2e')).toEqual({ name: 'runs', kind: 'E2E' });
  });

  // 자리 `E2E 테스트` (화면공통 §8 「자리 목록」 · 도메인/시나리오 §8.11)
  it('시나리오 목록 · 새 시나리오 · 시나리오 한 건', () => {
    expect(route('#/scenarios')).toEqual({ name: 'scenarios' });
    expect(route('#/scenarios/new')).toEqual({ name: 'scenarioNew' });
    expect(route('#/scenarios/new/build')).toEqual({ name: 'scenarioNewBuild' });
    expect(route('#/perf/scenarios')).toEqual({ name: 'perfScenarios' });
    expect(route('#/perf/scenarios/new')).toEqual({ name: 'perfScenarioNew' });
    expect(route('#/perf/scenarios/42')).toEqual({ name: 'perfScenario', id: 42 });
    expect(route('#/perf/scenarios/4x').name).toBe('unknown');
    expect(route('#/perf/pages')).toEqual({ name: 'perfPages' });
    expect(route('#/perf/pages?run=12')).toEqual({ name: 'perfPages', run: 12 });
    expect(route('#/perf/pages?run=1x')).toEqual({ name: 'perfPages' });
    // 안정화 지표 날짜 고르개도 `?run=` 이다 (도메인/안정화 §8.19 「머리」)
    // 정기 실행은 프로젝트 공통 한 화면이다 (도메인/정기실행 §8.20)
    expect(route('#/sched')).toEqual({ name: 'sched' });
    expect(route('#/sched/3').name).toBe('unknown');
    // QA 리포트는 화면 안 탭 둘이 주소다 (도메인/리포팅 §8.21 「자리」). 리포트 하나는 `#/qa-reports/<번호>` 다
    expect(route('#/qa-reports')).toEqual({ name: 'qaReports', tab: 'app' });
    expect(route('#/qa-reports?env=qa&approved=false')).toEqual({ name: 'qaReports', tab: 'app' });
    expect(route('#/qa-reports/project')).toEqual({ name: 'qaReports', tab: 'project' });
    expect(route('#/qa-reports/other').name).toBe('unknown');
    expect(route('#/qa-reports/31')).toEqual({ name: 'qaReport', id: 31 });
    expect(route('#/qa-reports/12345678901').name).toBe('unknown');
    expect(route('#/stability')).toEqual({ name: 'stability' });
    expect(route('#/stability?run=3044')).toEqual({ name: 'stability', run: 3044 });
    expect(route('#/stability?run=x')).toEqual({ name: 'stability' });
    expect(route('#/stability?run=3044&days=30')).toEqual({ name: 'stability', run: 3044, days: 30 });
    expect(route('#/stability?days=14')).toEqual({ name: 'stability' });
    expect(route('#/stability/errors/5?run=3044')).toEqual({ name: 'stabilityError', id: 5, run: 3044 });
    expect(route('#/stability/errors/5')).toEqual({ name: 'stabilityError', id: 5 });
    expect(route('#/stability/errors/x')).toEqual({ name: 'unknown', hash: '#/stability/errors/x' });
    expect(route('#/perf/pages/3').name).toBe('unknown');
    expect(route('#/perf/devices')).toEqual({ name: 'perfDevices' });
    expect(route('#/perf/devices?run=40')).toEqual({ name: 'perfDevices', run: 40 });
    expect(route('#/perf/devices?run=x')).toEqual({ name: 'perfDevices' });
    expect(route('#/perf/runs')).toEqual({ name: 'perfRuns' });
    expect(route('#/perf/runs/12')).toEqual({ name: 'perfRun', runId: 12 });
    expect(route('#/perf/runs/1x').name).toBe('unknown');
    expect(route('#/scenarios/12')).toEqual({ name: 'scenario', id: 12 });
  });

  // 자리 `호환성 테스트` (도메인/호환성 §8.17)
  it('호환성 세트 목록 · 새 세트 · 세트 한 건. 애플리케이션 칸(?service=)은 화면을 고르지 않는다', () => {
    expect(route('#/compat')).toEqual({ name: 'compatSets' });
    expect(route('#/compat/new?service=MKA')).toEqual({ name: 'compatSet', id: 'new' });
    expect(route('#/compat/7?service=MKA')).toEqual({ name: 'compatSet', id: 7 });
    expect(route('#/compat/7x').name).toBe('unknown');
    expect(route('#/compat/12345678901').name).toBe('unknown');
    expect(route('#/compat/runs/21107')).toEqual({ name: 'compatRun', runId: 21107 });
    expect(route('#/compat/runs/x').name).toBe('unknown');
    expect(route('#/runs/compat?service=DMA')).toEqual({ name: 'compatRuns' });
  });

  it('시나리오 번호는 열 자리 숫자 글자만 받는다. 서버도 같은 모양으로 거른다', () => {
    expect(route('#/scenarios/12a')).toMatchObject({ name: 'unknown' });
    expect(route('#/scenarios/12345678901')).toMatchObject({ name: 'unknown' });
  });

  it('항목 상세', () => {
    expect(route('#/runs/123/items/161')).toEqual({ name: 'item', runId: 123, historyId: 161 });
  });

  it('숫자가 아닌 실행 번호는 모르는 주소다', () => {
    expect(route('#/runs/abc')).toMatchObject({ name: 'unknown' });
    expect(route('#/runs/123/items/xyz')).toMatchObject({ name: 'unknown' });
  });

  it('모르는 주소는 그대로 알려 준다', () => {
    expect(route('#/nowhere')).toEqual({ name: 'unknown', hash: '#/nowhere' });
  });

  it('작성 줄 목록', () => {
    expect(route('#/authoring')).toEqual({ name: 'authoring' });
  });

  it('PRD 관리 — 요구 번호 형태면 그 항목을 펴서 연다', () => {
    expect(route('#/prd')).toEqual({ name: 'prd' });
    expect(route('#/prd/MKT-REQ-003')).toEqual({ name: 'prd', reqId: 'MKT-REQ-003' });
    expect(route('#/prd/1')).toEqual({ name: 'unknown', hash: '#/prd/1' });
    expect(route('#/prd/MKT-003')).toEqual({ name: 'unknown', hash: '#/prd/MKT-003' });
    expect(route('#/prd/guide')).toEqual({ name: 'prdGuide' });
    expect(route('#/prd/graph')).toEqual({ name: 'prdGraph' });
  });

  it('API 문서 — 버전 번호가 숫자면 그 버전을 펴서 연다', () => {
    expect(route('#/api/docs')).toEqual({ name: 'apiDocs' });
    expect(route('#/api/docs/3')).toEqual({ name: 'apiDocs', version: 3 });
    expect(route('#/api/docs/0')).toEqual({ name: 'unknown', hash: '#/api/docs/0' });
    expect(route('#/api/docs/3x')).toEqual({ name: 'unknown', hash: '#/api/docs/3x' });
  });

  it('케이스 목록 — 「PRD 관리」에서 넘어온 요구 번호로 거른다 · 옛 표 번호도 받는다', () => {
    expect(route('#/cases/fn/req/MKT-REQ-003')).toEqual({ name: 'cases', kind: 'FN', req: 'MKT-REQ-003' });
    expect(route('#/cases/ui/req/REQ-COM-006')).toEqual({ name: 'cases', kind: 'UI', req: 'REQ-COM-006' });
    expect(route('#/cases/zz/req/MKT-REQ-003')).toMatchObject({ name: 'unknown' });
  });

  it('작성 한 건 상세', () => {
    expect(route('#/authoring/12')).toEqual({ name: 'authoringItem', id: 12 });
  });

  it('작성 번호가 숫자가 아니면 모르는 주소다. 서버도 숫자 글자만 받는다', () => {
    expect(route('#/authoring/12a')).toEqual({ name: 'unknown', hash: '#/authoring/12a' });
  });

  it('로그인 화면', () => {
    expect(route('#/login')).toEqual({ name: 'login' });
  });

  it('비밀번호 변경 화면', () => {
    expect(route('#/password')).toEqual({ name: 'password' });
  });

  it('회원가입 화면', () => {
    expect(route('#/signup')).toEqual({ name: 'signup' });
  });

  it('회원가입 화면도 돌아갈 자리로 기억하지 않는다. 로그인한 사람에게는 집이다', () => {
    expect(돌아갈자리('#/signup', 다봄, 'PAY')).toBe('#/dashboard');
  });

  it('돌아갈 자리는 지금 주소다. 로그인이 끝나면 원래 가려던 화면으로 보낸다', () => {
    expect(돌아갈자리('#/runs/123', 다봄, 'PAY')).toBe('#/runs/123');
  });

  it('로그인 화면 자체는 돌아갈 자리로 기억하지 않는다. 기억하면 로그인 뒤 또 로그인 화면이다', () => {
    expect(돌아갈자리('#/login', 다봄, 'PAY')).toBe('#/dashboard');
  });

  it('빈 주소는 집으로 돌려보낸다', () => {
    expect(돌아갈자리('', 다봄, 'PAY')).toBe('#/dashboard');
    expect(돌아갈자리('', 대시보드없음, 'PAY')).toBe('#/cases');
  });

  it('집은 사이드바 순서와 따로 간다. 대시보드 → 케이스 → 작성 → 실행 기록 순이다', () => {
    expect(집(다봄, 'PAY')).toBe('#/dashboard');
    expect(집(케이스없음, 'PAY')).toBe('#/dashboard');
    expect(집(실행만, 'PAY')).toBe('#/dashboard');
    expect(집(대시보드없음, 'PAY')).toBe('#/cases');
    expect(집(작성만, 'PAY')).toBe('#/authoring');
  });

  it('대시보드 자리는 고른 애플리케이션이 아니라 배정 애플리케이션 전체의 실행 칸을 본다', () => {
    const 둘 = 사람([
      서비스('AAA', { cases: 'read', runs: 'none', authoring: 'none' }),
      서비스('BBB', { cases: 'read', runs: 'read', authoring: 'none' }),
    ]);
    expect(집(둘, 'AAA')).toBe('#/dashboard');
    expect(갈자리('#/dashboard', 둘, 'AAA')).toBe('#/dashboard');
    expect(갈자리('#/dashboard', 대시보드없음, 'PAY')).toBe('#/cases');
    expect(갈자리('', 대시보드없음, 'PAY')).toBe('#/cases');
  });

  it('다 막혔으면 집은 케이스로 둔다. 껍데기가 안내를 덮어 그린다', () => {
    expect(집(사람([]), null)).toBe('#/cases');
  });

  it('none 인 자리 주소를 직접 치면 집으로 보낸다', () => {
    expect(갈자리('#/cases', 케이스없음, 'PAY')).toBe('#/dashboard');
    expect(갈자리('', 케이스없음, 'PAY')).toBe('');
    expect(갈자리('#/cases', 작성만, 'PAY')).toBe('#/authoring');
    expect(갈자리('#/authoring', 실행만, 'PAY')).toBe('#/dashboard');
    expect(갈자리('#/prd', 실행만, 'PAY')).toBe('#/dashboard');
    expect(갈자리('#/prd', 작성만, 'PAY')).toBe('#/prd');
    expect(갈자리('#/prd/guide', 실행만, 'PAY')).toBe('#/dashboard');
    expect(갈자리('#/prd/guide', 작성만, 'PAY')).toBe('#/prd/guide');
    expect(갈자리('#/runs', 사람([서비스('PAY', { cases: 'read', runs: 'none', authoring: 'none' })]), 'PAY')).toBe('#/cases');
  });

  it('시나리오 목록과 새 시나리오는 실행 칸을 본다 (도메인/시나리오 §7 — 권한은 실행 칸)', () => {
    const 실행없음 = 사람([서비스('PAY', { cases: 'read', runs: 'none', authoring: 'none' })]);
    expect(갈자리('#/scenarios', 실행없음, 'PAY')).toBe('#/cases');
    expect(갈자리('#/scenarios/new', 실행없음, 'PAY')).toBe('#/cases');
    expect(갈자리('#/scenarios/new/build', 실행없음, 'PAY')).toBe('#/cases');
    expect(갈자리('#/perf/scenarios', 실행없음, 'PAY')).toBe('#/cases');
    expect(갈자리('#/scenarios', 실행만, 'PAY')).toBe('#/scenarios');
  });

  it('한 건 주소는 띠의 애플리케이션으로 가르지 않는다. 그 건의 애플리케이션은 화면이 안다', () => {
    const 둘 = 사람([
      서비스('AAA', { cases: 'read', runs: 'none', authoring: 'none' }),
      서비스('BBB', { cases: 'read', runs: 'read', authoring: 'read' }),
    ]);
    expect(갈자리('#/runs/5', 둘, 'AAA')).toBe('#/runs/5');
    expect(갈자리('#/runs/5/items/9', 둘, 'AAA')).toBe('#/runs/5/items/9');
    expect(갈자리('#/authoring/12', 둘, 'AAA')).toBe('#/authoring/12');
    expect(갈자리('#/scenarios/12', 둘, 'AAA')).toBe('#/scenarios/12');
    expect(갈자리('#/cases/BBB-001/run', 케이스없음, 'PAY')).toBe('#/cases/BBB-001/run');
  });

  it('권한이 있는 자리나 기능에 안 매인 주소는 그대로 둔다', () => {
    expect(갈자리('#/cases', 다봄, 'PAY')).toBe('#/cases');
    expect(갈자리('#/settings', 다봄, 'PAY')).toBe('#/settings');
    expect(갈자리('#/nowhere', 다봄, 'PAY')).toBe('#/nowhere');
  });

  it('로그인 뒤 돌아갈 자리도 같은 규칙을 따른다', () => {
    expect(돌아갈자리('#/cases', 케이스없음, 'PAY')).toBe('#/dashboard');
    expect(돌아갈자리('#/login', 케이스없음, 'PAY')).toBe('#/dashboard');
    expect(돌아갈자리('#/login', 작성만, 'PAY')).toBe('#/authoring');
    expect(돌아갈자리('', 실행만, 'PAY')).toBe('#/dashboard');
  });

  it('케이스 주소는 그 번호로 찾은 목록에서 상세 칸을 연다 — 케이스가 첫 쪽(50건) 밖이면 목록 쪽 안에 없어 칸이 안 열렸다', () => {
    expect(케이스주소('MKT-FN-051')).toBe('#/cases/fn?q=MKT-FN-051&case=MKT-FN-051&service=MKT');
    expect(케이스주소('MKT-UI-003')).toBe('#/cases/ui?q=MKT-UI-003&case=MKT-UI-003&service=MKT');
    expect(케이스주소('BRP-GS-004')).toBe('#/cases/gs?q=BRP-GS-004&case=BRP-GS-004&service=BRP');
  });
});
