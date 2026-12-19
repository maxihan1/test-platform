// 빠른 검사 앱 지침 검사 — kit 부품 대신 짠 스크롤 · 토스트 읽기, 사라지는 문구 근거, 기획서에만 해 본 기록, 기획서와 다름 시작 상태를 본다 (작성-앱-배우기 "앱 작성 개선" 11)

import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, describe, expect, it } from 'vitest';

import type { 맞대기표 } from './authoring-app-compare.js';
import { type 해본기록, 결과본기록인가 } from './authoring-app-try.js';
import { kit부품어김, 기획서에만근거없음, 다름에기댄시작, 문구근거없음, 앱주소경고, 앱지침결과 } from './authoring-check-app-guard.js';

const 파일 = (글: string, 경로 = 'tests/x/helpers/a.helper.ts') => ({ 경로, 글 });

describe('kit부품어김', () => {
  it('UiScrollable 주소를 막는다(템플릿 글도)', () => {
    const r = kit부품어김([파일('const a = `android=new UiScrollable(new UiSelector().resourceId("${꾸러미}:id/list")).scrollIntoView(new UiSelector().text("글"))`;')]);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/a\.helper\.ts:1 — UiScrollable/);
  });

  it('토스트 · 스낵바를 글자들 · $ 로 따로 읽으면 막고, 토스트글 · 뜨기만 보는 부품은 허용한다', () => {
    const r = kit부품어김([
      파일("export const 있나 = (driver, 글자) => 될때까지(driver, async () => (await 글자들(driver, '//android.widget.Toast')).some((글) => 글.includes(글자)));"),
      파일("const 스낵바글 = `id=${꾸러미}:id/snackbar_text`;\nexport const 읽기 = (driver) => driver.$(스낵바글).getText();\nexport const 쓰기 = (driver) => 토스트글(driver, 스낵바글);\nexport const 떴나 = (driver) => 뜰때까지(driver, '//android.widget.Toast');", 'tests/x/helpers/b.helper.ts'),
    ]);
    expect(r.map((l) => l.split(' ')[0])).toEqual(['tests/x/helpers/a.helper.ts:1', 'tests/x/helpers/b.helper.ts:2']);
  });

  it('다른 파일 화면 객체의 스낵바 주소 속성도 따라간다', () => {
    const r = kit부품어김([
      파일("export class 메뉴화면 { static readonly 스낵바 = 앱id('snackbar_text'); }", 'tests/x/pages/menu.page.ts'),
      파일('export const 글 = (driver) => 글자들(driver, 메뉴화면.스낵바);'),
    ]);
    expect(r).toHaveLength(1);
  });

  it('스낵바 버튼 누르기 · 뜨기 기다리기는 막지 않고, 이름만 같은 다른 파일 상수는 토스트로 보지 않는다', () => {
    expect(kit부품어김([파일("const 스낵바 = `id=${꾸러미}:id/snackbar_action`;\nawait driver.$(스낵바).click();\nawait driver.$(스낵바).waitForDisplayed();")])).toEqual([]);
    expect(kit부품어김([파일("const 상자 = '//android.widget.Toast';"), 파일("const 상자 = 앱id('dialog_box');\nconst 글 = await driver.$(상자).getText();", 'tests/x/helpers/b.helper.ts')])).toEqual([]);
  });

  it('웹뷰 구간 안은 보지 않는다', () => {
    expect(kit부품어김([파일("await 웹뷰에서(driver, async () => { await driver.$('//android.widget.Toast').getText(); });")])).toEqual([]);
  });
});

describe('앱주소경고', () => {
  it('instance(0) 밖의 순서 주소와 반복문 밀기를 짚는다', () => {
    const r = 앱주소경고([파일('const a = `new UiSelector().className("android.widget.Switch").instance(${n})`;\nconst b = \'new UiSelector().className("android.widget.TextView").instance(0)\';\nfor (let i = 0; i < 4; i++) await 요소안에서밀기(driver, 목록, \'위\');\nawait 요소안에서밀기(driver, 목록, \'위\');')]);
    expect(r.map((l) => l.split(' ')[0])).toEqual(['tests/x/helpers/a.helper.ts:1', 'tests/x/helpers/a.helper.ts:3']);
  });
});

describe('문구근거없음', () => {
  const 케이스 = (몸: string) => 파일(`await test.step('저장', async () => {\n${몸}\n});`, 'tests/x/X-TP-001.spec.ts');

  it('사라지는 문구 확인만 있는 단계를 막는다', () => {
    const r = 문구근거없음([케이스("  await 화면.저장누르기();\n  await verify('\"저장 중…\" 진행 창이 노출된다', await 화면.진행글(), '저장 중…');")], new Set());
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/X-TP-001\.spec\.ts:3 — "\\"저장 중…\\" 진행 창이 노출된다"|X-TP-001\.spec\.ts:3 — /);
  });

  it('같은 단계에 서버 · 로그 근거(API 도우미 · request · admin · logcat)와 verify.unread 가 둘 다 있으면 지난다', () => {
    const 확인 = "  await verify('\"뮤트 해제\" 스낵바가 노출된다', 글, '뮤트 해제');";
    const 못읽음 = "  if (글 === null) await verify.unread('\"뮤트 해제\" 스낵바가 노출된다', '스낵바가 금방 사라져 못 읽었다');";
    expect(문구근거없음([케이스(`  const 값 = await 뮤트목록(request, 나);\n${못읽음}\n${확인}`)], new Set(['뮤트목록']))).toEqual([]);
    expect(문구근거없음([케이스(`  const r = await request.get('/api/v1/mutes');\n${못읽음}\n${확인}`)], new Set())).toEqual([]);
    expect(문구근거없음([케이스(`  const 줄 = await 앱로그줄(driver);\n${못읽음}\n${확인}`)], new Set())).toEqual([]);
  });

  it('verify.note 로 서버 결과를 Pass 처리하거나 verify.unread 가 없으면 막는다 (2026-12-09 사용자 · 12-08 결정 변경)', () => {
    const 확인 = "  await verify('\"뮤트 해제\" 스낵바가 노출된다', 글, '뮤트 해제');";
    const note = 문구근거없음([케이스(`${확인}\n  verify.note('진행 문구가 금방 사라져 서버 결과로 판정', 값);`)], new Set());
    expect(note).toHaveLength(1);
    expect(note[0]).toContain('서버 · 로그 근거와 verify.unread 가 없다');
    const 서버만 = 문구근거없음([케이스(`  const r = await request.get('/api/v1/mutes');\n${확인}`)], new Set());
    expect(서버만[0]).toContain('verify.unread 가 없다');
    const unread만 = 문구근거없음([케이스(`  if (글 === null) await verify.unread('\"뮤트 해제\" 스낵바가 노출된다', '못 읽었다');\n${확인}`)], new Set());
    expect(unread만[0]).toContain('서버 · 로그 근거가 없다');
  });

  it('안 뜬다 · 사라진다는 확인과 사라지는 문구가 아닌 확인은 보지 않는다', () => {
    expect(문구근거없음([케이스("  await verify('새 화면이나 토스트가 노출되지 않는다', 떴나, false);\n  await verify('스낵바가 사라진다', 사라졌나, true);\n  await verify('[홈] 화면이 노출된다', 홈, true);")], new Set())).toEqual([]);
  });

  it('바깥 단계의 준비 부르기는 안쪽 단계 확인의 근거가 아니다', () => {
    const r = 문구근거없음([케이스("  await 글만들기(request, 나);\n  await test.step('저장 누르기', async () => {\n    await verify('\"저장 중…\" 진행 창이 노출된다', 글, '저장 중…');\n  });")], new Set());
    expect(r.map((l) => l.split(' ')[0])).toEqual(['tests/x/X-TP-001.spec.ts:4']);
  });
});

const 기록 = (명령: string[], 멈춤?: number): 해본기록 => ({
  이름: 'r', 시작: '', 끝: '', 앞화면: null, 뒤화면: null, 해봄: true,
  명령: 명령.map((줄) => ({ 줄, 코드: 0, 출력: '' })),
  ...(멈춤 === undefined ? {} : { 멈춤 }),
});

describe('결과본기록인가', () => {
  it('끝까지 돌고 마지막 동작 뒤 화면을 읽었을 때만 참이다', () => {
    expect(결과본기록인가(기록(['npx appium-cli -s=probe tap 저장', 'npx appium-cli -s=probe snapshot']))).toBe(true);
    expect(결과본기록인가(기록(['npx appium-cli -s=probe snapshot', 'npx appium-cli -s=probe tap 저장']))).toBe(false);
    expect(결과본기록인가(기록(['npx appium-cli -s=probe tap 저장', 'npx appium-cli -s=probe snapshot'], 1))).toBe(false);
  });
});

describe('기획서에만근거없음', () => {
  const 표글 = [
    '## 요구사항',
    '',
    '| 요구 | 출처 | tcId |',
    '|---|---|---|',
    '| 1 | X-REQ-001 | X-FN-A-001 |',
    '| 2 | X-REQ-001 · 보류 — 못 찾음 (해 본 것: 20261208000000000-a.json) | X-FN-A-002 |',
    '| 3 | X-REQ-002 | X-FN-B-001 |',
    '| 4 | X-REQ-003 | X-FN-C-001 |',
  ].join('\n');
  const 표: 맞대기표 = {
    항목: [
      { 요구: 'X-REQ-001', 갈래: '기획서에만', 배운줄: [], 해본것: ['멈춘.json'] },
      { 요구: 'X-REQ-002', 갈래: '기획서에만', 배운줄: [], 해본것: ['본.json'] },
      { 요구: 'X-REQ-003', 갈래: '같음', 배운줄: ['k'], 해본것: [] },
    ],
    앱에만: [],
  };
  const 기록들: Record<string, 해본기록> = {
    '멈춘.json': 기록(['npx appium-cli -s=probe tap 저장', 'npx appium-cli -s=probe snapshot'], 1),
    '본.json': 기록(['npx appium-cli -s=probe tap 저장', 'npx appium-cli -s=probe snapshot']),
  };
  const 읽기 = (이름: string) => 기록들[이름] ?? null;

  it('결과를 본 기록이 없는 기획서에만 항목의 보류 아닌 케이스만 막는다', () => {
    const r = 기획서에만근거없음(표글, 표, 읽기);
    expect(r).toHaveLength(1);
    expect(r[0]).toMatch(/^요구 X-REQ-001\(X-FN-A-001\)/);
  });

  it('이번에 변경 안 된 케이스와 디바이스에서 Pass 한 케이스는 뺀다', () => {
    expect(기획서에만근거없음(표글, 표, 읽기, new Set(['X-FN-B-001']))).toEqual([]);
    expect(기획서에만근거없음(표글, 표, 읽기, undefined, new Set(['X-FN-A-001']))).toEqual([]);
  });
});

describe('다름에기댄시작', () => {
  const 앞 = 파일("defineCase({ tcId: 'X-FN-A-001' });\nawait verify('[로그인] 화면이 노출된다', a, true, { blocker: true });\nawait verify('[시작] 화면이 노출된다', b, true);", 'tests/x/X-FN-A-001.spec.ts');
  const 뒤 = 파일("defineCase({ tcId: 'X-FN-A-002' });\nawait verify('[시작] 화면이 노출된다', b, true, { blocker: true });\nawait verify('[로그인] 화면이 노출된다', a, true, { blocker: true });", 'tests/x/X-FN-A-002.spec.ts');

  it('표시한 케이스의 판정 문장을 blocker 로 쓰면 막고, 표시한 케이스의 blocker 문장은 안 센다', () => {
    const r = 다름에기댄시작([앞, 뒤], new Set(['X-FN-A-001']));
    expect(r.map((l) => l.split(' ')[0])).toEqual(['tests/x/X-FN-A-002.spec.ts:2']);
  });

  it('표시가 없으면 보지 않는다', () => {
    expect(다름에기댄시작([앞, 뒤], new Set())).toEqual([]);
  });
});

describe('앱지침결과', () => {
  const 트리 = mkdtempSync(join(tmpdir(), 'app-guard-'));
  const 자료 = join(트리, 'data');
  mkdirSync(join(트리, 'tests', 'x', 'helpers'), { recursive: true });
  mkdirSync(자료);
  const 문구단계 = (tcId: string) => `defineCase({ tcId: '${tcId}' });\nawait test.step('저장', async () => {\n  await verify('"저장 중…" 진행 창이 노출된다', 글, '저장 중…');\n});\n`;
  writeFileSync(join(트리, 'tests', 'x', 'X-TP-001.spec.ts'), 문구단계('X-FN-A-001'));
  writeFileSync(join(트리, 'tests', 'x', 'X-TP-002.spec.ts'), 문구단계('X-FN-A-002'));
  writeFileSync(join(트리, 'tests', 'x', 'helpers', 'a.helper.ts'), 'export const 주소 = `android=new UiScrollable(new UiSelector().resourceId("a:id/list"))`;\n');
  afterAll(() => rmSync(트리, { recursive: true, force: true }));
  const 이름별 = (r: ReturnType<typeof 앱지침결과>) => Object.fromEntries(r.map((x) => [x.이름, { ok: x.ok, 경고: x.경고 === true, 수: x.줄들.length }]));

  it('kit 부품은 폴더 전체를 막고, 사라지는 문구는 이번에 변경된 파일만 막고 나머지는 경고한다', () => {
    const r = 이름별(앱지침결과(트리, 'docs/cases/X.md', 'x', ['tests/x/X-TP-001.spec.ts'], 자료, undefined, new Set(['X-FN-A-001']), new Set()));
    expect(r['앱 kit 부품']).toEqual({ ok: false, 경고: false, 수: 1 });
    expect(r['사라지는 문구 근거']).toEqual({ ok: false, 경고: false, 수: 1 });
    expect(r['사라지는 문구 근거(앞 작성 케이스)']).toEqual({ ok: true, 경고: true, 수: 1 });
  });

  it('테스트 수정 묶음이면 kit 부품도 이번에 변경된 파일만 막고 나머지는 경고한다 (Issue Bunker 결정 28)', () => {
    const 케이스만 = 이름별(앱지침결과(트리, 'docs/cases/X.md', 'x', ['tests/x/X-TP-001.spec.ts'], 자료, undefined, new Set(['X-FN-A-001']), new Set(), true));
    expect(케이스만['앱 kit 부품']).toEqual({ ok: true, 경고: false, 수: 0 });
    expect(케이스만['앱 kit 부품(이번에 변경하지 않은 파일)']).toEqual({ ok: true, 경고: true, 수: 1 });
    const 도우미도 = 이름별(앱지침결과(트리, 'docs/cases/X.md', 'x', ['tests/x/helpers/a.helper.ts'], 자료, undefined, undefined, new Set(), true));
    expect(도우미도['앱 kit 부품']).toEqual({ ok: false, 경고: false, 수: 1 });
    expect(도우미도['앱 kit 부품(이번에 변경하지 않은 파일)']).toBeUndefined();
  });

  it('변경 목록을 못 읽으면 사라지는 문구는 다 경고다', () => {
    const r = 이름별(앱지침결과(트리, 'docs/cases/X.md', 'x', { 까닭: '기준 목록 없음' }, 자료, '', undefined, new Set()));
    expect(r['사라지는 문구 근거']).toEqual({ ok: true, 경고: false, 수: 0 });
    expect(r['사라지는 문구 근거(앞 작성 케이스)']).toEqual({ ok: true, 경고: true, 수: 2 });
  });

  it('app-route.json 의 줄을 서버와 같은 규칙으로 보고 틀린 줄을 막는다 — 없으면 항목도 없다 (MDA #16416 rows.20.fromKey)', () => {
    const 부르기 = () => 앱지침결과(트리, 'docs/cases/X.md', 'x', [], 자료, undefined, undefined, new Set());
    expect(부르기().some((x) => x.이름 === '앱 조작 맵 줄 형식')).toBe(false);
    const 맞는 = { kind: 'SETUP', fromKey: '글 올리기', action: '상태 만들기', status: 'OK', helper: '준비', buildNo: ' ' };
    writeFileSync(join(자료, 'app-route.json'), JSON.stringify({ rows: [맞는] }));
    expect(부르기().find((x) => x.이름 === '앱 조작 맵 줄 형식')).toEqual({ 이름: '앱 조작 맵 줄 형식', ok: true, 줄들: [] });
    writeFileSync(join(자료, 'app-route.json'), JSON.stringify({ rows: [맞는, { ...맞는, fromKey: '글 올리기 · 지우기' }] }));
    const 줄 = 부르기().find((x) => x.이름 === '앱 조작 맵 줄 형식');
    expect(줄?.ok).toBe(false);
    expect(줄?.줄들[0]).toMatch(/^app-route\.json 에 서버가 거절할 줄이 있다 — rows\.1\.fromKey /);
    writeFileSync(join(자료, 'app-route.json'), '{깨짐');
    expect(부르기().find((x) => x.이름 === '앱 조작 맵 줄 형식')?.줄들).toEqual(['app-route.json 을 JSON 으로 못 읽었다(4MB 를 넘거나 깨졌다)']);
    rmSync(join(자료, 'app-route.json'));
  });
});
