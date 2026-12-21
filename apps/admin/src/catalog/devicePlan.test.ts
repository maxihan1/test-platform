// 나누기 계획 읽기 · 모양 검사(K24) · 묶기 · 배정 — 작성 · 스캔 · 정식 실행이 같이 쓰는 함수라 규칙을 여기서 못 박는다 (도메인/작성 §3.6 "★ 멀티 디바이스")

import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, describe, expect, it } from 'vitest';

import { 계획검사, 계획모양, 계획읽기, 담기, 묶기, 묶음겹침, 줄번호, 줄시간, type 계획줄 } from './devicePlan.js';

const 줄 = (id: string, reads: string[] = [], writes: string[] = [], seed = false): 계획줄 => ({ id, reads, writes, seed });
const 데이터 = (...이름들: string[]) => 이름들.map((name) => ({ name, note: `${name} 설명` }));

describe('줄번호 — 파일 글자로 계획 줄 번호를 읽는다', () => {
  it('프로시저 파일은 procId, 옛 형태 · 미션 파일은 tcId, 둘 다 없으면 null', () => {
    const 프로시저 = "const a = defineCase({ tcId: 'MTA-FN-001' });\nexport const procedure = defineProcedure({\n  procId: 'MTA-TP-003',\n  cases: [a],\n});";
    expect(줄번호(프로시저)).toBe('MTA-TP-003');
    expect(줄번호("export const spec = defineCase({ tcId: 'MTA-GS-002', name: 'x' });")).toBe('MTA-GS-002');
    expect(줄번호('export const x = 1;')).toBeNull();
  });
});

describe('계획모양 — K24', () => {
  const 번호들 = new Set(['A-TP-001', 'A-TP-002', 'A-GS-001']);

  it('맞는 모양이면 계획을 돌려준다', () => {
    const 값 = { data: 데이터('팔로우 관계'), units: [줄('A-TP-001', ['팔로우 관계'], [], true), 줄('A-GS-001')] };
    expect(계획모양(값, 번호들)).toEqual({ 계획: 값, 문제: [] });
  });

  it('객체가 아니거나 배열이 없으면 한 줄로 거절한다', () => {
    expect(계획모양([], 번호들).문제).toEqual(['data · units 두 배열을 가진 객체가 아니다']);
    expect(계획모양({ data: [] }, 번호들).계획).toBeNull();
  });

  it('겹친 이름 · 없는 번호 · 겹친 번호 · data 에 없는 이름 · 참 거짓이 아닌 seed 를 다 짚는다', () => {
    const 값 = {
      data: [...데이터('게임 방', '게임 방'), { name: '', note: 'x' }],
      units: [줄('A-TP-001', ['우편함']), 줄('A-TP-009'), 줄('A-TP-001', [], ['게임 방']), { id: 'A-TP-002', reads: [], writes: [], seed: 'yes' }],
    };
    const { 계획, 문제 } = 계획모양(값, 번호들);
    expect(계획).toBeNull();
    expect(문제).toEqual([
      'data 에 "게임 방" 이 둘이다 — 같은 데이터는 한 이름으로 적는다',
      'data[2] 가 { name, note } 글자 둘이 아니다',
      'A-TP-001 의 reads "우편함" 이 data 에 없다',
      'units 의 A-TP-009 는 이 폴더의 프로시저 번호도 프로시저에 안 든 케이스 번호도 아니다. 삭제한 프로시저 줄이면 뺀다',
      'units 에 A-TP-001 가 둘이다',
      'units[3] 가 { id, reads: [], writes: [], seed: 참 · 거짓 } 모양이 아니다',
    ]);
  });
});

describe('계획읽기 — 폴더의 device-plan.json', () => {
  let 폴더 = '';
  afterEach(() => rmSync(폴더, { recursive: true, force: true }));
  const 차리기 = (계획글?: string): string => {
    폴더 = mkdtempSync(join(tmpdir(), 'device-plan-'));
    writeFileSync(join(폴더, 'B-TP-001.spec.ts'), "defineProcedure({ procId: 'B-TP-001' })");
    writeFileSync(join(폴더, 'B-GS-001.spec.ts'), "export const spec = defineCase({ tcId: 'B-GS-001' })");
    if (계획글 !== undefined) writeFileSync(join(폴더, 'device-plan.json'), 계획글);
    return 폴더;
  };

  it('파일이 없으면 null, JSON 이 깨지면 문제, 맞으면 계획', async () => {
    expect(await 계획읽기(차리기())).toBeNull();
    rmSync(폴더, { recursive: true, force: true });
    expect((await 계획읽기(차리기('{ data: ')))?.문제[0]).toMatch(/^JSON 으로 읽히지 않는다/);
    rmSync(폴더, { recursive: true, force: true });
    const 계획 = { data: [], units: [줄('B-TP-001'), 줄('B-GS-001')] };
    expect(await 계획읽기(차리기(JSON.stringify(계획)))).toEqual({ 계획, 문제: [] });
  });
});

describe('묶기 — 규칙 1 · 2 · 5', () => {
  it('하나라도 바꾸면 한 묶음, 둘 다 읽기만 하면 나뉜다', () => {
    const 묶음 = 묶기([줄('A', ['팔로우']), 줄('B', ['팔로우']), 줄('C', [], ['우편함']), 줄('D', ['우편함'])]);
    expect(묶음).toEqual([
      { ids: ['A'], seed: false },
      { ids: ['B'], seed: false },
      { ids: ['C', 'D'], seed: false },
    ]);
  });

  it('이어지는 것도 따라가고 seed 줄은 데이터가 달라도 한 묶음이다', () => {
    const 묶음 = 묶기([줄('A', [], ['x']), 줄('B', ['x'], ['y']), 줄('C', ['y']), 줄('D', [], [], true), 줄('E'), 줄('F', ['z'], [], true)]);
    expect(묶음).toEqual([
      { ids: ['A', 'B', 'C'], seed: false },
      { ids: ['D', 'F'], seed: true },
      { ids: ['E'], seed: false },
    ]);
  });

  it('계획 밖 줄은 모두 한 묶음으로 맨 끝에 붙는다', () => {
    expect(묶기([줄('A')], ['P', 'Q'])).toEqual([{ ids: ['A'], seed: false }, { ids: ['P', 'Q'], seed: false }]);
    expect(묶기([], [])).toEqual([]);
  });
});

describe('묶음겹침 · 계획검사 — 작성 "검증" 1', () => {
  it('바꾸는 데이터를 다른 묶음이 다루면 짚고, 묶기 결과에는 겹침이 없다', () => {
    const 줄들 = [줄('A', [], ['우편함']), 줄('B', ['우편함']), 줄('C', ['우편함'])];
    expect(묶음겹침(줄들, [{ ids: ['A', 'B'], seed: false }, { ids: ['C'], seed: false }])).toEqual(['"우편함" 을 변경하는 줄과 다루는 줄이 묶음 A · B / C 로 갈렸다']);
    expect(묶음겹침(줄들, 묶기(줄들))).toEqual([]);
  });

  it('계획이 없는데 바꾼 줄이 있으면 · 바꾼 줄이 계획에 없으면 · 모양이 틀리면 짚는다', () => {
    expect(계획검사(null, ['A-TP-001'])).toEqual(['device-plan.json 이 없다. 이번에 쓰거나 수정한 A-TP-001 의 줄을 적는다']);
    expect(계획검사(null, [])).toEqual([]);
    expect(계획검사(null, null)).toEqual(['device-plan.json 이 없다. 케이스 리뷰에서 이번에 쓰거나 수정한 줄을 적는다']);
    const 계획 = { data: [], units: [줄('A-TP-001')] };
    expect(계획검사({ 계획, 문제: [] }, ['A-TP-001', 'A-TP-002'])).toEqual(['이번에 쓰거나 수정한 A-TP-002 의 줄이 계획에 없다']);
    expect(계획검사({ 계획, 문제: [] }, null)).toEqual([]);
    expect(계획검사({ 계획: null, 문제: ['모양 틀림'] }, [])).toEqual(['모양 틀림']);
  });
});

describe('줄시간 · 담기 — 규칙 7', () => {
  it('모르는 줄은 아는 줄의 케이스 하나당 평균으로 어림하고 아는 줄이 없으면 케이스 수다', () => {
    const 시간 = 줄시간([{ id: 'A', 케이스수: 2, ms: 60_000 }, { id: 'B', 케이스수: 4, ms: 60_000 }, { id: 'C', 케이스수: 3, ms: null }]);
    expect(시간).toEqual(new Map([['A', 60_000], ['B', 60_000], ['C', 60_000]]));
    expect(줄시간([{ id: 'X', 케이스수: 5, ms: null }])).toEqual(new Map([['X', 5]]));
  });

  it('긴 묶음부터 담긴 시간이 가장 짧은 디바이스에 넣는다', () => {
    const 묶음들 = [{ n: 'a', t: 3 }, { n: 'b', t: 7 }, { n: 'c', t: 5 }, { n: 'd', t: 4 }, { n: 'e', t: 2 }];
    const 담음 = 담기(묶음들, 2, (m) => m.t).map((d) => d.map((m) => m.n));
    // 7 → 1번, 5 → 2번, 4 → 2번(5<7), 3 → 1번(7<9), 2 → 2번(9<10)
    expect(담음).toEqual([['b', 'a'], ['c', 'd', 'e']]);
  });

  it('묶음보다 디바이스가 많으면 남는 디바이스는 빈 목록이다', () => {
    expect(담기(['x'], 3, () => 1)).toEqual([['x'], [], []]);
  });
});
