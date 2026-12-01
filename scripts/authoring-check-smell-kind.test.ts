// 케이스 코드 냄새 검사(종류별 경고) — 웹 · 앱 · 게임 (도메인/작성 §3.6 「프로시저 짜기」)
import { describe, expect, it } from 'vitest';

import { 종류냄새 } from './authoring-check-smell-kind.js';

const 파일 = (경로: string, 글: string) => ({ 경로, 글 });

const 프로시저글 = (역할: string, 덧 = '') => `import { defineCase, defineProcedure, test } from '@platform/kit';
const 가 = defineCase({ tcId: 'X-FN-001', name: '가', platforms: ['desktop'], precondition: [], params: z.object({ 아이디: z.string().meta({ secret: true, account: '${역할}' }) }), expected: null });
export const procedure = defineProcedure({ procId: 'X-TP-00${역할.length}', name: '흐름', platforms: ['desktop'], precondition: [], cases: [가] });
${덧}
`;

describe('웹', () => {
  it('waitForTimeout · nth() · 순서 선택자 글자를 짚고, 글자 · 역할로 찾으면 안 짚는다', () => {
    const 글 = "await page.waitForTimeout(500);\nawait page.locator('li').nth(2).click();\nawait page.locator('li:nth-child(3)').click();\nawait page.getByRole('button', { name: '저장' }).click();\n";
    const r = 종류냄새('웹', [파일('tests/x/a.spec.ts', 글)], []);
    expect(r).toHaveLength(3);
    expect(r[0]).toMatch(/:1 waitForTimeout/);
    expect(r[1]).toMatch(/:2 nth\(\)/);
    expect(종류냄새('웹', [파일('tests/x/b.spec.ts', "await page.getByRole('button', { name: '저장' }).click();\n")], [])).toEqual([]);
  });

  it('같은 역할 계정을 프로시저 파일 둘이 쓰면 짚는다 — 파일 하나이거나 역할이 다르면 안 짚는다', () => {
    const 둘 = 종류냄새('웹', [파일('tests/x/X-TP-001.spec.ts', 프로시저글('관리자')), 파일('tests/x/X-TP-002.spec.ts', 프로시저글('관리자'))], []);
    expect(둘).toHaveLength(1);
    expect(둘[0]).toMatch(/역할 「관리자」 계정을 프로시저 2개가 같이 쓴다/);
    expect(종류냄새('웹', [파일('tests/x/X-TP-001.spec.ts', 프로시저글('관리자')), 파일('tests/x/X-TP-002.spec.ts', 프로시저글('운영자'))], [])).toEqual([]);
  });
});

describe('앱', () => {
  const 도우미 = (글: string) => 파일('tests/x/helpers/a.helper.ts', 글);

  it('기기 · 제조사 분기가 도우미 밖이면 짚고 도우미 안이면 안 짚는다', () => {
    const 글 = "if (제조사 === 'samsung') { await 누른다(); }\n";
    expect(종류냄새('앱', [파일('tests/x/X-FN-001.spec.ts', 글)], [])).toHaveLength(1);
    expect(종류냄새('앱', [도우미(글)], [])).toEqual([]);
  });

  it('프로시저에 앱 데이터 초기화가 없으면 짚고, 가져다 쓰는 도우미에 있으면 안 짚는다', () => {
    const 글 = 프로시저글('회원', "import { 시작 } from './helpers/start.helper.js';");
    expect(종류냄새('앱', [파일('tests/x/X-TP-001.spec.ts', 글)], [])[0]).toMatch(/앱 데이터 초기화\(kit "앱비우기"\)가 없다/);
    expect(종류냄새('앱', [파일('tests/x/X-TP-001.spec.ts', 글)], [파일('tests/x/helpers/start.helper.ts', "await driver.execute('mobile: clearApp', {});")])).toEqual([]);
  });

  it('kit 앱비우기 · 앱다시깔기로 시작 상태를 비운 프로시저는 안 짚는다', () => {
    for (const 부름 of ['await 앱비우기(driver);', 'await 앱다시깔기(driver);']) {
      const 글 = 프로시저글('회원', `import { 앱비우기, 앱다시깔기 } from '@platform/kit';\n${부름}`);
      expect(종류냄새('앱', [파일('tests/x/X-TP-001.spec.ts', 글)], [])).toEqual([]);
    }
    const 가져오기만 = 프로시저글('회원', "import { 앱비우기 } from '@platform/kit';");
    expect(종류냄새('앱', [파일('tests/x/X-TP-001.spec.ts', 가져오기만)], [])).toHaveLength(1);
  });

  it('화면 y 좌표 견주기와 좌표 누르기를 짚는다 — 요소로 누르면 안 짚는다', () => {
    const 글 = "const 위 = 목록.sort((a, b) => a.box.y - b.box.y);\nawait driver.touchAction({ x: 10, y: 20 });\nawait 판.tap(10, 20);\nawait 판.tap('저장');\n";
    expect(종류냄새('앱', [도우미(글)], []).map((l) => l.split(' ')[0])).toEqual(['tests/x/helpers/a.helper.ts:1', 'tests/x/helpers/a.helper.ts:2', 'tests/x/helpers/a.helper.ts:3']);
  });
});

describe('게임', () => {
  it('플레이 동작 함수를 케이스 파일에서 새로 만들면 짚고, 도우미에서 만들면 안 짚는다', () => {
    const 글 = 'async function 앞으로걷기() {}\nconst 줍기 = async () => {};\n';
    expect(종류냄새('게임', [파일('tests/x/X-FN-001.spec.ts', 글)], [])).toHaveLength(2);
    expect(종류냄새('게임', [파일('tests/x/helpers/move.helper.ts', 글)], [])).toEqual([]);
  });

  it('같은 이름 플레이 동작을 도우미 파일 둘이 따로 만들면 짚는다 · API 는 안 본다', () => {
    const r = 종류냄새('게임', [파일('tests/x/helpers/a.helper.ts', 'export async function 걷기() {}\n'), 파일('tests/x/helpers/b.helper.ts', 'export async function 걷기() {}\n')], []);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/플레이 동작 걷기 이 2개 파일에 따로 있다/);
    expect(종류냄새('API', [파일('tests/x/a.spec.ts', 'await page.waitForTimeout(1);')], [])).toEqual([]);
  });
});
