// 폰 돌려 보기의 가운데부터 다시 돌기 검사 — 건너뜀 · 시작 케이스 · 최종 확인 · Fail 누적 3번 제외 · 반복 횟수와 폰실행 흐름 (작성-프로시저.md "돌려 보기" · AIM-F5-01 · ARL-F2-01)
import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it, vi } from 'vitest';

import { 구간, 절차, 프로시저글 } from '../apps/admin/src/catalog/procedure-fixture.js';
import { 다름파일 } from './authoring-app-differs.js';
import { 다름정하는말 } from './authoring-helper-rewrite.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 기록남기며비우기 } from './authoring-gate3.js';
import { type 빨강줄, Fail집계, 끝남은것들, 남은Fail안내, 멈춘것들, 멈춘오류말, 상한뒤수정것들, 멈춘파일들, 반복말, 시작케이스, 이번빨강줄들, 준비붙이기, 준비실패말 } from './authoring-proc-rerun.js';
import { 끊긴프로시저들, 케이스판읽기, 프로시저판정 } from './authoring-proc-run.js';
import { 폰끝검사, 폰실행 } from './authoring-run3-game.js';
import { 돌려보기읽기 } from './authoring-trials.js';

const 첨부 = (판정: object) => ({ name: 'platform-case', contentType: 'application/json', body: Buffer.from(JSON.stringify(판정)).toString('base64') });

/** 폰 · 계정 자리가 든 기록 이름으로 판 하나. 판 상태는 케이스가 다 초록이면 통과다 */
const 판 = (폰: string, 시작: number, 케이스들: 돌린판['케이스들']): 돌린판 => ({
  기록: `gate3-app-${시작}~${폰}~1.json`, 시작, 느림: false, 끝: false, 상태들: [케이스들?.every((k) => k.상태 !== '빨강' && k.상태 !== '막힘') ? 'expected' : 'unexpected'], 시간들: [1000], 오류: null, ...(케이스들 && { 케이스들 }),
});
const 초 = (tcId: string) => ({ tcId, 상태: '초록' as const, 오류: null });
const 빨 = (tcId: string, 오류 = '검증 실패: 안내') => ({ tcId, 상태: '빨강' as const, 오류 });
const 건 = (tcId: string) => ({ tcId, 상태: '건너뜀' as const, 오류: null });
const 막 = (tcId: string, 막은: string) => ({ tcId, 상태: '막힘' as const, 막은, 오류: null });
/** kit 이 케이스 도중에 죽어 그 뒤 첨부가 없는 실패 판 */
const 죽은판 = (시작: number, 케이스들: NonNullable<돌린판['케이스들']>, 오류: string): 돌린판 => ({ ...판('P1', 시작, 케이스들), 상태들: ['unexpected'], 오류 });

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

describe('건너뜀 · 시작 케이스', () => {
  it('kit 의 SKIPPED 는 빨강이 아니라 건너뜀이다', () => {
    expect(케이스판읽기([{ attachments: [첨부({ tcId: 'A', status: 'NA', error: { message: 'SKIPPED' }, steps: [] })] }])).toEqual([{ tcId: 'A', 상태: '건너뜀', 오류: null }]);
  });

  it('건너뛴 케이스는 고치기 전 기록까지 거슬러 가장 늦은 판정을 물려받고, 그 뒤 막혔으면 막힘이다', () => {
    const 앞 = 판('P1', 100, [초('A'), 빨('B'), 막('C', 'B')]);
    const 뒤 = 판('P1', 300, [건('A'), 초('B'), 초('C')]);
    expect(프로시저판정(['A', 'B', 'C'], [앞, 뒤], 200, [], [1])).toEqual({ 파일: { 상태: '초록' }, 케이스: [['A', { 상태: '초록' }], ['B', { 상태: '초록' }], ['C', { 상태: '초록' }]] });
    const 막힌뒤 = 판('P1', 400, [막('A', '공통 준비'), 초('B'), 초('C')]);
    expect(프로시저판정(['A', 'B', 'C'], [앞, 뒤, 막힌뒤], 200, [], [1]).케이스[0]).toEqual(['A', { 상태: '막힘', 막은: '공통 준비' }]);
    expect(프로시저판정(['A', 'B'], [판('P1', 300, [건('A'), 초('B')])], 200, [], [1]).케이스[0]).toEqual(['A', { 상태: '안돎' }]);
  });

  it('시작 케이스는 보류를 건너 처음으로 초록이 아닌 케이스다 — 맨 앞이거나 다 초록이거나 마지막 판이 판정을 못 남겼으면 처음부터', () => {
    const 앞 = 판('P1', 100, [초('A'), 초('H'), 빨('B'), 막('C', 'B')]);
    expect(시작케이스(['A', 'H', 'B', 'C'], new Set(['H']), [앞])).toBe('B');
    expect(시작케이스(['A', 'H', 'B', 'C'], new Set(['H']), [앞, 판('P1', 200, [건('A'), 초('B'), 빨('C')])])).toBe('C');
    expect(시작케이스(['A', 'B'], new Set(['A']), [판('P1', 100, [초('A'), 빨('B')])])).toBeNull();
    expect(시작케이스(['A', 'B'], new Set(), [판('P1', 100, [빨('A'), 빨('B')])])).toBeNull();
    expect(시작케이스(['A', 'B'], new Set(), [판('P1', 100, [초('A'), 초('B')])])).toBeNull();
    expect(시작케이스(['A', 'B'], new Set(), [판('P1', 100, [초('A'), 빨('B')]), 판('P1', 200, undefined)])).toBeNull();
    expect(시작케이스(['A', 'B'], new Set(), undefined)).toBeNull();
  });

  it('최근 판이 케이스 도중에 죽어 첨부를 못 남겼으면 그 케이스의 옛 초록을 쓰지 않는다 — 거기서부터 다시 돌고, 건너뛰어도 빨강을 물려받는다', () => {
    const 첫 = 판('P1', 100, [초('A'), 초('B'), 빨('C'), 초('D'), 빨('F')]);
    const 둘 = 죽은판(200, [건('A'), 건('B'), 초('C')], 'Target page, context or browser has been closed');
    expect(시작케이스(['A', 'B', 'C', 'D', 'F'], new Set(), [첫, 둘])).toBe('D');
    const 셋 = 판('P1', 400, [건('A'), 건('B'), 건('C'), 건('D'), 초('F')]);
    expect(프로시저판정(['A', 'B', 'C', 'D', 'F'], [첫, 둘, 셋], 300, [], [1]).케이스[3]).toEqual(['D', { 상태: '빨강', 오류: 'Target page, context or browser has been closed' }]);
  });

  it('가운데부터 돌려고 따로 띄운 판이 끊기면 혼자 돈 것으로 안 세고 다음에 먼저 혼자 돈다', () => {
    const 끊김 = new Map([
      ['p/A.spec.ts', [{ 기록: 'gate3-app-4_1~P1~1.json', 시작: 100 }]],
      ['p/B.spec.ts', [{ 기록: 'gate3-app-4_먼저~P1~1.json', 시작: 100 }]],
    ]);
    expect(끊긴프로시저들({ 'p/A.spec.ts': 0, 'p/B.spec.ts': 0 }, new Map(), 끊김, () => true)).toEqual({ 먼저: new Set(['p/A.spec.ts']), 못끝냄: new Set(['p/B.spec.ts']) });
  });
});

describe('최종 확인 · Fail 누적 3번', () => {
  it('최종 확인은 아직 한 번도 안 한 프로시저만 — 한 번 했으면 그 뒤에 고쳐도 끝이고 못 끝낸 것과 옛 꼴은 뺀다 (상한 1번 · 2026-12-09 사용자 E1)', () => {
    const 끝판 = (시작: number) => ({ ...판('P1', 시작, [초('A')]), 기록: 'gate3-app-끝-1~P1~1.json' });
    const 판들 = new Map([
      ['a.spec.ts', [끝판(500)]],
      ['b.spec.ts', [끝판(100)]],
      ['c.spec.ts', [판('P1', 600, [초('A')])]],
      ['d.spec.ts', [끝판(100)]],
    ]);
    const 대상 = { 'a.spec.ts': 200, 'b.spec.ts': 200, 'c.spec.ts': 200, 'd.spec.ts': 200, 'e.spec.ts': 0, 'f.spec.ts': 0 };
    expect(끝남은것들(대상, 판들, 'gate3-app', (f) => f !== 'f.spec.ts', new Set(['e.spec.ts']), new Set(['d.spec.ts']))).toEqual(['c.spec.ts']);
  });

  it('최종 확인은 프로시저마다 1번까지다 — 그 뒤에 도우미를 수정해 대상이 다시 바뀌어도 다시 하지 않고, 같은 부름의 다시 띄운 차례는 같은 회차다 (2026-12-09 사용자 E1 · MDA #16271)', () => {
    const 끝판 = (바퀴: number, 시작: number) => ({ ...판('P1', 시작, [빨('A')]), 기록: `gate3-app-끝-${바퀴}~P1~1.json` });
    const 판들 = new Map([
      ['a.spec.ts', [끝판(1, 300), { ...끝판(1, 310), 기록: 'gate3-app-끝-1.1~P1~1.json' }, 끝판(3, 500)]],
      ['b.spec.ts', [끝판(1, 300)]],
      ['c.spec.ts', [끝판(1, 300), 끝판(2, 700)]],
    ]);
    const 대상 = { 'a.spec.ts': 600, 'b.spec.ts': 600, 'c.spec.ts': 600 };
    expect(끝남은것들(대상, 판들, 'gate3-app', () => true, new Set(), new Set())).toEqual([]);
    expect(상한뒤수정것들(대상, 판들, 'gate3-app', () => true, new Set(), new Set())).toEqual(['a.spec.ts', 'b.spec.ts']);
  });

  it('Fail 은 실행마다 한 번으로 누적해 센다. 연속이 아니어도 · 오류 줄 · 수정 여부와 상관없이 3번이면 제외다 (ARL D4)', () => {
    const 줄 = (실행: number, 오류: string | null, 덧: object = {}) => ({ 파일: 'p.spec.ts', tcId: 'B', 수정: 1, 오류, 실행, ...덧 });
    const 셈 = (줄들: readonly 빨강줄[], 다름: ReadonlySet<string> = new Set()) => Fail집계(줄들, 다름).get('p.spec.ts\0B')?.수 ?? 0;
    expect(멈춘것들([줄(1, 'a'), 줄(2, null), 줄(3, 'b'), 줄(4, 'c')], { 'p.spec.ts': 0 }, () => new Set())).toEqual([{ 파일: 'p.spec.ts', tcId: 'B', 오류: 'c' }]);
    expect(멈춘것들([줄(1, 'a'), 줄(2, null), 줄(3, 'b')], { 'p.spec.ts': 0 }, () => new Set())).toEqual([]);
    expect(셈([줄(1, 'a'), 줄(1, null), 줄(2, 'b')])).toBe(1);
    expect(셈([줄(1, 'a'), 줄(2, 'b', { 다시: true }), 줄(3, 'c')])).toBe(2);
    expect(셈([줄(1, '검증 실패: 금액'), 줄(2, '검증 실패: 금액'), 줄(3, '시간 초과')], new Set(['B']))).toBe(1);
    expect(셈([줄(1, 'Error: 검증 실패: 미션이 완료된다'), 줄(2, 'Error: 검증 실패: 미션이 완료된다'), 줄(3, '시간 초과')], new Set(['B']))).toBe(1);
    expect(셈([{ 파일: 'p.spec.ts', tcId: 'B', 수정: 1, 오류: 'a' }, { 파일: 'p.spec.ts', tcId: 'B', 수정: 1, 오류: 'a' }, { 파일: 'p.spec.ts', tcId: 'B', 수정: 2, 오류: 'a' }])).toBe(2);
    expect(멈춘것들([1, 2, 3].map((n) => ({ 파일: 'my case.spec.ts', tcId: null, 수정: 1, 오류: 'x', 실행: n })), { 'my case.spec.ts': 0 }, () => new Set())).toEqual([{ 파일: 'my case.spec.ts', tcId: null, 오류: 'x' }]);
  });

  it('다시 본 실행은 앞 실행 하나당 한 번만 빼고 넘는 Fail 은 센다. 디바이스 · 계정으로 두 번 본 옛 줄 · #1338 전에 끝없이 적힌 옛 다시 줄도 두 번째부터 센다 (#16251)', () => {
    const 줄 = (실행: number, 오류: string | null, 덧: object = {}) => ({ 파일: 'p.spec.ts', tcId: 'B', 수정: 1, 오류, 실행, ...덧 });
    const 다시 = (실행: number, 오류: string | null = 'b') => 줄(실행, 오류, { 다시: true });
    const 셈 = (줄들: readonly 빨강줄[]) => Fail집계(줄들, new Set()).get('p.spec.ts\0B')?.수 ?? 0;
    const 옛줄 = [줄(1, 'a'), ...[2, 3, 4, 5, 6, 7, 8].map((n) => 다시(n))];
    expect(셈(옛줄)).toBe(7);
    expect(멈춘것들(옛줄, { 'p.spec.ts': 0 }, () => new Set())).toEqual([{ 파일: 'p.spec.ts', tcId: 'B', 오류: 'b' }]);
    expect(셈([줄(1, 'a'), 다시(2)])).toBe(1);
    expect(셈([줄(1, 'a'), 다시(2), 다시(3)])).toBe(2);
    expect(셈([줄(1, 'a'), 다시(2), 줄(3, 'c'), 다시(4)])).toBe(2);
    expect(셈([줄(1, 'a'), 다시(2, null), 다시(3)])).toBe(2);
    expect(반복말([줄(1, 'a'), 다시(2), 다시(3)], new Set(), 3)).toBe('3회차 실행 완료 · Pass 0 · Fail 1 · 2번째 Fail 1건');
  });

  it('다시 본 차례는 파일의 실행으로 센다. 앞 케이스에 막혀 줄이 없는 실행 · 기획서와 다름 줄만 남은 실행도 앞 실행이다', () => {
    const 줄 = (tcId: string, 실행: number, 오류: string | null, 덧: object = {}) => ({ 파일: 'p.spec.ts', tcId, 수정: 1, 오류, 실행, ...덧 });
    const 셈 = (줄들: readonly 빨강줄[], 다름: ReadonlySet<string> = new Set()) => Fail집계(줄들, 다름).get('p.spec.ts\0B')?.수 ?? 0;
    const 다시 = { 다시: true };
    expect(셈([줄('A', 1, 'a'), 줄('B', 2, 'b', 다시), 줄('A', 3, 'a'), 줄('B', 4, 'b', 다시)])).toBe(0);
    const 다름줄 = [줄('B', 1, '검증 실패: x'), 줄('B', 2, '시간 초과', 다시), 줄('B', 3, '검증 실패: x'), 줄('B', 4, '시간 초과', 다시)];
    expect(셈(다름줄, new Set(['B']))).toBe(0);
  });

  it('Fail 한 확인 문장이 그 케이스 전제 칸 글자와 같으면 전제 확인 Fail 로 따로 보인다. 3번 Fail 누적에는 그대로 든다', () => {
    const 칸 = '일반 회원이 잠긴 계정';
    const 전제 = (_f: string, t: string | null) => (t === 'B' ? [칸] : []);
    const 줄 = (tcId: string, 실행: number, 오류: string | null) => ({ 파일: 'p.spec.ts', tcId, 수정: 1, 오류, 실행 });
    const 준비멈춤B = () => 준비붙이기([1, 2, 3].map((n) => 줄('B', n, `검증 실패: ${칸}`)), 전제);
    const 줄들 = 준비붙이기([줄('A', 1, `검증 실패: ${칸}`), 줄('B', 1, `Error: 검증 실패: ${칸} (기대 true · 화면 false)`), 줄('B', 2, `검증 실패: ${칸}`), 줄('B', 3, '검증 실패: 문구가 노출된다'), 줄('C', 1, null)], 전제);
    expect(줄들.map((x) => x.준비)).toEqual([undefined, 칸, 칸, undefined, undefined]);
    expect(반복말(줄들, new Set(), 1)).toBe('3회차 실행 완료 · Pass 1 · Fail 2(전제 확인 Fail 1건) · 1번째 Fail 1건 · 3번 Fail 로 제외 1건');
    // B 는 3번 Fail 로 제외돼 준비 불가 안내에서 빠진다(제외 안내는 남은 Fail 보류다)
    expect(준비실패말(줄들, 1)).toBeNull();
    expect(준비실패말(준비붙이기([줄('B', 1, `검증 실패: ${칸}`)], 전제), 1)).toBe(`전제 확인 Fail 1건 — 전제 칸 상태를 못 만들었다(앱이 틀린 것이 아니다). 준비 도우미를 수정하거나, 가이드 · 맵 · API 정의서 · 기획서 확정 항목에 만들 경로가 없으면 케이스를 빼고 "제외" \`준비 경로 없음\` 으로, 앱 · 환경이 못 만들면 held: '보류 — 준비 불가(앱에 없음|환경 한계): <전제 칸>' 을 보류 등록 명령으로 단다: p.spec.ts B "${칸}"`);
    expect(준비실패말(줄들, 3)).toBeNull();
    // 기획서와 다름 표시 케이스라도 전제 확인 Fail 은 누적에 센다
    expect(Fail집계(준비멈춤B(), new Set(['B'])).get('p.spec.ts\0B')?.수).toBe(3);
    const 준비멈춤 = 준비멈춤B();
    expect(멈춘것들(준비멈춤, { 'p.spec.ts': 0 }, () => new Set())).toEqual([{ 파일: 'p.spec.ts', tcId: 'B', 오류: `검증 실패: ${칸}`, 준비: 칸 }]);
    expect(멈춘오류말({ 파일: 'p.spec.ts', tcId: 'B', 오류: 'x', 준비: 칸 })).toBe(`전제 확인 Fail: ${칸}`);
    expect(멈춘오류말({ 파일: 'p.spec.ts', tcId: 'B', 오류: 'x' })).toBe('x');
  });

  it('반복 횟수 한 줄은 회차 · 그 실행의 Pass · Fail 과 Fail 을 누적 횟수로 나눈 수다 (ARL D8)', () => {
    const 줄 = (tcId: string, 실행: number, 오류: string | null) => ({ 파일: 'p.spec.ts', tcId, 수정: 1, 오류, 실행 });
    const 줄들 = [줄('A', 1, 'x'), 줄('B', 1, 'x'), 줄('A', 2, 'x'), 줄('A', 3, 'x'), 줄('B', 3, 'x'), 줄('C', 3, null), 줄('D', 3, 'x'), 줄('E', 3, '검증 실패: 금액'), { ...줄('F', 3, 'x'), 다시: true as const }];
    expect(반복말(줄들, new Set(['E']), 3)).toBe('3회차 실행 완료 · Pass 1 · Fail 5 · 1번째 Fail 1건 · 2번째 Fail 1건 · 3번 Fail 로 제외 1건 · 기획서와 다름 1건 · 다른 디바이스로 다시 본 Fail 1건');
    expect(반복말(줄들, new Set(), 9)).toBeNull();
  });

  it('멈춘 케이스는 이번에 닿은 파일만이고 보류로 돌리면 풀린다. 파일은 남은 빨강이 다 멈춘 케이스일 때만 멈춘다', () => {
    const 오 = '검증 실패: 안내';
    const 줄들 = [1, 2, 3].flatMap((실행) => [{ 파일: 'p.spec.ts', tcId: 'B', 수정: 0, 오류: 오, 실행 }, { 파일: 'q.spec.ts', tcId: 'B', 수정: 0, 오류: 오, 실행 }, { 파일: 'z.spec.ts', tcId: 'B', 수정: 0, 오류: 오, 실행 }]);
    const 보류 = (f: string) => new Set(f === 'q.spec.ts' ? ['B'] : []);
    const 멈춘 = 멈춘것들(줄들, { 'p.spec.ts': 0, 'q.spec.ts': 0 }, 보류);
    expect(멈춘).toEqual([{ 파일: 'p.spec.ts', tcId: 'B', 오류: 오 }]);
    const 목록 = () => ['A', 'B', 'C'];
    const 다른빨강 = new Map([['p.spec.ts', [판('P1', 100, [초('A'), 빨('B'), 빨('C', '깨짐')])]]]);
    expect(멈춘파일들(멈춘, 다른빨강, 목록, 보류)).toEqual(new Set());
    const 그것뿐 = new Map([['p.spec.ts', [판('P1', 100, [초('A'), 빨('B'), 막('C', 'B')])]]]);
    expect(멈춘파일들(멈춘, 그것뿐, 목록, 보류)).toEqual(new Set(['p.spec.ts']));
  });

  it('이번 부름의 판정 줄은 부른 뒤 시작한 판에서 초록 · 빨강만이다. 판정을 못 남기고 죽은 첫 케이스는 빨강, 옛 꼴은 파일 판정, 다시 본 파일은 다시 표시다', () => {
    const 판들 = new Map([
      ['p.spec.ts', [판('P1', 50, [빨('A')]), 판('P1', 150, [건('A'), 빨('B'), 막('C', 'B')])]],
      ['d.spec.ts', [죽은판(150, [초('A')], '앱이 꺼졌다')]],
      ['o.spec.ts', [{ ...판('P1', 150, undefined), 상태들: ['unexpected'], 오류: '깨짐' }]],
    ]);
    const 목록 = (f: string) => (f === 'o.spec.ts' ? null : ['A', 'B', 'C']);
    const 이유 = (f: { 오류: string | null }) => `이유 ${f.오류 ?? ''}`;
    const 잰 = { 실행: 100, 기록: 'gate3-app-150~P1~1.json', ms: 1000 };
    expect(이번빨강줄들(['p.spec.ts', 'd.spec.ts', 'o.spec.ts'], 판들, { 'p.spec.ts': 10, 'd.spec.ts': 15, 'o.spec.ts': 20 }, 100, 목록, new Set(['o.spec.ts']), 이유)).toEqual([
      { 파일: 'p.spec.ts', tcId: 'B', 수정: 10, 오류: '검증 실패: 안내', ...잰, 이유: '이유 검증 실패: 안내' },
      { 파일: 'd.spec.ts', tcId: 'A', 수정: 15, 오류: null, ...잰 },
      { 파일: 'd.spec.ts', tcId: 'B', 수정: 15, 오류: '앱이 꺼졌다', ...잰, 이유: '이유 앱이 꺼졌다' },
      { 파일: 'o.spec.ts', tcId: null, 수정: 20, 오류: '깨짐', ...잰, 다시: true, 이유: '이유 깨짐' },
    ]);
  });
});

/**
 * 프로시저 하나(XQ-FN-101 · 102 · 103)와 가짜 Playwright. 첫 판은 102 가 틀려 103 이 막히고 그 뒤는 다 초록이다. 늘틀림이면 늘 첫 판처럼 틀리고, 판 번호 목록이면 그 판만 틀린다.
 * 판마다다름이면 확인 문장 끝에 판 번호가 붙는다(판 번호는 결과 폴더를 새로 만들어도 이어진다). 수정한 뒤 같은 확인 문장이 또 Fail 하면 명령이 기획서와 다름으로 표시하니, 3번 Fail 제외를 보는 테스트는 판마다다름을 쓴다.
 * 확인덧은 틀린 확인에 붙일 칸(기대 · 화면 값)이다
 */
function 판짜기(늘틀림: boolean | readonly number[], 판마다다름 = false, 확인덧 = '') {
  const 트리 = mkdtempSync(join(tmpdir(), 'proc-rerun-'));
  자리들.push(트리);
  mkdirSync(join(트리, 'tests', 'g'), { recursive: true });
  const 케이스파일 = join(트리, 'tests', 'g', 'XQ-TP-001.spec.ts');
  writeFileSync(케이스파일, 프로시저글(절차('글쓰기 화면을 연다') + 구간('본문없음', '본문을 비운다') + 구간('글자수초과', '본문에 501자를 넣는다') + 구간('게시확인', '게시를 누른다')));
  const 결과폴더 = join(트리, 'gate3');
  mkdirSync(결과폴더);
  writeFileSync(join(트리, 'base.z'), '');
  const 가짜 = join(트리, 'bin');
  mkdirSync(가짜);
  writeFileSync(
    join(가짜, 'pw.mjs'),
    `import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { basename } from 'node:path';
const 파일들 = process.argv.slice(2).filter((a) => a.startsWith('tests/')).map((a) => a.slice(6));
const 시작 = process.env.PLATFORM_START_CASE ?? '';
const 판목록 = process.env.AUTHORING_GATE3_DIR + '/../runs.txt';
appendFileSync(판목록, 파일들.join(',') + ' 시작=' + 시작 + ' ' + basename(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE) + '\\n');
const 판번호 = readFileSync(판목록, 'utf8').trim().split('\\n').length;
const 틀림 = ${typeof 늘틀림 === 'boolean' ? `${String(늘틀림)} || 판번호 === 1` : `${JSON.stringify(늘틀림)}.includes(판번호)`};
const 문장 = '글자 수 초과 안내가 보인다' + (${String(판마다다름)} ? ' ' + 판번호 : '');
const 번호들 = ['XQ-FN-101', 'XQ-FN-102', 'XQ-FN-103'];
const s = 번호들.indexOf(시작);
const 판정 = (tcId, i) => i < s ? { tcId, status: 'NA', error: { message: 'SKIPPED' }, steps: [] }
  : !틀림 || i === 0 ? { tcId, status: 'PASS', steps: [] }
  : i === 1 ? { tcId, status: 'FAIL', steps: [{ assertions: [{ statement: 문장, status: 'FAIL'${확인덧} }] }] }
  : { tcId, status: 'NA', error: { message: 'BLOCKED' }, blockedBy: 'XQ-FN-102', steps: [] };
const 첨부 = (r) => ({ name: 'platform-case', contentType: 'application/json', body: Buffer.from(JSON.stringify(r)).toString('base64') });
const 회차 = { duration: 1000, attachments: 번호들.map(판정).map(첨부), ...(틀림 ? { error: { message: '검증 실패: ' + 문장 } } : {}) };
writeFileSync(process.env.PLAYWRIGHT_JSON_OUTPUT_FILE, JSON.stringify({ config: {}, stats: { startTime: new Date().toISOString() }, suites: 파일들.map((file) => ({ file, specs: [{ tests: [{ projectName: 'android', status: 틀림 ? 'unexpected' : 'expected', results: [회차] }] }] })) }));
`,
  );
  writeFileSync(join(가짜, 'npx'), `#!/bin/sh\nshift\nshift\nexec node "${join(가짜, 'pw.mjs')}" "$@"\n`, { mode: 0o755 });
  mkdirSync(join(트리, '.appium-cli'));
  writeFileSync(join(트리, '.appium-cli', 'held'), 'R3CR10TCVCD\n');
  const 팜 = vi.fn(async (주소: string) => new Response(JSON.stringify({ value: { devices: 주소.includes('status=idle') ? [] : [{ serial: 'R3CR10TCVCD', state: 'OCCUPIED' }] } }), { status: 200 }));
  // 띄운 셸에 시작 케이스가 남아 있어도 명령이 덮어쓴다
  const env = {
    PATH: `${가짜}:${process.env.PATH ?? ''}`, AUTHORING_GATE3_DIR: 결과폴더, AUTHORING_BASE_LIST: join(트리, 'base.z'),
    PLATFORM_APPIUM_URL: 'http://farm.test/wd/hub', PLATFORM_APP: '/apk/g.apk', PLATFORM_BASE_URL: 'http://qa.g.test', PLATFORM_START_CASE: 'XQ-FN-103',
  };
  const 말 = vi.spyOn(console, 'log').mockImplementation(() => {});
  return {
    트리,
    결과폴더,
    부르기: () => 폰실행('앱', 'g', 트리, env, 팜 as unknown as typeof fetch),
    판들: () => readFileSync(join(트리, 'runs.txt'), 'utf8').trim().split('\n'),
    찍힌: () => 말.mock.calls.map((c) => String(c[0])).join('\n'),
    지우기: () => 말.mockClear(),
    고치기: async () => {
      await new Promise((r) => setTimeout(r, 20));
      appendFileSync(케이스파일, `\n// 고침 ${String(Date.now())}\n`);
    },
  };
}

describe('폰실행 — 가운데부터 다시 돌고 최종 확인을 실행한다', () => {
  it('고친 프로시저는 틀렸던 케이스부터 돌고, 다 초록이면 최종 확인으로 처음부터 한 번 실행한다', async () => {
    const t = 판짜기(false);
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/최종 확인이 남은 프로시저 1개 — 빨간 것을 고쳤거나 빨간 채 두기로 했으면/);

    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(3);
    expect(t.찍힌()).toMatch(/가운데부터 다시 도는 프로시저 1개 — g\/XQ-TP-001\.spec\.ts\(XQ-FN-102 부터\)/);
    expect(t.찍힌()).toMatch(/최종 확인이 남은 프로시저 1개 — 같은 명령을 다시 부른다/);

    t.지우기();
    expect(await t.부르기()).toBe(0);
    expect(t.찍힌()).toMatch(/최종 확인 — 도중에 다시 돌 것이 없어/);
    expect(await t.부르기()).toBe(0);
    expect(t.판들()).toEqual([
      'g/XQ-TP-001.spec.ts 시작= gate3-app-1~R3CR10TCVCD~1.json',
      'g/XQ-TP-001.spec.ts 시작=XQ-FN-102 gate3-app-2_1~R3CR10TCVCD~1.json',
      'g/XQ-TP-001.spec.ts 시작= gate3-app-끝-1~R3CR10TCVCD~1.json',
    ]);
    expect(폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/XQ-TP-001.spec.ts'], '앱')).toEqual([]);
    const 셈 = 돌려보기읽기(t.결과폴더);
    expect('rounds' in 셈 && [셈.rounds, 셈.cases['XQ-FN-101']?.runs, 셈.cases['XQ-FN-102']?.runs]).toEqual([3, 2, 3]);
  });

  it('Fail 이 누적 3번이면 도중에 다시 돌지 않고 최종 확인만 한 번 실행한다. 실행마다 반복 횟수를 찍는다', async () => {
    const t = 판짜기(true, true);
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/1회차 실행 완료 · Pass 1 · Fail 1 · 1번째 Fail 1건/);
    await t.고치기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).not.toMatch(/3번 Fail 로 제외/);
    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/3회차 실행 완료 · Pass 0 · Fail 1 · 3번 Fail 로 제외 1건/);
    expect(t.찍힌()).toMatch(/3\/3차 · 3회차 실행 완료/);
    expect(t.찍힌()).toMatch(/3번 Fail 로 제외 1건\. [^\n]*held: '보류 — 남은 Fail\(<마지막 오류 줄>\)'[^\n]*\n- g\/XQ-TP-001\.spec\.ts XQ-FN-102: 검증 실패: 글자 수 초과 안내가 보인다/);

    await t.고치기();
    expect(await t.부르기()).toBe(1);
    await t.고치기();
    expect(await t.부르기()).toBe(1);
    expect(t.판들().map((l) => l.split(' ').slice(1).join(' '))).toEqual([
      '시작= gate3-app-1~R3CR10TCVCD~1.json',
      '시작=XQ-FN-102 gate3-app-2_1~R3CR10TCVCD~1.json',
      '시작=XQ-FN-102 gate3-app-3_1~R3CR10TCVCD~1.json',
      '시작= gate3-app-끝-1~R3CR10TCVCD~1.json',
    ]);
    const 끝 = 폰끝검사(t.결과폴더, t.트리, 'g', ['tests/g/XQ-TP-001.spec.ts'], '앱').join('\n');
    expect(끝).not.toMatch(/최종 확인/);
    expect(끝).toMatch(/3번 Fail 로 제외해 더 수정하지 않은 앱 케이스 1개 — g\/XQ-TP-001\.spec\.ts XQ-FN-102/);
  });

  it('Fail → Pass → Fail → Fail 도 누적 3번이라 제외한다 (ARL D4)', async () => {
    const t = 판짜기([1, 3, 4], true);
    expect(await t.부르기()).toBe(1);
    await t.고치기();
    expect(await t.부르기()).toBe(3);
    await t.고치기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).not.toMatch(/3번 Fail 로 제외/);
    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/3번 Fail 로 제외 1건\./);
    await t.고치기();
    expect(await t.부르기()).toBe(1);
    expect(t.판들().map((l) => l.split(' ').slice(1).join(' '))).toEqual([
      '시작= gate3-app-1~R3CR10TCVCD~1.json',
      '시작=XQ-FN-102 gate3-app-2_1~R3CR10TCVCD~1.json',
      '시작= gate3-app-3~R3CR10TCVCD~1.json',
      '시작= gate3-app-끝-1~R3CR10TCVCD~1.json',
    ]);
  });
});

describe('폰실행 — 실행은 3차까지다 (2026-12-09 사용자 E1)', () => {
  it('3차 뒤에 고쳐도 도중에 다시 돌지 않고 최종 확인을 한 번 실행한다. 반복 횟수 줄 앞에 차수를 붙인다', async () => {
    const t = 판짜기([1, 2], true);
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/1\/3차 시작/);
    await t.고치기();
    expect(await t.부르기()).toBe(1);
    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(3);
    expect(t.찍힌()).toMatch(/3\/3차 · 3회차 실행 완료 · Pass 2 · Fail 0/);
    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(0);
    expect(t.찍힌()).toMatch(/3차까지 실행했다 — 더 수정해 실행하지 않는다\. 최종 확인만 남았다/);
    expect(t.찍힌()).toMatch(/최종 확인 · 4회차 실행 완료/);
    expect(t.판들().map((l) => l.split(' ').slice(1).join(' '))).toEqual([
      '시작= gate3-app-1~R3CR10TCVCD~1.json',
      '시작=XQ-FN-102 gate3-app-2_1~R3CR10TCVCD~1.json',
      '시작=XQ-FN-102 gate3-app-3_1~R3CR10TCVCD~1.json',
      '시작= gate3-app-끝-1~R3CR10TCVCD~1.json',
    ]);
  });
});

describe('폰실행 — 이어서 작성', () => {
  it('이어하기가 임시 자리를 새로 만들어도 Fail 집계와 회차를 이어 간다 (ARL D5)', async () => {
    const t = 판짜기(true, true);
    expect(await t.부르기()).toBe(1);
    await t.고치기();
    expect(await t.부르기()).toBe(1);
    기록남기며비우기(t.결과폴더, () => {
      rmSync(t.결과폴더, { recursive: true, force: true });
      mkdirSync(t.결과폴더);
    });
    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/3회차 실행 완료 · Pass 0 · Fail 1 · 3번 Fail 로 제외 1건/);
    expect(t.찍힌()).toMatch(/3번 Fail 로 제외 1건\. [^\n]*\n- g\/XQ-TP-001\.spec\.ts XQ-FN-102: 검증 실패: 글자 수 초과 안내가 보인다 3/);
  });
});

describe('폰실행 — 기획서와 다름 표시', () => {
  it('표시한 케이스는 고쳐도 도중에 다시 돌지 않고 최종 확인에서 한 번만 돈다 — 표시를 지우면 가운데부터 다시 돈다', async () => {
    const t = 판짜기(true, true);
    expect(await t.부르기()).toBe(1);
    writeFileSync(다름파일(t.결과폴더), 'XQ-FN-102 앱이 기획서와 다른 값을 낸다\n');
    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/기획서와 다름 1건은 다시 실행하지 않는다\. 그 프로시저의 최종 확인이 남았으면 한 번만 같이 실행하고 그 확인 문장 Fail 은 세지 않는다\. 표시 파일: .*spec-differs\.txt/);
    expect(t.찍힌()).toMatch(/2회차 실행 완료 · Pass 1 · Fail 1 · 기획서와 다름 1건/);
    expect(t.찍힌()).toMatch(/최종 확인 — 도중에 다시 돌 것이 없어/);
    expect(t.찍힌()).not.toMatch(/가운데부터 다시 도는/);
    await t.고치기();
    expect(await t.부르기()).toBe(0);
    expect(t.판들().map((l) => l.split(' ').slice(1).join(' '))).toEqual(['시작= gate3-app-1~R3CR10TCVCD~1.json', '시작= gate3-app-끝-1~R3CR10TCVCD~1.json']);

    // 최종 확인 뒤에는 표시를 지우고 고쳐도 다시 실행하지 않고 Fail 로 끝낸다 (2026-12-09 사용자 E1)
    writeFileSync(다름파일(t.결과폴더), '');
    await t.고치기();
    t.지우기();
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/3차 · 최종 확인 뒤에 수정한 파일 1개는 실행하지 않는다\. [^\n]*: g\/XQ-TP-001\.spec\.ts/);
    expect(t.찍힌()).not.toMatch(/가운데부터 다시 도는/);
    expect(t.판들()).toHaveLength(2);
  });

  it('확인 문장 Fail 은 표시하기 전에 네 가지 확인을 맡기라고 알리고, 화면 값을 못 읽은 Fail 은 확인에 넘기지 않고 이유와 같이 따로 알린다', async () => {
    const t = 판짜기(false);
    expect(await t.부르기()).toBe(1);
    expect(t.찍힌()).toMatch(/확인 문장 Fail 1건\. 기획서와 다름으로 적기 전에 [^\n]*네 가지 확인을 맡긴다[^\n]*: XQ-FN-102$/m);
    const 못읽음 = 판짜기(false, false, ", expected: '501자 초과', actual: null");
    expect(await 못읽음.부르기()).toBe(1);
    expect(못읽음.찍힌()).not.toMatch(/네 가지 확인을 맡긴다/);
    expect(못읽음.찍힌()).toMatch(/기획서와 다름으로 적지 않는 확인 문장 Fail 1건\. 이유에 적힌 대로 처리한다\n- 화면 값을 읽지 못한 Fail 이다\(값을 못 읽음\)\. [^\n]*: XQ-FN-102$/m);
  });

  it('수정한 뒤 같은 확인 문장이 또 Fail 하면 명령이 기획서와 다름 표시로 적어 다시 네 가지 확인을 맡기지 않는다. 확인 문장이 다르면 적지 않는다', async () => {
    const t = 판짜기(true);
    expect(await t.부르기()).toBe(1);
    expect(readFileSync(join(t.결과폴더, 'spec-differs-refail.txt'), 'utf8')).toBe('');
    await t.고치기();
    t.지우기();
    await t.부르기();
    expect(t.찍힌()).toMatch(/수정한 뒤 같은 확인 문장이 또 Fail 한 1건은 명령이 기획서와 다름 표시로 적었다\. [^\n]*: XQ-FN-102$/m);
    expect(t.찍힌()).not.toMatch(/네 가지 확인을 맡긴다/);
    expect(readFileSync(join(t.결과폴더, 'spec-differs-refail.txt'), 'utf8')).toMatch(/^XQ-FN-102 /);
    const 다른 = 판짜기(true, true);
    expect(await 다른.부르기()).toBe(1);
    await 다른.고치기();
    await 다른.부르기();
    expect(readFileSync(join(다른.결과폴더, 'spec-differs-refail.txt'), 'utf8')).toBe('');
  });
});

describe('남은Fail안내는 기획서와 다름으로 정하는 세 경우를 다 적는다', () => {
  it('아님이 있어도 근거 둘을 못 대면 held 가 아니라 기획서와 다름이다. 표시 파일을 받은 앱 · 게임만 그 파일에 적으라고 한다', () => {
    expect(남은Fail안내('/r/spec-differs.txt')).toContain(`${다름정하는말} /r/spec-differs.txt 에 적고 Fail 인 채`);
    expect(남은Fail안내()).toContain(`${다름정하는말} Fail 인 채`);
    expect(남은Fail안내()).not.toContain('spec-differs');
  });
});
