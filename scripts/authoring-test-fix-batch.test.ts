// 테스트 수정 묶음의 에이전트 쪽 — 묶음 testFix 읽기 · 프롬프트 · PR 제목 · 시간 예산 · 파일마다 판정 · result.testFix · 공용 파일 검사 (도메인/BTS §3.12 "테스트 수정 묶음" 4 · 5 · 6 · §7)

import { mkdirSync, mkdtempSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { 케이스끝읽기 } from '../apps/admin/src/bts/gameFixShared.js';
import { 테스트수정결과맞나 } from '../apps/admin/src/bts/testFix.js';
import { 세지않을보류 } from './authoring-accept.js';
import { 반영계획만들기, 반영절, 테스트고침읽기, 테스트고침줄 } from './authoring-apply.js';
import { PR제목 } from './authoring-chain.js';
import { 공용파일결과 } from './authoring-check-test-fix.js';
import { 케이스경로 } from './authoring-fix-measure.js';
import type { 보고손 } from './authoring-io.js';
import { 남은예산줄, 대기더하기, 대기합ms, 예산감시, 예산끊김풀기, 자리실행중, 자리실행표시 } from './authoring-test-fix-budget.js';
import { 맡지않은실패, 파일판정하기, 파일판정줄 } from './authoring-test-fix-files.js';
import { 요약되받기, 테스트고침싣는손 } from './authoring-test-fix.js';

const 묶음 = {
  issues: [
    { issueKey: 'MDA-101', from: 'TEST_FIX', note: '## 수정 방향\n버튼 이름이 바뀌었어요' },
    { issueKey: 'MDA-102', from: 'SCREEN_RIGHT', note: '' },
  ],
  cases: [
    { issueKey: 'MDA-101', runId: 7, tcId: 'MDA-FN-001', env: 'qa', reqIds: ['MDA-REQ-001'] },
    { issueKey: 'MDA-101', runId: 7, tcId: 'MDA-FN-002', env: 'qa', reqIds: [] },
    { issueKey: 'MDA-102', runId: 8, tcId: 'MDA-FN-003', env: 'qa', reqIds: ['MDA-REQ-003'] },
  ],
};
const 요청 = { params: { prdApply: true, testFix: 묶음 } };

describe('묶음 testFix 읽기 · 프롬프트 · 제목', () => {
  it('issues 와 케이스마다 issueKey · reqIds 를 읽는다 — 이슈에 없는 키 · 모르는 from 이면 null', () => {
    expect(테스트고침읽기(요청)).toEqual({ ...묶음, note: '' });
    expect(테스트고침읽기({ params: { testFix: { ...묶음, cases: [{ ...묶음.cases[0], issueKey: 'MDA-999' }] } } })).toBeNull();
    expect(테스트고침읽기({ params: { testFix: { ...묶음, issues: [{ ...묶음.issues[0], from: 'FLAKY' }] } } })).toBeNull();
    expect(테스트고침읽기({ params: { testFix: { ...묶음, issues: [] } } })).toBeNull();
  });

  it('프롬프트에 이슈 · 예산(케이스 3건 × 6분 = 18분) · 공용 파일 금지 · 케이스마다 요구사항이 실린다 — note 원문은 싣지 않는다', () => {
    const 고침 = 테스트고침읽기(요청)!;
    const 계획 = 반영계획만들기({ version: 3, items: [] }, { version: 3, items: [] }, '', 'MDA', undefined, false, 고침);
    const 글 = 반영절({ 계획, 사본: '/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
    expect(글).toContain('MDA-101(테스트 수정) · MDA-102(화면이 맞음)');
    expect(글).toContain('케이스 3건 × 6분 = 18분');
    expect(글).toContain('helpers · pages · components');
    expect(글).toContain('- MDA-FN-003 — MDA-102 · 실행 RUN 8 에서 실패 · 대상 서버 qa · 요구사항 MDA-REQ-003');
    expect(글).not.toContain('버튼 이름이 바뀌었어요');
  });

  it('앱 묶음은 케이스 줄에 정식 실행 Fail 자료와 수정 전 실행 여부를 싣는다. 정하지 않은 케이스는 여부를 싣지 않는다', () => {
    const 고침 = 테스트고침읽기(요청)!;
    const 정함 = { ...고침, cases: 고침.cases.map((x, i) => (i === 0 ? { ...x, 먼저: null } : i === 1 ? { ...x, 먼저: '정식 실행 Fail 이유가 요소를 못 찾음' } : x)) };
    const 계획 = 반영계획만들기({ version: 3, items: [] }, { version: 3, items: [] }, '', 'MDA', undefined, false, 정함);
    const 글 = 반영절({ 계획, 사본: '/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
    expect(글).toContain('정식 실행 Fail 자료: /자료/traces/RUN7-MDA-FN-001.fail.json · 수정 전 실행: 안 함(정식 실행 Fail 자료로 바로 수정)');
    expect(글).toContain('RUN7-MDA-FN-002.fail.json · 수정 전 실행: 함(정식 실행 Fail 이유가 요소를 못 찾음)');
    expect(글).toMatch(/RUN8-MDA-FN-003\.fail\.json$/m);
  });

  it('고장 내 보기를 생략해도 되는 케이스는 케이스 줄에 그 확인 문장을 싣고, 규칙 줄이 생략 줄 형식을 알린다', () => {
    const 고침 = 테스트고침읽기(요청)!;
    const 정함 = { ...고침, cases: 고침.cases.map((x, i) => (i === 0 ? { ...x, 생략: '합계가 맞다' } : x)) };
    const 계획 = 반영계획만들기({ version: 3, items: [] }, { version: 3, items: [] }, '', 'MDA', undefined, false, 정함);
    const 글 = 반영절({ 계획, 사본: '/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
    expect(글).toContain('RUN7-MDA-FN-001.fail.json · 고장 내 보기 생략 가능: 수정 전 Fail "합계가 맞다"');
    expect(글).toMatch(/RUN7-MDA-FN-002\.fail\.json$/m);
    expect(글).toContain('`테스트 고침 고장 내 보기: <tcId> · 생략 · 수정 전 Fail "<확인 문장>"`');
  });

  it('앞 묶음 글(prior)이 있는 케이스는 케이스 줄에 표시만 하고 글은 apply.json 에만 둔다. 남은 예산으로 한 번 더 수정하는 규칙이 실린다', () => {
    const 앞글 = '시간 안에 수정하지 못했어요 — 대기 시간을 10초로 늘려 봤어요';
    const 고침 = 테스트고침읽기({ params: { testFix: { ...묶음, cases: 묶음.cases.map((x, i) => (i === 0 ? { ...x, prior: 앞글 } : x)) } } })!;
    expect(고침.cases[0]!.prior).toBe(앞글);
    const 계획 = 반영계획만들기({ version: 3, items: [] }, { version: 3, items: [] }, '', 'MDA', undefined, false, 고침);
    expect(계획.테스트고침?.cases[0]!.prior).toBe(앞글);
    const 글 = 반영절({ 계획, 사본: '/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
    expect(글).toMatch(/RUN7-MDA-FN-001\.fail\.json · 앞 묶음이 해 본 것 있음$/m);
    expect(글).toMatch(/RUN7-MDA-FN-002\.fail\.json$/m);
    expect(글).not.toContain('대기 시간을 10초로 늘려 봤어요');
    expect(글).toContain('테스트고침.cases[].prior');
    expect(글).toContain('"남은 예산 약 N분"이 6분 이상이면');
  });

  it('PR 제목은 이슈가 여럿이면 첫 이슈 외 N건, 하나면 이슈 키와 tcId 다', () => {
    expect(PR제목(7, 'MDA', 요청.params)).toBe('[Test Commander] 테스트 수정 · MDA-101 외 1건');
    expect(PR제목(7, 'MDA', { testFix: { issues: [묶음.issues[0]], cases: 묶음.cases.slice(0, 2) } })).toBe('[Test Commander] 테스트 수정 · MDA-101 · MDA-FN-001, MDA-FN-002');
  });

  it('PR 머리 줄은 이슈 키들과 기획서 변경 번호를 싣는다', () => {
    const 고침 = 테스트고침읽기(요청)!;
    expect(테스트고침줄(고침, '다시 돌림 1번(PC 1)', ['MDA-REQ-003'])).toBe(
      '테스트 고침: Issue Bunker MDA-101 · MDA-102 · RUN 7 · MDA-FN-001, RUN 7 · MDA-FN-002, RUN 8 · MDA-FN-003 · 다시 돌림 1번(PC 1) · 기획서 변경 1건(MDA-REQ-003)',
    );
  });
});

describe('시간 예산', () => {
  it('케이스 수 × 6분을 넘으면 끊는다 — 디바이스 할당 대기는 빼고 센다', () => {
    vi.useFakeTimers();
    try {
      const 임시 = mkdtempSync(join(tmpdir(), 'tfb-budget-'));
      let 지금 = 0;
      const 예산 = 예산감시({ 시작: 0, 케이스수: 2, 임시, 지금: () => 지금, 간격ms: 1000 });
      const 감 = 예산.붙이기({ 끊기: new AbortController().signal, 먹기: () => undefined });
      대기더하기(임시, 60_000);
      expect(대기합ms(임시)).toBe(60_000);
      지금 = 12 * 60_000 + 59_000;
      vi.advanceTimersByTime(1000);
      expect(예산.넘었나()).toBe(false);
      지금 = 13 * 60_000 + 1000;
      vi.advanceTimersByTime(1000);
      expect(예산.넘었나()).toBe(true);
      expect(감.끊기.aborted).toBe(true);
      expect(예산끊김풀기({ 코드: null, 마감으로끊김: true }, 예산)).toEqual({ 코드: 0, 마감으로끊김: true });
      expect(예산끊김풀기({ 코드: null }, 예산)).toEqual({ 코드: null });
      expect(예산끊김풀기({ 코드: null, 마감으로끊김: true }, undefined)).toEqual({ 코드: null, 마감으로끊김: true });
    } finally {
      vi.useRealTimers();
    }
  });

  it('브라우저 실행 자리 대기열에 서 있던 간격도 빼고 센다', () => {
    vi.useFakeTimers();
    try {
      const 임시 = mkdtempSync(join(tmpdir(), 'tfb-budget-'));
      let 지금 = 0;
      let 섰나 = false;
      const 예산 = 예산감시({ 시작: 0, 케이스수: 1, 임시, 자리대기: () => 섰나, 지금: () => 지금, 간격ms: 1000 });
      지금 = 60_000;
      vi.advanceTimersByTime(1000);
      섰나 = true;
      지금 = 150_000;
      vi.advanceTimersByTime(1000);
      expect(예산.넘었나()).toBe(false);
      섰나 = false;
      지금 = 449_000;
      vi.advanceTimersByTime(1000);
      expect(예산.넘었나()).toBe(false);
      지금 = 451_000;
      vi.advanceTimersByTime(1000);
      expect(예산.넘었나()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('자리를 쥐고 실행하는 동안만 실행 중이다 — 끄면 · 주인이 죽으면 아니다', () => {
    const 임시 = mkdtempSync(join(tmpdir(), 'tfb-run-'));
    expect(자리실행중(임시)).toBe(false);
    const 끄기 = 자리실행표시(임시);
    expect(자리실행중(임시)).toBe(true);
    끄기();
    expect(자리실행중(임시)).toBe(false);
    자리실행표시(임시, 2 ** 22 + 12345);
    expect(자리실행중(임시)).toBe(false);
    expect(자리실행중('/없는/자리')).toBe(false);
    expect(자리실행표시(undefined)).not.toThrow();
  });

  it('임시 자리가 없으면 대기를 적지 않는다', () => {
    expect(() => 대기더하기(undefined, 1000)).not.toThrow();
    expect(() => 대기더하기('/없는/자리', 1000)).not.toThrow();
  });

  it('간격마다 남은 예산을 임시 자리에 적고, 실행 명령이 끝에 찍을 줄로 읽는다. 넘으면 0분이다', () => {
    vi.useFakeTimers();
    try {
      const 임시 = mkdtempSync(join(tmpdir(), 'tfb-left-'));
      expect(남은예산줄(임시)).toBeUndefined();
      let 지금 = 0;
      const 예산 = 예산감시({ 시작: 0, 케이스수: 2, 임시, 지금: () => 지금, 간격ms: 1000 });
      지금 = 5 * 60_000 + 30_000;
      vi.advanceTimersByTime(1000);
      expect(남은예산줄(임시)).toBe('[테스트 고침] 남은 예산 약 6분');
      지금 = 13 * 60_000;
      vi.advanceTimersByTime(1000);
      expect(남은예산줄(임시)).toBe('[테스트 고침] 남은 예산 약 0분');
      예산.끄기();
      expect(readdirSync(임시)).toEqual(['fix-budget.txt']);
    } finally {
      vi.useRealTimers();
    }
    expect(남은예산줄(undefined)).toBeUndefined();
  });
});

const 케이스글 = (tcId: string, o: { 기대?: string; 확인?: number } = {}) =>
  [
    "import { defineCase, test, verify } from '@platform/kit';",
    `export const spec = defineCase({ tcId: '${tcId}', name: '주문', precondition: [], expected: null });`,
    `test(spec, async () => { ${Array.from({ length: o.확인 ?? 1 }, () => `await verify('합계', 합계, ${o.기대 ?? '3'});`).join(' ')} });`,
  ].join('\n');
const 고장 = (tcId: string, n = 1, m = 1) => `테스트 고침 고장 내 보기: ${tcId} · 고장 ${String(n)} · 그 자리 빨강 ${String(m)}`;
const 끝 = (tcId: string, o: string, note = '') => `테스트 고침 끝: ${tcId} · ${o}${note === '' ? '' : ` · ${note}`}`;
const 경로 = (t: string) => `tests/mda/${t}.spec.ts`;
const 생략줄 = (tcId: string) => `테스트 고침 고장 내 보기: ${tcId} · 생략 · 수정 전 Fail "합계"`;

describe('파일마다 판정', () => {
  const 고침 = 테스트고침읽기(요청)!;
  const 재기 = (뒤: Record<string, string>) => (tcId: string) => ({ 앞: 케이스글(tcId), 뒤: 뒤[tcId] ?? 케이스글(tcId), 경로: 경로(tcId) });

  it('마지막으로 수정한 뒤 실행한 기록이 없는 파일은 고장 줄이 맞아도 뺀다 — 일부러 낸 고장이 복원되지 않은 채 남았을 수 있다', () => {
    const 하나 = { ...고침, cases: 고침.cases.filter((c) => c.tcId !== 'MDA-FN-003') };
    const 판정 = 파일판정하기({
      고침: 하나,
      자식출력: [고장('MDA-FN-001', 2, 2), 고장('MDA-FN-002', 2, 2)].join('\n'),
      비밀: [],
      예산넘음: true,
      재기: 재기({}),
      바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-002')],
      기획서변경: [],
      실행안됨: (f) => f === 경로('MDA-FN-002'),
    });
    expect(판정.든케이스).toEqual(['MDA-FN-001']);
    expect(판정.files.find((f) => f.path === 경로('MDA-FN-002'))).toMatchObject({ outcome: 'DROPPED', why: 'BUDGET' });
    expect(판정.복원).toEqual([경로('MDA-FN-002')]);
    // 시간을 넘겨 끊긴 것이 아니면 디바이스를 못 써서 못 돌린 것이다. 이유를 시간 부족으로 적지 않는다
    const 못돌림 = 파일판정하기({ 고침: 하나, 자식출력: [고장('MDA-FN-001'), 생략줄('MDA-FN-002')].join('\n'), 비밀: [], 예산넘음: false, 재기: 재기({}), 바뀐: [경로('MDA-FN-002')], 기획서변경: [], 실행안됨: (f) => f === 경로('MDA-FN-002') });
    expect(못돌림.files.find((f) => f.path === 경로('MDA-FN-002'))).toMatchObject({ outcome: 'DROPPED', why: 'NOT_MEASURED' });
  });

  it('조건을 지킨 파일은 PR 에 넣고, 확인 문장이 준 파일은 빼고, 수정 전 Pass(FLAKY)는 파일 줄 없이 케이스 끝으로만 싣는다', () => {
    const 판정 = 파일판정하기({
      고침,
      자식출력: [끝('MDA-FN-001', 'FIXED', '버튼 이름'), 고장('MDA-FN-001'), 끝('MDA-FN-002', 'FIXED'), 고장('MDA-FN-002'), 끝('MDA-FN-003', 'FLAKY', '그대로 통과')].join('\n'),
      비밀: [],
      예산넘음: false,
      재기: 재기({ 'MDA-FN-002': 케이스글('MDA-FN-002', { 확인: 0 }) }),
      바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-002'), 경로('MDA-FN-003')],
      기획서변경: [],
    });
    expect(판정.files).toEqual([
      { path: 경로('MDA-FN-001'), tcIds: ['MDA-FN-001'], outcome: 'IN_PR' },
      { path: 경로('MDA-FN-002'), tcIds: ['MDA-FN-002'], outcome: 'DROPPED', why: 'VERIFY_FEWER' },
    ]);
    expect(판정.cases).toEqual([
      { tcId: 'MDA-FN-001', outcome: 'FIXED', note: '버튼 이름' },
      { tcId: 'MDA-FN-002', outcome: 'NOT_FOUND' },
      { tcId: 'MDA-FN-003', outcome: 'FLAKY', note: '그대로 통과' },
    ]);
    expect(판정.든케이스).toEqual(['MDA-FN-001']);
    expect(판정.복원).toEqual([경로('MDA-FN-002'), 경로('MDA-FN-003')]);
    expect(파일판정줄(판정)).toEqual([`파일 판정: ${경로('MDA-FN-001')} · MDA-FN-001 · PR 에 넣음`, `파일 판정: ${경로('MDA-FN-002')} · MDA-FN-002 · 제외 — 확인 문장이 줄었어요`]);
  });

  it('예산을 넘겨 끊겼으면 고장 내 보기까지 못 간 케이스의 파일은 BUDGET 으로 뺀다 — 끊기지 않았으면 재지 못함이다', () => {
    const o = { 고침, 자식출력: 고장('MDA-FN-001'), 비밀: [], 재기: 재기({}), 바뀐: [경로('MDA-FN-001')], 기획서변경: [] };
    expect(파일판정하기({ ...o, 예산넘음: true }).files.map((f) => [f.tcIds[0], f.outcome, f.why])).toEqual([
      ['MDA-FN-001', 'IN_PR', undefined],
      ['MDA-FN-002', 'DROPPED', 'BUDGET'],
      ['MDA-FN-003', 'DROPPED', 'BUDGET'],
    ]);
    expect(파일판정하기({ ...o, 예산넘음: false }).files.map((f) => f.why)).toEqual([undefined, 'NOT_MEASURED', 'NOT_MEASURED']);
  });

  it('자식이 스스로 끝냈어도 고장을 한 번도 못 낸 케이스는 BUDGET, 낸 고장을 못 찾은 케이스는 MUTATION_MISSED 다', () => {
    const 줄 = (t: string, 낸: number, 빨강: number) => `테스트 고침 고장 내 보기: ${t} · 고장 ${String(낸)} · 그 자리 빨강 ${String(빨강)}`;
    const 자식출력 = [줄('MDA-FN-001', 0, 0), 줄('MDA-FN-002', 2, 1), 줄('MDA-FN-003', 1, 1)].join('\n');
    const 판정 = 파일판정하기({ 고침, 자식출력, 비밀: [], 예산넘음: false, 재기: 재기({}), 바뀐: [경로('MDA-FN-003')], 기획서변경: [] });
    expect(판정.files.map((f) => f.why)).toEqual(['BUDGET', 'MUTATION_MISSED', undefined]);
  });

  it('고장 내 보기를 생략한 케이스는 에이전트가 미리 적은 확인 문장의 verify 부르기가 그대로일 때만 PR 에 넣는다. 예산을 넘겨도 BUDGET 이 아니다', () => {
    const 정함 = { ...고침, cases: 고침.cases.map((x) => (x.tcId === 'MDA-FN-003' ? x : { ...x, 생략: '합계' })) };
    const 판정 = 파일판정하기({
      고침: 정함,
      자식출력: [생략줄('MDA-FN-001'), 생략줄('MDA-FN-002'), 생략줄('MDA-FN-003')].join('\n'),
      비밀: [],
      예산넘음: true,
      재기: 재기({ 'MDA-FN-002': 케이스글('MDA-FN-002').replace("verify('합계', 합계,", "verify('합계', 총합,") }),
      바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-002'), 경로('MDA-FN-003')],
      기획서변경: [],
    });
    expect(판정.files.map((f) => [f.tcIds[0], f.outcome, f.why])).toEqual([
      ['MDA-FN-001', 'IN_PR', undefined],
      ['MDA-FN-002', 'DROPPED', 'NOT_MEASURED'],
      ['MDA-FN-003', 'DROPPED', 'NOT_MEASURED'],
    ]);
  });

  it('Issue Bunker 묶음은 PR 에서 뺀 파일의 케이스에 고친 곳과 끝 줄의 본 것을 싣는다. 게임 자동 수정은 제외 이유 글 그대로다', () => {
    const 자식출력 = ['테스트 고침: BTS MDA-101 · RUN 7 · MDA-FN-002 · 고친 곳: 확인 대기 시간을 10초로 늘림', 끝('MDA-FN-002', 'FIXED', '수정 후 실행 Fail · 목록이 비어 있음'), 고장('MDA-FN-001')].join('\n');
    const o = { 자식출력, 비밀: [], 예산넘음: true, 재기: 재기({}), 바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-002'), 경로('MDA-FN-003')], 기획서변경: [] };
    expect(파일판정하기({ ...o, 고침 }).cases).toEqual([
      { tcId: 'MDA-FN-001', outcome: 'FIXED' },
      { tcId: 'MDA-FN-002', outcome: 'NOT_FOUND', note: '확인 대기 시간을 10초로 늘림 · 수정 후 실행 Fail · 목록이 비어 있음' },
      { tcId: 'MDA-FN-003', outcome: 'NOT_FOUND' },
    ]);
    const 게임 = { cases: 고침.cases.map(({ runId, tcId, env }) => ({ runId, tcId, env })), auto: true as const, note: '' };
    expect(파일판정하기({ ...o, 고침: 게임 }).cases.slice(1)).toEqual([
      { tcId: 'MDA-FN-002', outcome: 'NOT_FOUND', note: '시간 안에 수정하지 못했어요' },
      { tcId: 'MDA-FN-003', outcome: 'NOT_FOUND', note: '시간 안에 수정하지 못했어요' },
    ]);
  });

  it('맡은 케이스 파일 밖의 테스트 파일이 변경됐거나 변경 목록을 못 읽으면 모든 파일을 재지 못함으로 뺀다', () => {
    const o = { 고침, 자식출력: ['MDA-FN-001', 'MDA-FN-002', 'MDA-FN-003'].map((t) => 고장(t)).join('\n'), 비밀: [], 예산넘음: false, 재기: 재기({}), 기획서변경: [] };
    for (const 바뀐 of [[경로('MDA-FN-001'), 'tests/mda/helpers/login.helper.ts'], null]) {
      const 판정 = 파일판정하기({ ...o, 바뀐 });
      expect(판정.files.every((f) => f.outcome === 'DROPPED' && f.why === 'NOT_MEASURED')).toBe(true);
      expect(판정.든케이스).toEqual([]);
    }
  });

  it('기대 결과가 변경된 파일은 그 케이스의 요구사항이 기획서 변경에 들 때만 PR 에 남는다', () => {
    const o = {
      고침,
      자식출력: ['MDA-FN-001', 'MDA-FN-002', 'MDA-FN-003'].map((t) => 고장(t)).join('\n'),
      비밀: [],
      예산넘음: false,
      재기: 재기({ 'MDA-FN-001': 케이스글('MDA-FN-001', { 기대: '4' }), 'MDA-FN-002': 케이스글('MDA-FN-002', { 기대: '5' }) }),
      바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-002')],
    };
    expect(파일판정하기({ ...o, 기획서변경: ['MDA-REQ-001'] }).files.map((f) => [f.outcome, f.why])).toEqual([
      ['IN_PR', 'EXPECTED_CHANGED'],
      ['DROPPED', 'NO_REQ'],
      ['IN_PR', undefined],
    ]);
    expect(파일판정하기({ ...o, 기획서변경: [] }).files[0]).toMatchObject({ outcome: 'DROPPED', why: 'EXPECTED_CHANGED' });
    expect(케이스경로('100644 blob a\ttests/mda/MDA-TP-088.spec.ts\0', 'MDA-FN-001', [{ 파일: 'tests/mda/MDA-TP-088.spec.ts', 케이스: ['MDA-FN-001'] } as never])).toBe('tests/mda/MDA-TP-088.spec.ts');
  });
});

describe('기획서가 앞서 변경된 케이스', () => {
  const 고침 = 테스트고침읽기(요청)!;
  const o = {
    고침,
    비밀: [],
    예산넘음: false,
    재기: (t: string) => ({ 앞: 케이스글(t), 뒤: t === 'MDA-FN-003' ? 케이스글(t) : 케이스글(t, { 기대: '4' }), 경로: 경로(t) }),
    바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-002')],
    기획서변경: [],
  };
  const 출력 = ['MDA-FN-001', 'MDA-FN-002', 'MDA-FN-003'].map((t) => 고장(t));
  const 판정 = (...줄: string[]) => 파일판정하기({ ...o, 자식출력: [...출력, ...줄].join('\n') }).files.map((f) => [f.outcome, f.why]);

  it('그 케이스의 요구사항 번호로 근거 줄을 적었으면 PR 에 남긴다. 이유가 남아 사람이 반영한다', () => {
    expect(판정('테스트 고침 기획서 그대로: MDA-FN-001 · MDA-REQ-001')[0]).toEqual(['IN_PR', 'EXPECTED_CHANGED']);
    expect(판정('- `테스트 고침 기획서 그대로: MDA-FN-001` · MDA-REQ-003, MDA-REQ-001.'.replace('`', ''))[0]).toEqual(['IN_PR', 'EXPECTED_CHANGED']);
  });

  it('같은 파일에서 근거 줄이 없는 케이스의 기대 결과도 변경됐으면 그 이름을 PR 머리에 적는다', () => {
    const 한파일 = { ...o, 재기: (t: string) => ({ ...o.재기(t), 경로: 경로('MDA-FN-001') }), 바뀐: [경로('MDA-FN-001')] };
    const r = 파일판정하기({ ...한파일, 자식출력: [...출력, '테스트 고침 기획서 그대로: MDA-FN-001 · MDA-REQ-001'].join('\n') });
    expect(r.근거없음).toEqual(['MDA-FN-002']);
    expect(파일판정줄(r)[0]).toContain('MDA-FN-002');
  });

  it('근거 줄이 없거나 그 케이스의 요구사항 번호가 아니면 뺀다', () => {
    expect(판정()[0]).toEqual(['DROPPED', 'EXPECTED_CHANGED']);
    expect(판정('테스트 고침 기획서 그대로: MDA-FN-001 · MDA-REQ-003')[0]).toEqual(['DROPPED', 'EXPECTED_CHANGED']);
    expect(판정('테스트 고침 기획서 그대로: MDA-FN-002 · MDA-REQ-001')[1]).toEqual(['DROPPED', 'NO_REQ']);
  });
});

describe('받아들이는 기준에서 세지 않을 맡지 않은 케이스', () => {
  const 시도 = (pass: number, last: 'pass' | 'broken' | 'blocked') => ({ runs: 2, pass, fail: 2 - pass, blocked: 0, skipped: 0, mismatch: 0, last });

  it('이번 묶음에서 한 번도 Pass 하지 못한 케이스만 뺀다. Pass 했다가 Fail 로 변한 케이스는 이번 수정 탓일 수 있어 그대로 센다', () => {
    const cases = { A: 시도(0, 'broken'), B: 시도(0, 'broken'), C: 시도(1, 'broken'), D: 시도(0, 'blocked'), E: 시도(0, 'broken') };
    expect(맡지않은실패({ rounds: 2, cases }, new Set(['A', 'E']))).toEqual(['B', 'D']);
  });

  it('PR 에 드는 변경된 파일의 케이스는 Fail 기록이 하나뿐이면 센다. 수정 전 기록이 없어 이번 수정 탓인지 모른다', () => {
    const 한번 = { ...시도(0, 'broken'), runs: 1, fail: 1 };
    expect(맡지않은실패({ rounds: 1, cases: { A: 한번, B: 한번, C: 시도(0, 'broken') } }, new Set(), new Set(['A', 'C']))).toEqual(['B', 'C']);
  });

  it('수정 전 실행 없이 바로 수정한 케이스 뒤에서 정식 실행 때 막힌 케이스는 그 막힘을 수정 전 기록으로 센다', () => {
    const 한번 = { ...시도(0, 'broken'), runs: 1, fail: 1 };
    expect(맡지않은실패({ rounds: 1, cases: { A: 한번, B: 한번 } }, new Set(), new Set(['A', 'B']), new Set(['A']))).toEqual(['A']);
  });
});

describe('파일마다 판정 — 요구사항 없음 · 기획서 변경 예외', () => {
  const 고침 = 테스트고침읽기(요청)!;
  const 출력 = ['MDA-FN-001', 'MDA-FN-002', 'MDA-FN-003'].map((t) => 고장(t)).join('\n');

  it('[화면이 맞음] 케이스의 요구사항이 없으면 NO_REQ, 기대 결과가 변경됐는데 요구사항이 없으면 NO_REQ 로 뺀다', () => {
    const 빈 = 테스트고침읽기({ params: { testFix: { ...묶음, cases: 묶음.cases.map((c) => ({ ...c, reqIds: [] })) } } })!;
    const 판정 = 파일판정하기({
      고침: 빈,
      자식출력: 출력,
      비밀: [],
      예산넘음: false,
      재기: (t) => ({ 앞: 케이스글(t), 뒤: t === 'MDA-FN-002' ? 케이스글(t, { 기대: '9' }) : 케이스글(t), 경로: 경로(t) }),
      바뀐: [경로('MDA-FN-002'), 경로('MDA-FN-003')],
      기획서변경: [],
    });
    expect(판정.files.map((f) => [f.tcIds[0], f.outcome, f.why])).toEqual([
      ['MDA-FN-001', 'IN_PR', undefined],
      ['MDA-FN-002', 'DROPPED', 'NO_REQ'],
      ['MDA-FN-003', 'DROPPED', 'NO_REQ'],
    ]);
    expect(판정.cases[1]).toEqual({ tcId: 'MDA-FN-002', outcome: 'NOT_FOUND' });
  });

  it('기획서를 변경한 묶음은 같은 요구사항의 다른 케이스 파일이 변경돼도 막지 않고 복원하지 않는다', () => {
    const 판정 = 파일판정하기({
      고침,
      자식출력: 출력,
      비밀: [],
      예산넘음: false,
      재기: (t) => ({ 앞: 케이스글(t), 뒤: 케이스글(t), 경로: 경로(t) }),
      바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-009')],
      기획서변경: ['MDA-REQ-001'],
    });
    expect(판정.files.every((f) => f.outcome === 'IN_PR')).toBe(true);
    expect(판정.복원).toEqual([]);
  });

  it('PR 에서 제외한 파일의 케이스만 커버하는 요구사항 번호는 기획서 변경에서 빼고 헤더에 싣는다', () => {
    const 판정 = 파일판정하기({
      고침,
      자식출력: 출력,
      비밀: [],
      예산넘음: false,
      재기: (t) => ({ 앞: 케이스글(t), 뒤: t === 'MDA-FN-003' ? 케이스글(t, { 확인: 0 }) : 케이스글(t), 경로: 경로(t) }),
      바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-003'), 경로('MDA-FN-009')],
      기획서변경: ['MDA-REQ-001', 'MDA-REQ-003'],
    });
    expect(판정.files.map((f) => [f.tcIds[0], f.outcome])).toEqual([
      ['MDA-FN-001', 'IN_PR'],
      ['MDA-FN-002', 'IN_PR'],
      ['MDA-FN-003', 'DROPPED'],
    ]);
    expect(판정.기획서변경).toEqual(['MDA-REQ-001']);
    expect(판정.업로드제외).toEqual(['MDA-REQ-003']);
    expect(판정.확인할파일).toEqual([경로('MDA-FN-009')]);
    expect(파일판정줄(판정)[0]).toBe(`기획서 업로드에서 뺀 요구사항: MDA-REQ-003. PR 에서 제외한 파일의 케이스만 커버해요. 맡은 파일 밖에서 변경된 ${경로('MDA-FN-009')} 가 이 번호로 다시 쓴 것이면 반영하기 전에 빼 주세요`);
  });

  it('수정 전 Pass(FLAKY)로 시도하지 않은 케이스만 커버하는 번호는 제외한 파일이 아니라 그대로 올린다', () => {
    const 판정 = 파일판정하기({
      고침,
      자식출력: ['MDA-FN-001', 'MDA-FN-002'].map((t) => 고장(t)).concat(끝('MDA-FN-003', 'FLAKY')).join('\n'),
      비밀: [],
      예산넘음: false,
      재기: (t) => ({ 앞: 케이스글(t), 뒤: 케이스글(t), 경로: 경로(t) }),
      바뀐: [경로('MDA-FN-001')],
      기획서변경: ['MDA-REQ-003'],
    });
    expect(판정.기획서변경).toEqual(['MDA-REQ-003']);
    expect(판정.업로드제외).toEqual([]);
    expect(파일판정줄(판정).some((줄) => 줄.startsWith('기획서 업로드에서 뺀'))).toBe(false);
  });

  it('기획서 변경 번호가 모두 빠지면 기획서 변경이 없는 묶음으로 다시 판정한다', () => {
    const 판정 = 파일판정하기({
      고침,
      자식출력: 출력,
      비밀: [],
      예산넘음: false,
      재기: (t) => ({ 앞: 케이스글(t), 뒤: t === 'MDA-FN-003' ? 케이스글(t, { 확인: 0 }) : 케이스글(t), 경로: 경로(t) }),
      바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-003'), 경로('MDA-FN-009')],
      기획서변경: ['MDA-REQ-003'],
    });
    expect(판정.files.every((f) => f.outcome === 'DROPPED' && f.why === 'NOT_MEASURED')).toBe(true);
    expect(판정.기획서변경).toEqual([]);
    expect(판정.업로드제외).toEqual(['MDA-REQ-003']);
  });
});

describe('result.testFix · 되묻기 · 받아들임 · 공용 파일', () => {
  const 고침 = 테스트고침읽기(요청)!;
  const 끝내기들 = () => {
    const 받은: Record<string, unknown>[] = [];
    const 손 = { 끝내기: async (몸: Record<string, unknown>) => void 받은.push(몸) } as unknown as 보고손;
    return { 받은, 손 };
  };
  const 재료 = (자식출력: string, 기획서변경: string[], 예산넘음 = false) => () => {
    const 판정 = 파일판정하기({ 고침, 자식출력, 비밀: [], 예산넘음, 재기: (t) => ({ 앞: 케이스글(t), 뒤: 케이스글(t), 경로: 경로(t) }), 바뀐: [경로('MDA-FN-001')], 기획서변경 });
    return { 자식출력, 결과폴더: mkdtempSync(join(tmpdir(), 'tfb-res-')), 비밀: [], 파일: () => ({ 앞: null, 뒤: null }), 바뀐: () => [], 묶음: { 판정, 기획서변경 } };
  };

  it('PR 에 든 파일이 있으면 autoMerge · held 를 싣고 서버 결과틀을 지난다 — 기획서 변경이 있으면 autoMerge 는 false 다', async () => {
    const { 받은, 손 } = 끝내기들();
    const 출력 = ['테스트 고침: BTS MDA-101 · 고친 곳 버튼 이름', ...['MDA-FN-001', 'MDA-FN-002', 'MDA-FN-003'].map((t) => 고장(t))].join('\n');
    await 테스트고침싣는손(손, 요청, 재료(출력, [])).끝내기({ status: 'DONE', prUrl: 'p' });
    await 테스트고침싣는손(손, 요청, 재료(출력, ['MDA-REQ-003'])).끝내기({ status: 'DONE', prUrl: 'p' });
    const [a, b] = 받은.map((x) => (x.result as { testFix: Record<string, unknown> }).testFix);
    expect(a).toMatchObject({ summary: '버튼 이름', autoMerge: true, held: [], prdChanged: [] });
    expect(b).toMatchObject({ autoMerge: false, held: [], prdChanged: ['MDA-REQ-003'] });
    expect(테스트수정결과맞나(요청.params, a)).toBe(true);
    expect(테스트수정결과맞나(요청.params, b)).toBe(true);
  });

  it('PR 에 든 파일이 없으면(PR 없이 완료) autoMerge · held 없이 싣고 서버 결과틀을 지난다', async () => {
    const { 받은, 손 } = 끝내기들();
    await 테스트고침싣는손(손, 요청, 재료('', [], true)).끝내기({ status: 'DONE' });
    const t = (받은[0]!.result as { testFix: Record<string, unknown> }).testFix;
    expect(t).not.toHaveProperty('autoMerge');
    expect(t.files).toEqual([{ path: 경로('MDA-FN-001'), tcIds: ['MDA-FN-001'], outcome: 'DROPPED', why: 'BUDGET' }, expect.anything(), expect.anything()]);
    expect(테스트수정결과맞나(요청.params, t)).toBe(true);
  });

  it('케이스마다 그 케이스 줄의 고친 곳을 싣는다 — tcId 가 없는 줄은 그 이슈의 케이스에 단다 · 서버가 읽어도 남는다', async () => {
    const { 받은, 손 } = 끝내기들();
    const 출력 = [
      '테스트 고침: BTS MDA-101 · RUN 7 · MDA-FN-001 · 고친 곳: 버튼 이름',
      '- 테스트 고침: BTS MDA-101 · RUN 7 · `MDA-FN-002` · 고친 곳: 기다리기',
      '테스트 고침: BTS MDA-102 · 고친 곳 경계 값',
      '테스트 고침: BTS MDA-101 · RUN 7 · MDA-FN-001 · 고친 곳: 이름 확인 추가',
      ...['MDA-FN-001', 'MDA-FN-002', 'MDA-FN-003'].map((t) => 고장(t)),
    ].join('\n');
    await 테스트고침싣는손(손, 요청, 재료(출력, [])).끝내기({ status: 'DONE', prUrl: 'p' });
    const t = (받은[0]!.result as { testFix: Record<string, unknown> }).testFix;
    const 고친곳 = (cs: unknown) => (cs as { tcId: string; fix?: string }[]).map((c) => [c.tcId, c.fix]);
    expect(고친곳(t.cases)).toEqual([
      ['MDA-FN-001', '버튼 이름 · 이름 확인 추가'],
      ['MDA-FN-002', '기다리기'],
      ['MDA-FN-003', '경계 값'],
    ]);
    expect(t.summary).toBe('버튼 이름 · 기다리기 · 경계 값 · 이름 확인 추가');
    expect(테스트수정결과맞나(요청.params, t)).toBe(true);
    expect(고친곳(케이스끝읽기({ testFix: t }))).toEqual(고친곳(t.cases));
  });

  it('묶음은 고장 내 보기 단계 밖에서도 빠진 케이스 끝 줄을 되묻는다', async () => {
    const 부름 = vi.fn(async () => JSON.stringify({ type: 'result', result: '다시 적은 요약' }));
    await 요약되받기(요청, 끝('MDA-FN-001', 'FLAKY'), 's1', false, 부름);
    expect(부름).toHaveBeenCalledOnce();
    expect((부름.mock.calls[0] as unknown as [unknown, string])[1]).toContain('MDA-FN-002 · MDA-FN-003');
  });

  it('생략 줄은 고장 내 보기 줄로 친다. 단계 밖에서 되물은 글의 고장 숫자 줄은 끝에 "· 생략"을 붙여도 버리고 생략 줄은 남긴다', async () => {
    const 안부름 = vi.fn(async () => '');
    await 요약되받기(요청, [끝('MDA-FN-001', 'FIXED'), 생략줄('MDA-FN-001'), 끝('MDA-FN-002', 'FLAKY'), 끝('MDA-FN-003', 'FLAKY')].join('\n'), 's1', true, 안부름);
    expect(안부름).not.toHaveBeenCalled();
    const 답 = [끝('MDA-FN-002', 'FIXED'), 고장('MDA-FN-002'), `${고장('MDA-FN-003', 2, 2)} · 생략`, 생략줄('MDA-FN-003')].join('\n');
    const 부름 = vi.fn(async () => JSON.stringify({ type: 'result', result: 답 }));
    expect(await 요약되받기(요청, 끝('MDA-FN-001', 'FLAKY'), 's1', false, 부름)).toBe([끝('MDA-FN-002', 'FIXED'), 생략줄('MDA-FN-003')].join('\n'));
  });

  it('받아들이는 기준은 PR 에서 뺀 케이스를 차수와 상관없이 세지 않는다', () => {
    expect(세지않을보류(['A'], 1, new Set(['B']))).toEqual(new Set(['B']));
    expect(세지않을보류(['A'], 1)).toBeUndefined();
    expect(세지않을보류(['A'], 9, new Set(['B']))).toEqual(new Set(['A', 'B']));
  });

  it('빠른 검사는 묶음 작성에서만 공용 파일 변경을 막는다', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'tfb-tree-'));
    const 목록 = join(트리, 'base.txt');
    writeFileSync(목록, '');
    mkdirSync(join(트리, 'tests', 'mda', 'helpers'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mda', 'helpers', 'login.helper.ts'), 'export {}');
    writeFileSync(join(트리, 'tests', 'mda', 'MDA-FN-001.spec.ts'), 'x');
    mkdirSync(join(트리, 'packages', 'kit', 'src'), { recursive: true });
    writeFileSync(join(트리, 'packages', 'kit', 'src', 'index.ts'), 'export {}');
    const 키트 = join(트리, 'kit.z');
    writeFileSync(키트, '');
    expect(공용파일결과(트리, { AUTHORING_BASE_LIST: 목록 })).toEqual([]);
    const [r] = 공용파일결과(트리, { AUTHORING_BASE_LIST: 목록, AUTHORING_TEST_FIX: '1', AUTHORING_KIT_BASE_LIST: 키트 });
    expect(r).toMatchObject({ 이름: '공용 파일', ok: false });
    expect(r!.줄들).toEqual([expect.stringMatching(/^tests\/mda\/helpers\/login\.helper\.ts — /), expect.stringMatching(/^packages\/kit\/src\/index\.ts — /)]);
    expect(공용파일결과(트리, { AUTHORING_BASE_LIST: 목록, AUTHORING_TEST_FIX: '1' })[0]).toMatchObject({ ok: false, 줄들: [expect.stringContaining('kit 기준 목록이 없어')] });
  });
});
