// 테스트 수정 묶음의 먼저 반영 나누기 — 사람이 반영할 파일을 PR 에서 떼고 기대 결과가 그대로인 파일만 남긴다 (도메인/BTS §3.12 "테스트 수정 묶음" 6 "먼저 반영")

import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import type { 파일끝 } from '../apps/admin/src/bts/gameFixShared.js';
import { 테스트수정결과맞나 } from '../apps/admin/src/bts/testFix.js';
import { 케이스끝들 } from '../apps/admin/src/bts/testFixDrop.js';
import { 반영계획만들기, 반영절, 테스트고침읽기 } from './authoring-apply.js';
import type { 보고손 } from './authoring-io.js';
import { type 묶음판정, 먼저반영나누기, 파일판정하기, 파일판정줄 } from './authoring-test-fix-files.js';
import { 테스트고침싣는손 } from './authoring-test-fix.js';

const 묶음 = {
  issues: [
    { issueKey: 'MDA-101', from: 'TEST_FIX', note: '' },
    { issueKey: 'MDA-102', from: 'SCREEN_RIGHT', note: '' },
  ],
  cases: [
    { issueKey: 'MDA-101', runId: 7, tcId: 'MDA-FN-001', env: 'qa', reqIds: ['MDA-REQ-001'] },
    { issueKey: 'MDA-101', runId: 7, tcId: 'MDA-FN-002', env: 'qa', reqIds: ['MDA-REQ-002'] },
    { issueKey: 'MDA-102', runId: 8, tcId: 'MDA-FN-003', env: 'qa', reqIds: ['MDA-REQ-003'] },
  ],
};
const 요청 = { params: { prdApply: true, testFix: 묶음 } };
const 고침 = 테스트고침읽기(요청)!;
const 경로 = (t: string) => `tests/mda/${t}.spec.ts`;
const 밖파일 = 경로('MDA-FN-009');
const 케이스글 = (tcId: string, 기대 = '3') =>
  [
    "import { defineCase, test, verify } from '@platform/kit';",
    `export const spec = defineCase({ tcId: '${tcId}', name: '주문', precondition: [], expected: null });`,
    `test(spec, async () => { await verify('합계', 합계, ${기대}); });`,
  ].join('\n');
const 고장 = (tcId: string) => `테스트 고침 고장 내 보기: ${tcId} · 고장 1 · 그 자리 빨강 1`;

describe('먼저 반영 나누기', () => {
  it('기대 결과가 변경된 파일 · 기획서 변경 번호를 커버하는 파일 · 같이 다시 쓴 맡지 않은 파일을 떼고, 기대 결과가 그대로인 파일만 PR 에 남긴다. 기획서는 업로드하지 않는다', async () => {
    const 바뀐 = [경로('MDA-FN-001'), 경로('MDA-FN-002'), 경로('MDA-FN-003'), 밖파일];
    const 자식출력 = [
      ...['MDA-FN-001', 'MDA-FN-002', 'MDA-FN-003'].map(고장),
      '테스트 고침 끝: MDA-FN-001 · FIXED · 기대 결과를 4로 맞췄다',
      '테스트 고침: BTS MDA-101 · RUN 7 · MDA-FN-001 · 고친 곳: 합계 기대 결과를 4로 변경',
    ].join('\n');
    const 판정 = 파일판정하기({
      고침,
      자식출력,
      비밀: [],
      예산넘음: false,
      재기: (t) => ({ 앞: 케이스글(t), 뒤: 케이스글(t, t === 'MDA-FN-001' ? '4' : '3'), 경로: 경로(t) }),
      바뀐,
      기획서변경: ['MDA-REQ-001', 'MDA-REQ-003'],
    });
    expect(판정.files.map((f) => [f.outcome, f.why])).toEqual([
      ['IN_PR', 'EXPECTED_CHANGED'],
      ['IN_PR', undefined],
      ['IN_PR', undefined],
    ]);

    const 나눔 = 먼저반영나누기(판정, 고침, 바뀐);
    expect(나눔.files.map((f) => [f.tcIds[0], f.outcome, f.why])).toEqual([
      ['MDA-FN-001', 'DROPPED', 'PRD_WAIT'],
      ['MDA-FN-002', 'IN_PR', undefined],
      ['MDA-FN-003', 'DROPPED', 'PRD_WAIT'],
    ]);
    expect(나눔.cases).toEqual([
      { tcId: 'MDA-FN-001', outcome: 'NOT_FOUND', note: '기대 결과를 4로 맞췄다' },
      { tcId: 'MDA-FN-002', outcome: 'FIXED' },
      { tcId: 'MDA-FN-003', outcome: 'NOT_FOUND' },
    ]);
    expect(나눔).toMatchObject({ 든케이스: ['MDA-FN-002'], 복원: [경로('MDA-FN-001'), 경로('MDA-FN-003'), 밖파일], 기획서변경: [], 근거없음: [], 업로드제외: [], 확인할파일: [] });
    expect(파일판정줄(나눔)).toContain(`파일 판정: ${경로('MDA-FN-001')} · MDA-FN-001 · 제외 — 기대 결과가 변경돼 다음 정각에 기획서와 함께 따로 수정해요`);

    const 받은: Record<string, unknown>[] = [];
    const 손 = { 끝내기: async (몸: Record<string, unknown>) => void 받은.push(몸) } as unknown as 보고손;
    const 재료 = () => ({ 자식출력, 결과폴더: mkdtempSync(join(tmpdir(), 'tfs-res-')), 비밀: [], 파일: () => ({ 앞: null, 뒤: null }), 바뀐: () => [], 묶음: { 판정: 나눔, 기획서변경: 나눔.기획서변경 } });
    await 테스트고침싣는손(손, 요청, 재료).끝내기({ status: 'DONE', prUrl: 'p' });
    const 결과 = (받은[0]!.result as { testFix: Record<string, unknown> }).testFix;
    expect(결과).toMatchObject({ autoMerge: true, held: [], prdChanged: [] });
    expect(테스트수정결과맞나(요청.params, 결과)).toBe(true);
    expect(케이스끝들({ testFix: 결과 })?.get('MDA-FN-001')).toEqual({ 끝: 'QUEUED', 수정: '합계 기대 결과를 4로 변경' });
    expect(케이스끝들({ testFix: 결과 })?.get('MDA-FN-003')).toEqual({ 끝: 'QUEUED', 수정: '' });
  });

  it('사람이 반영할 파일 없이 기획서 변경 때문에 다시 쓴 맡지 않은 파일만 있어도 그 파일을 복원하고 기획서를 업로드하지 않는다', () => {
    const 그대로: 파일끝 = { path: 경로('MDA-FN-002'), tcIds: ['MDA-FN-002'], outcome: 'IN_PR' };
    const 나눔 = 먼저반영나누기(판정([그대로], ['MDA-REQ-003']), 고침, [경로('MDA-FN-002'), 밖파일]);
    expect(나눔.files).toEqual([그대로]);
    expect(나눔).toMatchObject({ 든케이스: ['MDA-FN-002'], 복원: [밖파일], 기획서변경: [] });
  });

  it('남는 파일이 없거나 뗄 파일이 없으면 나누지 않는다. personMerge 묶음 · 게임 자동 수정 · 남은 Fail 수정도 나누지 않는다', () => {
    const 기대변경: 파일끝 = { path: 경로('MDA-FN-001'), tcIds: ['MDA-FN-001'], outcome: 'IN_PR', why: 'EXPECTED_CHANGED' };
    const 그대로: 파일끝 = { path: 경로('MDA-FN-002'), tcIds: ['MDA-FN-002'], outcome: 'IN_PR' };
    const 바뀐 = [경로('MDA-FN-001'), 경로('MDA-FN-002')];
    const 사람만 = 판정([기대변경], ['MDA-REQ-001']);
    expect(먼저반영나누기(사람만, 고침, [경로('MDA-FN-001')])).toBe(사람만);
    const 그대로만 = 판정([그대로]);
    expect(먼저반영나누기(그대로만, 고침, [경로('MDA-FN-002')])).toBe(그대로만);
    const 섞임 = 판정([기대변경, 그대로], ['MDA-REQ-001']);
    expect(먼저반영나누기(섞임, { ...고침, personMerge: true }, 바뀐)).toBe(섞임);
    expect(먼저반영나누기(섞임, { cases: 고침.cases, note: '', auto: true }, 바뀐)).toBe(섞임);
    expect(먼저반영나누기(섞임, { cases: 고침.cases, note: '', held: true }, 바뀐)).toBe(섞임);
    expect(먼저반영나누기(섞임, 고침, 바뀐).든케이스).toEqual(['MDA-FN-002']);
  });

  it('서버는 PRD_WAIT 를 Issue Bunker 묶음이 처음 나눌 때만 받는다. personMerge · 게임 자동 수정 · 남은 Fail 수정 결과면 틀린 결과다', () => {
    const 결과 = {
      summary: '',
      reruns: 1,
      autoMerge: true,
      held: [],
      prdChanged: [],
      files: [
        { path: 경로('MDA-FN-001'), tcIds: ['MDA-FN-001'], outcome: 'DROPPED', why: 'PRD_WAIT' },
        { path: 경로('MDA-FN-002'), tcIds: ['MDA-FN-002'], outcome: 'IN_PR' },
      ],
      cases: [
        { tcId: 'MDA-FN-001', outcome: 'NOT_FOUND' },
        { tcId: 'MDA-FN-002', outcome: 'FIXED' },
      ],
    };
    expect(테스트수정결과맞나({ testFix: 묶음 }, 결과)).toBe(true);
    expect(테스트수정결과맞나({ testFix: { ...묶음, personMerge: true } }, 결과)).toBe(false);
    expect(테스트수정결과맞나({ testFix: { auto: true, cases: [{ runId: 7, tcId: 'MDA-FN-001', env: 'qa', failure: 'timeout' }], note: '' } }, 결과)).toBe(false);
    expect(테스트수정결과맞나({ testFix: { held: true, cases: [{ tcId: 'MDA-FN-001', env: 'qa', reason: '보류' }] } }, 결과)).toBe(false);
    expect(테스트수정결과맞나({ testFix: { issueKey: 'MDA-101', cases: [{ runId: 7, tcId: 'MDA-FN-001', env: 'qa' }], note: '' } }, 결과)).toBe(false);
  });

  it('personMerge 묶음은 앞 묶음 수정 내용을 같은 방향으로 다시 맞추라고 알리고, 다른 시도를 하라는 줄은 싣지 않는다', () => {
    const 앞글 = '합계 기대 결과를 4로 변경';
    const 다시 = 테스트고침읽기({ params: { testFix: { ...묶음, personMerge: true, cases: 묶음.cases.map((x, i) => (i === 0 ? { ...x, prior: 앞글 } : x)) } } })!;
    expect(다시.personMerge).toBe(true);
    expect(테스트고침읽기({ params: { testFix: { ...묶음, personMerge: 'yes' } } })).toBeNull();
    const 계획 = 반영계획만들기({ version: 3, items: [] }, { version: 3, items: [] }, '', 'MDA', undefined, false, 다시);
    const 글 = 반영절({ 계획, 사본: '/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
    expect(글).toMatch(/RUN7-MDA-FN-001\.fail\.json · 앞 묶음 수정 내용 있음$/m);
    expect(글).toContain('같은 방향으로 다시 수정한다');
    expect(글).not.toContain('같은 시도를 되풀이하지 않는다');
    expect(글).not.toContain(앞글);
  });
});

function 판정(files: 파일끝[], 기획서변경: string[] = []): 묶음판정 {
  return {
    files,
    cases: files.flatMap((f) => f.tcIds.map((tcId) => ({ tcId, outcome: 'FIXED' as const }))),
    든케이스: files.flatMap((f) => (f.outcome === 'IN_PR' ? f.tcIds : [])),
    근거없음: [],
    복원: [],
    기획서변경,
    업로드제외: [],
    확인할파일: [],
  };
}
