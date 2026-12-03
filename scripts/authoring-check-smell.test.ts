// 케이스 코드 냄새 검사(종류 공통) — 박아 넣은 계정 · 기기 주소 · 안 쓰는 도우미 · 늘어난 오류 삼키기 · 정해진 횟수 누르기 (도메인/작성 §3.6 「프로시저 짜기」)
import { describe, expect, it } from 'vitest';

import { 박은것, 삼키기자리, 안쓰는도우미, 키목록누르기자리, 품질경고, 환경계정아이디들, 횟수누르기자리 } from './authoring-check-smell.js';

describe('환경계정아이디들', () => {
  it('PLATFORM_ACCOUNTS 의 loginId 와 TARGET_LOGIN_ID 를 모으고 3글자 아래는 뺀다 · 깨진 JSON 은 빈 목록', () => {
    expect(환경계정아이디들({ PLATFORM_ACCOUNTS: JSON.stringify([{ loginId: 'qa_user1' }, { loginId: 'ab' }]), TARGET_LOGIN_ID: 'tester9' })).toEqual(['qa_user1', 'tester9']);
    expect(환경계정아이디들({ PLATFORM_ACCOUNTS: '{' })).toEqual([]);
  });
});

describe('박은것', () => {
  it('환경 계정 아이디가 든 글자와 제조사 전용 리소스 id 를 짚는다 — 아이디 값은 줄에 안 싣는다', () => {
    const 글 = "await page.fill('#id', 'qa_user1');\nawait driver.$('id=com.sec.android.app:id/sem_title');\nawait driver.$('id=sem_chooser_main_title');\n";
    const r = 박은것([{ 경로: 'tests/x/a.spec.ts', 글 }], ['qa_user1']);
    expect(r).toHaveLength(3);
    expect(r[0]).toMatch(/^tests\/x\/a\.spec\.ts:1 환경 계정 아이디가 글자로 들어 있다/);
    expect(r.join('\n')).not.toContain('qa_user1');
    expect(r[2]).toMatch(/:3 제조사 전용 주소 「sem_chooser_main_title」/);
  });

  it('params 로 받은 계정과 공통 id 는 안 짚는다', () => {
    const 글 = "await page.fill('#id', params.loginId);\nawait driver.$('id=com.example.app:id/title');\n";
    expect(박은것([{ 경로: 'tests/x/a.spec.ts', 글 }], ['qa_user1'])).toEqual([]);
  });

  it('아이디가 흔한 말이어도 주소 · 선택자 속 글자는 안 짚고, 아이디 하나로 선 글자만 짚는다', () => {
    const 글 = "await page.goto('/admin/users');\nawait page.getByTestId('username');\nawait page.fill('#id', 'admin');\nawait page.fill('#pw', `user`);\n";
    expect(박은것([{ 경로: 'tests/x/a.spec.ts', 글 }], ['admin', 'user']).map((x) => x.split(' ')[0])).toEqual(['tests/x/a.spec.ts:3', 'tests/x/a.spec.ts:4']);
  });

  it('프로필 주소 · 이메일 속 아이디는 짚는다', () => {
    const 글 = "await page.goto('/@qa_user1');\nawait page.goto('/users/qa_user1');\nawait page.fill('#email', 'qa_user1@mastodon.local');\n";
    expect(박은것([{ 경로: 'tests/x/a.spec.ts', 글 }], ['qa_user1'])).toHaveLength(3);
  });

  it('뒤에 경로 · 확장자가 붙은 프로필 주소도 짚는다 — 아이디 뒤 `/` · `.` 는 앞이 `@` · `/users/` 일 때만 허용', () => {
    const 글 = "await page.goto('/@qa_user1/113456789');\nawait page.goto('/users/qa_user1/followers');\nawait page.goto('https://mastodon.example/@qa_user1/with_replies');\nawait page.goto('/qa_user1/settings');\nawait page.goto('/@qa_user1.rss');\nawait page.goto('/users/qa_user1.json');\n";
    expect(박은것([{ 경로: 'tests/x/a.spec.ts', 글 }], ['qa_user1']).map((x) => x.split(' ')[0])).toEqual(['tests/x/a.spec.ts:1', 'tests/x/a.spec.ts:2', 'tests/x/a.spec.ts:3', 'tests/x/a.spec.ts:5', 'tests/x/a.spec.ts:6']);
  });
});

describe('삼키기자리 · 횟수누르기자리', () => {
  it('다시 던지지 않는 catch 와 던지지 않는 .catch(함수)를 센다 — 다시 던지면 안 센다', () => {
    const 글 = [
      'try { a(); } catch {}',
      'try { a(); } catch (e) { return false; }',
      'await b().catch(() => undefined);',
      'await b().catch(() => {});',
      "try { a(); } catch (e) { throw new Error('문맥', { cause: e }); }",
      "await b().catch((e) => { throw new Error('문맥'); });",
    ].join('\n');
    expect(삼키기자리(글)).toEqual([1, 2, 3, 4]);
  });

  it('숫자 리터럴 횟수로 도는 for 안에서 누르면 센다 — 변수 횟수 · 누르지 않는 반복은 안 센다', () => {
    const 글 = ['for (let i = 0; i < 5; i++) {', '  await 판.click();', '}', 'for (let i = 0; i < 목록.length; i++) {', '  await 판.click();', '}', 'for (let i = 0; i < 5; i++) {', '  await 판.읽기();', '}'].join('\n');
    expect(횟수누르기자리(글)).toEqual([1]);
  });
});

describe('키목록누르기자리', () => {
  it('키 · 주소 글자 배열(같은 파일 상수 포함)을 for…of 로 돌며 화면 확인 없이 누르면 센다 · 같은 파일 함수 안의 누르기도 따라간다', () => {
    const 글 = [
      'async function 눌러쉬기(game: G, 키: string) { await game.key(키); await 쉬기(900); }',
      "const 차례 = ['Pad.A', 'Pad.Right', 'Pad.A'] as const;",
      'export async function 들어가기(game: G) {',
      "  for (const 키 of ['Return', 'RightArrow', 'Return']) await 눌러쉬기(game, 키);",
      '  for (const 키 of 차례) await 눌러쉬기(game, 키);',
      "  for (const 주소 of ['/Menu/Start', '/Menu/Ok']) { await game.click(주소); await 쉬기(500); }",
      "  for (const 키 of ['Return', 'Return']) { await 장면넘기기(game, 키); await 쉬기(500); }",
      "  for (const 키 of ['Return', 'Return']) { await 한줄누르기(game, 키); await 쉬기(500); }",
      '}',
      'async function 장면넘기기(game: G, 키: string) { await game.key(키); }',
      'const 한줄누르기 = async (game: G, 키: string) => await game.key(키);',
    ].join('\n');
    expect(횟수누르기자리(글)).toEqual([]);
    expect(키목록누르기자리(글)).toEqual([4, 5, 6, 7, 8]);
  });

  it('반복 안에서 화면 · 상태를 기다리거나 읽거나 expect · verify 로 보면 · 누르지 않으면 · 놓기만 하면 · 쉬지 않고 입력하면 · 변수 목록을 돌면 안 센다', () => {
    const 글 = [
      'async function 누르고기다리기(game: G, 키: string) { await game.key(키); await 쉬기(500); await game.waitFor(`/Menu/${키}`); }',
      'export async function 들어가기(game: G, 목록: string[]) {',
      "  for (const 키 of ['Return', 'RightArrow']) await 누르고기다리기(game, 키);",
      "  for (const 키 of ['Pad.A', 'Pad.Right']) { await game.key(키); await 쉬기(500); if ((await game.find('/Menu/Start')) !== null) break; }",
      "  for (const 주소 of ['/Menu/Start', '/Menu/Ok']) { await game.get(주소, 'Text.text'); await 쉬기(500); }",
      '  for (const 키 of 목록) { await game.key(키); await 쉬기(500); }',
      "  for (const 키 of ['UpArrow', 'DownArrow']) { await game.key(키); await 쉬기(500); const 끝 = await 위치(game); 걸음.push(끝); }",
      "  for (const 탭 of ['홈', '알림']) { await 화면.tab(탭).click(); await 쉬기(500); await expect(화면.heading(탭)).toBeVisible(); }",
      "  for (const 키 of ['Return', 'Return']) { await game.key(키); await 쉬기(500); await verify.element('다음', 'x', 1, 1); }",
      "  for (const 키 of ['W', 'A']) { await game.keyUp(키); await 쉬기(100); }",
      "  for (const 글자 of ['h', 'i']) await game.key(글자);",
      '}',
    ].join('\n');
    expect(키목록누르기자리(글)).toEqual([]);
  });
});

describe('안쓰는도우미', () => {
  const 도우미 = { 경로: 'tests/x/helpers/a.helper.ts', 글: 'export function 쓰는것() {}\nexport const 안쓰는것 = () => 1;\n' };
  const 케이스 = { 경로: 'tests/x/X-FN-001.spec.ts', 글: "import { 쓰는것 } from './helpers/a.helper.js';\n쓰는것();\n" };

  it('폴더 어디서도 이름이 안 나오는 export 를 짚는다', () => {
    expect(안쓰는도우미([도우미], [도우미, 케이스])).toEqual(['tests/x/helpers/a.helper.ts:2 안 쓰는 도우미 안쓰는것 — 어디서도 부르지 않는다. 지운다']);
  });

  it('아무도 가져다 쓰지 않는 파일을 짚는다 — 가져다 쓰는 파일이 있으면 안 짚는다', () => {
    expect(안쓰는도우미([도우미], [도우미])).toEqual(['tests/x/helpers/a.helper.ts:1 아무 파일도 가져다 쓰지 않는 파일이다 — 지운다']);
    expect(안쓰는도우미([케이스], [도우미, 케이스])).toEqual([]);
  });
});

describe('품질경고', () => {
  const 지금 = { 경로: 'tests/x/helpers/a.helper.ts', 글: 'export const 가 = async () => { await 나().catch(() => undefined); await 다().catch(() => undefined); };\n' };

  it('기준 글보다 늘어난 삼키기만 짚고, 기준과 같으면 안 짚는다', () => {
    const 케이스 = { 경로: 'tests/x/X-FN-001.spec.ts', 글: "import { 가 } from './helpers/a.helper.js';\n가();\n" };
    const 기준 = new Map([[지금.경로, 'export const 가 = async () => { await 나().catch(() => undefined); await 다().catch(() => undefined); };\n']]);
    expect(품질경고([지금], [지금, 케이스], 기준)).toEqual([]);
    expect(품질경고([지금], [지금, 케이스], new Map([[지금.경로, 'export const 가 = async () => {};\n']]))[0]).toMatch(/오류 삼키기 — 기준보다 2곳 늘었다\(지금 2곳\)/);
  });

  it('기준 글을 못 읽으면(null) 지금 수 전체를 센다', () => {
    const 케이스 = { 경로: 'tests/x/X-FN-001.spec.ts', 글: "import { 가 } from './helpers/a.helper.js';\n가();\n" };
    expect(품질경고([지금], [지금, 케이스], null)[0]).toMatch(/오류 삼키기 — 지금 2곳이다/);
  });
});
