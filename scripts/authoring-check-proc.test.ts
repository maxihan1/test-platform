// 케이스 파일 구조 검사 — 시작 상태 확인 · 정리 구간 · 케이스 사이 변수 · 양쪽 다 읽은 verify (도메인/작성 §3.6 「프로시저 짜기」 11)
import { describe, expect, it } from 'vitest';

import { 구조검사 } from './authoring-check-proc.js';

const 선언 = (이름: string, tcId: string) => `const ${이름} = defineCase({ tcId: '${tcId}', name: '${이름}', platforms: ['android'], precondition: [], params: null, expected: null });`;

const 정리 = "await test.cleanup('치운다', async () => undefined);\n  ";

const 프로시저 = (구간들: string, 머리 = 정리) => `import { defineCase, defineProcedure, test, verify } from '@platform/kit';
${선언('가', 'X-FN-001')}
${선언('나', 'X-FN-002')}
export const procedure = defineProcedure({ procId: 'X-TP-001', name: '흐름', platforms: ['android'], precondition: [], cases: [가, 나] });
test(procedure, async ({ game }) => {
  ${머리}${구간들}
});
`;

const 좋은구간 = (이름: string, 몸 = '') => `await test.case(${이름}, async () => {
    await test.step('연다', async () => {
      ${몸}
      await verify('열려 있다', await game.열렸나(), true, { blocker: true });
      await verify('값이 맞다', await game.값(), 3);
    });
  });
`;

const 검사 = (글: string, 경로 = 'tests/x/X-TP-001.spec.ts') => 구조검사([{ 경로, 글 }]);

describe('시작 상태 확인', () => {
  it('첫 판정 앞에 blocker 확인이 없는 케이스 구간을 tcId 로 짚는다', () => {
    const 글 = 프로시저(`${좋은구간('가')}
  await test.case(나, async () => {
    await test.step('연다', async () => {
      await verify('값이 맞다', await game.값(), 3);
    });
  });`);
    const r = 검사(글).시작상태;
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/^tests\/x\/X-TP-001\.spec\.ts:\d+ X-FN-002 케이스 구간에 시작 상태 blocker 확인이 없다/);
  });

  it('blocker 가 판정보다 뒤에 있어도 짚고, 앞에 있으면 안 짚는다 · 옛 단일 케이스 파일은 안 본다', () => {
    const 뒤 = 프로시저(`${좋은구간('가')}
  await test.case(나, async () => {
    await test.step('연다', async () => {
      await verify('값이 맞다', await game.값(), 3);
      await verify('열려 있다', await game.열렸나(), true, { blocker: true });
    });
  });`);
    expect(검사(뒤).시작상태).toHaveLength(1);
    expect(검사(프로시저(`${좋은구간('가')}${좋은구간('나')}`)).시작상태).toEqual([]);
    const 옛 = `import { defineCase, test, verify } from '@platform/kit';\n${선언('가', 'X-FN-001')}\ntest(가, async ({ game }) => {\n  await test.step('본다', async () => { await verify('값', await game.값(), 3); });\n});\n`;
    expect(검사(옛).시작상태).toEqual([]);
  });
});

describe('정리 없는 프로시저', () => {
  it('케이스 구간이 있는데 test.cleanup 이 없으면 짚고, 있으면 안 짚는다', () => {
    expect(검사(프로시저(`${좋은구간('가')}${좋은구간('나')}`, '')).정리없음).toHaveLength(1);
    expect(검사(프로시저(`${좋은구간('가')}${좋은구간('나')}`)).정리없음).toEqual([]);
  });
});

describe('케이스 사이 변수', () => {
  it('다른 케이스 구간이 값을 넣은 변수를 읽으면 짚는다', () => {
    const 글 = 프로시저(`${좋은구간('가', '앞수 = await game.수();')}${좋은구간('나', 'game.보낸다(앞수);')}`, `let 앞수 = 0;\n  ${정리}`);
    const r = 검사(글).케이스사이;
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/X-FN-002 케이스가 X-FN-001 케이스 구간에서 채운 변수 「앞수」 를 읽는다/);
  });

  it('공통 준비 구간이 채운 변수 · 읽는 케이스가 먼저 자기가 다시 채운 변수 · 구간 안에서 선언한 변수는 안 짚는다', () => {
    const 공통 = 프로시저(`${좋은구간('가', 'game.보낸다(방);')}${좋은구간('나', 'game.보낸다(방);')}`, `let 방 = '';\n  방 = await game.방();\n  ${정리}`);
    expect(검사(공통).케이스사이).toEqual([]);
    const 다시 = 프로시저(`${좋은구간('가', '앞수 = await game.수();')}${좋은구간('나', '앞수 = 1; game.보낸다(앞수);')}`, `let 앞수 = 0;\n  ${정리}`);
    expect(검사(다시).케이스사이).toEqual([]);
    const 지역 = 프로시저(`${좋은구간('가', 'let 앞수 = 1; 앞수 = 2;')}${좋은구간('나', 'const 앞수 = 3; game.보낸다(앞수);')}`, `let 앞수 = 0;\n  ${정리}`);
    expect(검사(지역).케이스사이).toEqual([]);
  });
});

describe('양쪽 다 읽은 값', () => {
  const 케이스글 = (몸: string) => `import { defineCase, test, verify } from '@platform/kit';
${선언('가', 'X-FN-001')}
test(가, async ({ game, params }) => {
  await test.step('센다', async () => {
    ${몸}
  });
});
`;

  it('기대값 자리가 실행 중 읽은 변수이고 실제값도 읽은 값이면 짚는다', () => {
    const 글 = 케이스글("const 늘어난수 = await game.늘었나();\n    const 사라진수 = await game.사라졌나();\n    await verify('늘어난 수와 사라진 수가 같다', 늘어난수, 사라진수);");
    const r = 검사(글, 'tests/x/X-FN-001.spec.ts').양쪽읽음;
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/「늘어난 수와 사라진 수가 같다」 확인의 기대값이 실행 중 읽은 변수다/);
  });

  it('기대값이 리터럴 · params · null · 계산식이면 안 짚는다', () => {
    const 글 = 케이스글(
      [
        'const 앞 = await game.수();',
        'const 뒤 = await game.수();',
        "await verify('리터럴', 뒤, 3);",
        "await verify('params', 뒤, params.수);",
        "await verify('없다', 뒤, null);",
        "await verify('늘었다', 뒤, 앞 + 1);",
      ].join('\n    '),
    );
    expect(검사(글, 'tests/x/X-FN-001.spec.ts').양쪽읽음).toEqual([]);
  });
});
