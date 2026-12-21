// 도중에 다시 안 돌 케이스 가르기 검사 — 표시한 Fail 중 값 다름만 실패에서 빼기 · 3번 Fail 제외 · 표시를 서버 고장 집계에서 빼기
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { describe, expect, it, vi } from 'vitest';

import { 최종상한멈춘것들 } from './authoring-proc-rerun.js';
import { 검증실패안내, 같은오류안내, 다름번호들, 멈춘읽기, 실패빨강, 최종멈춘고르기 } from './authoring-run3-stop.js';

const 표시 = (파일: string, tcId: string | null) => ({ 파일, tcId, 오류: '기획서와 다름 표시' });

describe('실패빨강', () => {
  it('표시한 케이스라도 첫 오류가 검증 실패일 때만 뺀다 — 시간 초과 · 크래시는 센다', () => {
    const 빨강 = [['p.spec.ts A', { 상태: '빨강', 오류: '검증 실패: 한도 안내' }], ['p.spec.ts B', { 상태: '빨강', 오류: 'Test timeout of 120000ms exceeded.' }], ['q.spec.ts', { 상태: '빨강', 오류: '검증 실패: 다른 값' }]] as const;
    expect(실패빨강(빨강, [표시('p.spec.ts', 'A'), 표시('p.spec.ts', 'B')]).map(([이름]) => 이름)).toEqual(['p.spec.ts B', 'q.spec.ts']);
  });

  it('게임 미션의 확인 문장 Fail 은 앞에 Error: 가 붙어도 표시했으면 뺀다', () => {
    const 빨강 = [['g.spec.ts A', { 상태: '빨강', 오류: 'Error: 검증 실패: 미션이 완료된다' }]] as const;
    expect(실패빨강(빨강, [표시('g.spec.ts', 'A')])).toEqual([]);
  });
});

describe('멈춘읽기', () => {
  it('게임 기록도 spec-differs.txt 에 표시한 케이스를 도중 다시 실행에서 뺀다 (2026-12-06 사용자)', () => {
    const d = mkdtempSync(join(tmpdir(), 'run3-stop-'));
    try {
      writeFileSync(join(d, 'spec-differs.txt'), 'G-FN-002\n');
      const 읽음 = 멈춘읽기(d, 'gate3-game', { 'g/P.spec.ts': 0 }, new Map(), () => ['G-FN-001', 'G-FN-002'], () => new Set());
      expect(읽음.다름).toEqual([표시('g/P.spec.ts', 'G-FN-002')]);
    } finally {
      rmSync(d, { recursive: true, force: true });
    }
  });
});

describe('최종 확인 상한', () => {
  const 판 = (기록: string, 시작: number, 케이스들: { tcId: string; 상태: '초록' | '빨강'; 오류: string | null }[], 오류: string | null = null) => ({ 기록, 시작, 느림: false, 끝: false, 상태들: [케이스들.length > 0 && 케이스들.every((k) => k.상태 === '초록') ? 'expected' : 'unexpected'], 시간들: [1], 오류, 케이스들 });
  const 빨 = (tcId: string, 오류 = '시간 초과') => ({ tcId, 상태: '빨강' as const, 오류 });
  const 초 = (tcId: string) => ({ tcId, 상태: '초록' as const, 오류: null });

  it('가장 늦은 최종 확인에서 Fail 인 케이스가 후보다 — 1번만 한 프로시저도 든다. 뒤에 Pass 한 케이스 · 보류로 변경한 케이스는 빼고, 첨부 없이 죽은 판은 첫 케이스만 Fail 이다 (2026-12-09 사용자 E1 · 상한 1번)', () => {
    const 판들 = new Map([
      ['p.spec.ts', [판('gate3-game-끝-1~P1~1.json', 100, [초('A'), 빨('B'), 빨('C'), 빨('D')]), 판('gate3-game-끝-2~P1~1.json', 200, [초('A'), 빨('B', '검증 실패: 금액'), 빨('C'), 빨('D')]), 판('gate3-game-7_1~P1~1.json', 300, [초('C')])]],
      ['q.spec.ts', [판('gate3-game-끝-1~P1~1.json', 100, [빨('A')])]],
      ['r.spec.ts', [판('gate3-game-끝-1~P1~1.json', 100, [초('A'), 초('B')]), 판('gate3-game-끝-3~P1~1.json', 400, [], '앱이 꺼졌다')]],
    ]);
    const 후보 = 최종상한멈춘것들({ 'p.spec.ts': 0, 'q.spec.ts': 0, 'r.spec.ts': 0 }, 판들, 'gate3-game', () => ['A', 'B', 'C', 'D'], (f) => new Set(f === 'p.spec.ts' ? ['D'] : []));
    expect(후보).toEqual([
      { 파일: 'p.spec.ts', tcId: 'B', 오류: '검증 실패: 금액' },
      { 파일: 'q.spec.ts', tcId: 'A', 오류: '시간 초과' },
      { 파일: 'q.spec.ts', tcId: 'B', 오류: '오류 글 없음' },
      { 파일: 'r.spec.ts', tcId: 'A', 오류: '앱이 꺼졌다' },
    ]);
  });

  it('알리는 것은 지금 판정이 그냥 빨강인 것만이다 — 다시 볼 것 · 폰 차이 · 3번 Fail 로 이미 제외한 것 · 기획서와 다름 표시의 검증 실패는 빼고 표시 케이스의 시간 초과는 남긴다', () => {
    const m = (tcId: string, 오류 = '시간 초과') => ({ 파일: 'p.spec.ts', tcId, 오류 });
    const 후보 = [m('A'), m('B'), m('C'), m('D', '검증 실패: 금액'), m('E')];
    expect(최종멈춘고르기(후보, new Set(['p.spec.ts A', 'p.spec.ts C', 'p.spec.ts D', 'p.spec.ts E']), [m('C')], [표시('p.spec.ts', 'D'), 표시('p.spec.ts', 'E')])).toEqual([m('A'), m('E')]);
    expect(최종멈춘고르기([m('F', 'Error: 검증 실패: 미션이 완료된다')], new Set(['p.spec.ts F']), [], [표시('p.spec.ts', 'F')])).toEqual([]);
  });
});

describe('검증실패안내', () => {
  it('표시 안 한 확인 문장 Fail 만 tcId 로 모아 기획서와 다름으로 적기 전에 네 가지 확인을 맡기라고 알린다. 시간 초과 · 표시한 것은 안 싣고 게임 미션의 Error: 앞말도 싣는다', () => {
    const 빨강 = [
      ['p.spec.ts A', { 상태: '빨강', 오류: '검증 실패: 한도 안내' }],
      ['p.spec.ts B', { 상태: '빨강', 오류: 'Test timeout of 120000ms exceeded.' }],
      ['g/C-1.spec.ts', { 상태: '빨강', 오류: '검증 실패: 다른 값' }],
      ['p.spec.ts D', { 상태: '빨강', 오류: '검증 실패: 표시함' }],
      ['p.spec.ts E', { 상태: '빨강', 오류: 'Error: 검증 실패: 미션이 완료된다' }],
    ] as const;
    const 말 = 검증실패안내(빨강, [표시('p.spec.ts', 'D')], '/결과');
    expect(말).toContain('확인 문장 Fail 3건');
    expect(말).toContain('네 가지');
    expect(말).toContain('case-review.md §4');
    expect(말).toContain('/결과/spec-differs.txt');
    expect(말).toMatch(/: A · C-1 · E$/);
    expect(검증실패안내([빨강[1]], [], '/결과')).toBeNull();
    expect(검증실패안내([빨강[0]], [], '/결과', [표시('p.spec.ts', 'A')])).toBeNull();
  });

  it('기준 밖인 확인 문장 Fail(화면 값을 못 읽음 · 배운 값만 · 오류 추정)은 확인 목록에 넣지 않고 이유별로 묶어 따로 알린다', () => {
    const 빨강 = [
      ['g.spec.ts A', { 상태: '빨강', 오류: '검증 실패: 문이 열린다' }],
      ['g.spec.ts B', { 상태: '빨강', 오류: '검증 실패: 길드 창' }],
      ['g.spec.ts C', { 상태: '빨강', 오류: 'Error: 검증 실패: 퀘스트 창' }],
      ['g.spec.ts D', { 상태: '빨강', 오류: '검증 실패: 상점 가격' }],
    ] as const;
    const 밖 = (_이름: string, tcId: string, 오류: string) => (tcId === 'D' ? '배운 값만이다' : 오류.includes('창') ? '화면 값을 읽지 못한 Fail 이다(참/거짓만 남음)' : null);
    const 따로 = ['기획서와 다름으로 적지 않는 확인 문장 Fail 3건. 이유에 적힌 대로 처리한다', '- 화면 값을 읽지 못한 Fail 이다(참/거짓만 남음): B · C', '- 배운 값만이다: D'];
    const 줄들 = 검증실패안내(빨강, [], '/결과', [], 밖)!.split('\n');
    expect(줄들).toHaveLength(4);
    expect(줄들[0]).toContain('확인 문장 Fail 1건');
    expect(줄들[0]).toMatch(/: A$/);
    expect(줄들.slice(1)).toEqual(따로);
    expect(검증실패안내(빨강.slice(1), [], '/결과', [], 밖)).toBe(따로.join('\n'));
  });
});

describe('다름번호들', () => {
  it('그 파일에 표시한 케이스 번호만 — 옛 형태(tcId 없음)는 없다', () => {
    expect(다름번호들([표시('p.spec.ts', 'A'), 표시('q.spec.ts', 'B'), 표시('p.spec.ts', null)], 'p.spec.ts')).toEqual(['A']);
  });
});

describe('같은오류안내', () => {
  const 서버 = (이름: string) => [이름, { 상태: '빨강', 오류: 'socket hang up' }] as const;

  it('가른 빨강(멈춘 · 표시 · 멈춘 파일)을 빼고 셋이 남으면 안내를 찍고 true 다', () => {
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 빨강 = [서버('a'), 서버('b'), 서버('c'), 서버('d')];
    expect(같은오류안내(빨강, [], [표시('d', null)], new Set(), '앱')).toBe(true);
    expect(말).toHaveBeenCalledTimes(1);
    expect(같은오류안내(빨강, [], [표시('c', null), 표시('d', null)], new Set(), '앱')).toBe(false);
    expect(같은오류안내(빨강, [표시('c', null)], [], new Set(['d']), '앱')).toBe(false);
    말.mockRestore();
  });

  it('같은 첫 오류 묶음이 없어도 이유가 연결이 끊김인 서로 다른 케이스 셋이면 안내를 찍고 true 다. 가른 빨강은 뺀다', () => {
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 끊김 = (이름: string, 오류: string) => [이름, { 상태: '빨강', 오류 }] as const;
    const 빨강 = [끊김('a', 'socket hang up'), 끊김('b', 'connect ECONNREFUSED 10.0.0.5:8080'), 끊김('c', 'WebDriverError: session deleted')];
    const 이유 = () => '연결이 끊김';
    expect(같은오류안내(빨강, [], [], new Set(), '앱')).toBe(false);
    expect(같은오류안내(빨강, [], [], new Set(), '앱', undefined, 이유)).toBe(true);
    expect(String(말.mock.calls.at(-1)?.[0])).toContain('같은 이유(연결이 끊김)로 Fail');
    expect(같은오류안내(빨강, [], [표시('c', null)], new Set(), '앱', undefined, 이유)).toBe(false);
    말.mockRestore();
  });

  it('연결 이유는 다시 볼 이유라 다른 디바이스가 있으면 다시 판정이다. 다른 디바이스에서 다시 실행하기 전에 중단하게 다시 판정 케이스도 포함한다. 같은 첫 오류 묶음은 빨강만 본다', () => {
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 다시 = (이름: string) => [이름, { 상태: '다시', 오류: 'socket hang up' }] as const;
    const 다시들 = [다시('a'), 다시('b'), 다시('c')];
    expect(같은오류안내(다시들, [], [], new Set(), '앱')).toBe(false);
    expect(같은오류안내(다시들, [], [], new Set(), '앱', undefined, () => '연결이 끊김')).toBe(true);
    expect(같은오류안내(다시들, [], [], new Set(), '앱', undefined, () => '요소를 못 찾음')).toBe(false);
    말.mockRestore();
  });

  it('묶음의 케이스마다 오류가 난 자리를 물어 안내에 싣는다. 한 케이스라도 모르면 함수 이름은 적지 않는다', () => {
    const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 못올림 = (이름: string) => [이름, { 상태: '빨강', 오류: '줄을 영역 안으로 못 올렸다' }] as const;
    const 창 = { 파일: 'tests/g/창.ts', 줄: 8, 함수: '줄보이게' };
    같은오류안내([못올림('a'), 못올림('b'), 못올림('c')], [], [], new Set(), '게임', () => 창);
    같은오류안내([못올림('a'), 못올림('b'), 못올림('c')], [], [], new Set(), '게임', (이름) => (이름 === 'b' ? undefined : 창));
    expect(String(말.mock.calls[0]?.[0])).toContain('같이 쓰는 함수 줄보이게(tests/g/창.ts:8)부터');
    expect(String(말.mock.calls[1]?.[0])).toContain('케이스들이 같이 쓰는 함수부터 보고');
    말.mockRestore();
  });
});
