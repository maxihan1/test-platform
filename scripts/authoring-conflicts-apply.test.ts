// 겹친 케이스를 고른 대로 적용 — 남긴다(겹칠 때만 새 번호) · 뺀다 (작성 §3.6 「★ 반영 때 겹침 검사」)
import { describe, expect, it } from 'vitest';

import type { 겹침 } from '../apps/admin/src/authoring/conflicts.js';
import { 결정계산, 다음번호, 번호열머리, 번호바꾸기, 처리줄, 표번호바꾸기, 표줄빼기 } from './authoring-conflicts-apply.js';

const 케이스 = (tcId: string, 제목 = '쿠폰') =>
  `import { defineCase, step } from '@platform/kit';\n\nexport const spec = defineCase({\n  tcId: '${tcId}',\n  name: '${제목}',\n  platforms: ['desktop'],\n});\n\nawait step('${tcId} 화면 열기', async () => {});\n`;
const 머리 = '| 요구 | 축 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |\n|------|----|------|------|------|------|------|----------|';
const 줄 = (번호: number, tcId: string) => `| ${String(번호)} | 정상 | 전제 | 조작 | 결과 | 9 REQ-7 | ${tcId} | 2026-10-01 |`;
const 표 = (줄들: string[], 제외: string[] = []) =>
  ['# PAY', '', '## 요구사항', '', 머리, ...줄들, '', '## 판정 불가', '', '| 요구 | 까닭 | tcId |', '|---|---|---|', ...제외, ''].join('\n');

const 겹침줄 = (tcId: string, kinds: 겹침['kinds'], file = `tests/pay/${tcId}.spec.ts`): 겹침 => ({
  tcId,
  name: '쿠폰',
  file,
  kinds,
  with: [{ tcId, name: '먼저 온 쿠폰', file: `tests/pay/${tcId}-main.spec.ts` }],
});

describe('다음 번호', () => {
  it('같은 접두사의 가장 큰 번호 + 1 부터 차례로, 세 자리를 지킨다', () => {
    expect(다음번호(new Set(['PAY-001', 'PAY-040', 'PAY-007', 'MKT-900']), 'PAY', 2)).toEqual(['PAY-041', 'PAY-042']);
  });

  it('접두사에 정규식 글자가 있어도 글자 그대로 센다', () => {
    expect(다음번호(new Set(['A.B-005', 'AXB-900']), 'A.B', 1)).toEqual(['A.B-006']);
  });

  it('999 를 넘으면 null — 파일 이름 규칙이 세 자리다', () => {
    expect(다음번호(new Set(['PAY-998']), 'PAY', 1)).toEqual(['PAY-999']);
    expect(다음번호(new Set(['PAY-998']), 'PAY', 2)).toBeNull();
  });

  it('UI 는 따로 001 부터 센다 — 옛 형태 · FN 번호는 안 본다', () => {
    expect(다음번호(new Set(['MKT-041', 'MKT-FN-043']), 'MKT', 1, 'UI')).toEqual(['MKT-UI-001']);
    expect(다음번호(new Set(['MKT-UI-003', 'MKT-090']), 'MKT', 1, 'UI')).toEqual(['MKT-UI-004']);
  });

  it('GS 도 따로 001 부터 센다 — FN · UI · 옛 형태 번호는 안 보고, GS 번호는 다른 열이 안 본다', () => {
    const 쓴 = new Set(['ARG-041', 'ARG-FN-043', 'ARG-UI-007', 'ARG-GS-003']);
    expect(다음번호(new Set(['ARG-041', 'ARG-FN-043', 'ARG-UI-007']), 'ARG', 1, 'GS')).toEqual(['ARG-GS-001']);
    expect(다음번호(쓴, 'ARG', 2, 'GS')).toEqual(['ARG-GS-004', 'ARG-GS-005']);
    expect(다음번호(쓴, 'ARG', 1, 'FN')).toEqual(['ARG-FN-044']);
    expect(다음번호(쓴, 'ARG', 1, 'UI')).toEqual(['ARG-UI-008']);
  });

  it('번호열머리 — GS 형태를 읽는다', () => {
    expect(번호열머리('ARG-GS-012')).toEqual({ 머리: 'ARG', 형태: 'GS', 번호: 12 });
    expect(번호열머리('ARG-FN-012')?.형태).toBe('FN');
    expect(번호열머리('ARG-012')?.형태).toBe('옛');
  });

  it('번호열머리 · 다음번호 — 영역 형식은 (형태, 영역)마다 따로 센다', () => {
    expect(번호열머리('CGP-FN-PLANT-012')).toEqual({ 머리: 'CGP', 형태: 'FN', 번호: 12, 영역: 'PLANT' });
    expect(번호열머리('CGP-FN-TP-012')).toBeNull();
    const 쓴 = new Set(['CGP-FN-PLANT-003', 'CGP-FN-SHOP-009', 'CGP-UI-PLANT-005', 'CGP-FN-044', 'CGP-GS-001']);
    expect(다음번호(쓴, 'CGP', 2, 'FN', 'PLANT')).toEqual(['CGP-FN-PLANT-004', 'CGP-FN-PLANT-005']);
    expect(다음번호(쓴, 'CGP', 1, 'UI', 'PLANT')).toEqual(['CGP-UI-PLANT-006']);
    expect(다음번호(쓴, 'CGP', 1, 'GS', 'PLANT')).toEqual(['CGP-GS-PLANT-001']);
    expect(다음번호(쓴, 'CGP', 1, 'FN')).toEqual(['CGP-FN-045']);
  });

  it('FN 과 옛 형태는 한 번호열 — 둘을 통틀어 가장 큰 것 다음, 형태는 원래대로', () => {
    const 쓴 = new Set(['MKT-041', 'MKT-FN-043', 'MKT-UI-200']);
    expect(다음번호(쓴, 'MKT', 1, 'FN')).toEqual(['MKT-FN-044']);
    expect(다음번호(쓴, 'MKT', 1)).toEqual(['MKT-044']);
  });

  it('999 상한은 번호열마다', () => {
    expect(다음번호(new Set(['MKT-999']), 'MKT', 1, 'UI')).toEqual(['MKT-UI-001']);
    expect(다음번호(new Set(['MKT-UI-999']), 'MKT', 1, 'UI')).toBeNull();
  });
});

describe('번호 바꾸기', () => {
  it('defineCase 의 tcId 리터럴만 바꾸고 절차 제목 속 같은 글자는 그대로 둔다', () => {
    const 바뀐 = 번호바꾸기(케이스('PAY-002'), 'PAY-002', 'PAY-041');
    expect(바뀐).toContain("tcId: 'PAY-041'");
    expect(바뀐).toContain("step('PAY-002 화면 열기'");
  });

  it('tcId 가 다르면 그대로', () => {
    expect(번호바꾸기(케이스('PAY-003'), 'PAY-002', 'PAY-041')).toBe(케이스('PAY-003'));
  });
});

describe('표 고치기', () => {
  it('표 줄의 그 tcId 칸만 새 번호로 — 「제거함」 칸과 본문 글은 안 건드린다', () => {
    const 글 = 표([줄(1, 'PAY-002'), 줄(2, 'PAY-003')], ['| 4 | 제거함(PAY-002) 과 비슷 | 제거함(PAY-002) |']);
    const 바뀐 = 표번호바꾸기(글, 'PAY-002', 'PAY-041');
    expect(바뀐).toContain(줄(1, 'PAY-041'));
    expect(바뀐).toContain('| 4 | 제거함(PAY-002) 과 비슷 | 제거함(PAY-002) |');
  });

  it('칸 공백이 어긋난 표도 그 tcId 칸만 바꾼다 · 다른 칸의 같은 글자는 안 바꾼다', () => {
    const 글 = ['| 요구 | 관련 | tcId |', '|---|---|---|', '| 1 | PAY-002 와 비슷 | PAY-002      |', '|2|x|PAY-002|', ''].join('\n');
    const 바뀐 = 표번호바꾸기(글, 'PAY-002', 'PAY-041');
    expect(바뀐).toContain('| 1 | PAY-002 와 비슷 | PAY-041 |');
    expect(바뀐).toContain('|2|x| PAY-041 |');
  });

  it('뺄 tcId 를 가진 표 줄은 절이 여럿이어도 통째로 뺀다', () => {
    const 글 = 표([줄(1, 'PAY-002'), 줄(2, 'PAY-003'), 줄(3, 'PAY-002')], ['| 9 | 기준 없음 | PAY-002 |']);
    const 바뀐 = 표줄빼기(글, 'PAY-002');
    expect(바뀐).not.toMatch(/\| PAY-002 \|/);
    expect(바뀐).toContain(줄(2, 'PAY-003'));
    expect(바뀐).toContain(머리);
  });
});

describe('결정 계산', () => {
  const 파일들: Record<string, string> = {
    'tests/pay/PAY-002.spec.ts': 케이스('PAY-002'),
    'tests/pay/PAY-003.spec.ts': 케이스('PAY-003'),
    'tests/pay/coupon.spec.ts': 케이스('PAY-004'),
  };
  const 읽기 = (f: string) => 파일들[f] ?? '';
  const 요청표 = 표([줄(1, 'PAY-002'), 줄(2, 'PAY-003'), 줄(3, 'PAY-004')]);
  const 쓴번호 = new Set(['PAY-001', 'PAY-002', 'PAY-003', 'PAY-004', 'PAY-040']);

  it('남긴다 + tc_id 겹침 → 새 번호로 파일 이름 · 글 · 표 칸이 바뀐다. 여럿이면 tcId 차례로 번호를 준다', () => {
    const 결과 = 결정계산({
      겹침: [겹침줄('PAY-003', ['TCID']), 겹침줄('PAY-002', ['TCID', 'NAME'])],
      결정: [
        { tcId: 'PAY-002', action: 'KEEP' },
        { tcId: 'PAY-003', action: 'KEEP' },
      ],
      읽기,
      요청표,
      쓴번호,
    });
    if ('사유' in 결과) throw new Error(결과.사유);
    expect(결과.지우기).toEqual(['tests/pay/PAY-002.spec.ts', 'tests/pay/PAY-003.spec.ts']);
    expect(결과.쓰기.map((w) => w.file)).toEqual(['tests/pay/PAY-041.spec.ts', 'tests/pay/PAY-042.spec.ts']);
    expect(결과.쓰기[0]?.글).toContain("tcId: 'PAY-041'");
    expect(결과.표).toContain(줄(1, 'PAY-041'));
    expect(결과.표).toContain(줄(2, 'PAY-042'));
    expect(결과.바뀐것).toEqual([
      { 옛: 'PAY-002', 새: 'PAY-041' },
      { 옛: 'PAY-003', 새: 'PAY-042' },
    ]);
  });

  it('파일 이름에 tcId 가 없으면 이름은 그대로 두고 글만 바꾼다', () => {
    const 결과 = 결정계산({
      겹침: [겹침줄('PAY-004', ['TCID'], 'tests/pay/coupon.spec.ts')],
      결정: [{ tcId: 'PAY-004', action: 'KEEP' }],
      읽기,
      요청표,
      쓴번호,
    });
    if ('사유' in 결과) throw new Error(결과.사유);
    expect(결과.지우기).toEqual([]);
    expect(결과.쓰기).toEqual([{ file: 'tests/pay/coupon.spec.ts', 글: 케이스('PAY-041').replace("'PAY-041 화면", "'PAY-004 화면") }]);
  });

  it('남긴다 + 요구 번호 · 이름만 겹치면 아무것도 안 바꾼다', () => {
    const 결과 = 결정계산({
      겹침: [겹침줄('PAY-002', ['REQUIREMENT', 'NAME'])],
      결정: [{ tcId: 'PAY-002', action: 'KEEP' }],
      읽기,
      요청표,
      쓴번호,
    });
    expect(결과).toEqual({ 쓰기: [], 지우기: [], 표: 요청표, 바뀐것: [], 프로시저바뀜: [] });
  });

  it('뺀다 → 그 케이스 파일을 지우고 그 tcId 의 표 줄을 뺀다', () => {
    const 결과 = 결정계산({
      겹침: [겹침줄('PAY-003', ['NAME'])],
      결정: [{ tcId: 'PAY-003', action: 'DROP' }],
      읽기,
      요청표,
      쓴번호,
    });
    if ('사유' in 결과) throw new Error(결과.사유);
    expect(결과.지우기).toEqual(['tests/pay/PAY-003.spec.ts']);
    expect(결과.쓰기).toEqual([]);
    expect(결과.표).not.toContain('PAY-003');
    expect(결과.바뀐것).toEqual([{ 옛: 'PAY-003', 뺌: true }]);
  });

  it('겹침 목록 밖의 결정은 무시하고, 결정 없는 겹침이 있으면 사유를 낸다', () => {
    const 무시 = 결정계산({
      겹침: [겹침줄('PAY-002', ['NAME'])],
      결정: [
        { tcId: 'PAY-002', action: 'KEEP' },
        { tcId: 'PAY-050', action: 'DROP' },
      ],
      읽기,
      요청표,
      쓴번호,
    });
    expect(무시).toMatchObject({ 지우기: [], 바뀐것: [] });
    const 모자람 = 결정계산({ 겹침: [겹침줄('PAY-002', ['NAME'])], 결정: [], 읽기, 요청표, 쓴번호 });
    expect(모자람).toEqual({ 사유: expect.stringContaining('1건') });
  });

  it('새 번호가 999 를 넘으면 사유', () => {
    const 결과 = 결정계산({
      겹침: [겹침줄('PAY-002', ['TCID'])],
      결정: [{ tcId: 'PAY-002', action: 'KEEP' }],
      읽기,
      요청표,
      쓴번호: new Set(['PAY-999']),
    });
    expect(결과).toEqual({ 사유: expect.stringContaining('999') });
  });

  it('옛 형태와 UI 가 한 번에 겹치면 각자 자기 번호열의 다음 번호 — 개수가 섞이지 않는다', () => {
    const 결과 = 결정계산({
      겹침: [겹침줄('MKT-041', ['TCID']), 겹침줄('MKT-UI-001', ['TCID'])],
      결정: [
        { tcId: 'MKT-041', action: 'KEEP' },
        { tcId: 'MKT-UI-001', action: 'KEEP' },
      ],
      읽기: (f) => 케이스(f.split('/').pop()!.replace('.spec.ts', '')),
      요청표: 표([줄(1, 'MKT-041'), 줄(2, 'MKT-UI-001')]),
      쓴번호: new Set(['MKT-041', 'MKT-FN-043', 'MKT-UI-001', 'MKT-UI-002']),
    });
    if ('사유' in 결과) throw new Error(결과.사유);
    expect(결과.바뀐것).toEqual([
      { 옛: 'MKT-041', 새: 'MKT-044' },
      { 옛: 'MKT-UI-001', 새: 'MKT-UI-003' },
    ]);
    expect(결과.쓰기.map((w) => w.file)).toEqual(['tests/pay/MKT-044.spec.ts', 'tests/pay/MKT-UI-003.spec.ts']);
    expect(결과.표).toContain(줄(2, 'MKT-UI-003'));
  });

  it('같은 판이면 다시 계산해도 같은 번호가 나온다 — CI 가 Fail 해 다시 반영해도 번호가 안 바뀐다', () => {
    const 판 = { 겹침: [겹침줄('PAY-002', ['TCID'])], 결정: [{ tcId: 'PAY-002', action: 'KEEP' as const }], 읽기, 요청표, 쓴번호 };
    expect(결정계산(판)).toEqual(결정계산(판));
  });
});

describe('결정 계산 — 프로시저', () => {
  const 파일 = 'tests/pay/PAY-TP-001.spec.ts';
  const 글 = [
    "const 가 = defineCase({ tcId: 'PAY-FN-101', name: '가' });",
    "const 나 = defineCase({ tcId: 'PAY-FN-102', name: '나' });",
    "export const procedure = defineProcedure({ procId: 'PAY-TP-001', cases: [가, 나] });",
    "test(procedure, async () => { await test.case(가, async () => {}); await test.case(나, async () => {}); });",
  ].join('\n');
  const 절표 = `${표([줄(1, 'PAY-FN-101'), 줄(2, 'PAY-FN-102')])}\n## 테스트 프로시저\n\n| 프로시저 | 흐름 | 케이스 |\n|---|---|---|\n| PAY-TP-001 | 글쓰기 | PAY-FN-101 → PAY-FN-102 |\n`;
  const 재료 = { 읽기: () => 글, 요청표: 절표, 쓴번호: new Set(['PAY-FN-101', 'PAY-FN-102', 'PAY-FN-110']) };

  it('한 프로시저에서 둘을 남기면 앞 고침 위에 이어 적어 둘 다 바뀌고 파일은 그대로다', () => {
    const 결과 = 결정계산({
      ...재료,
      겹침: [겹침줄('PAY-FN-101', ['TCID'], 파일), 겹침줄('PAY-FN-102', ['TCID'], 파일)],
      결정: [
        { tcId: 'PAY-FN-101', action: 'KEEP' },
        { tcId: 'PAY-FN-102', action: 'KEEP' },
      ],
    });
    if ('사유' in 결과) throw new Error(결과.사유);
    expect(결과.지우기).toEqual([]);
    expect(결과.쓰기.map((w) => w.file)).toEqual([파일]);
    expect(결과.쓰기[0]?.글).toContain("tcId: 'PAY-FN-111'");
    expect(결과.쓰기[0]?.글).toContain("tcId: 'PAY-FN-112'");
    expect(결과.표).toContain('| PAY-TP-001 | 글쓰기 | PAY-FN-111 → PAY-FN-112 |');
    expect(결과.프로시저바뀜).toEqual([]);
  });

  it('프로시저 안 케이스를 「새 케이스 제외」로 골랐으면 파일을 지우지 않고 사유', () => {
    const 결과 = 결정계산({ ...재료, 겹침: [겹침줄('PAY-FN-102', ['NAME'], 파일)], 결정: [{ tcId: 'PAY-FN-102', action: 'DROP' }] });
    expect(결과).toEqual({ 사유: expect.stringContaining('PAY-FN-102') });
  });
});

describe('PR 본문 처리 줄', () => {
  it('바꾼 번호와 뺀 케이스를 한 줄로', () => {
    expect(
      처리줄([
        { 옛: 'MKT-042', 새: 'MKT-061' },
        { 옛: 'MKT-050', 뺌: true },
      ]),
    ).toBe('겹침 처리: MKT-042 → MKT-061 · MKT-050 뺌');
    expect(처리줄([])).toBeNull();
    expect(처리줄([], [{ 옛: 'MTA-TP-012', 새: 'MTA-TP-031' }])).toBe('겹침 처리: MTA-TP-012 → MTA-TP-031');
  });
});
