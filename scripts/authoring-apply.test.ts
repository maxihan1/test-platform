// 반영 요청 — 기준 버전과 현재 버전을 비교해 다시 쓸 요구 · 종류와 지울 케이스를 정한다 (도메인/작성 §3.6 「사람이 고칠 때」 「고친 요구만 다시 작성」)
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { PrdItem } from '@platform/kit/types';
import { describe, expect, it } from 'vitest';

import { 바뀐종류, 반영계획만들기, 반영뒤줄, 반영막힘, 반영요청인가, 반영절, 화면이맞음읽기, 화면이맞음줄 } from './authoring-apply.js';
import { 원장과남은번호 } from './authoring-ledger-io.js';

const 항목 = (reqId: string, text: string): PrdItem => ({ reqId, feature: '회원가입', text, basis: [{ from: '기획서.docx', quote: text }], status: 'CONFIRMED' });
const 표 = (줄들: [string, string, string][]) =>
  [
    '## 요구사항',
    '',
    '| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |',
    '|---|---|---|---|---|---|---|---|',
    ...줄들.map(([축, 출처, tcId], i) => `| ${String(i + 1)} | ${축} | 전 | 조 | 결 | ${출처} | ${tcId} | 2026-10-11 |`),
    '',
  ].join('\n');

describe('바뀐종류', () => {
  it('숫자 한도가 바뀌면 정상 · UI 에 경계를 더한다', () => {
    expect(바뀐종류('비밀번호는 8자 이상이어야 한다', '비밀번호는 10자 이상이어야 한다')).toEqual(['정상', '경계', 'UI']);
  });

  it('설계가 같으면 정상 · UI 만 다시 쓴다', () => {
    expect(바뀐종류('비밀번호는 8자 이상이어야 한다', '비밀번호는 8자 이상으로 적어야 한다')).toEqual(['정상', 'UI']);
  });

  it('예외 기법이 생기면 예외를 더한다', () => {
    expect(바뀐종류('아이디를 적는다', '아이디가 형식에 맞지 않으면 안내 문구가 보인다')).toEqual(['정상', '예외', 'UI']);
  });

  it('게임 애플리케이션은 게임 관점 칸으로 비교한다 — 리젠 시간이 바뀌면 경계를 다시 쓴다', () => {
    expect(바뀐종류('임프는 리젠 20초 뒤 다시 나온다', '임프는 리젠 30초 뒤 다시 나온다', true)).toEqual(['정상', '경계', 'UI']);
    expect(바뀐종류('임프는 리젠 20초 뒤 다시 나온다', '임프는 리젠 30초 뒤 다시 나온다')).toEqual(['정상', 'UI']);
  });
});

describe('반영계획만들기', () => {
  const 기준 = { version: 3, items: [항목('X-REQ-001', '비밀번호는 8자 이상이어야 한다'), 항목('X-REQ-002', '약관에 동의한다'), 항목('X-REQ-003', '가입하면 환영 문구가 보인다')] };
  const 지금 = { version: 5, items: [항목('X-REQ-001', '비밀번호는 10자 이상이어야 한다'), 항목('X-REQ-003', '가입하면 환영 문구가 보인다'), 항목('X-REQ-004', '가입하면 메일이 간다')] };
  const main표 = 표([
    ['정상', 'X-REQ-001', 'X-FN-001'],
    ['경계', 'X-REQ-001', 'X-FN-002'],
    ['정상', 'X-REQ-002', 'X-FN-004'],
    ['정상', 'X-REQ-002 · X-REQ-003', 'X-FN-007'],
    ['UI', 'X-REQ-003', 'X-UI-003'],
  ]);

  it('바뀐 항목은 덮던 케이스 · 옛 문장 · 다시 쓸 종류, 새 항목은 번호, 지운 항목은 그 요구만 덮던 케이스를 지운다', () => {
    expect(반영계획만들기(지금, 기준, main표, 'X')).toEqual({
      기준판: 3,
      지금판: 5,
      다시씀: [
        {
          번호: 'X-REQ-001',
          옛문장: '비밀번호는 8자 이상이어야 한다',
          새문장: '비밀번호는 10자 이상이어야 한다',
          다시쓸종류: ['정상', '경계', 'UI'],
          케이스: [{ tcId: 'X-FN-001', 축: '정상' }, { tcId: 'X-FN-002', 축: '경계' }],
        },
      ],
      새항목: ['X-REQ-004'],
      지움: [{ 번호: 'X-REQ-002', 지울케이스: ['X-FN-004'], 남길케이스: ['X-FN-007'] }],
    });
  });

  it('기준 버전이 없으면 전부 새 항목이고, 표가 이미 덮는 항목은 네 종류를 다 다시 쓴다 — 케이스가 둘로 생기지 않게', () => {
    const r = 반영계획만들기(지금, null, main표, 'X');
    expect(r.기준판).toBeNull();
    expect(r.다시씀.map((x) => [x.번호, x.옛문장, x.다시쓸종류])).toEqual([
      ['X-REQ-001', null, ['정상', '경계', '예외', 'UI']],
      ['X-REQ-003', null, ['정상', '경계', '예외', 'UI']],
    ]);
    expect(r.새항목).toEqual(['X-REQ-004']);
    expect(r.지움).toEqual([]);
  });

  it('게임 시나리오 미션이 덮던 규칙이 바뀌면 다시 쓸 종류에 「미션」이 든다 — 미션 기대값을 새 공식으로 다시 셈한다', () => {
    const 게임기준 = { version: 1, items: [항목('X-REQ-086', '마력탄 피해는 5 × 1.30 이다')] };
    const 게임지금 = { version: 2, items: [항목('X-REQ-086', '마력탄 피해는 6 × 1.30 이다')] };
    const r = 반영계획만들기(게임지금, 게임기준, 표([['미션', 'X-REQ-086 · 미션 M06', 'X-GS-006']]), 'X', undefined, true);
    expect(r.다시씀.map((x) => [x.번호, x.다시쓸종류, x.케이스])).toEqual([['X-REQ-086', ['정상', 'UI', '미션'], [{ tcId: 'X-GS-006', 축: '미션' }]]]);
    expect(r.새항목).toEqual([]);
    expect(반영계획만들기(지금, 기준, main표, 'X').다시씀[0]!.다시쓸종류).not.toContain('미션');
  });

  it('바뀌었는데 덮는 케이스가 없는 번호는 새 항목으로 — 설계 목록 그대로 새로 쓴다', () => {
    const 덮음없음 = 표([['정상', 'X-REQ-001', 'X-FN-001']]);
    const r = 반영계획만들기({ version: 2, items: [항목('X-REQ-001', 'a'), 항목('X-REQ-002', '20개까지 담는다')] }, { version: 1, items: [항목('X-REQ-001', 'a'), 항목('X-REQ-002', '10개까지 담는다')] }, 덮음없음, 'X');
    expect([r.다시씀, r.새항목]).toEqual([[], ['X-REQ-002']]);
  });

  it('반영할 것이 없으면 막는다', () => {
    const 같음 = 반영계획만들기(기준, 기준, main표, 'X');
    expect(반영막힘(같음)).toMatch(/반영할 것이 없다/);
    expect(반영막힘(반영계획만들기(지금, 기준, main표, 'X'))).toBeNull();
  });

  it('화면이 맞음 번호를 현재 버전 문장 · 덮던 케이스와 같이 싣고, 반영할 것이 없어도 막지 않는다 — 읽은 버전에 없는 번호는 뺀다', () => {
    const 화면 = [{ runId: 42, tcId: 'X-FN-007', env: 'qa', reqIds: ['X-REQ-002', 'X-REQ-003', 'X-REQ-009'] }];
    const r = 반영계획만들기(기준, 기준, main표, 'X', 화면);
    expect(r.화면이맞음).toEqual([{
      runId: 42,
      tcId: 'X-FN-007',
      env: 'qa',
      번호들: [
        { 번호: 'X-REQ-002', 문장: '약관에 동의한다', 케이스: [{ tcId: 'X-FN-004', 축: '정상' }, { tcId: 'X-FN-007', 축: '정상' }] },
        { 번호: 'X-REQ-003', 문장: '가입하면 환영 문구가 보인다', 케이스: [{ tcId: 'X-FN-007', 축: '정상' }, { tcId: 'X-UI-003', 축: 'UI' }] },
      ],
    }]);
    expect([r.다시씀, r.새항목, r.지움]).toEqual([[], [], []]);
    expect(반영막힘(r)).toBeNull();
  });

  it('화면이 맞음 번호가 읽은 버전에 하나도 없고 반영할 것도 없으면 막는다 — 할 일 없는 자식을 띄우지 않는다', () => {
    const r = 반영계획만들기(기준, 기준, main표, 'X', [{ runId: 42, tcId: 'X-FN-007', env: 'qa', reqIds: ['X-REQ-009'] }]);
    expect(반영막힘(r)).toMatch(/지금 버전에 없다/);
  });

  it('화면이 맞음 여러 건 가운데 하나라도 고칠 번호가 있으면 막지 않는다 (PRD-F9-20)', () => {
    const 둘 = [
      { runId: 42, tcId: 'X-FN-007', env: 'qa', reqIds: ['X-REQ-009'] },
      { runId: 43, tcId: 'X-FN-004', env: 'stage', reqIds: ['X-REQ-002'] },
    ];
    const r = 반영계획만들기(기준, 기준, main표, 'X', 둘);
    expect(r.화면이맞음?.map((x) => [x.runId, x.env, x.번호들.map((n) => n.번호)])).toEqual([[42, 'qa', []], [43, 'stage', ['X-REQ-002']]]);
    expect(반영막힘(r)).toBeNull();
  });
});

describe('화면이맞음읽기', () => {
  it('params.screenRight 가 형태에 맞을 때만 — 재실행 행도 서버가 물려 둔 칸을 읽는다. 옛 한 건 형태도 목록으로', () => {
    const 칸 = { runId: 42, tcId: 'X-FN-007', env: 'qa', reqIds: ['X-REQ-002', 3] };
    expect(화면이맞음읽기({ params: { prdApply: true, screenRight: 칸 } })).toEqual([{ ...칸, reqIds: ['X-REQ-002'] }]);
    expect(화면이맞음읽기({ params: { prdApply: true } })).toBeUndefined();
    expect(화면이맞음읽기({ params: { screenRight: { ...칸, runId: '42' } } })).toBeNull();
    expect(화면이맞음읽기({})).toBeUndefined();
  });

  it('목록이면 칸마다 읽고 누른 사람 · 때는 버린다. 한 칸이라도 틀리거나 비었으면 null (PRD-F9-20)', () => {
    const 칸 = { runId: 42, tcId: 'X-FN-007', env: 'qa', reqIds: ['X-REQ-002'], byName: '검사', at: '2026-10-13T00:00:00.000Z' };
    expect(화면이맞음읽기({ params: { screenRight: [칸, { ...칸, runId: 43 }] } })).toEqual([
      { runId: 42, tcId: 'X-FN-007', env: 'qa', reqIds: ['X-REQ-002'] },
      { runId: 43, tcId: 'X-FN-007', env: 'qa', reqIds: ['X-REQ-002'] },
    ]);
    expect(화면이맞음읽기({ params: { screenRight: [칸, { ...칸, env: 1 }] } })).toBeNull();
    expect(화면이맞음읽기({ params: { screenRight: [] } })).toBeNull();
  });
});

describe('반영절 · 화면이맞음줄', () => {
  const 계획 = { 기준판: 1, 지금판: 1, 다시씀: [], 새항목: [], 지움: [], 화면이맞음: [{ runId: 42, tcId: 'X-FN-007', env: 'qa', 번호들: [{ 번호: 'X-REQ-002', 문장: '약관에 동의한다', 케이스: [] }] }] };

  it('화면이 맞음 줄에 실행 · 케이스 · 번호 · 결과 파일 · 원장 명령을 싣고, 대상 서버 목록에 그 env 가 없으면 알린다', () => {
    const 줄 = 반영절({ 계획, 사본: '/w/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
    expect(줄).toContain('실행 RUN 42 에서 실패한 X-FN-007');
    expect(줄).toContain('번호 X-REQ-002');
    expect(줄).toContain('결과 파일: /w/자료/out/prd.json');
    expect(줄).toContain('npm run prd:ledger -- /w/자료');
    expect(줄).toContain('/w/자료/traces/RUN42-X-FN-007.txt');
    expect(줄).not.toContain('⚠️');
    expect(반영절({ 계획, 사본: '/w/자료/apply.json' }, [{ env: 'stage' }]).join('\n')).toContain('⚠️ 위 대상 서버 목록에 qa 가 없다');
    expect(반영절({ 계획: { ...계획, 화면이맞음: undefined }, 사본: '/w/자료/apply.json' }).join('\n')).not.toContain('화면이 맞음');
  });

  it('화면이 맞음이 여러 건이면 건마다 한 줄 · 없는 서버는 그 서버만 알린다 (PRD-F9-20)', () => {
    const 둘 = { ...계획, 화면이맞음: [...계획.화면이맞음, { runId: 43, tcId: 'X-FN-008', env: 'stage', 번호들: [] }] };
    const 줄 = 반영절({ 계획: 둘, 사본: '/w/자료/apply.json' }, [{ env: 'qa' }]).join('\n');
    expect(줄).toContain('실행 RUN 42 에서 실패한 X-FN-007');
    expect(줄).toContain('실행 RUN 43 에서 실패한 X-FN-008');
    expect(줄).toContain('⚠️ 위 대상 서버 목록에 stage 가 없다');
    expect(줄).not.toContain('목록에 qa 가 없다');
  });

  it('반영 · 화면이 맞음 둘 다 계정이 PLATFORM_ACCOUNTS 에 있다고 알린다 — 값은 싣지 않는다', () => {
    expect(반영절({ 계획, 사본: '/w/자료/apply.json' }, [{ env: 'qa' }]).join('\n')).toContain('PLATFORM_ACCOUNTS');
    expect(반영절({ 계획: { ...계획, 화면이맞음: undefined }, 사본: '/w/자료/apply.json' }).join('\n')).toContain('PLATFORM_ACCOUNTS');
  });

  it('PR 머리 줄 — 고친 번호가 없으면 케이스만 고친 것이다', () => {
    expect(화면이맞음줄([{ runId: 42, tcId: 'X-FN-007' }], ['X-REQ-002', 'X-REQ-003'])).toBe('화면이 맞음: RUN 42 · X-FN-007 · 수정한 요구사항 X-REQ-002 · X-REQ-003');
    expect(화면이맞음줄([{ runId: 42, tcId: 'X-FN-007' }], [])).toBe('화면이 맞음: RUN 42 · X-FN-007 · 수정한 요구사항 없음 — 케이스만');
    expect(화면이맞음줄([{ runId: 42, tcId: 'X-FN-007' }, { runId: 43, tcId: 'X-FN-008' }], [])).toBe('화면이 맞음: RUN 42 · X-FN-007, RUN 43 · X-FN-008 · 수정한 요구사항 없음 — 케이스만');
  });
});

describe('반영요청인가', () => {
  it('params.prdApply 가 true 일 때만', () => {
    expect(반영요청인가({ params: { prdApply: true } })).toBe(true);
    expect(반영요청인가({ params: { prdApply: 'true' } })).toBe(false);
    expect(반영요청인가({ params: {} })).toBe(false);
    expect(반영요청인가({})).toBe(false);
  });
});

describe('반영뒤줄', () => {
  it('판 비교 한 줄과, 지울 케이스 파일이 남았으면 경고를 단다', () => {
    const 트리 = mkdtempSync(join(tmpdir(), 'apply-'));
    try {
      mkdirSync(join(트리, 'tests', 'x', 'pages'), { recursive: true });
      writeFileSync(join(트리, 'tests', 'x', 'X-FN-004.spec.ts'), '');
      const 계획 = { 기준판: 3, 지금판: 5, 다시씀: [], 새항목: ['X-REQ-004'], 지움: [{ 번호: 'X-REQ-002', 지울케이스: ['X-FN-004', 'X-FN-005'], 남길케이스: [] }] };
      expect(반영뒤줄(계획, 트리, 'x')).toEqual([
        '표준 기획서 반영: 버전 3 → 버전 5 · 다시 씀 0 · 새 항목 1 · 지움 1',
        '⚠️ 지운 요구만 덮던 케이스가 남음 1 — X-FN-004',
      ]);
      rmSync(join(트리, 'tests', 'x', 'X-FN-004.spec.ts'));
      expect(반영뒤줄({ ...계획, 기준판: null }, 트리, 'x')).toEqual(['표준 기획서 반영: 기준 버전 없음 → 버전 5 · 다시 씀 0 · 새 항목 1 · 지움 1']);
    } finally {
      rmSync(트리, { recursive: true, force: true });
    }
  });
});

describe('원장과남은번호 — 반영 요청', () => {
  const main표 = 표([['정상', 'X-REQ-001', 'X-FN-001']]);
  const 깃 = (망가짐: boolean) => (인자: string[]) => {
    if (망가짐) return { ok: false, 낸것: '', 이유: '망가짐' };
    if (인자[0] === 'ls-tree') return { ok: true, 낸것: 'docs/cases/X.md\0' };
    return { ok: true, 낸것: main표 };
  };
  const 기준판 = { version: 1, items: [항목('X-REQ-001', '비밀번호는 8자 이상이어야 한다')] };
  const 부르기 = (폴더: string, 지금: PrdItem[], 망가짐 = false) =>
    원장과남은번호({ 계획: [], 자료폴더: 폴더, 깃: 깃(망가짐), 기준: 'abc', 서비스: 'X', 폴더: 'x', 이어작성원본: null, 지금, 옮긴다: false, 반영: { 지금판: 2, 기준판 } });

  it('반영 계획을 사본에 쓰고 절 재료를 준다 — 원본 원장은 없다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'apply-io-'));
    try {
      const r = 부르기(폴더, [항목('X-REQ-001', '비밀번호는 10자 이상이어야 한다')]);
      if ('막힘' in r) throw new Error(r.막힘);
      expect(r.반영?.사본).toBe(join(폴더, 'apply.json'));
      expect(r.반영?.계획.다시씀.map((x) => [x.번호, x.케이스])).toEqual([['X-REQ-001', [{ tcId: 'X-FN-001', 축: '정상' }]]]);
      expect(JSON.parse(readFileSync(join(폴더, 'apply.json'), 'utf8'))).toEqual(r.반영?.계획);
      expect(r.원본원장).toEqual({ 없음: '옮기지 않는 요청이다' });
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('반영할 것이 없거나 기준 표를 못 읽으면 막는다 — 덮던 케이스를 모르고 돌면 케이스가 둘로 생긴다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'apply-io-'));
    try {
      expect(부르기(폴더, 기준판.items)).toEqual({ 막힘: expect.stringMatching(/반영할 것이 없다/) as unknown });
      expect(부르기(폴더, [항목('X-REQ-001', '10자')], true)).toEqual({ 막힘: expect.stringMatching(/망가짐/) as unknown });
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('화면이 맞음 칸 모양이 틀렸으면 보통 반영으로 돌지 않고 막는다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'apply-io-'));
    try {
      const r = 원장과남은번호({ 계획: [], 자료폴더: 폴더, 깃: 깃(false), 기준: 'abc', 서비스: 'X', 폴더: 'x', 이어작성원본: null, 지금: [항목('X-REQ-001', '10자')], 옮긴다: false, 반영: { 지금판: 1, 기준판, 화면이맞음: null } });
      expect(r).toEqual({ 막힘: expect.stringMatching(/screenRight/) as unknown });
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });

  it('화면이 맞음이면 반영할 것이 없어도 막지 않고 그 칸을 사본에 싣는다', () => {
    const 폴더 = mkdtempSync(join(tmpdir(), 'apply-io-'));
    try {
      const 화면이맞음 = [{ runId: 42, tcId: 'X-FN-001', env: 'qa', reqIds: ['X-REQ-001'] }];
      const r = 원장과남은번호({ 계획: [], 자료폴더: 폴더, 깃: 깃(false), 기준: 'abc', 서비스: 'X', 폴더: 'x', 이어작성원본: null, 지금: 기준판.items, 옮긴다: false, 반영: { 지금판: 1, 기준판, 화면이맞음 } });
      if ('막힘' in r) throw new Error(r.막힘);
      expect(JSON.parse(readFileSync(join(폴더, 'apply.json'), 'utf8')).화면이맞음).toEqual([{
        runId: 42, tcId: 'X-FN-001', env: 'qa', 번호들: [{ 번호: 'X-REQ-001', 문장: '비밀번호는 8자 이상이어야 한다', 케이스: [{ tcId: 'X-FN-001', 축: '정상' }] }],
      }]);
    } finally {
      rmSync(폴더, { recursive: true, force: true });
    }
  });
});
