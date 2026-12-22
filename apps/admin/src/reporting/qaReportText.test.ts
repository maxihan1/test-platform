// QA 리포트 첫 장 글 — 시안 B 차례 · 빈 값 문구 · 기대 결과 변경 강조 (도메인/리포팅 §3.17)
import { describe, expect, it } from 'vitest';

import type { 리포트응답 } from './qaReportDoc.js';
import type { 변경사항 } from './qaReportChanges.js';
import type { 첫장 } from './qaReportSummary.js';
import { 디바이스이름, 첫장글, 결과글, type 덩이 } from './qaReportText.js';

const 첫장재료 = (changes: 변경사항 | null): 첫장 => ({
  kinds: ['FN', 'UI'],
  overview: {
    serviceName: '데모마켓 웹', env: 'qa', baseUrl: 'https://qa.demo.test', buildNo: '1.4.2', testsRepo: null,
    startedAt: '2026-11-12T01:00:00.000Z', finishedAt: '2026-11-12T02:30:00.000Z', performers: [{ username: 'kim', name: '김' }], runs: 2, running: 0,
  },
  results: {
    functional: [
      { kind: 'FN', result: { pass: 3, fail: 1, notRun: 0, blocked: 0, unconfirmed: 2 } },
      { kind: 'UI', result: { pass: 1, fail: 0, notRun: 0, blocked: 0, unconfirmed: 0 } },
      { kind: 'E2E', result: null },
    ],
    nonFunctional: [
      { kind: 'COMPAT', quality: 'COMPATIBILITY', result: null },
      { kind: 'PERF', quality: 'PERFORMANCE_EFFICIENCY', result: null },
      { kind: 'STAB', quality: 'RELIABILITY', result: null },
    ],
  },
  plan: { cases: [{ kind: 'FN', planned: 5, ran: 4, notIncluded: [{ tcId: 'DM-FN-005', name: '쿠폰' }], notRun: [] }], e2e: ['구매 흐름'], compat: [], perf: [] },
  failures: { counts: { PRODUCT: 0, TEST: 0, ENV: 0, UNCLASSIFIED: 1 }, items: [{ kind: 'FN', tcId: 'DM-FN-001', platform: 'desktop', runId: 7, class: 'UNCLASSIFIED', by: null, issueKey: null }] },
  previous: null,
  changes,
});

const 리포트 = (summary: 첫장, approval: 리포트응답['approval'] = null): 리포트응답 => ({
  id: 1, service: 'DM', env: 'qa', buildNo: summary.overview.buildNo, runId: null, perfRunId: null, version: 1, versions: [],
  summary, ai: null, runIds: [7], perfRunIds: [], funqaIds: [], performers: ['kim'], approval, updatedAt: '2026-11-12T02:31:00.000Z',
});

const 절들 = (덩이들: 덩이[]) => 덩이들.flatMap((d) => (d.형태 === '절' ? [d.글] : []));
const 글들 = (덩이들: 덩이[]) => 덩이들.flatMap((d) => (d.형태 === '글' ? [d.글] : d.형태 === '표' ? d.줄.flatMap((z) => z.칸) : []));

const 첫빌드: 변경사항 = { product: { linked: false }, requirements: null, tests: null, confirmed: [] };

describe('QA 리포트 첫 장 글', () => {
  it('시안 B 차례로 선다', () => {
    expect(절들(첫장글(리포트(첫장재료(첫빌드))))).toEqual(['1. 개요', '2. 결과 요약', '3. 변경 사항', '4. 계획 대비 차이', '5. 실패 분류', '6. 남은 리스크', '7. 승인']);
  });

  it('빌드 없는 리포트는 변경 사항 절이 없다', () => {
    expect(절들(첫장글(리포트(첫장재료(null))))).toEqual(['1. 개요', '2. 결과 요약', '3. 계획 대비 차이', '4. 실패 분류', '5. 남은 리스크', '6. 승인']);
  });

  it('앞 빌드가 없으면 요구사항 · 테스트는 「비교할 이전 빌드 없음」, Issue Bunker 를 안 이었으면 「Issue Bunker 미연결」', () => {
    const 글 = 글들(첫장글(리포트(첫장재료(첫빌드))));
    expect(글.filter((x) => x === '비교할 이전 빌드 없음')).toHaveLength(2);
    expect(글).toContain('Issue Bunker 미연결');
  });

  it('배포가 없으면 「연결된 배포 없음」, 테스트 버전이 없으면 「기록 없음」', () => {
    const 글 = 글들(첫장글(리포트(첫장재료({ ...첫빌드, product: { linked: true, deploys: [], issues: [] }, tests: { recorded: false } }))));
    expect(글).toContain('연결된 배포 없음');
    expect(글).toContain('기록 없음');
  });

  it('기대 결과가 바뀐 케이스를 따로 강조해 맨 앞에 두고, 이유가 없으면 「사유 기록 없음」 · PR 제목이 비면 번호와 주소만', () => {
    const 덩이들 = 첫장글(
      리포트(
        첫장재료({
          product: { linked: true, deploys: [{ buildNo: 'abc1234-1112', at: '2026-11-12T00:30:00.000Z' }], issues: [{ key: 'DM-12', type: 'BUG', title: null, prs: [{ number: 31, url: 'https://git.test/pr/31', title: '' }] }] },
          requirements: { from: 3, to: 4, added: [], changed: [{ reqId: 'DM-REQ-002', text: '비밀번호는 10자 이상' }], removed: [] },
          tests: {
            recorded: true, fromCommit: 'aaaaaaaaaa', toCommit: null, added: [], removed: [],
            modified: [
              { tcId: 'DM-FN-002', name: '이름', reason: { kind: 'EDIT', requestId: 5, issueKey: null, prUrl: null }, file: true, expected: false },
              { tcId: 'DM-FN-001', name: '가입', reason: null, file: false, expected: true },
            ],
          },
          confirmed: [],
        }),
      ),
    );
    const 테스트표 = 덩이들.find((d) => d.형태 === '표' && d.머리[0] === '구분' && d.머리[3] === '사유');
    expect(테스트표).toMatchObject({ 줄: [{ 칸: ['수정', 'DM-FN-001 가입', '기대 결과 변경', '사유 기록 없음'], 결: '강조' }, { 칸: ['수정', 'DM-FN-002 이름', '케이스 파일', '케이스 수정 요청 (작성 요청 #5)'] }] });
    expect(덩이들).toContainEqual({ 형태: '글', 글: '기대 결과가 변경된 케이스 1건', 결: '강조' });
    const 글 = 글들(덩이들);
    expect(글).toContain('#31\nhttps://git.test/pr/31');
    expect(글).toContain('제목 기록 없음');
    expect(글).toContain('테스트 커밋 aaaaaaa → 기록 없음');
    expect(글).toContain('PRD 버전 3 → 4');
    expect(덩이들).toContainEqual({ 형태: '절', 글: '3. 변경 사항', 접기: { 요약: '이슈 1 · 요구사항 1 · 케이스 2 (기대 결과 변경 1)' } });
    expect(덩이들).toContainEqual({ 형태: '절', 글: '4. 계획 대비 차이', 접기: { 요약: '실행에 안 담김 1 · 실행하지 않은 E2E 시나리오 1' } });
  });

  it('접힌 절 머리의 건수는 0 인 것을 빼고, 다 0 이면 「변경 없음」 · 「차이 없음」이다', () => {
    const 재료 = 첫장재료({ ...첫빌드, product: { linked: true, deploys: [], issues: [{ key: 'DM-12', type: 'BUG', title: null, prs: [] }] } });
    재료.plan = { cases: [], e2e: [], compat: [], perf: [] };
    const 덩이들 = 첫장글(리포트(재료));
    expect(덩이들).toContainEqual({ 형태: '절', 글: '3. 변경 사항', 접기: { 요약: '변경 없음' } });
    expect(덩이들).toContainEqual({ 형태: '절', 글: '4. 계획 대비 차이', 접기: { 요약: '차이 없음' } });
  });

  it('Blocked 는 Not tested 뒤 괄호로 세고 계획 대비 차이에 막은 케이스 번호를, 앞 흐름만 바뀐 케이스는 「선행 케이스 변경」으로 강조 없이 적는다', () => {
    const 재료 = 첫장재료({
      ...첫빌드,
      tests: {
        recorded: true, fromCommit: null, toCommit: null, added: [], removed: [],
        modified: [{ tcId: 'DM-FN-011', name: '본문', reason: null, file: true, expected: false, segment: true }],
        flowChanged: [{ tcId: 'DM-FN-012', name: '글자 수', reason: { kind: 'AUTHOR', requestId: 9, issueKey: null, prUrl: null } }],
      },
    });
    재료.results.functional[0] = { kind: 'FN', result: { pass: 3, fail: 1, notRun: 3, blocked: 2, unconfirmed: 1 } };
    재료.plan.cases[0]!.notRun = [
      { tcId: 'DM-FN-012', name: '글자 수', platform: 'android', cause: 'blocked', blockedBy: 'DM-FN-011' },
      { tcId: 'DM-FN-013', name: '게시', platform: 'android', cause: 'blocked', blockedBy: null },
    ];
    const 덩이들 = 첫장글(리포트(재료));
    const 글 = 글들(덩이들);
    expect(글).toContain('Pass 3 · Fail 1 · Not tested 3 (Blocked 2) · 그중 미확정 1건');
    expect(글).toContain('Not tested · Blocked 선행 케이스 DM-FN-011');
    expect(글).toContain('Not tested · Blocked');
    const 테스트표 = 덩이들.find((d) => d.형태 === '표' && d.머리[0] === '구분' && d.머리[3] === '사유');
    expect(테스트표).toMatchObject({ 줄: [{ 칸: ['수정', 'DM-FN-011 본문', '케이스 구간', '사유 기록 없음'] }, { 칸: ['선행 케이스 변경', 'DM-FN-012 글자 수', '—', '테스트 작성 (작성 요청 #9)'] }] });
    expect(테스트표?.형태 === '표' ? 테스트표.줄[1]!.결 : '표 없음').toBeUndefined();
  });

  it('이 칸 전에 굳힌 리포트(blocked · flowChanged 없음)는 괄호 · 선행 케이스 변경 줄 없이 그대로다', () => {
    const 재료 = 첫장재료({ ...첫빌드, tests: { recorded: true, fromCommit: null, toCommit: null, added: [], removed: [], modified: [] } });
    재료.results.functional[0] = { kind: 'FN', result: JSON.parse('{"pass":1,"fail":0,"notRun":2,"unconfirmed":0}') };
    const 글 = 글들(첫장글(리포트(재료)));
    expect(글).toContain('Pass 1 · Fail 0 · Not tested 2');
    expect(글).toContain('변경된 케이스 없음');
  });

  it('미확정 · 판정이 필요한 실패 · 승인 상태를 적는다', () => {
    const 글 = 글들(첫장글(리포트(첫장재료(첫빌드))));
    expect(글).toContain('Pass 3 · Fail 1 · Not tested 0 (그중 미확정 2건)');
    expect(글).toContain('판정이 필요한 실패 1건');
    expect(글).toContain('승인 전');
    expect(글).toContain('이번 빌드에 실행하지 않은 E2E 시나리오: 구매 흐름');
    const 승인 = 글들(첫장글(리포트(첫장재료(첫빌드), { by: 'lee', byName: '이', at: '2026-11-13T00:00:00.000Z', late: true, sha256: 'ab' })));
    expect(승인).toContain('승인됨 · 이 · 2026-11-13 09:00 · 버전 1 · 사후 승인');
  });

  it('안정화 줄은 세 겹이고 기록이 없으면 「이 빌드로 실행한 정기 실행 없음」', () => {
    expect(결과글({ kind: 'STAB', quality: 'RELIABILITY', result: null })).toBe('이 빌드로 실행한 정기 실행 없음');
    expect(
      결과글({
        kind: 'STAB', quality: 'RELIABILITY',
        result: { day: '2026-11-12', days: 3, passErrorCases: 2, cases: 5, residual: 3, newErrors: 1, reopened: 1, confirmed: 0, sources: [{ source: 'APP_CRASH', cases: 2 }, { source: 'APP_ANR', cases: 0 }] },
      }),
    ).toBe('판정은 통과했지만 오류가 난 케이스 2건 / 기록이 있는 케이스 5건 (3일 중 마지막 날 기준)\n크래시 발생 케이스 2건 · ANR 발생 케이스 0건\n잔여 오류 3 · 신규 1 · 재발 1 · 해결 확인 0');
  });

  it('남은 리스크는 줄마다 덩이 하나이고 두 묶음 머리를 작은 머리로, 사람이 고쳤으면 고친 사람을 적는다', () => {
    const 글 = '기능 리스크\n- 결제 실패 2건이 판정 전입니다 (DM-FN-012)\n비기능 리스크\n- 확인된 리스크 없음';
    const 남은 = (ai: 리포트응답['ai']) => {
      const 덩이들 = 첫장글({ ...리포트(첫장재료(첫빌드)), ai });
      const 앞 = 덩이들.findIndex((d) => d.형태 === '절' && d.글 === '6. 남은 리스크');
      return 덩이들.slice(앞 + 1, 덩이들.findIndex((d) => d.형태 === '절' && d.글 === '7. 승인'));
    };
    expect(남은({ first: 글, current: 글, editedBy: null, editedAt: null })).toEqual([
      { 형태: '글', 글: 'AI 작성', 결: '흐림' },
      { 형태: '글', 글: '기능 리스크', 결: '머리' },
      { 형태: '글', 글: '- 결제 실패 2건이 판정 전입니다 (DM-FN-012)' },
      { 형태: '글', 글: '비기능 리스크', 결: '머리' },
      { 형태: '글', 글: '- 확인된 리스크 없음' },
    ]);
    expect(남은({ first: 글, current: '고친 글', editedBy: '이', editedAt: '2026-11-13T00:00:00.000Z' })[0]).toEqual({
      형태: '글',
      글: 'AI 작성 · 수정됨 · 이 · 2026-11-13 09:00',
      결: '흐림',
    });
    expect(남은({ first: '', current: '직접 쓴 글', editedBy: '이', editedAt: '2026-11-13T00:00:00.000Z' })[0]).toEqual({
      형태: '글',
      글: '직접 작성 · 이 · 2026-11-13 09:00',
      결: '흐림',
    });
    expect(남은({ failed: true })).toEqual([{ 형태: '글', 글: 'AI 문단을 만들지 못했습니다', 결: '흐림' }]);
  });
});

describe('QA 리포트 디바이스 이름', () => {
  it('윈도우 PC 값은 원문이 아니라 화면과 같은 글자다', () => {
    expect(디바이스이름['windows-ps5']).toBe('Windows · PS5 패드');
    expect(디바이스이름.windows).toBe('Windows');
  });
});
