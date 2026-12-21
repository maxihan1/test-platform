// 지도 ② — 케이스 파일이 가져오는 화면 파일 · 그 파일의 화면 주소 값을 읽고 서비스 부분을 다시 채운다 (카탈로그 §3.1 「지도」)

import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import type { CaseSpec } from '@platform/kit';

import { 가져온화면파일, 여는주소들, 화면이름, 화면주소, 화면지도줄들 } from './screenMap.js';

describe('가져온화면파일', () => {
  it('pages · components 를 가져온 줄만 — helpers · 타입만 · 다른 자리 · 형태가 틀린 이름은 뺀다', () => {
    const 글 = [
      "import { test } from '@platform/kit';",
      "import { CartPage } from './pages/cart.page.js';",
      "import { SiteHeader } from './components/site-header.component';",
      "import { 로그인 } from './helpers/session.helper.js';",
      "import type { LoginPage } from './pages/login.page.js';",
      "import { type JoinPage } from './pages/join.page.js';",
      "import { type OrderPage, OrderList } from './pages/order.page.js';",
      "import { Other } from '../xcs/pages/other.page.js';",
      "import { Bad } from './pages/Bad.page.js';",
      "import { CartPage as 또 } from './pages/cart.page.js';",
    ].join('\n');
    expect(가져온화면파일(글)).toEqual(['pages/cart.page.ts', 'components/site-header.component.ts', 'pages/order.page.ts']);
  });
});

describe('화면주소', () => {
  it('클래스의 static 주소 값을 글자 그대로 읽는다', () => {
    expect(화면주소("export class CartPage {\n  static readonly 주소 = '/cart';\n  constructor(private page: Page) {}\n}")).toBe('/cart');
    expect(화면주소('export class A {\n  static readonly 주소 = `/a`;\n}')).toBe('/a');
  });

  it('앱 화면 파일의 app: 열쇠도 그대로 읽는다 — 지도 ② 가 역기획서로 쓴 앱 화면에 닿는다 (APP-F2-05)', () => {
    expect(화면주소("export class 로그인화면 {\n  static readonly 주소 = 'app:.Main/login screen';\n  constructor(private driver: Browser) {}\n}")).toBe('app:.Main/login screen');
  });

  it('값이 없거나 계산식이거나 static 이 아니면 모른다', () => {
    expect(화면주소('export class SiteHeader {\n  constructor(private page: Page) {}\n}')).toBeNull();
    expect(화면주소("const 뿌리 = '/x';\nexport class A {\n  static readonly 주소 = 뿌리 + '/a';\n}")).toBeNull();
    expect(화면주소("export class A {\n  readonly 주소 = '/a';\n}")).toBeNull();
  });
});

describe('여는주소들 — 화면 파일 안 이동이 여는 주소 틀 (WEB-F6-03)', () => {
  it('page.goto 의 글자 · 템플릿을 읽고 ${…} 자리는 :n 이다 — 조건식은 두 분기 다', () => {
    const 글 = [
      'export class 글쓰기화면 {',
      "  static readonly 주소 = '/board/write';",
      '  async 열기() { await this.page.goto(글쓰기화면.주소); }',
      '  async 수정열기(번호: number) { await this.page.goto(`/board/${번호}/edit`); }',
      "  async 주문(n: string) { await this.page.goto(n === '' ? '/my/orders' : `/my/orders/${encodeURIComponent(n)}`); }",
      "  async 뒤로() { await this.page.goto(('/board')); }",
      '}',
    ].join('\n');
    expect(여는주소들(글)).toEqual(['/board/:n/edit', '/my/orders', '/my/orders/:n', '/board']);
  });

  it('앞이 계산식이거나 / 로 시작하지 않으면 모른다 — 짐작한 주소로 잇느니 뺀다', () => {
    const 글 = [
      'export class A {',
      "  static readonly 주소 = '/a';",
      '  async 열기(x: string) { await this.page.goto(`${A.주소}?items=${x}`); }',
      "  async 상세(n: number) { await this.page.goto(A.주소.replace(':n', String(n))); }",
      "  async 밖() { await this.page.goto('https://other.example.com/x'); }",
      '}',
    ].join('\n');
    expect(여는주소들(글)).toEqual([]);
  });

  it('게임 화면 파일은 장면 주소에 파일 안 / 로 시작하는 글자 그대로의 요소 주소를 이은 것도 연다 — 계산식 · / 한 글자 · // 찾기 식은 뺀다', () => {
    const 글 = [
      'export class 로비화면 {',
      "  static readonly 주소 = 'game:CharSelect';",
      "  static readonly 준비버튼 = 'Ready Btn';",
      "  static readonly 인원글 = '/CharacterSelectCanvas/NumPlayersBox/Text (TMP)';",
      "  static readonly 첫탱커모습 = '/AvatarGraphicsParent/PlayerGraphics_Tank_Girl_CharacterSelect(Clone)';",
      "  static readonly 효과들 = ['/FX/Hit', '//*[contains(@name,Zoom)]', '/Chat//*[contains(@text,joined)]'] as const;",
      '  자리주소(자리: number): string { return `/CharacterSelectCanvas/PlayerSeats/PlayerSeat (${String(자리)})`; }',
      "  async 뿌리() { await this.game.click('/'); }",
      '  async 닫기() { await this.game.click(`/CharacterSelectCanvas/Close`); }',
      '}',
    ].join('\n');
    expect(여는주소들(글)).toEqual([
      'game:CharSelect/CharacterSelectCanvas/NumPlayersBox/Text (TMP)',
      'game:CharSelect/AvatarGraphicsParent/PlayerGraphics_Tank_Girl_CharacterSelect(Clone)',
      'game:CharSelect/FX/Hit',
      'game:CharSelect/CharacterSelectCanvas/Close',
    ]);
  });

  it('게임 요소 주소가 같은 파일의 문자열 상수만 이은 템플릿이면 글자 주소로 읽는다 — 계산식 · 함수 인자 · let · 속성은 뺀다', () => {
    const 글 = [
      "const 책 = ('/MainMenu UI Canvas/GuideBook') satisfies string;",
      'const 장 = { 1: `${책}/Chapter01`, 2: `${책}/Chapter02` } as const;',
      'const 범례 = `${책}/TocLegend`;',
      "let 바뀜 = '/Moving';",
      'export class 게임가이드창 {',
      "  static readonly 주소 = 'game:MainMenu/MainMenu UI Canvas/GuideBook';",
      '  키(): string { return `${범례}/LegendKeyboard/KeyText`; }',
      '  가림(책: string): string { return `${책}/Shadow`; }',
      "  안쪽(): string { const 범례 = 이름(); return `${범례}/Inner`; }",
      '  자리(n: number): string { return `${책}/Tab0${String(n)}`; }',
      '  인자(x: string): string { return `${x}/Leaf`; }',
      '  움직임(): string { return `${바뀜}/Leaf`; }',
      '  속성(): string { return `${게임가이드창.주소}/Leaf`; }',
      '}',
    ].join('\n');
    expect(여는주소들(글)).toEqual([
      'game:MainMenu/MainMenu UI Canvas/GuideBook',
      'game:MainMenu/MainMenu UI Canvas/GuideBook/Chapter01',
      'game:MainMenu/MainMenu UI Canvas/GuideBook/Chapter02',
      'game:MainMenu/MainMenu UI Canvas/GuideBook/TocLegend',
      'game:MainMenu/Moving',
      'game:MainMenu/MainMenu UI Canvas/GuideBook/TocLegend/LegendKeyboard/KeyText',
    ]);
  });

  it('게임 화면 주소에 창 경로가 붙어도 장면 것에만 잇고, 같은 이름 형제 순번은 크롤 열쇠처럼 뗀다', () => {
    const 글 = [
      'export class 채팅창 {',
      "  static readonly 주소 = 'game:CharSelect/Showcase HUD/Window 채팅';",
      "  static readonly 닫기 = '/Showcase HUD/Window 채팅/Panel 채팅/Button 닫기';",
      "  static readonly 첫줄 = '/Showcase HUD/Window 채팅/Panel 채팅/Scroll/Content/Row[0]/Text[1]';",
      '}',
    ].join('\n');
    expect(여는주소들(글)).toEqual([
      'game:CharSelect/Showcase HUD/Window 채팅/Panel 채팅/Button 닫기',
      'game:CharSelect/Showcase HUD/Window 채팅/Panel 채팅/Scroll/Content/Row/Text',
    ]);
  });

  it('게임이 아닌 화면 파일의 / 글자는 요소 주소로 잇지 않는다 — 웹은 goto 만 본다', () => {
    const 글 = ['export class A {', "  static readonly 주소 = '/a';", "  static readonly 버튼 = '/b';", '}'].join('\n');
    expect(여는주소들(글)).toEqual([]);
  });
});

describe('화면이름 — 목록에 보일 화면 파일의 클래스 이름 (PRD-F9-18)', () => {
  it('내보낸 첫 클래스 이름을 읽는다', () => {
    expect(화면이름("import type { Page } from '@playwright/test';\n\nexport class 게시판목록화면 {\n  static readonly 주소 = '/board';\n}")).toBe('게시판목록화면');
    expect(화면이름('class 속 {}\nexport class 머리글 {}')).toBe('머리글');
  });

  it('내보낸 클래스가 없으면 모른다', () => {
    expect(화면이름('class 속 {}\nexport const 주소 = 1;')).toBeNull();
    expect(화면이름('export default class {}')).toBeNull();
  });
});

describe('화면지도줄들', () => {
  let 뿌리 = '';

  beforeAll(async () => {
    뿌리 = await mkdtemp(join(tmpdir(), 'xcs-'));
    await mkdir(join(뿌리, 'xcs', 'pages'), { recursive: true });
    await mkdir(join(뿌리, 'xcs', 'components'), { recursive: true });
    await writeFile(
      join(뿌리, 'xcs', 'pages', 'cart.page.ts'),
      "export class CartPage {\n  static readonly 주소 = '/cart';\n  async 열기() { await this.page.goto('/cart'); }\n  async 주문(n: number) { await this.page.goto(`/cart/${n}/order`); }\n}",
    );
    await writeFile(
      join(뿌리, 'xcs', 'components', 'site-header.component.ts'),
      "export class SiteHeader {\n  static readonly 주소 = '/';\n  async 홈() { await this.page.goto('/home'); }\n}",
    );
    await writeFile(
      join(뿌리, 'xcs', 'XCS-001.spec.ts'),
      "import { CartPage } from './pages/cart.page.js';\nimport { SiteHeader } from './components/site-header.component.js';",
    );
    await writeFile(join(뿌리, 'xcs', 'XCS-002.spec.ts'), "import { CartPage } from './pages/cart.page.js';");
  });

  afterAll(async () => {
    await rm(뿌리, { recursive: true, force: true });
  });

  it('케이스마다 화면 파일을 저장소 뿌리 기준 경로로 잇고 주소 · 이동이 여는 다른 주소를 붙인다 — 화면 조각은 값을 적어 둬도 주소가 없다', async () => {
    const 명세 = (tcId: string) => ({ tcId, filePath: `xcs/${tcId}.spec.ts` }) as CaseSpec;
    expect(await 화면지도줄들(뿌리, [명세('XCS-001'), 명세('XCS-002')])).toEqual([
      { tcId: 'XCS-001', file: 'tests/xcs/pages/cart.page.ts', screenUrl: '/cart', name: 'CartPage', openUrls: ['/cart/:n/order'] },
      { tcId: 'XCS-001', file: 'tests/xcs/components/site-header.component.ts', screenUrl: null, name: 'SiteHeader', openUrls: [] },
      { tcId: 'XCS-002', file: 'tests/xcs/pages/cart.page.ts', screenUrl: '/cart', name: 'CartPage', openUrls: ['/cart/:n/order'] },
    ]);
  });
});

const 연결 = process.env.DATABASE_URL;

describe.skipIf(연결 === undefined)('화면지도채우기', () => {
  let 서비스 = 0;
  let 뿌리 = '';
  const 케이스들 = ['XCS-001', 'XCS-002'];

  const q = async <T extends object>(sql: string, 값: unknown[] = []) => {
    const { pool } = await import('../db/index.js');
    return pool.query<T & Record<string, unknown>>(sql, 값);
  };
  const 지도 = async () =>
    (await q<{ tc_id: string; file: string; screen_url: string | null; name: string | null }>(
      'SELECT tc_id, file, screen_url, name FROM case_screen WHERE tc_id = ANY($1) ORDER BY tc_id, file',
      [케이스들],
    )).rows.map((r) => `${r.tc_id} ${r.file} ${r.screen_url ?? '-'} ${r.name ?? '-'}`);
  const 명세 = (tcId: string) => ({ tcId, filePath: `xcs/${tcId}.spec.ts` }) as CaseSpec;
  const 채우기 = async (tcIds: string[], 전부읽음 = true) =>
    (await import('./screenMap.js')).화면지도채우기(서비스, 'XCS', 뿌리, tcIds.map(명세), 전부읽음);

  beforeAll(async () => {
    뿌리 = await mkdtemp(join(tmpdir(), 'xcs-db-'));
    await mkdir(join(뿌리, 'xcs', 'pages'), { recursive: true });
    await writeFile(join(뿌리, 'xcs', 'pages', 'cart.page.ts'), "export class CartPage {\n  static readonly 주소 = '/cart';\n}");
    await writeFile(join(뿌리, 'xcs', 'pages', 'login.page.ts'), "export class LoginPage {\n  static readonly 주소 = '/login';\n}");
    const s = await q<{ id: string }>(
      `INSERT INTO service (prefix, name, color, tests_repo, tests_dir)
       VALUES ('XCS', '화면 지도 검사', '#888888', 'https://example.com/xcs', 'xcs') RETURNING id`,
    );
    서비스 = Number(s.rows[0]!.id);
    for (const tcId of 케이스들) {
      await q(
        `INSERT INTO test_case (tc_id, name, file_path, param_schema, expected_schema)
         VALUES ($1, '화면 지도', $2, '{}', '{}')`,
        [tcId, `xcs/${tcId}.spec.ts`],
      );
    }
  });

  afterAll(async () => {
    await q('DELETE FROM case_screen WHERE tc_id = ANY($1)', [케이스들]);
    await q('DELETE FROM test_case WHERE tc_id = ANY($1)', [케이스들]);
    await q('DELETE FROM service WHERE id = $1', [서비스]);
    await rm(뿌리, { recursive: true, force: true });
  });

  it('스캔마다 그 서비스 것을 지우고 다시 채운다 — 가져오기를 뺀 화면 · 읽지 않은 케이스는 지도에서 빠진다', async () => {
    await writeFile(join(뿌리, 'xcs', 'XCS-001.spec.ts'), "import { CartPage } from './pages/cart.page.js';");
    await writeFile(join(뿌리, 'xcs', 'XCS-002.spec.ts'), "import { LoginPage } from './pages/login.page.js';");
    expect(await 채우기(케이스들)).toBe(2);
    expect(await 지도()).toEqual(['XCS-001 tests/xcs/pages/cart.page.ts /cart CartPage', 'XCS-002 tests/xcs/pages/login.page.ts /login LoginPage']);

    await writeFile(join(뿌리, 'xcs', 'XCS-001.spec.ts'), "import { LoginPage } from './pages/login.page.js';");
    await 채우기(['XCS-001']);
    expect(await 지도()).toEqual(['XCS-001 tests/xcs/pages/login.page.ts /login LoginPage']);
  });

  it('케이스 파일을 다 읽지 못한 스캔은 읽은 케이스 것만 바꾸고 못 읽은 케이스의 줄은 둔다', async () => {
    await writeFile(join(뿌리, 'xcs', 'XCS-001.spec.ts'), "import { CartPage } from './pages/cart.page.js';");
    await writeFile(join(뿌리, 'xcs', 'XCS-002.spec.ts'), "import { LoginPage } from './pages/login.page.js';");
    await 채우기(케이스들);

    await writeFile(join(뿌리, 'xcs', 'XCS-001.spec.ts'), "import { LoginPage } from './pages/login.page.js';");
    await 채우기(['XCS-001'], false);
    expect(await 지도()).toEqual(['XCS-001 tests/xcs/pages/login.page.ts /login LoginPage', 'XCS-002 tests/xcs/pages/login.page.ts /login LoginPage']);
  });

  it('화면 파일 안 이동이 여는 다른 주소를 open_urls 에 넣는다', async () => {
    await writeFile(join(뿌리, 'xcs', 'pages', 'edit.page.ts'), "export class EditPage {\n  static readonly 주소 = '/w';\n  async 고치기(n: number) { await this.page.goto(`/w/${n}/edit`); }\n}");
    await writeFile(join(뿌리, 'xcs', 'XCS-001.spec.ts'), "import { EditPage } from './pages/edit.page.js';");
    await 채우기(['XCS-001']);
    const r = await q<{ open_urls: string[] }>('SELECT open_urls FROM case_screen WHERE tc_id = $1', ['XCS-001']);
    expect(r.rows).toEqual([{ open_urls: ['/w/:n/edit'] }]);
  });

  it('화면 파일을 못 읽으면 던지고 옛 지도를 그대로 둔다', async () => {
    await writeFile(join(뿌리, 'xcs', 'XCS-001.spec.ts'), "import { CartPage } from './pages/cart.page.js';");
    await 채우기(['XCS-001']);
    await writeFile(join(뿌리, 'xcs', 'XCS-001.spec.ts'), "import { GonePage } from './pages/gone.page.js';");
    await expect(채우기(['XCS-001'])).rejects.toThrow();
    expect(await 지도()).toEqual(['XCS-001 tests/xcs/pages/cart.page.ts /cart CartPage']);
  });
});
