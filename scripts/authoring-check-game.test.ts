// 빠른 검사 게임 부분 — 지도 열쇠 읽기와 게임 케이스 형식 판정을 본다 (도메인/게임 §3.10 「작성 — 한 바퀴」 6)

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { 게임검사, 게임자료환경, 게임형식, 스모크틀림, 지도열쇠들 } from './authoring-check-game.js';

const 지도글 = [
  '# 게임 지도 — 요소 3개. 기대값의 근거가 아니다 — 근거는 표준 기획서 항목뿐이다',
  '',
  '## 게임 데이터 (DATA) — 1개',
  '- item:sword_long · 장검 · 기획서 {"공격력":14} · 근거 ASH-REQ-012 · 서버 값 대조 전 · 거친 케이스 없음',
  '## 상태 바뀜 (MOVE) — 1개',
  '- move:성향 선량→보라 · 선량에서 보라로 · 서버 값 대조 전 · 케이스 ASH-FN-003',
  '## 월드 (WORLD) — 1개',
  '- zone:Town · 마을 · 서버 값 대조 전 · 거친 케이스 없음',
].join('\n');

const 케이스 = (머리: string, 몸통 = '{ game, admin }', 안 = '') => `import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'ASH-FN-012',
  name: '강화하면 장검이 사라진다',
  ${머리}
  params: null,
  expected: null,
});

test(spec, async (${몸통}) => {
  ${안}
  await verify('장검이 가방에서 사라진다', await game.find('sword_long'), null);
});
`;

describe('지도열쇠들', () => {
  it('지도 글의 요소 줄 열쇠(빈칸이 든 것도)와 이번 요소 파일 열쇠를 합치고, 이번에 지우는 열쇠는 뺀다', () => {
    const r = 지도열쇠들(지도글, JSON.stringify({ elements: [{ kind: 'WORLD', key: 'zone:Dungeon', name: '던전' }], remove: ['zone:Town'] }));
    expect([...r.열쇠].sort()).toEqual(['item:sword_long', 'move:성향 선량→보라', 'zone:Dungeon']);
    expect(r.이유).toBeUndefined();
  });

  it('지도 글 머리 · 묶음 제목은 열쇠가 아니다 · 둘 다 없으면 빈 지도', () => {
    expect(지도열쇠들(null, null).열쇠.size).toBe(0);
    expect([...지도열쇠들(지도글, null).열쇠]).not.toContain('#');
  });

  it('기획서에서 온 다섯 종류뿐이다 — 배운 줄과 배운 것만 있는 줄은 케이스가 다룰 열쇠가 아니다', () => {
    const 글 = '## 월드 (WORLD) — 3개\n- zone:Cave · 동굴 · 배움 {"text":"근거 R-1 · 기획서 x"}\n- zone:Hill · 언덕 · 근거 R-1 · 배움 {"text":"높다"}\n- zone:Town · 마을 · 거친 케이스 없음\n\n## 규칙 (RULE) — 1개\n- rule:심기 · 심기 · 배움 {"text":"고기 5"}\n';
    const r = 지도열쇠들(글, JSON.stringify({ elements: [{ kind: 'ASK', key: 'ask:웨이브', name: '웨이브' }, { kind: 'DATA', key: 'item:고기', name: '고기' }] }));
    expect([...r.열쇠].sort()).toEqual(['item:고기', 'zone:Hill', 'zone:Town']);
  });

  it('요소 파일이 JSON 이 아니면 지난 지도만 쓰고 이유를 남긴다', () => {
    const r = 지도열쇠들(지도글, '{');
    expect(r.열쇠.size).toBe(3);
    expect(r.이유).toMatch(/JSON/);
  });
});

describe('게임형식 — 게임 작성', () => {
  const 지도 = new Set(['item:sword_long', 'zone:Town']);
  const 본다 = (글: string, 경로 = 'tests/ash/ASH-FN-012.spec.ts') => 게임형식([{ 경로, 글 }], 지도);

  it('지도에 있는 요소 · android · 게임 몸통이면 통과', () => {
    expect(본다(케이스("platforms: ['android'],\n  elements: ['item:sword_long', 'zone:Town'],"))).toEqual([]);
  });

  it('빈 열쇠 · 겹친 열쇠는 kit 처럼 버리고 본다', () => {
    expect(본다(케이스("platforms: ['android'],\n  elements: ['zone:Town', '', 'zone:Town'],"))).toEqual([]);
  });

  it('elements 칸이 없어도 통과한다 — 닿는 요소가 없는 케이스', () => {
    expect(본다(케이스("platforms: ['android'],"))).toEqual([]);
  });

  it('지도에 없는 요소를 짚는다', () => {
    expect(본다(케이스("platforms: ['android'],\n  elements: ['item:sword_long', 'item:지어낸칼'],"))).toEqual([
      'tests/ash/ASH-FN-012.spec.ts — 요소 item:지어낸칼 가 게임 지도에 없다. game-elements.json 에 먼저 적거나 game-map.txt 의 열쇠를 쓴다',
    ]);
  });

  it('elements 가 변수 · 축약이면 글자 배열로 적으라고 한다', () => {
    expect(본다(케이스("platforms: ['android'],\n  elements: 요소들,"))[0]).toMatch(/글자 배열 리터럴/);
    expect(본다(케이스("platforms: ['android'],\n  elements,"))[0]).toMatch(/글자 배열 리터럴/);
  });

  it('android 가 아니거나 몸통이 page 를 꺼내면 짚는다', () => {
    expect(본다(케이스("platforms: ['desktop'],"))).toEqual(['tests/ash/ASH-FN-012.spec.ts — 게임 케이스의 platforms 는 [\'android\'] 하나다']);
    expect(본다(케이스("platforms: ['android'],", '{ page, game }'))).toEqual(['tests/ash/ASH-FN-012.spec.ts — 게임 케이스 몸통에는 page 가 없다. game · admin · driver 를 쓴다']);
  });

  it('Appium driver 사슬에 넘긴 { x, y } 좌표를 케이스 · 화면 객체 어디서든 짚는다', () => {
    expect(본다(케이스("platforms: ['android'],", '{ game, driver }', "await driver.action('pointer').move({ x: 120, y: 640 }).down().up().perform();"))).toEqual([
      'tests/ash/ASH-FN-012.spec.ts:12 — 좌표({ x, y })를 쓴다. 오브젝트 이름이나 / 경로로 찾는다',
    ]);
    expect(본다("export class 강화창 {\n  누르기(driver: Browser) {\n    return driver.execute('mobile: clickGesture', { 'x': 1, 'y': 2 });\n  }\n}\n", 'tests/ash/pages/enhance.page.ts')).toEqual([
      'tests/ash/pages/enhance.page.ts:3 — 좌표({ x, y })를 쓴다. 오브젝트 이름이나 / 경로로 찾는다',
    ]);
  });

  it('driver 밖의 { x, y } — 어드민 순간이동 본문 · 위치 기대값 · 한쪽만 든 객체 — 는 좌표가 아니다', () => {
    const 안 = "await admin.post('/admin/teleport', { data: { x: 10, y: 5 } });\n  await verify('마을 광장에 있다', await game.get('/Player', 'position'), { x: 10, y: 5 });\n  await driver.back({ x: 3 });";
    expect(본다(케이스("platforms: ['android'],", '{ game, admin, driver }', 안))).toEqual([]);
  });

  it('작성 때 남긴 값 파일 · 지도 · 빌드 데이터를 읽는 케이스 · 도우미를 짚는다 — 판정 값은 실행 때 게임에서 읽는다', () => {
    const 도우미 = "import { readFile } from 'node:fs';\n\nexport const 표 = async () => JSON.parse(String(await readFile('assets/game-props/Walker.json')));\n";
    expect(본다(도우미, 'tests/ash/helpers/walker.helper.ts')).toEqual([
      'tests/ash/helpers/walker.helper.ts:1 — 파일을 읽는다(node:fs). 판정 값은 실행 때 game.findAll → game.members → game.get 으로 게임에서 읽고 기대 결과는 요구사항 항목 값만 쓴다',
      'tests/ash/helpers/walker.helper.ts:3 — 작성 자료(assets/game-props/Walker.json)를 가리킨다. 판정 값은 실행 때 game.findAll → game.members → game.get 으로 게임에서 읽고 기대 결과는 요구사항 항목 값만 쓴다',
    ]);
    expect(본다(케이스("platforms: ['android'],", '{ game }', "const 지도 = `${process.env.DIR}/game-map.txt`;"))).toEqual([
      'tests/ash/ASH-FN-012.spec.ts:12 — 작성 자료(${process.env.DIR}/game-map.txt)를 가리킨다. 판정 값은 실행 때 game.findAll → game.members → game.get 으로 게임에서 읽고 기대 결과는 요구사항 항목 값만 쓴다',
    ]);
    expect(본다(케이스("platforms: ['android'],", '{ game }', "await verify.element('이동 속도', 'data:Walker', String(await game.get('/Pool/Walker', 'Stats.Speed')), '30');"))).toEqual([]);
  });

  it('require · import() 로 가져온 파일 모듈과 게임자리의 다른 파일도 짚는다 — 이름에 그 글자가 든 오브젝트 경로는 안 짚는다', () => {
    const 도우미 = "const fs = require('fs');\nexport const 읽기 = async () => (await import('node:fs/promises')).readFile(`${process.env.D}/game-wins.json`, 'utf8');\n";
    expect(본다(도우미, 'tests/ash/helpers/hero.helper.ts').map((x) => x.split('. 판정')[0])).toEqual([
      'tests/ash/helpers/hero.helper.ts:1 — 파일을 읽는다(fs)',
      'tests/ash/helpers/hero.helper.ts:2 — 파일을 읽는다(node:fs/promises)',
      'tests/ash/helpers/hero.helper.ts:2 — 작성 자료(${process.env.D}/game-wins.json)를 가리킨다',
    ]);
    expect(본다(케이스("platforms: ['android'],", '{ game }', "await game.tap('/UI/endgame-map'); await game.tap('/UI/game-over/Button');"))).toEqual([]);
  });

  describe('좌표로 곧게 걷는 함수', () => {
    const 머리 = "import type { GameDriver } from '@platform/kit';\n";
    const 곧게 = (앞 = 'export ') =>
      [
        `${앞}async function 가기(game: GameDriver, x: number, z: number): Promise<boolean> {`,
        '  const 끝 = Date.now() + 8000;',
        '  const 누르기 = async (키: string) => game.keyDown(키);',
        '  try {',
        '    while (Date.now() < 끝) {',
        "      const [px, pz] = (await game.get('/Hero', 'transform.position')) as [number, number];",
        '      if (Math.hypot(x - px, z - pz) < 0.5) return true;',
        "      await 누르기(x > px ? 'RightArrow' : 'LeftArrow');",
        '    }',
        '    return false;',
        '  } finally {',
        "    await game.keyUp('RightArrow');",
        '  }',
        '}',
        '',
      ].join('\n');
    const 안내 = '물 · 벽 앞에서 막힌다. 이 함수는 export 하지 않고 같은 파일에서 kit `@platform/kit/parts` 의 길따라걷기에 넘겨(길은 격자길) 걷는다';
    const 길로 = (앞: string, 가져오기 = "import { 길따라걷기 } from '@platform/kit/parts';", 부름 = '길따라걷기') =>
      `${머리}${가져오기}\n${곧게(앞)}export const 걸어가기 = (game: GameDriver, 길: Parameters<typeof 길따라걷기>[1], 지금: [number, number], 목표: [number, number]) => ${부름}((p) => 가기(game, p[0], p[1]), 길, 지금, 목표, () => undefined);\n`;

    it('길따라걷기에 안 넘기면 짚고, 넘겨도 export 하면 짚는다(다른 파일이 곧게 걷기를 바로 부른다) · 넘기고 안 내보내면 지난다 · import 별칭도 본다', () => {
      expect(본다(머리 + 곧게(), 'tests/ash/helpers/walk.helper.ts')).toEqual([`tests/ash/helpers/walk.helper.ts:2 — 좌표로 곧게 걷는 함수 가기 를 직접 만들었다. ${안내}`]);
      expect(본다(길로('export '), 'tests/ash/helpers/walk.helper.ts')).toEqual([`tests/ash/helpers/walk.helper.ts:3 — 좌표로 곧게 걷는 함수 가기 를 내보냈다. 다른 파일이 바로 부르면 ${안내}`]);
      expect(본다(길로(''), 'tests/ash/helpers/walk.helper.ts')).toEqual([]);
      expect(본다(길로('', "import { 길따라걷기 as 따라 } from '@platform/kit/parts';", '따라').replace('typeof 길따라걷기', 'typeof 따라'), 'tests/ash/helpers/walk.helper.ts')).toEqual([]);
    });

    it('길을 변수 · 형 변환 · 조건식 · 선택 인자로 한 번 옮겨도 빈 길이면 짚고, 안쪽 return 으로 길을 돌려주면 지난다. kit 에서 안 가져온 같은 이름은 안 본다', () => {
      const 길없이 = (길: string, 앞 = '') => 본다(`${앞}${길로('').replace('(p) => 가기(game, p[0], p[1]), 길, 지금', `(p) => 가기(game, p[0], p[1]), ${길}, 지금`)}`, 'tests/ash/helpers/walk.helper.ts');
      expect(길없이('빈', 'const 빈 = undefined;\n')[0]).toContain('길따라걷기에 길을 안 넘겼다');
      expect(길없이('undefined as never')[0]).toContain('길따라걷기에 길을 안 넘겼다');
      expect(길없이('격자 ? 격자길(격자) : undefined', 'const 격자 = 1;\n')[0]).toContain('길따라걷기에 길을 안 넘겼다');
      expect(길없이('(a, b) => { try { return 격자길(격자자료)(a, b); } catch { return null; } }')).toEqual([]);
      expect(길없이('(a, b) => { const p = 격자길(격자자료)(a, b); if (p) return p; }')).toEqual([]);
      const 선택 = 본다(길로('').replace('길: Parameters<typeof 길따라걷기>[1]', '길?: Parameters<typeof 길따라걷기>[1]'), 'tests/ash/helpers/walk.helper.ts');
      expect(선택[0]).toContain('길따라걷기에 길을 안 넘겼다');
      const 순서 = (앞: string, 자료: string) => 본다(`${머리}import { 순서대로 } from '@platform/kit/parts';\n${앞}export const 판 = (손: Parameters<typeof 순서대로>[0], 입력: unknown) => 순서대로(손, ${자료});\n`, 'tests/ash/helpers/plan.helper.ts');
      expect(순서('const 자료 = { 입력: 1 };\n', '자료')[0]).toContain('순서대로에 길을 안 넘겼다');
      expect(순서('const 자료 = { 입력: 1 };\n', '자료')[0]).toContain('격자 칸에 격자자료를 그대로 넣는다');
      expect(순서('const 격자 = undefined;\n', '{ 입력, 격자 }')[0]).toContain('순서대로에 길을 안 넘겼다');
      expect(순서('', "{ 입력, '격자': 입력 }")).toEqual([]);
      expect(본다(`${머리}const 순서대로 = (a: unknown, b: unknown) => [a, b];\nexport const 판 = () => 순서대로(1, { 입력: 2 });\n`, 'tests/ash/helpers/plan.helper.ts')).toEqual([]);
    });

    it('길따라걷기에 길(격자길)을 안 넘기면 짚는다. undefined · null · 빈 함수 · 누락이 그렇다. 순서대로는 자료 객체에 격자가 없으면 짚는다', () => {
      const 길없이 = (길: string) => 본다(길로('').replace('(p) => 가기(game, p[0], p[1]), 길, 지금', `(p) => 가기(game, p[0], p[1]), ${길}, 지금`), 'tests/ash/helpers/walk.helper.ts');
      for (const 빈길 of ['undefined', 'null', '() => null', '() => undefined', 'void 0']) expect(길없이(빈길)[0]).toMatch(/:17 — 길따라걷기에 길을 안 넘겼다/);
      expect(길없이('격자길(격자자료)')).toEqual([]);
      const 순서 = (자료: string) => 본다(`${머리}import { 순서대로 } from '@platform/kit/parts';\nexport const 판 = (손: Parameters<typeof 순서대로>[0], 입력: unknown, 격자: unknown) => 순서대로(손, ${자료});\n`, 'tests/ash/helpers/plan.helper.ts');
      expect(순서('{ 입력 }')[0]).toMatch(/:3 — 순서대로에 길을 안 넘겼다/);
      expect(순서('{ 입력, 격자: undefined }')[0]).toMatch(/순서대로에 길을 안 넘겼다/);
      expect(순서('{ 입력, 격자 }')).toEqual([]);
      expect(순서('자료')).toEqual([]);
    });

    it('손동작 객체의 걷기와 그 안에서 부르는 함수는 조작 도우미 · kit 순서대로가 격자길로 부르니 안 짚는다', () => {
      const 손 = `${머리}${곧게('')}export async function 판(game: GameDriver) {\n  return { 걷기: (p: [number, number]) => 가기(game, p[0], p[1]), 상태: async () => ({}) };\n}\n`;
      expect(본다(손, 'tests/ash/helpers/hand.helper.ts')).toEqual([]);
      const 메서드 = `${머리}export const 손 = (game: GameDriver) => ({\n  async 걷기([x, z]: [number, number]) {\n    while (true) {\n      const [px, pz] = (await game.get('/Hero', 'p')) as [number, number];\n      if (Math.hypot(x - px, z - pz) < 0.5) return true;\n      await game.keyDown(x > px ? 'D' : 'A');\n    }\n  },\n});\n`;
      expect(본다(메서드, 'tests/ash/helpers/hand.helper.ts')).toEqual([]);
    });

    it('key 걸음 · for…of · 거리 함수 · 클래스 속성 화살표도 본다', () => {
      const 걸음 = `${머리}export class 조작 {\n  constructor(private game: GameDriver) {}\n  가기 = async (x: number, z: number) => {\n    for (const _ of Array(40)) {\n      const 나 = (await this.game.get('/Hero', 'p')) as [number, number];\n      if (거리(나, [x, z]) < 0.5) return;\n      await this.game.key(x > 나[0] ? 'RightArrow' : 'LeftArrow', { duration: 0.06 });\n    }\n  };\n}\n`;
      expect(본다(걸음, 'tests/ash/helpers/walk.helper.ts')[0]).toContain('좌표로 곧게 걷는 함수 가기 를 직접 만들었다');
    });

    it('거리 계산 없는 누르기 · 막힐 때까지 한 방향 걷기 · 반복 밖에서만 잰 거리는 안 짚는다', () => {
      const 누른채로 = "export async function 누른채로(game: GameDriver, 키: string, 됐나: () => Promise<boolean>) {\n  await game.keyDown(키);\n  try {\n    for (;;) if (await 됐나()) return;\n  } finally {\n    await game.keyUp(키);\n  }\n}\n";
      expect(본다(누른채로, 'tests/ash/helpers/press.helper.ts')).toEqual([]);
      const 막힐때까지 = "export async function 끝까지(game: GameDriver, 누구: string, 키: string) {\n  let 앞 = await 자리(game, 누구);\n  await game.keyDown(키);\n  while (true) {\n    const 지금 = await 자리(game, 누구);\n    if (Math.hypot(지금[0] - 앞[0], 지금[1] - 앞[1]) < 0.05) break;\n    앞 = 지금;\n  }\n  await game.keyUp(키);\n}\n";
      expect(본다(막힐때까지, 'tests/ash/helpers/edge.helper.ts')).toEqual([]);
      const 공격 = "export async function 공격(game: GameDriver, 적x: number, 적z: number) {\n  for (let i = 0; i < 5; i++) await game.key('Z');\n  const 나 = (await game.get('/Hero', 'p')) as [number, number];\n  return Math.hypot(적x - 나[0], 적z - 나[1]) < 2;\n}\n";
      expect(본다(공격, 'tests/ash/helpers/fight.helper.ts')).toEqual([]);
      const 던지기 = "export async function 던지기(game: GameDriver, 적x: number, 적z: number) {\n  while (true) {\n    const 나 = (await game.get('/Hero', 'p')) as [number, number];\n    if (Math.hypot(적x - 나[0], 적z - 나[1]) < 2) return;\n    await game.key('Q');\n  }\n}\n";
      expect(본다(던지기, 'tests/ash/helpers/fight.helper.ts')).toEqual([]);
    });
  });

  it('platforms 는 따옴표 형태와 상관없이 android 하나만 받는다', () => {
    expect(본다(케이스('platforms: ["android"],'))).toEqual([]);
    expect(본다(케이스("platforms: ['android',] as const,"))).toEqual([]);
    expect(본다(케이스("platforms: ['android', 'desktop'],"))[0]).toMatch(/platforms/);
  });

  it('PC 게임은 platforms 에 윈도우 값만 받는다 — android 하나 · 다른 기기 · 빈 배열은 짚고, 모바일 게임은 윈도우 값을 짚는다', () => {
    const PC = (글: string) => 게임형식([{ 경로: 'tests/ash/ASH-FN-012.spec.ts', 글 }], 지도, 'windows');
    expect(PC(케이스("platforms: ['windows'],"))).toEqual([]);
    expect(PC(케이스("platforms: ['windows-ps5', 'windows-xbox'],"))).toEqual([]);
    for (const 틀린 of ["platforms: ['android'],", "platforms: ['windows', 'desktop'],", 'platforms: [],', "platforms: ['windows-ps3'],"]) {
      expect(PC(케이스(틀린))).toEqual(["tests/ash/ASH-FN-012.spec.ts — PC 게임 케이스의 platforms 는 윈도우 값(windows · windows-ps5 · windows-ps4 · windows-switch · windows-xbox)만이다"]);
    }
    expect(본다(케이스("platforms: ['windows'],"))[0]).toMatch(/\['android'\] 하나다/);
  });
});

describe('게임형식 — 게임 아닌 작성', () => {
  it('케이스가 elements 를 적었을 때만 짚는다', () => {
    expect(게임형식([{ 경로: 'tests/mku/MKU-FN-001.spec.ts', 글: 케이스("platforms: ['desktop'],\n  elements: ['item:sword_long'],", '{ page }') }], null)).toEqual([
      'tests/mku/MKU-FN-001.spec.ts — 게임 애플리케이션 작성이 아닌데 elements 를 적었다. 칸을 뺀다',
    ]);
  });

  it('웹 케이스의 page 몸통 · { x, y }(상자 좌표 비교) · 화면 파일은 짚지 않는다', () => {
    const 웹 = 케이스("platforms: ['desktop', 'mobile'],", '{ page }', 'const 상자 = { x: 0, y: 0, width: 10 };');
    expect(게임형식([{ 경로: 'tests/mku/MKU-FN-001.spec.ts', 글: 웹 }, { 경로: 'tests/mku/pages/cart.page.ts', 글: 'export const 주소 = { x: 1, y: 2 };' }], null)).toEqual([]);
  });
});

describe('스모크틀림 — 게임 작성의 폴더 전체', () => {
  it('폴더에 smoke: true 케이스가 하나도 없으면 짚는다', () => {
    const 글들 = [케이스("platforms: ['android'],"), 케이스("platforms: ['android'],\n  smoke: false,")];
    expect(스모크틀림('ash', 글들)).toEqual({
      수: 0,
      틀림: ['tests/ash — 스모크 케이스(smoke: true)가 0건이다. 다 합친 뒤 핵심 경로(로그인 → 캐릭터 → 월드 입장 → 사냥 → 상점)를 게임 화면으로 지나는 정상 기능 케이스 5~10건에 단다(tpx-cases game.md §5)'],
    });
  });

  it('한 건이라도 있으면 통과하고 수를 센다 — 글자 true 만 센다(as const · 괄호는 벗긴다)', () => {
    const 글들 = [케이스("platforms: ['android'],\n  smoke: true,"), 케이스("platforms: ['android'],\n  smoke: true as const,"), 케이스("platforms: ['android'],\n  smoke: 켬,"), 'export const 스모크 = { smoke: true };'];
    expect(스모크틀림('ash', 글들)).toEqual({ 수: 2, 틀림: [] });
  });
});

describe('게임검사 — 스모크는 폴더를 줄 때만 센다', () => {
  const 트리 = mkdtempSync(join(tmpdir(), 'check-game-'));
  const 자료 = join(트리, 'data');
  mkdirSync(join(트리, 'tests', 'ash'), { recursive: true });
  mkdirSync(자료);
  writeFileSync(join(자료, 'game-map.txt'), 지도글);
  writeFileSync(join(트리, 'tests', 'ash', 'ASH-FN-012.spec.ts'), 케이스("platforms: ['android'],"));
  const env = { [게임자료환경]: 자료 };
  afterAll(() => rmSync(트리, { recursive: true, force: true }));

  it('폴더를 주면 0건을 짚고 머리에 수를 찍는다', () => {
    const r = 게임검사(트리, ['tests/ash/ASH-FN-012.spec.ts'], env, 'ash');
    expect(r?.ok).toBe(false);
    expect(r?.줄들[0]).toMatch(/^tests\/ash — 스모크 케이스/);
    expect(r?.머리).toMatch(/스모크 0건/);
  });

  it('폴더를 안 주면(보조 · 고친 요구만 다시 쓰는 작성) 세지 않는다', () => {
    const r = 게임검사(트리, ['tests/ash/ASH-FN-012.spec.ts'], env);
    expect(r?.ok).toBe(true);
    expect(r?.머리).not.toMatch(/스모크/);
  });
});
