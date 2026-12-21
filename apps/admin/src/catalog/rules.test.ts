// SPEC §4 K표의 케이스 파일 규칙 검사기가 위반을 정확히 집어내는지 검사한다

import { describe, expect, it } from 'vitest';

import type { CaseSpec } from '@platform/kit';

import { checkRegistration } from './registration.js';
import { checkSource, checkSpec, formatViolation, k23, k24, tcId종류, 번호열쇠, 게임시나리오인가, 남은Fail보류인가 } from './rules.js';

const 정상 = `import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

export const spec = defineCase({
  tcId: 'DEMO-001',
  name: '메인 화면이 열린다',
  precondition: [],
  params: null,
  expected: null,
});

test(spec, async ({ page }) => {
  await test.step('화면을 연다', async () => {
    await page.goto('https://demo.playwright.dev/todomvc');
    await verify('제목이 보인다', true, true);
  });
});
`;

function rules(source: string): string[] {
  return checkSource('x.spec.ts', source).violations.map((v) => v.rule);
}

function spec(over: Partial<CaseSpec> = {}): CaseSpec {
  return {
    tcId: 'DEMO-001',
    name: '메인 화면이 열린다',
    platforms: ['desktop'],
    precondition: [],
    paramSchema: { type: 'object', properties: {} },
    expectedSchema: { type: 'object', properties: {} },
    filePath: 'demo/DEMO-001.spec.ts',
    ...over,
  };
}

describe('checkSource', () => {
  it('규칙을 지킨 파일은 위반이 없다', () => {
    expect(rules(정상)).toEqual([]);
  });

  it('K1 — defineCase 선언이 없으면 잡는다', () => {
    expect(rules(`export const spec = 1;\n`)).toContain('K1');
  });

  it('K1 — defineCase 선언이 둘이면 잡는다', () => {
    expect(rules(정상 + 정상)).toContain('K1');
  });

  it('K4 — params 키가 아예 없으면 잡는다', () => {
    const 빠짐 = 정상.replace('  params: null,\n', '');
    const found = checkSource('x.spec.ts', 빠짐).violations;
    expect(found.map((v) => v.rule)).toContain('K4');
    expect(found[0].what).toContain('params');
  });

  it('K4 — null과 빈 배열로 적은 것은 통과한다', () => {
    expect(rules(정상)).toEqual([]);
  });

  it('K6 — test.step 제목이 빈 문자열이면 잡는다', () => {
    expect(rules(정상.replace("'화면을 연다'", "''"))).toContain('K6');
  });

  it('K6 — verify 문장이 변수면 잡는다', () => {
    expect(rules(정상.replace("'제목이 보인다'", '문장'))).toContain('K6');
  });

  it('K6 — verify가 하나도 없으면 잡는다', () => {
    const 없음 = 정상.replace(/await verify\([^\n]*\n/, '');
    expect(rules(없음)).toContain('K6');
  });

  it('K6 — verify.element · verify.rates 만 써도 판정이 있는 케이스이고, 그 문장도 리터럴이어야 한다', () => {
    const 도우미 = 정상.replace(
      "await verify('제목이 보인다', true, true);",
      "await verify.element('공격력이 기획서와 같다', 'item:sword_long', 12, 12);\n    await verify.rates('강화 확률이 표대로다', { 성공: 55 }, { 성공: 0.55 }, 0.03);",
    );
    expect(rules(도우미)).toEqual([]);
    expect(rules(도우미.replace("'공격력이 기획서와 같다'", '문장'))).toContain('K6');
  });

  it('K6 — verify.log 는 판정이고 verify.note 는 판정이 아니다', () => {
    const 로그 = 정상.replace("await verify('제목이 보인다', true, true);", "await verify.log('접속 시간이 기준 안이다', [1, 2], { max: 3 });");
    expect(rules(로그)).toEqual([]);
    expect(rules(로그.replace("'접속 시간이 기준 안이다'", '문장'))).toContain('K6');
    const 기록 = 정상.replace("await verify('제목이 보인다', true, true);", "verify.note('접속 시간', 12);");
    expect(rules(기록)).toContain('K6');
    const 못읽음 = 정상.replace("await verify('제목이 보인다', true, true);", "await verify.unread('값 비교', '값 오브젝트를 못 찾았다');");
    expect(rules(못읽음)).toContain('K6');
  });

  it('K6 — test.cleanup 제목은 비지 않은 문자열 리터럴이어야 한다', () => {
    const 정리 = (제목: string) => 정상.replace('  });\n});', `  });\n  test.cleanup(${제목}, async () => {});\n});`);
    expect(rules(정리("'계정을 지운다'"))).toEqual([]);
    expect(rules(정리("''"))).toContain('K6');
    expect(rules(정리('제목'))).toContain('K6');
    expect(checkSource('x.spec.ts', 정리('제목')).violations.find((x) => x.rule === 'K6')?.what).toContain('정리 제목');
  });

  it('K12 — 정리 제목이 한 케이스 안에서 겹치면 둘째를 가리킨다. 절차 제목과는 따로 센다', () => {
    const 정리 = (제목들: string[]) =>
      정상.replace('  });\n});', `  });\n${제목들.map((t) => `  test.cleanup('${t}', async () => {});\n`).join('')}});`);
    const 겹침 = checkSource('x.spec.ts', 정리(['계정을 지운다', '계정을 지운다'])).violations.filter((x) => x.rule === 'K12');
    expect(겹침).toHaveLength(1);
    expect(겹침[0]?.what).toContain('정리 제목');
    expect(rules(정리(['계정을 지운다', '방을 닫는다']))).toEqual([]);
    expect(rules(정리(['화면을 연다']))).toEqual([]);
  });

  it('K7 — 주석이 있으면 잡는다', () => {
    expect(rules(정상.replace('test(spec,', '// 로그인 절차\ntest(spec,'))).toContain('K7');
  });

  it('K7 — 블록 주석도 잡는다', () => {
    expect(rules(정상.replace('test(spec,', '/* 설명 */\ntest(spec,'))).toContain('K7');
  });

  it('K7 — 문자열 안의 URL은 주석이 아니다', () => {
    expect(rules(정상)).toEqual([]);
  });

  it('K7 — 정규식 리터럴 안의 슬래시도 주석이 아니다', () => {
    const 정규식 = 정상.replace(
      "await verify('제목이 보인다', true, true);",
      "await verify('숫자만 남는다', '1개'.replace(/[^0-9]/g, ''), '1');",
    );
    expect(rules(정규식)).toEqual([]);
  });

  it('K7 — expect 직접 호출을 잡는다', () => {
    expect(rules(정상.replace('await verify(', 'await expect('))).toContain('K7');
  });

  it('K15 — waitForTimeout 과 networkidle 을 그 줄로 잡는다', () => {
    const 글 = 정상.replace(
      "    await verify('제목이 보인다', true, true);",
      "    await page.waitForTimeout(500);\n    await page.waitForLoadState('networkidle');\n    await verify('제목이 보인다', true, true);",
    );
    const found = checkSource('x.spec.ts', 글).violations;
    expect(found.map((x) => [x.rule, x.line])).toEqual([
      ['K15', 15],
      ['K15', 16],
    ]);
  });

  it('K15 — goto 의 waitUntil 에 적은 networkidle 도 잡는다', () => {
    expect(rules(정상.replace("todomvc');", "todomvc', { waitUntil: 'networkidle' });"))).toEqual(['K15']);
  });

  it('K15 — 대괄호로 부르거나 꺼내 쓴 waitForTimeout 도 잡는다', () => {
    expect(rules(정상.replace("todomvc');", "todomvc');\n    await page['waitForTimeout'](500);"))).toEqual(['K15']);
    expect(rules(정상.replace("todomvc');", "todomvc');\n    const { waitForTimeout: 쉬기 } = page;"))).toEqual(['K15']);
  });

  it('K15 — route 안 응답 지연 setTimeout 과 시계 앞당기기는 안 잡는다', () => {
    const 글 = 정상.replace(
      "    await verify('제목이 보인다', true, true);",
      "    await page.route('**/api/**', async (r) => { await new Promise((f) => setTimeout(f, 300)); await r.continue(); });\n    await page.clock.runFor(2000);\n    await verify('제목이 보인다', true, true);",
    );
    expect(rules(글)).toEqual([]);
  });

  it('K12 — 한 케이스 안에서 절차 제목이 겹치면 둘째 절차를 가리킨다', () => {
    const 겹침 = 정상.replace(
      '  });\n});',
      "  });\n  await test.step('화면을 연다', async () => {\n    await verify('제목이 보인다', true, true);\n  });\n});",
    );
    const found = checkSource('x.spec.ts', 겹침).violations.filter((x) => x.rule === 'K12');
    expect(found.map((x) => x.line)).toEqual([17]);
    expect(found[0]?.what).toContain('화면을 연다');
  });

  it('K12 — 제목이 서로 다르면 위반이 없다', () => {
    const 다름 = 정상.replace(
      '  });\n});',
      "  });\n  await test.step('다시 연다', async () => {\n    await verify('제목이 보인다', true, true);\n  });\n});",
    );
    expect(rules(다름)).toEqual([]);
  });

  it('defineCase의 키마다 줄 번호를 남긴다', () => {
    const { propLines } = checkSource('x.spec.ts', 정상);
    expect(propLines.get('tcId')).toBe(5);
    expect(propLines.get('expected')).toBe(9);
  });
});

describe('checkSpec', () => {
  const lines = new Map<string, number>([['tcId', 5], ['name', 6], ['platforms', 7]]);

  it('규칙을 지킨 명세는 위반이 없다', () => {
    expect(checkSpec('x.spec.ts', spec(), lines)).toEqual([]);
  });

  it('K14 — UI tcId 에 techniques 키가 있으면 빈 배열이어도 위반이다(변수 · as const tcId 도 실행한 tcId 로 본다)', () => {
    const found = checkSpec('x.spec.ts', spec({ tcId: 'DEMO-UI-001' }), new Map([...lines, ['techniques', 8]]));
    expect(found.map((x) => [x.rule, x.line, x.what])).toEqual([['K14', 8, 'UI 케이스에는 techniques 를 달지 않는다']]);
  });

  it('K14 — UI tcId 의 실행 결과에 techniques 가 있으면 위반이다', () => {
    expect(checkSpec('x.spec.ts', spec({ tcId: 'DEMO-UI-001', techniques: ['경계값 분석'] }), lines)[0]?.rule).toBe('K14');
  });

  it('K14 — 기능 tcId 는 techniques 가 있어도 이 검사로는 위반이 아니다', () => {
    expect(checkSpec('x.spec.ts', spec({ tcId: 'DEMO-FN-001', techniques: ['경계값 분석'] }), new Map([...lines, ['techniques', 8]]))).toEqual([]);
  });

  it('K2 — tcId 형식이 어긋나면 잡는다', () => {
    expect(checkSpec('x.spec.ts', spec({ tcId: 'demo-1' }), lines)[0].rule).toBe('K2');
  });

  it('K2 — 위반은 tcId가 적힌 줄을 가리킨다', () => {
    expect(checkSpec('x.spec.ts', spec({ tcId: 'TOOLONGDOMAIN-001' }), lines)[0].line).toBe(5);
  });

  it('K2 — 접두사는 자유 형식이다. 한 글자도 숫자 섞인 것도 통과한다', () => {
    for (const tcId of ['A-001', 'PAY-001', 'DEMO2-001', 'ORDERPAYMENT-999']) {
      expect(checkSpec('x.spec.ts', spec({ tcId }), lines)).toEqual([]);
    }
  });

  it('K2 — 열두 글자를 넘거나 소문자이거나 숫자로 시작하면 잡는다', () => {
    for (const tcId of ['TOOLONGDOMAIN-001', 'Pay-001', '2PAY-001', 'PAY-1']) {
      expect(checkSpec('x.spec.ts', spec({ tcId }), lines)[0]?.rule).toBe('K2');
    }
  });

  it('K2 — 종류 글자 UI·FN 이 붙은 형태도 통과한다', () => {
    for (const tcId of ['PAY-UI-001', 'PAY-FN-042']) {
      expect(checkSpec('x.spec.ts', spec({ tcId }), lines)).toEqual([]);
    }
  });

  it('K2 — 종류 글자 GS 가 붙은 형태도 통과하고, 위반 문구에 GS 형태가 든다', () => {
    expect(checkSpec('x.spec.ts', spec({ tcId: 'ARG-GS-001' }), lines)).toEqual([]);
    expect(checkSpec('x.spec.ts', spec({ tcId: 'ARG-GS-1' }), lines)[0]?.what).toContain('<접두사>-GS-<3자리>');
  });

  it('K2 — 영역 형식 <접두사>-<종류>-<영역>-<3자리> 를 받는다', () => {
    for (const tcId of ['CGP-FN-PLANT-012', 'CGP-UI-PLANT-001', 'CGP-GS-W1-001', 'CGP-FN-AB-999']) {
      expect(checkSpec('x.spec.ts', spec({ tcId }), lines)).toEqual([]);
    }
  });

  it('K2 — 영역에 UI · FN · GS · TP 를 쓰거나 종류가 없거나 영역이 1자 · 9자 · 소문자이면 잡는다', () => {
    for (const tcId of ['CGP-FN-UI-001', 'CGP-FN-FN-001', 'CGP-UI-GS-001', 'CGP-FN-TP-001', 'CGP-PLANT-012', 'CGP-FN-P-012', 'CGP-FN-ABCDEFGHI-012', 'CGP-FN-plant-012', 'CGP-FN-PLANT-12']) {
      expect(checkSpec('x.spec.ts', spec({ tcId }), lines)[0]?.rule).toBe('K2');
    }
  });

  it('K2 — 모르는 종류 글자·두 자리 번호·소문자 종류 글자는 잡는다', () => {
    for (const tcId of ['PAY-XX-001', 'PAY-UI-1', 'PAY-ui-001']) {
      expect(checkSpec('x.spec.ts', spec({ tcId }), lines)[0]?.rule).toBe('K2');
    }
  });

  it('tcId종류 — 종류 글자를 읽고, 옛 형태는 기능 테스트로 본다', () => {
    expect(tcId종류('PAY-UI-001')).toBe('UI');
    expect(tcId종류('PAY-041')).toBe('FN');
    expect(tcId종류('PAY-FN-042')).toBe('FN');
  });

  it('tcId종류 · 번호열쇠 — 영역 형식은 종류를 접두사 다음 마디에서 읽고 (종류, 영역)마다 번호열이 따로다', () => {
    expect(tcId종류('CGP-UI-PLANT-001')).toBe('UI');
    expect(tcId종류('CGP-FN-PLANT-001')).toBe('FN');
    expect(tcId종류('CGP-GS-PLANT-001')).toBe('FN');
    expect(게임시나리오인가('CGP-GS-PLANT-001')).toBe(true);
    expect(게임시나리오인가('CGP-FN-PLANT-001')).toBe(false);
    expect(번호열쇠('CGP-FN-PLANT-012')).toBe('CGP-FN-PLANT-012');
    expect(번호열쇠('CGP-FN-PLANT-012')).not.toBe(번호열쇠('CGP-FN-SHOP-012'));
    expect(번호열쇠('CGP-FN-PLANT-012')).not.toBe(번호열쇠('CGP-UI-PLANT-012'));
    expect(번호열쇠('CGP-FN-PLANT-012')).not.toBe(번호열쇠('CGP-012'));
  });

  it('번호열쇠 — FN 과 옛 형태는 한 번호열이고 UI 는 따로다', () => {
    expect(번호열쇠('MKT-FN-044')).toBe(번호열쇠('MKT-044'));
    expect(번호열쇠('MKT-UI-044')).not.toBe(번호열쇠('MKT-044'));
  });

  it('게임시나리오인가 · tcId종류 — GS 는 기능 쪽 종류이고, 번호열은 FN 과 따로 남는다', () => {
    expect(게임시나리오인가('ARG-GS-001')).toBe(true);
    for (const id of ['ARG-FN-001', 'ARG-001', 'ARG-UI-001']) expect(게임시나리오인가(id)).toBe(false);
    expect(tcId종류('ARG-GS-001')).toBe('FN');
    expect(번호열쇠('ARG-GS-001')).toBe('ARG-GS-001');
    expect(번호열쇠('ARG-GS-001')).not.toBe(번호열쇠('ARG-FN-001'));
  });

  it('K3 — name이 비면 잡는다', () => {
    expect(checkSpec('x.spec.ts', spec({ name: '  ' }), lines)[0].rule).toBe('K3');
  });

  it('K23 — devices: 2 케이스는 서로 다른 역할의 계정 칸이 둘 이상이다. 아이디 · 비밀번호는 한 역할이고 계정 채우기가 안 채우는 비밀값(토큰)은 세지 않는다', () => {
    const 칸 = (account?: string) => ({ type: 'string', description: '계정', secret: true, ...(account !== undefined && { account }) });
    const 두대 = (properties: Record<string, unknown>) => spec({ platforms: ['android'], devices: 2, paramSchema: { type: 'object', properties } });
    const 줄 = new Map([...lines, ['devices', 9]]);

    expect(checkSpec('x.spec.ts', 두대({ loginId: 칸(), loginPassword: 칸(), id2: 칸('일반 회원 2'), pw2: 칸('일반 회원 2') }), 줄)).toEqual([]);
    const 하나 = checkSpec('x.spec.ts', 두대({ loginId: 칸(), loginPassword: 칸(), otpToken: 칸() }), 줄);
    expect(하나.map((x) => [x.rule, x.line])).toEqual([['K23', 9]]);
    expect(하나[0]?.what).toContain('일반 회원 하나다');
    expect(checkSpec('x.spec.ts', 두대({ 이름: { type: 'string', description: '이름' } }), 줄)[0]?.what).toContain('역할이 없다');
    expect(checkSpec('x.spec.ts', spec({ platforms: ['android'] }), 줄)).toEqual([]);
  });

  it('K23 — 프로시저 안 케이스는 케이스마다 보지 않고 프로시저의 케이스 입력값을 합쳐 본다', () => {
    const 칸 = (account?: string) => ({ type: 'string', description: '계정', secret: true, ...(account !== undefined && { account }) });
    const 첫케이스 = { type: 'object', properties: { loginId: 칸(), id2: 칸('일반 회원 2') } };
    const 둘째케이스 = { type: 'object', properties: {} };

    expect(checkSpec('x.spec.ts', spec({ platforms: ['android'], devices: 2, procId: 'DEMO-TP-001', paramSchema: 둘째케이스 }), lines)).toEqual([]);
    expect(k23('p.spec.ts', 4, [첫케이스, 둘째케이스])).toEqual([]);
    expect(k23('p.spec.ts', 4, [둘째케이스, 둘째케이스]).map((x) => [x.file, x.line, x.rule])).toEqual([['p.spec.ts', 4, 'K23']]);
  });

  it('K24 — 계획 파일의 문제 글마다 그 파일 첫 줄의 위반 하나다 (글은 devicePlan.ts 계획읽기)', () => {
    expect(k24('mta/device-plan.json', ['가', '나']).map((x) => [x.file, x.line, x.rule, x.what])).toEqual([
      ['mta/device-plan.json', 1, 'K24', '가'],
      ['mta/device-plan.json', 1, 'K24', '나'],
    ]);
    expect(k24('mta/device-plan.json', [])).toEqual([]);
  });

  it('K5 — 선언에 없는 환경이 있으면 잡는다', () => {
    const 잘못 = spec({ platforms: ['desktop', 'tablet'] as CaseSpec['platforms'] });
    expect(checkSpec('x.spec.ts', 잘못, lines)[0].rule).toBe('K5');
  });

  it('K5 — android 는 허용 값이라 위반이 아니고 tablet 문장은 android 를 안내한다', () => {
    const 안드로이드 = spec({ platforms: ['android'] });
    expect(checkSpec('x.spec.ts', 안드로이드, lines).filter((f) => f.rule === 'K5')).toEqual([]);
    for (const platform of ['windows', 'windows-ps5', 'windows-ps4', 'windows-switch', 'windows-xbox'] as const) {
      expect(checkSpec('x.spec.ts', spec({ platforms: [platform] }), lines).filter((f) => f.rule === 'K5')).toEqual([]);
    }
    const 잘못 = spec({ platforms: ['tablet'] as unknown as CaseSpec['platforms'] });
    expect(checkSpec('x.spec.ts', 잘못, lines)[0].what).toBe('platforms에 tablet가 있다. desktop·mobile·android·윈도우 값 다섯(windows · windows-ps5 · windows-ps4 · windows-switch · windows-xbox)만 된다');
  });

  it('K4 — 스키마 필드에 describe가 없으면 잡는다', () => {
    const 라벨없음 = spec({
      paramSchema: { type: 'object', properties: { todo: { type: 'string' } } },
    });
    const found = checkSpec('x.spec.ts', 라벨없음, lines);
    expect(found[0].rule).toBe('K4');
    expect(found[0].what).toContain('todo');
  });

  it('K4 — describe가 있으면 통과한다', () => {
    const 라벨있음 = spec({
      paramSchema: { type: 'object', properties: { todo: { type: 'string', description: '할 일' } } },
    });
    expect(checkSpec('x.spec.ts', 라벨있음, lines)).toEqual([]);
  });

  const 칸 = (name: string, extra: Record<string, unknown> = {}): CaseSpec['paramSchema'] => ({
    type: 'object',
    properties: { [name]: { type: 'string', description: '설명', ...extra } },
  });

  it('K9 — 비밀값 이름인데 꼬리표가 없으면 잡는다', () => {
    const found = checkSpec('x.spec.ts', spec({ paramSchema: 칸('password') }), lines);
    expect(found[0].rule).toBe('K9');
    expect(found[0].what).toContain('password');
  });

  it('K9 — 꼬리표가 붙어 있으면 통과한다', () => {
    const 꼬리표 = spec({ paramSchema: 칸('password', { secret: true }) });
    expect(checkSpec('x.spec.ts', 꼬리표, lines)).toEqual([]);
  });

  it('K9 — 이름 안에 들어 있기만 해도 잡고 대소문자를 가리지 않는다', () => {
    for (const name of ['userPassword', 'accessToken', 'apiKey', 'CREDENTIAL', 'pw', 'passwd', 'clientSecret']) {
      expect(checkSpec('x.spec.ts', spec({ paramSchema: 칸(name) }), lines)[0]?.rule).toBe('K9');
    }
  });

  it('K9 — 기대결과 칸은 보지 않는다. 비밀값은 입력에만 있다', () => {
    const 기대에만 = spec({ expectedSchema: 칸('token') });
    expect(checkSpec('x.spec.ts', 기대에만, lines).map((v) => v.rule)).not.toContain('K9');
  });

  it('K9 — 이름이 비슷하지 않은 칸은 지나친다', () => {
    expect(checkSpec('x.spec.ts', spec({ paramSchema: 칸('todo') }), lines)).toEqual([]);
  });

  it('K10 — 반드시 받아야 하는 칸이 있으면 잡는다', () => {
    const 필수 = spec({
      paramSchema: { ...칸('todo'), required: ['todo'] },
    });
    const found = checkSpec('x.spec.ts', 필수, lines);
    expect(found[0].rule).toBe('K10');
    expect(found[0].what).toContain('todo');
  });

  it('K10 — 기대결과 칸도 본다', () => {
    const 필수 = spec({
      expectedSchema: { ...칸('statusCode'), required: ['statusCode'] },
    });
    expect(checkSpec('x.spec.ts', 필수, lines)[0].rule).toBe('K10');
  });

  it('K10 — required가 비어 있으면 통과한다', () => {
    const 기본값 = spec({
      paramSchema: { ...칸('todo', { default: '첫 번째 할 일' }), required: [] },
    });
    expect(checkSpec('x.spec.ts', 기본값, lines)).toEqual([]);
  });

  it('K10 — 위반은 params가 적힌 줄을 가리킨다', () => {
    const 줄 = new Map<string, number>([...lines, ['params', 9]]);
    const 필수 = spec({ paramSchema: { ...칸('todo'), required: ['todo'] } });
    expect(checkSpec('x.spec.ts', 필수, 줄)[0].line).toBe(9);
  });

  it('K10 — held 케이스의 기본값 없는 칸은 위반이 아니다. 사람이 채울 자리다', () => {
    const 보류 = spec({ held: '판정 불가 — 한도가 없다', paramSchema: { ...칸('limit'), required: ['limit'] } });
    expect(checkSpec('x.spec.ts', 보류, lines)).toEqual([]);
  });

  it('K13 — --no-held 면 held 케이스가 위반이다', () => {
    const 보류 = spec({ held: '보류 — 확인 중' });
    const found = checkSpec('x.spec.ts', 보류, lines, { noHeld: true });
    expect(found.map((x) => x.rule)).toEqual(['K13']);
  });

  it('K13 — 남은 Fail 보류는 --no-held 여도 막지 않는다. 작성이 3차 뒤 넘긴 Fail 이라 반영하고 정식 실행이 건너뛴다 (2026-12-09 사용자 E2)', () => {
    for (const held of ['보류 — 남은 Fail(Error: 검증 실패: 금액)', '보류 — 3번 Fail(요소 없음)', '보류 — 최종 확인 2번째 Fail(앱이 꺼졌다)']) {
      expect(checkSpec('x.spec.ts', spec({ held }), lines, { noHeld: true })).toEqual([]);
      expect(남은Fail보류인가(held)).toBe(true);
    }
    expect(남은Fail보류인가('보류 — 남은 Fail 이 있어 확인 중')).toBe(false);
  });

  it('K13 — 전제 칸을 만들 수단이 없는 준비 불가 보류도 --no-held 여도 막지 않는다. 작성이 해결할 길이 없다 (2026-12-09 사용자)', () => {
    const held = '보류 — 준비 불가: 일반 회원이 잠긴 계정';
    expect(checkSpec('x.spec.ts', spec({ held }), lines, { noHeld: true })).toEqual([]);
    expect(남은Fail보류인가(held)).toBe(true);
    expect(남은Fail보류인가('보류 — 준비 불가한 데이터를 찾는 중')).toBe(false);
    // 종류를 붙인 형태도 같다 (작성-케이스 "★ 준비 경로 요청")
    expect(남은Fail보류인가('보류 — 준비 불가(앱에 없음): 일반 회원이 잠긴 계정 (해 본 것: a.json)')).toBe(true);
    expect(남은Fail보류인가('보류 — 준비 불가(환경 한계): 모바일 데이터가 끊긴 상태')).toBe(true);
    expect(남은Fail보류인가('보류 — 준비 불가(가이드에 없음): 서버 규칙')).toBe(false);
  });

  it('K13 — --no-held 여도 held 가 없으면 통과한다', () => {
    expect(checkSpec('x.spec.ts', spec(), lines, { noHeld: true })).toEqual([]);
  });
});

describe('checkRegistration', () => {
  // --list --reporter=json은 프로젝트 수만큼 spec을 중복해 내보낸다. 제목이 몇 가지인지로 봐야 한다 (LEARNINGS WS-C)
  const suite = (file: string, titles: string[]) => ({
    file,
    specs: titles.map((title) => ({ title, file })),
  });

  it('파일마다 테스트 1개면 위반이 없다', () => {
    const report = { suites: [suite('demo/A.spec.ts', ['화면이 열린다', '화면이 열린다'])] };
    expect(checkRegistration(report, ['demo/A.spec.ts'])).toEqual([]);
  });

  it('K8 — 등록되지 않은 파일을 잡는다', () => {
    const found = checkRegistration({ suites: [] }, ['demo/A.spec.ts']);
    expect(found[0].rule).toBe('K8');
    expect(found[0].file).toBe('demo/A.spec.ts');
  });

  it('K8 — 한 파일에 테스트가 둘이면 잡는다', () => {
    const report = { suites: [suite('demo/A.spec.ts', ['하나', '둘'])] };
    expect(checkRegistration(report, ['demo/A.spec.ts'])[0].what).toContain('2개');
  });

  it('K8 — describe로 감싼 테스트도 센다', () => {
    const report = {
      suites: [{ file: 'demo/A.spec.ts', specs: [], suites: [suite('demo/A.spec.ts', ['하나'])] }],
    };
    expect(checkRegistration(report, ['demo/A.spec.ts'])).toEqual([]);
  });

  it('K8 — 수집 단계의 에러를 그 줄에 붙여 알린다', () => {
    const report = {
      errors: [{ message: 'Cannot find module', location: { file: 'demo/A.spec.ts', line: 3 } }],
      suites: [],
    };
    const found = checkRegistration(report, []);
    expect(found[0]).toMatchObject({ rule: 'K8', file: 'demo/A.spec.ts', line: 3 });
  });
});

describe('formatViolation', () => {
  it('파일:줄 — 무엇이 — 왜 문제 한 줄로 적는다', () => {
    const line = formatViolation({
      file: 'demo/DEMO-001.spec.ts',
      line: 5,
      rule: 'K2',
      what: 'tcId가 demo-1이다',
      why: '검색·이력·문서 번호가 깨진다',
    });
    expect(line).toBe('demo/DEMO-001.spec.ts:5 — [K2] tcId가 demo-1이다 — 검색·이력·문서 번호가 깨진다');
  });
});
