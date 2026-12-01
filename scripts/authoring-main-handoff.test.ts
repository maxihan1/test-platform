import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import type { 돌린결과 } from './authoring-spawn.js';
import { 교대감시, 교대알림찍기, 알림글, 교대자리, 교대하며, 인수인계줄, type 감시, type 이어하기 } from './authoring-main-handoff.js';
import { 모니터 } from './authoring-monitor.js';
import { 넘긴세션, 흐름더하기, 흐름풀기 } from './authoring-usage.js';

const 값 = { 정리토큰: 550, 교대토큰: 600 };
const 턴 = (크기: number, 쪽들: unknown[] = [{ type: 'text', text: '일한다' }], 보조 = false) =>
  JSON.stringify({ type: 'assistant', parent_tool_use_id: 보조 ? 'toolu_x' : null, message: { id: `m${크기}`, content: 쪽들, usage: { input_tokens: 크기, cache_read_input_tokens: 0, cache_creation_input_tokens: 0 } } });
const 도구 = (id: string, name: string, command?: string) => ({ type: 'tool_use', id, name, input: command === undefined ? {} : { command } });
const 결과줄 = (id: string, 글: string) => JSON.stringify({ type: 'user', parent_tool_use_id: null, message: { content: [{ type: 'tool_result', tool_use_id: id, content: 글 }] } });

describe('교대감시', () => {
  it('55% 에 한 번 알리고, 60% 를 넘으면 다음 도구 결과에서 끊는다', () => {
    const 알림 = vi.fn();
    const 감 = 교대감시(값, 알림);
    감.먹기(턴(100));
    감.먹기(턴(560));
    감.먹기(턴(570));
    expect(알림).toHaveBeenCalledTimes(1);
    감.먹기(턴(610, [도구('b1', 'Bash', 'ls')]));
    expect(감.교대했나()).toBe(false);
    감.먹기(결과줄('b1', 'a.spec.ts'));
    expect(감.교대했나()).toBe(true);
  });

  it('60% 를 넘긴 뒤 도구 없이 끝내는 마지막 턴은 끊지 않는다', () => {
    const 감 = 교대감시(값, () => undefined);
    감.먹기(턴(620, [{ type: 'text', text: '결과 요약' }]));
    expect(감.교대했나()).toBe(false);
  });

  it('뒤에서 폰 · PC 돌려 보기가 돌면 도구 결과가 와도 미룬다', () => {
    let 뒤 = true;
    const 감 = 교대감시(값, () => undefined, () => 뒤);
    감.먹기(턴(610, [도구('r1', 'Bash', 'npm run -s authoring:run -- 게임 cgp')]));
    감.먹기(결과줄('r1', '[게임 돌려 보기] 아직 돈다'));
    expect(감.교대했나()).toBe(false);
    뒤 = false;
    감.먹기(턴(615, [도구('r2', 'Bash', 'npm run -s authoring:run -- 게임 cgp')]));
    감.먹기(결과줄('r2', 'Pass 46 · Fail 11'));
    expect(감.교대했나()).toBe(true);
  });

  it('보조 AI 가 도는 중이면 60% 를 넘어도 돌아올 때까지 안 끊는다 — 보조 줄의 크기는 안 센다', () => {
    const 감 = 교대감시(값, () => undefined);
    감.먹기(턴(500, [도구('a1', 'Agent'), 도구('a2', 'Agent')]));
    감.먹기(턴(900, [{ type: 'text', text: '보조' }], true));
    expect(감.교대했나()).toBe(false);
    감.먹기(턴(620, [{ type: 'text', text: '기다린다' }]));
    감.먹기(결과줄('a1', '묶음 1 끝'));
    expect(감.교대했나()).toBe(false);
    감.먹기(결과줄('a2', '묶음 2 끝'));
    expect(감.교대했나()).toBe(true);
  });

  it('돌던 명령도 끝난 뒤 끊고, 빠른 검사 · 돌려 보기 결과의 끝 줄을 남긴다', () => {
    const 감 = 교대감시(값, () => undefined);
    감.먹기(턴(300, [도구('c1', 'Bash', 'npm run -s authoring:check -- tests/cgp')]));
    감.먹기(결과줄('c1', '형식 통과\n\n[빠른 검사] 통과 · 케이스 47'));
    감.먹기(턴(610, [도구('r1', 'Bash', 'npm run -s authoring:run -- 게임 cgp')]));
    expect(감.교대했나()).toBe(false);
    감.먹기(결과줄('r1', '…\n[돌려 보기] 게임 · Pass 46 · Fail 11'));
    expect(감.교대했나()).toBe(true);
    감.먹기(턴(611, [도구('s1', 'Bash', 'npm run -s authoring:check -- 보조 묶음1 a.spec.ts')]));
    감.먹기(결과줄('s1', '보조 통과'));
    expect(감.결과()).toEqual({ '빠른 검사': '형식 통과 / [빠른 검사] 통과 · 케이스 47', '돌려 보기': '… / [돌려 보기] 게임 · Pass 46 · Fail 11' });
  });
});

describe('인수인계줄', () => {
  it('끝낸 단계 · 지금 단계 · 만든 파일 · 결과 · 보류 · 쪽지를 싣는다', () => {
    const 글 = 인수인계줄({
      단계들: ['케이스 쓰기', '빠른 검사', '폰에서 돌려 보기'],
      새케이스: ['cgp/TP-040.spec.ts', 'cgp/TP-041.spec.ts'],
      결과: { '돌려 보기': 'Pass 46 · Fail 11' },
      보류: [{ tcId: 'TC-CGP-012', reason: '판정 불가 — 자료 어긋남: 40% · 50%' }],
      쪽지: '2P 는 스틱으로 움직인다\n도우미 대기 6초는 짐작',
      차례: 2,
    }).join('\n');
    expect(글).toContain('--- 인수인계 (컨텍스트 60% 로 바뀐 2번째 세션) ---');
    expect(글).toContain('- 끝낸 단계: 케이스 쓰기 · 빠른 검사');
    expect(글).toContain('- 지금 단계: 폰에서 돌려 보기');
    expect(글).toContain('- 만든 케이스 파일 2: cgp/TP-040.spec.ts · cgp/TP-041.spec.ts');
    expect(글).toContain('- 마지막 빠른 검사: 안 돌림');
    expect(글).toContain('- 마지막 돌려 보기: Pass 46 · Fail 11');
    expect(글).toContain('- 보류로 돌린 케이스 1: TC-CGP-012(판정 불가 — 자료 어긋남: 40% · 50%)');
    expect(글).toContain('  > 2P 는 스틱으로 움직인다\n  > 도우미 대기 6초는 짐작');
  });

  it('쪽지는 1,000자에서 자르고, 보류를 못 읽었으면 그 이유를 싣는다', () => {
    const 글 = 인수인계줄({ 단계들: [], 새케이스: [], 결과: {}, 보류: { 사유: '보류 케이스를 못 읽었다 (종료 1)' }, 쪽지: 'ㄱ'.repeat(1_500), 차례: 3 }).join('\n');
    expect(글).toContain('- 지금 단계: 표지 없음');
    expect(글).toContain('- 보류로 돌린 케이스: 못 읽었다 — 보류 케이스를 못 읽었다 (종료 1)');
    expect(글.endsWith(`  > ${'ㄱ'.repeat(1_000)}`)).toBe(true);
  });
});

describe('교대하며', () => {
  const 끝 = (낸것: string): 돌린결과 => ({ 코드: 0, 낸것, 오류: '', 시간초과: false, 멈춤으로죽음: false });
  const 판 = (임시: string, 띄우기: (이어: 이어하기 | undefined, 새감시: () => 감시) => Promise<{ 돌린것: 돌린결과; 앞낸것: string[] }>, 재료 = async () => ({ 단계들: ['케이스 쓰기', '폰에서 돌려 보기'], 새케이스: ['cgp/A.spec.ts'], 보류: [] })) => ({
    번호: 16131, 임시, 처음: undefined, 값, 띄우기, 재료,
    거두기: vi.fn(async () => true), 멈추라했다: () => false, 알린다: vi.fn(), 가리기: (글: string) => 글.replaceAll('pw1234567', '••••••'),
  });

  it('60% 로 끊긴 세션은 거둔 뒤 같은 폴더에서 컨텍스트 교대 · 인수인계로 다시 띄우고, 쪽지는 싣고 지운다 · 교대 알림은 모니터가 새 세션 이유로 읽는다', async () => {
    const 임시 = mkdtempSync(join(tmpdir(), 'handoff-'));
    const 받은: (이어하기 | undefined)[] = [];
    const 띄우기 = vi.fn(async (이어: 이어하기 | undefined, 새감시: () => 감시) => {
      받은.push(이어);
      const 감 = 새감시();
      if (받은.length === 1) {
        감.먹기(턴(560));
        expect(existsSync(join(임시, 교대자리.알림))).toBe(true);
        expect(알림글(임시)).toContain(join(임시, 교대자리.쪽지));
        writeFileSync(join(임시, 교대자리.쪽지), '비밀번호 pw1234567 로 들어간다');
        감.먹기(턴(610, [도구('b1', 'Bash', 'ls')]));
        감.먹기(결과줄('b1', 'x'));
        return { 돌린것: { ...끝('첫'), 코드: null, 마감으로끊김: true as const }, 앞낸것: ['크레딧'] };
      }
      return { 돌린것: 끝('둘'), 앞낸것: [] };
    });
    const o = 판(임시, 띄우기);
    const r = await 교대하며(o);
    expect(띄우기).toHaveBeenCalledTimes(2);
    expect(o.거두기).toHaveBeenCalledTimes(1);
    expect(받은[1]).toMatchObject({ 번호: 16131, 이유: 'CONTEXT', 까닭: null });
    const 인수 = 받은[1]!.인수!.join('\n');
    expect(인수).toContain('- 지금 단계: 폰에서 돌려 보기');
    expect(인수).toContain('  > 비밀번호 •••••• 로 들어간다');
    expect(existsSync(join(임시, 교대자리.쪽지))).toBe(false);
    expect(existsSync(join(임시, 교대자리.알림))).toBe(false);
    expect(r).toMatchObject({ 돌린것: { 낸것: '둘' }, 앞낸것: ['크레딧', 넘긴세션('첫')] });
    const m = 모니터({ 가리기: (글: string) => 글 });
    const 시작 = JSON.stringify({ type: 'system', subtype: 'init' });
    m.먹기(시작);
    for (const [글] of vi.mocked(o.알린다).mock.calls) m.알림(글);
    m.먹기(시작);
    expect(m.꺼내기().filter((x) => x.kind === 'SESSION').map((x) => x.text)).toContain('세션 2 시작 · 컨텍스트 교대');
  });

  it('60% 전에 끝난 세션은 그대로 낸다', async () => {
    const 띄우기 = vi.fn(async (_이어: 이어하기 | undefined, 새감시: () => 감시) => (새감시().먹기(턴(100)), { 돌린것: 끝('하나'), 앞낸것: [] }));
    const r = await 교대하며(판(mkdtempSync(join(tmpdir(), 'handoff-')), 띄우기));
    expect(띄우기).toHaveBeenCalledTimes(1);
    expect(r.돌린것.낸것).toBe('하나');
  });

  it('단계 · 만든 케이스가 그대로인 교대가 두 번 이어지면 그치고 끊김(코드 1)으로 낸다', async () => {
    const 띄우기 = vi.fn(async (_이어: 이어하기 | undefined, 새감시: () => 감시) => {
      const 감 = 새감시();
      감.먹기(턴(610, [도구('b1', 'Bash', 'cat 큰파일')]));
      감.먹기(결과줄('b1', '…'));
      return { 돌린것: { ...끝('읽기만'), 코드: null, 마감으로끊김: true as const }, 앞낸것: [] };
    });
    const r = await 교대하며(판(mkdtempSync(join(tmpdir(), 'handoff-')), 띄우기, async () => ({ 단계들: ['케이스 쓰기'], 새케이스: [], 보류: [] })));
    expect(띄우기).toHaveBeenCalledTimes(3);
    expect(r.돌린것).toMatchObject({ 코드: 1, 오류: expect.stringContaining('컨텍스트 교대를 2번') });
  });

  it('케이스를 고치거나(보조 AI 가 고친 것도) 새 실행 기록을 남긴 세션은 단계 · 만든 케이스가 그대로여도 헛교대로 세지 않는다 — 고치지 않고 다시 실행만 부른 세션 · 진행 메모 쓰기는 센다 (AFX-F5-01)', async () => {
    const 임시 = mkdtempSync(join(tmpdir(), 'handoff-'));
    const 고침 = { type: 'tool_use', id: 'e1', name: 'Edit', input: { file_path: '/work/author-16131/tree/tests/cgp/A.spec.ts' } };
    const 메모 = { type: 'tool_use', id: 'w1', name: 'Write', input: { file_path: '/work/author-16131/assets/resume-memo.md' } };
    const 실행 = 도구('r1', 'Bash', 'npm run -s authoring:run -- 게임 cgp');
    const 보조고침 = JSON.stringify({ type: 'assistant', parent_tool_use_id: 'toolu_x', message: { content: [{ ...고침, id: 'e2' }] } });
    const 세션들: ((감: 감시) => unknown)[] = [
      (감) => 감.먹기(턴(610, [고침])),
      (감) => (writeFileSync(join(임시, 'gate3-game-2~폰~1.json'), '{}'), 감.먹기(턴(610, [실행]))),
      (감) => (감.먹기(보조고침), 감.먹기(턴(610, [실행]))),
      (감) => 감.먹기(턴(610, [실행])),
      (감) => 감.먹기(턴(610, [메모])),
    ];
    let 차례 = 0;
    const 띄우기 = vi.fn(async (_이어: 이어하기 | undefined, 새감시: () => 감시) => {
      const 감 = 새감시();
      const 세션 = 세션들[차례++];
      if (세션 === undefined) return { 돌린것: 끝('끝냄'), 앞낸것: [] };
      세션(감);
      for (const id of ['e1', 'r1', 'w1']) 감.먹기(결과줄(id, '[게임 돌려 보기] Fail 11건 — 케이스를 수정하고 다시 부른다'));
      return { 돌린것: { ...끝('고침'), 코드: null, 마감으로끊김: true as const }, 앞낸것: [] };
    });
    const r = await 교대하며(판(임시, 띄우기));
    expect(띄우기).toHaveBeenCalledTimes(5);
    expect(r.돌린것).toMatchObject({ 코드: 1, 오류: expect.stringContaining('컨텍스트 교대를 2번') });
  });

  it('뒤에서 앱 crawl 이 돌면 교대를 미룬다 — 끊으면 거두기가 crawl 을 꺼 처음부터 다시 돈다 (AFX-F5-01)', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'handoff-asset-'));
    mkdirSync(join(자료, 'crawl-run'));
    writeFileSync(join(자료, 'crawl-run', 'pid'), String(process.pid));
    const 띄우기 = vi.fn(async (_이어: 이어하기 | undefined, 새감시: () => 감시) => {
      const 감 = 새감시();
      감.먹기(턴(610, [도구('b1', 'Bash', 'npx tsx scripts/authoring-app-crawl.ts /work/자료')]));
      감.먹기(결과줄('b1', '[앱 crawl] 아직 돈다'));
      expect(감.교대했나()).toBe(false);
      return { 돌린것: 끝('하나'), 앞낸것: [] };
    });
    await 교대하며({ ...판(mkdtempSync(join(tmpdir(), 'handoff-')), 띄우기), 자료 });
    expect(띄우기).toHaveBeenCalledTimes(1);
  });

  it('교대로 끊은 세션 출력은 사용량에서 끊김(partial)으로 세지 않는다 — 크레딧 자식 출력은 그대로 둔다 (AFX-F5-01)', async () => {
    const 띄우기 = vi.fn(async (이어: 이어하기 | undefined, 새감시: () => 감시) => {
      const 감 = 새감시();
      if (이어 !== undefined) return { 돌린것: 끝(JSON.stringify({ type: 'result', result: '요약', total_cost_usd: 1 })), 앞낸것: [] };
      감.먹기(턴(610, [도구('b1', 'Bash', 'ls')]));
      감.먹기(결과줄('b1', 'x'));
      return { 돌린것: { ...끝(턴(610)), 코드: null, 마감으로끊김: true as const }, 앞낸것: [턴(5)] };
    });
    const r = await 교대하며(판(mkdtempSync(join(tmpdir(), 'handoff-')), 띄우기));
    expect(r.앞낸것.map((x) => 흐름풀기(x).사용량.partial)).toEqual([true, false]);
    expect([...r.앞낸것, r.돌린것.낸것].map(흐름풀기).reduce(흐름더하기).사용량).toMatchObject({ partial: true, input: 615 });
  });

  it('교대 뒤 앞 세션을 못 거두면 끊김(코드 1)으로 낸다 — 「못 띄웠다」로 읽히지 않게', async () => {
    const 띄우기 = vi.fn(async (_이어: 이어하기 | undefined, 새감시: () => 감시) => {
      const 감 = 새감시();
      감.먹기(턴(610, [도구('b1', 'Bash', 'ls')]));
      감.먹기(결과줄('b1', 'x'));
      return { 돌린것: { ...끝('첫'), 코드: null, 마감으로끊김: true as const }, 앞낸것: [] };
    });
    const o = { ...판(mkdtempSync(join(tmpdir(), 'handoff-')), 띄우기), 거두기: vi.fn(async () => false) };
    const r = await 교대하며(o);
    expect(띄우기).toHaveBeenCalledTimes(1);
    expect(r.돌린것.코드).toBe(1);
  });

});

describe('교대알림찍기', () => {
  it('임시 자리에 알림이 있으면 ※ 로 찍고, 없으면 아무것도 안 찍는다', () => {
    const 임시 = mkdtempSync(join(tmpdir(), 'handoff-'));
    const 찍음 = vi.spyOn(console, 'log').mockImplementation(() => undefined);
    교대알림찍기({ AUTHORING_GATE3_DIR: 임시 });
    expect(찍음).not.toHaveBeenCalled();
    writeFileSync(join(임시, 교대자리.알림), '메인 AI 에게: 곧 바뀐다\n');
    교대알림찍기({ AUTHORING_GATE3_DIR: 임시 });
    expect(찍음).toHaveBeenCalledWith('※ 메인 AI 에게: 곧 바뀐다');
    찍음.mockRestore();
  });
});
