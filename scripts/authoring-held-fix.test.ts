// 남은 Fail 수정의 에이전트 쪽 — testFix held 종류 읽기 · 프롬프트 · PR 제목 · 시간 예산 · 파일 판정(held 만 뗀 FLAKY 도 PR 에) · 되묻기 (작성-케이스 "남은 Fail 수정")

import { describe, expect, it, vi } from 'vitest';

import { 반영계획만들기, 반영절, 묶음인가, 테스트고침읽기, 테스트고침줄 } from './authoring-apply.js';
import { PR제목 } from './authoring-chain.js';
import { 맡은수 } from './authoring-test-fix-request.js';
import { 파일판정하기 } from './authoring-test-fix-files.js';
import { 고친곳읽기, 케이스고친곳읽기, 요약되받기 } from './authoring-test-fix.js';

const 남은Fail = {
  held: true,
  cases: [
    { tcId: 'MDA-FN-001', env: 'qa', reason: '보류 — 남은 Fail(Error: 시간 초과)' },
    { tcId: 'MDA-FN-002', env: 'qa', reason: '보류 — 남은 Fail(Error: 버튼 없음)' },
  ],
  note: '',
};
const 요청 = { params: { prdApply: true, testFix: 남은Fail } };

const 케이스글 = (tcId: string, o: { held?: boolean; 확인?: number } = {}) =>
  [
    "import { defineCase, test, verify } from '@platform/kit';",
    `export const spec = defineCase({ tcId: '${tcId}', name: '주문', precondition: [], expected: null${o.held === false ? '' : ", held: '보류 — 남은 Fail(Error: 시간 초과)'"} });`,
    `test(spec, async () => { ${Array.from({ length: o.확인 ?? 1 }, () => "await verify('합계', 합계, 3);").join(' ')} });`,
  ].join('\n');
const 고장 = (tcId: string) => `테스트 고침 고장 내 보기: ${tcId} · 고장 1 · 그 자리 빨강 1`;
const 끝 = (tcId: string, o: string) => `테스트 고침 끝: ${tcId} · ${o}`;
const 경로 = (t: string) => `tests/mda/${t}.spec.ts`;

describe('남은 Fail 수정 요청 읽기 · 프롬프트 · 제목 · 예산', () => {
  it('held 종류를 읽어 묶음 규칙을 탄다 — 사유가 없거나 케이스가 비면 null', () => {
    const 고침 = 테스트고침읽기(요청)!;
    expect(고침).toEqual(남은Fail);
    expect(묶음인가(고침)).toBe(true);
    expect(맡은수(고침)).toBe(2);
    expect(테스트고침읽기({ params: { testFix: { ...남은Fail, cases: [] } } })).toBeNull();
    expect(테스트고침읽기({ params: { testFix: { ...남은Fail, cases: [{ tcId: 'MDA-FN-001', env: 'qa' }] } } })).toBeNull();
  });

  it('프롬프트에 순서(held 떼고 한 번 → 3차까지) · 예산(케이스 2건 × 6분) · 반영 때 사유가 실리고 실행 번호는 없다', () => {
    const 고침 = 테스트고침읽기(요청)!;
    const 계획 = 반영계획만들기({ version: 3, items: [] }, { version: 3, items: [] }, '', 'MDA', undefined, false, 고침);
    const 글 = 반영절({ 계획, 사본: '/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
    expect(글).toContain('apply.md` §7 "남은 Fail 수정"');
    expect(글).toContain('3차까지만');
    expect(글).toContain('케이스 2건 × 6분 = 12분');
    expect(글).toContain('- MDA-FN-002 — 반영 때 사유: 보류 — 남은 Fail(Error: 버튼 없음) · 대상 서버 qa');
    expect(글).not.toContain('RUN');
    expect(글).toContain('`테스트 고침: 남은 Fail · <tcId> · 고친 곳: <한 줄>`');
    expect(PR제목(7, 'MDA', 요청.params)).toBe('[Test Commander] 남은 Fail 수정 · MDA-FN-001, MDA-FN-002');
    expect(테스트고침줄(고침, '다시 돌림 2번(PC 2)')).toBe('테스트 고침: 남은 Fail 수정 · MDA-FN-001, MDA-FN-002 · 다시 돌림 2번(PC 2) · 요구는 그대로');
  });
});

describe('[테스트 수정]으로 판정한 기획서와 다름', () => {
  const 테스트수정 = {
    held: true,
    cases: [
      { tcId: 'MDA-FN-003', env: 'qa', reason: '기획서와 다름(테스트 수정): 검증 실패: 합계' },
      { tcId: 'MDA-FN-004', env: 'qa', reason: '기획서와 다름(테스트 수정): 검증 실패: 합계' },
    ],
    note: '',
  };
  const 글 = (testFix: unknown) => {
    const 고침 = 테스트고침읽기({ params: { prdApply: true, testFix } })!;
    return 반영절({ 계획: 반영계획만들기({ version: 3, items: [] }, { version: 3, items: [] }, '', 'MDA', undefined, false, 고침), 사본: '/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
  };

  it('그런 케이스가 있으면 held 줄 없이 바로 수정하고 기대 결과는 그대로 두라는 줄이 실리고, 없으면 실리지 않는다', () => {
    expect(글(테스트수정)).toContain('held 줄이 없으니 떼지 않고, 수정 전 실행 없이 바로 수정한다');
    expect(글(테스트수정)).toContain('기대 결과(기획서 값)는 그대로 두고 화면에서 읽는 곳 · 시점만 수정한다');
    expect(글(남은Fail)).not.toContain('held 줄이 없으니');
  });

  it('held 줄 없이 읽는 곳만 수정한 파일은 PR 에 넣고, 기대 결과를 화면 값으로 옮긴 파일은 제외한다', () => {
    const 앞 = (t: string) => 케이스글(t, { held: false });
    const 판정 = 파일판정하기({
      고침: 테스트고침읽기({ params: { prdApply: true, testFix: 테스트수정 } })!,
      자식출력: [끝('MDA-FN-003', 'FIXED'), 고장('MDA-FN-003'), 끝('MDA-FN-004', 'FIXED'), 고장('MDA-FN-004')].join('\n'),
      비밀: [],
      예산넘음: false,
      재기: (tcId) => ({ 앞: 앞(tcId), 뒤: tcId === 'MDA-FN-003' ? 앞(tcId).replace("'합계', 합계,", "'합계', await 합계읽기(),") : 앞(tcId).replace('합계, 3)', '합계, 5)'), 경로: 경로(tcId) }),
      바뀐: [경로('MDA-FN-003'), 경로('MDA-FN-004')],
      기획서변경: [],
    });
    expect(판정.files).toEqual([
      { path: 경로('MDA-FN-003'), tcIds: ['MDA-FN-003'], outcome: 'IN_PR' },
      { path: 경로('MDA-FN-004'), tcIds: ['MDA-FN-004'], outcome: 'DROPPED', why: 'EXPECTED_CHANGED' },
    ]);
  });
});

describe('남은 Fail 수정 파일 판정 · 되묻기', () => {
  it('held 만 뗀 FLAKY 는 PR 에 넣고 끝을 FLAKY 로 남긴다 · 3차까지 Fail(NOT_FOUND)인 파일은 복원한다', () => {
    const 판정 = 파일판정하기({
      고침: 테스트고침읽기(요청)!,
      자식출력: [끝('MDA-FN-001', 'FLAKY'), 고장('MDA-FN-001'), 끝('MDA-FN-002', 'NOT_FOUND')].join('\n'),
      비밀: [],
      예산넘음: false,
      재기: (tcId) => ({ 앞: 케이스글(tcId), 뒤: tcId === 'MDA-FN-001' ? 케이스글(tcId, { held: false }) : 케이스글(tcId), 경로: 경로(tcId) }),
      바뀐: [경로('MDA-FN-001'), 경로('MDA-FN-002')],
      기획서변경: [],
    });
    expect(판정.files).toEqual([{ path: 경로('MDA-FN-001'), tcIds: ['MDA-FN-001'], outcome: 'IN_PR' }]);
    expect(판정.cases).toEqual([
      { tcId: 'MDA-FN-001', outcome: 'FLAKY' },
      { tcId: 'MDA-FN-002', outcome: 'NOT_FOUND' },
    ]);
    expect(판정.복원).toEqual([경로('MDA-FN-002')]);
  });

  it('고장 내 보기 단계에 들어갔으면 FLAKY 도 고장 줄이 없을 때 되묻는다', async () => {
    const 부름 = vi.fn(async () => JSON.stringify({ type: 'result', result: '다시 적은 요약' }));
    await 요약되받기(요청, [끝('MDA-FN-001', 'FLAKY'), 끝('MDA-FN-002', 'NOT_FOUND')].join('\n'), 's1', true, 부름);
    expect(부름).toHaveBeenCalledOnce();
    expect((부름.mock.calls[0] as unknown as [unknown, string])[1]).toContain('빠진 케이스: MDA-FN-001)');
  });

  it('결과 요약의 "테스트 고침: 남은 Fail · <tcId> · 고친 곳" 줄을 요약과 케이스마다 고친 곳으로 읽는다', () => {
    const 출력 = ['- 테스트 고침: 남은 Fail · MDA-FN-001 · 고친 곳: held 만 뗌 · 수정 전 그대로 Pass(FLAKY)', '테스트 고침: 남은 Fail · `MDA-FN-002` · 고친 곳: 버튼 기다리기 추가'].join('\n');
    expect(고친곳읽기(출력)).toBe('held 만 뗌 · 수정 전 그대로 Pass(FLAKY) · 버튼 기다리기 추가');
    expect(케이스고친곳읽기(출력, 남은Fail.cases, [])).toEqual(
      new Map([
        ['MDA-FN-001', 'held 만 뗌 · 수정 전 그대로 Pass(FLAKY)'],
        ['MDA-FN-002', '버튼 기다리기 추가'],
      ]),
    );
  });
});
