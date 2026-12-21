// 빠른 검사 앱 부분 — 오류로 막는 코드 형태 · 작성 자료 읽기 · 화면 객체 주소 대조 · 스모크 0건을 본다 (공통/2-명세선언 "Android 앱 케이스")

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import { 앱검사, 앱코드오류, 화면주소틀림 } from './authoring-check-app.js';
import { 앱자료환경 } from './authoring-check-app-held.js';

const 파일 = (글: string, 경로 = 'tests/x/pages/home.page.ts') => ({ 경로, 글 });

describe('앱코드오류', () => {
  it('XPath 는 막고 시스템 토스트 XPath 는 허용한다', () => {
    expect(앱코드오류([파일("const a = driver.$('//android.widget.TextView[@text=\"저장\"]');\nconst b = driver.$('xpath=//*[@id=1]');")])).toHaveLength(2);
    expect(앱코드오류([파일("const t = driver.$('//android.widget.Toast');\nconst u = driver.$(`//android.widget.Toast[@text=\"${글}\"]`);\nconst v = driver.$('xpath=//android.widget.Toast');")])).toEqual([]);
  });

  it('모든창에서 구간 안의 XPath 는 허용하고 구간 밖 XPath 와 구간 안 좌표는 막는다 — 다른 창은 XPath 로만 찾는다', () => {
    expect(앱코드오류([파일("await 모든창에서(driver, () => 글자들(driver, `//android.widget.TextView[contains(@text, ${글})]`));")])).toEqual([]);
    expect(앱코드오류([파일("const 주소 = '//android.widget.TextView';\nawait 모든창에서(driver, () => 글자들(driver, 주소));")])).toHaveLength(1);
    expect(앱코드오류([파일("await 모든창에서(driver, () => driver.tap(10, 20));")])).toHaveLength(1);
  });

  it('웹뷰 구간 안의 XPath 는 웹 순서를 따르므로 안 막는다', () => {
    expect(앱코드오류([파일("await 웹뷰에서(driver, async () => { await driver.$('//div[@id=a]').click(); });")])).toEqual([]);
  });

  it('부모 없는 text= 와 부모 없는 UiSelector 글자는 막고, 부모 id · 클래스가 있는 형태는 허용한다', () => {
    const 막음 = 앱코드오류([파일("driver.$('text=로그인');\ndriver.$('android=new UiSelector().text(\"로그인\")');")]);
    expect(막음).toHaveLength(2);
    expect(막음[0]).toMatch(/:1 — 부모 없는 글자 주소/);
    expect(앱코드오류([파일("driver.$('android=new UiSelector().resourceId(\"a:id/list\").childSelector(new UiSelector().text(\"로그인\"))');\ndriver.$('android=new UiSelector().className(\"android.widget.CheckedTextView\").text(\"한국어\")');\ndriver.$('~로그인');")])).toEqual([]);
  });

  it('driver.execute("mobile: …") 와 updateSettings 직접 호출을 막는다', () => {
    const r = 앱코드오류([파일("await driver.execute('mobile: clearApp', { appId: 'a' });\nawait driver.updateSettings({ waitForIdleTimeout: 0 });\nawait driver.execute('return 1');")]);
    expect(r).toHaveLength(2);
    expect(r[0]).toMatch(/:1 — execute\('mobile: clearApp'\)/);
    expect(r[1]).toMatch(/:2 — updateSettings/);
  });

  it('좌표 누르기를 막고 요소로 누르면 안 막는다', () => {
    expect(앱코드오류([파일("await driver.touchAction({ x: 10, y: 20 });\nawait 판.tap(10, 20);\nawait 판.tap('저장');")]).map((l) => l.split(' ')[0])).toEqual(['tests/x/pages/home.page.ts:1', 'tests/x/pages/home.page.ts:2']);
  });
});

describe('화면주소틀림', () => {
  const 키들 = new Set(['app:.MainActivity/홈']);
  it('화면 키에 없는 화면 객체 주소를 짚고, 있는 주소 · 화면 객체가 아닌 파일은 안 본다', () => {
    const 글 = (주소: string) => `export class 홈 { static readonly 주소 = '${주소}'; }`;
    const r = 화면주소틀림([파일(글('app:.MainActivity/지어낸화면'))], 키들);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/:1 — 화면 객체 주소 "app:\.MainActivity\/지어낸화면"/);
    expect(화면주소틀림([파일(글('app:.MainActivity/홈'))], 키들)).toEqual([]);
    expect(화면주소틀림([파일(글('app:없는'), 'tests/x/helpers/a.helper.ts')], 키들)).toEqual([]);
  });
});

describe('앱검사', () => {
  const 쓸것: string[] = [];
  afterAll(() => 쓸것.forEach((p) => rmSync(p, { recursive: true, force: true })));

  /** 트리(tests/x)와 자료 폴더를 만든다 */
  function 만들기(파일들: Record<string, string>, 자료파일들: Record<string, string> = {}) {
    const 트리 = mkdtempSync(join(tmpdir(), 'app-check-tree-'));
    const 자료 = mkdtempSync(join(tmpdir(), 'app-check-data-'));
    쓸것.push(트리, 자료);
    for (const [경로, 글] of Object.entries(파일들)) {
      mkdirSync(join(트리, 경로, '..'), { recursive: true });
      writeFileSync(join(트리, 경로), 글);
    }
    for (const [이름, 글] of Object.entries(자료파일들)) {
      mkdirSync(join(자료, 이름, '..'), { recursive: true });
      writeFileSync(join(자료, 이름), 글);
    }
    return { 트리, env: { [앱자료환경]: 자료 } };
  }
  const 케이스 = (smoke: boolean, 안 = '') => `import { defineCase, test, verify } from '@platform/kit';

export const spec = defineCase({
  tcId: 'X-FN-001',
  name: '홈이 보인다',
  platforms: ['android'],
  ${smoke ? 'smoke: true,' : ''}
  params: null,
  expected: null,
});

test(spec, async ({ driver }) => {
  ${안}
  await verify('홈이 보인다', true, true);
});
`;
  const 화면키자료 = { 'crawl/list.json': JSON.stringify([{ 주소: 'app:.MainActivity/홈' }]) };

  it('앱 작성이 아니면 null 이다', () => {
    expect(앱검사('/없는/트리', ['tests/x/a.spec.ts'], {})).toBeNull();
  });

  it('작성 자료를 읽는 코드와 fs 가져오기를 막는다', () => {
    const { 트리, env } = 만들기({ 'tests/x/helpers/a.helper.ts': "import { readFileSync } from 'node:fs';\nexport const 읽기 = () => readFileSync('/work/app-learned.txt', 'utf8');\nexport const 길 = '.appium-cli/snapshot.yml';\n" });
    const r = 앱검사(트리, ['tests/x/helpers/a.helper.ts'], env)!;
    expect(r.ok).toBe(false);
    expect(r.줄들.filter((l) => /파일을 읽는다\(node:fs\)/.test(l))).toHaveLength(1);
    expect(r.줄들.some((l) => /작성 자료\(\/work\/app-learned\.txt\)/.test(l))).toBe(true);
    expect(r.줄들.some((l) => /작성 자료\(\.appium-cli\/snapshot\.yml\)/.test(l))).toBe(true);
  });

  it('화면 키 자료가 있으면 화면 객체 주소를 대고, 없으면 건너뛴다고 머리에 적는다', () => {
    const 화면 = "export class 홈 { static readonly 주소 = 'app:.MainActivity/지어냄'; }\n";
    const 틀림 = 만들기({ 'tests/x/pages/home.page.ts': 화면 }, 화면키자료);
    const r = 앱검사(틀림.트리, ['tests/x/pages/home.page.ts'], 틀림.env)!;
    expect(r.ok).toBe(false);
    expect(r.머리).toMatch(/화면 키 1개/);
    const 자료없음 = 만들기({ 'tests/x/pages/home.page.ts': 화면 });
    const s = 앱검사(자료없음.트리, ['tests/x/pages/home.page.ts'], 자료없음.env)!;
    expect(s.ok).toBe(true);
    expect(s.머리).toMatch(/자료 없음, 화면 객체 주소 대조를 건너뛰었다/);
  });

  it('앱 조작 맵 글과 배운 줄의 화면 키도 화면 키로 센다', () => {
    const 맵 = ['## 이동 (MOVE) — 1줄', '- app:.MainActivity/홈 → 알림 탭 누르기 → app:.MainActivity/알림 · 확인'].join('\n');
    const { 트리, env } = 만들기({ 'tests/x/pages/alarm.page.ts': "export class 알림 { static readonly 주소 = 'app:.MainActivity/알림'; }\n" }, { 'app-route.txt': 맵 });
    expect(앱검사(트리, ['tests/x/pages/alarm.page.ts'], env)!.ok).toBe(true);
  });

  it('폴더를 주면 스모크 0건을 막고, 한 건이라도 있거나 케이스가 없으면 안 막는다', () => {
    const 없음 = 만들기({ 'tests/x/X-FN-001.spec.ts': 케이스(false) });
    const r = 앱검사(없음.트리, ['tests/x/X-FN-001.spec.ts'], 없음.env, 'x')!;
    expect(r.ok).toBe(false);
    expect(r.줄들[0]).toMatch(/tests\/x — 스모크 케이스\(smoke: true\)가 0건이다/);
    expect(r.머리).toMatch(/스모크 0건/);
    expect(앱검사(없음.트리, ['tests/x/X-FN-001.spec.ts'], 없음.env)!.ok).toBe(true);
    const 있음 = 만들기({ 'tests/x/X-FN-001.spec.ts': 케이스(true) });
    expect(앱검사(있음.트리, ['tests/x/X-FN-001.spec.ts'], 있음.env, 'x')!.ok).toBe(true);
    const 화면만 = 만들기({ 'tests/x/pages/home.page.ts': 'export class 홈 {}\n' });
    expect(앱검사(화면만.트리, ['tests/x/pages/home.page.ts'], 화면만.env, 'x')!.ok).toBe(true);
  });

  it('바뀐 파일 목록이 없어 폴더 전체를 볼 때(경고만)는 같은 위반도 경고로만 내고 통과시킨다', () => {
    const { 트리, env } = 만들기({ 'tests/x/X-FN-001.spec.ts': 케이스(true, "await driver.$('//android.widget.Button').click();") });
    const r = 앱검사(트리, ['tests/x/X-FN-001.spec.ts'], env, 'x', true)!;
    expect(r.ok).toBe(true);
    expect(r.경고).toBe(true);
    expect(r.줄들).toHaveLength(1);
    expect(r.머리).toMatch(/바뀐 파일 목록이 없어/);
    expect(앱검사(트리, ['tests/x/X-FN-001.spec.ts'], env, 'x', true)!.줄들).toEqual(앱검사(트리, ['tests/x/X-FN-001.spec.ts'], env, 'x')!.줄들);
  });

  it('케이스 안의 XPath 직접 호출도 같은 결과에 오류로 든다', () => {
    const { 트리, env } = 만들기({ 'tests/x/X-FN-001.spec.ts': 케이스(true, "await driver.$('//android.widget.Button').click();") });
    const r = 앱검사(트리, ['tests/x/X-FN-001.spec.ts'], env, 'x')!;
    expect(r.ok).toBe(false);
    expect(r.줄들).toHaveLength(1);
  });
});
