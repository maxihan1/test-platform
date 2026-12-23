// 비전 점검 파일 읽기 · 화면 찾기 · 단계 맞추기의 순수 셈

import { describe, expect, it } from 'vitest';

import { type 화면파일, 단계찾기, 시각맞추기, 한도케이스, 열쇠찾기, 점검읽기, 프로시저화면줄들, 화면줄들 } from './uiCheck.js';

const 앱파일들: 화면파일[] = [
  { file: 'tests/dma/pages/cart.page.ts', key: 'app:.MainActivity/cart_list', 글: "this.driver.$('id=select_all'); this.driver.$('id=title')" },
  { file: 'tests/dma/pages/order.page.ts', key: 'app:.MainActivity/order', 글: "this.driver.$('id=order_button'); this.driver.$('id=title')" },
  { file: 'tests/dma/pages/sub.page.ts', key: 'app:.MainActivity/sub', 글: "this.driver.$('id=sub_title')" },
];
const 화면 = (덧: object) => ({ before: 'element/click', at: '2026-11-07T00:00:05.000Z', status: 'done' as const, issues: [], ...덧 });

describe('점검읽기', () => {
  it('형태가 틀린 화면 줄은 버리고 폴더 밖을 가리키는 파일 이름은 안 싣는다', () => {
    const 읽음 = 점검읽기({
      status: 'done',
      screens: [
        { before: 'element/click', at: '2026-11-07T00:00:01.000Z', status: 'done', file: '../x.png', issues: [{ kind: 'overlap', box: [1, 2, 3, 4], note: '겹침' }] },
        { at: 'nope', status: 'done' },
        { before: 'game tap', at: '2026-11-07T00:00:02.000Z', status: 'done', file: 'ui-002.png', issues: [] },
      ],
    });
    expect(읽음?.screens).toHaveLength(2);
    expect(읽음?.screens[0]).not.toHaveProperty('file');
    expect(읽음?.screens[1]?.file).toBe('ui-002.png');
  });

  it('상태가 모르는 값이면 null 이다', () => {
    expect(점검읽기({ status: 'weird', screens: [] })).toBeNull();
  });

  it('상한에 걸린 파일만 capped 가 있고, 형태가 틀리면 없는 것으로 본다', () => {
    const 파일 = (capped?: unknown) => 점검읽기({ version: 1, status: 'done', ...(capped !== undefined && { capped }), screens: [] });
    expect(파일({ max: 400, at: '2026-11-25T01:10:45.000Z' })).toEqual({ status: 'done', capped: { max: 400, at: '2026-11-25T01:10:45.000Z' }, screens: [] });
    expect(파일()).toEqual({ status: 'done', screens: [] });
    for (const 틀린 of [null, true, { max: '400', at: '2026-11-25T01:10:45.000Z' }, { max: 400, at: '어제' }, { max: 0, at: '2026-11-25T01:10:45.000Z' }]) expect(파일(틀린)).toEqual({ status: 'done', screens: [] });
  });
});

describe('열쇠찾기', () => {
  it('앱은 패키지를 붙인 id 도 짧은 id 로 맞추고 다른 id 안의 글자에는 안 맞는다', () => {
    expect(열쇠찾기(화면({ locator: { using: 'id', value: 'com.demo:id/select_all' } }), 앱파일들, null).key).toBe('app:.MainActivity/cart_list');
    expect(열쇠찾기(화면({ locator: { using: 'id', value: 'sub_title' } }), 앱파일들, null).key).toBe('app:.MainActivity/sub');
  });

  it('앱 locator 가 두 파일에 있으면 앞 화면 줄의 파일을 따르고, 그래도 모르면 null 이다', () => {
    const s = 화면({ locator: { using: 'id', value: 'title' } });
    expect(열쇠찾기(s, 앱파일들, 'tests/dma/pages/order.page.ts').key).toBe('app:.MainActivity/order');
    expect(열쇠찾기(s, 앱파일들, null).key).toBeNull();
  });

  it('게임 경로는 그 아래인 가장 깊은 창이고, 이름은 그 이름을 가진 파일이다', () => {
    const 게임: 화면파일[] = [
      { file: 'a', key: 'game:World/WorldRoot/HudCanvas', 글: '' },
      { file: 'b', key: 'game:World/WorldRoot/HudCanvas/PanelLayer/EnhancePanel', 글: "game.click('Npc_npc_enhancer')" },
    ];
    expect(열쇠찾기(화면({ game: { target: '/WorldRoot/HudCanvas/PanelLayer/EnhancePanel/Window/Body' } }), 게임, null).key).toBe(
      'game:World/WorldRoot/HudCanvas/PanelLayer/EnhancePanel',
    );
    expect(열쇠찾기(화면({ game: { target: 'Npc_npc_enhancer' } }), 게임, null).key).toBe('game:World/WorldRoot/HudCanvas/PanelLayer/EnhancePanel');
  });

  it('PC 장면 단서 — 대상이 없으면 장면이 같거나 * 이고 창 경로가 보이는 가장 깊은 창이고, 창이 없으면 장면만인 화면 파일이다', () => {
    const pc: 화면파일[] = [
      { file: 'menu', key: 'game:MainMenu', 글: '' },
      { file: 'hud', key: 'game:*/Canvas/HUD', 글: '' },
      { file: 'shop', key: 'game:Battle/Canvas/HUD/Shop/Window/Body', 글: '' },
      { file: 'zone', key: 'game:Battle/zone:Arena', 글: '' },
      { file: 'other', key: 'game:Lobby/Canvas/HUD/Shop', 글: '' },
    ];
    const 키 = (game: object, 파일들 = pc, 앱: 화면파일[] = []) => 열쇠찾기(화면({ before: 'game key-down', game }), 파일들, null, 앱).key;
    // 창 경로가 4단계보다 깊은 화면 파일은 앞 4단계로 비교한다
    expect(키({ scene: 'Battle', paths: ['/Canvas', '/Canvas/HUD', '/Canvas/HUD/Shop', '/Canvas/HUD/Shop/Window'] })).toBe('game:Battle/Canvas/HUD/Shop/Window/Body');
    expect(키({ scene: 'Battle', paths: ['/Canvas', '/Canvas/HUD'] })).toBe('game:*/Canvas/HUD');
    expect(키({ scene: 'MainMenu', paths: ['/Title'] })).toBe('game:MainMenu');
    // 장소는 창이 아니다 · 맞는 것이 없으면 화면 모름
    expect(키({ scene: 'Battle', paths: ['/zone:Arena'] })).toBeNull();
    expect(키({ scene: 'Unknown', paths: ['/Title'] })).toBeNull();
    // target 이 먼저다. target 으로 못 정하면 장면 단서
    expect(키({ target: '/Canvas/HUD/Shop/Window/Body/Buy', scene: 'MainMenu', paths: [] })).toBe('game:Battle/Canvas/HUD/Shop/Window/Body');
    expect(키({ target: 'NoSuchObject', scene: 'MainMenu', paths: [] })).toBe('game:MainMenu');
    // 케이스 화면 파일에 맞는 것이 없으면 같은 애플리케이션 화면 파일에서 한 번 더 찾는다
    expect(키({ scene: 'MainMenu', paths: [] }, [pc[2]!], pc)).toBe('game:MainMenu');
    // 같은 깊이 둘이면 앞 화면 줄의 파일을 따르고, 없으면 모른다
    const 둘: 화면파일[] = [{ file: 'a', key: 'game:Battle/Canvas/A', 글: '' }, { file: 'b', key: 'game:Battle/Canvas/B', 글: '' }];
    const 단서 = 화면({ game: { scene: 'Battle', paths: ['/Canvas', '/Canvas/A', '/Canvas/B'] } });
    expect([열쇠찾기(단서, 둘, null).key, 열쇠찾기(단서, 둘, 'b').key]).toEqual([null, 'game:Battle/Canvas/B']);
  });

  it('점검읽기는 PC 단서(scene · paths) · 대상 없는 게임 줄 · 두 번째 그림을 싣는다', () => {
    const 읽음 = 점검읽기({
      status: 'done',
      screens: [
        { before: 'game key-down', at: '2026-12-08T00:00:01.000Z', status: 'done', game: { scene: 'Battle', paths: ['/Canvas', 3] }, second: { at: '2026-12-08T00:00:00.600Z', file: 'ui-001-b.png' }, issues: [] },
        { before: 'game tap', at: '2026-12-08T00:00:02.000Z', status: 'done', second: { at: '2026-12-08T00:00:02.300Z', file: '../x.png' }, issues: [] },
      ],
    });
    expect(읽음?.screens[0]).toMatchObject({ game: { scene: 'Battle', paths: ['/Canvas'] }, second: { at: '2026-12-08T00:00:00.600Z', file: 'ui-001-b.png' } });
    expect(읽음?.screens[1]?.second).toEqual({ at: '2026-12-08T00:00:02.300Z' });
  });

  it('케이스 화면 파일에 없으면 같은 앱의 다른 화면 파일에서 찾는다 — 헬퍼로만 지나는 로그인 화면', () => {
    const 주문: 화면파일[] = [{ file: 'tests/dma/pages/checkout.page.ts', key: 'app:.MainActivity/receiver', 글: "this.driver.$('id=receiver')" }];
    const 앱: 화면파일[] = [
      ...주문,
      { file: 'tests/dma/pages/login.page.ts', key: 'app:.MainActivity/login_id', 글: "this.driver.$('id=login_id'); this.driver.$('id=title')" },
      { file: 'tests/dma/pages/list.page.ts', key: 'app:.MainActivity/product_list', 글: "this.driver.$('id=title')" },
    ];
    expect(열쇠찾기(화면({ locator: { using: 'id', value: 'com.demo:id/login_id' } }), 주문, null, 앱).key).toBe('app:.MainActivity/login_id');
    expect(열쇠찾기(화면({ locator: { using: 'id', value: 'title' } }), 주문, null, 앱).key).toBeNull();
    expect(열쇠찾기(화면({ locator: { using: 'id', value: 'receiver' } }), 주문, null, 앱).key).toBe('app:.MainActivity/receiver');
  });

  it('웹은 주소를 같은 틀로 바꾼다', () => {
    expect(열쇠찾기(화면({ url: 'https://shop.test/goods/12' }), [], null).key).toBe('/goods/:n');
  });
});

describe('단계찾기', () => {
  it('항목이 끝난 때에서 거꾸로 단계 시작을 놓고 찍은 시각이 든 단계를 고른다', () => {
    const 단계들 = [{ seq: 1, durationMs: 1000 }, { seq: 2, durationMs: 2000 }, { seq: 3, durationMs: 1000 }];
    expect(단계찾기(10_500, 14_000, 단계들)).toBe(1);
    expect(단계찾기(12_000, 14_000, 단계들)).toBe(2);
    expect(단계찾기(13_500, 14_000, 단계들)).toBe(3);
    expect(단계찾기(1_000, 14_000, 단계들)).toBe(1);
    expect(단계찾기(1_000, 14_000, [])).toBeNull();
  });

  it('단계 시작 시각이 있으면 그것으로 찾는다 — 끝난 때에 세션 정리가 끼어도 앞 단계로 밀리지 않는다', () => {
    // RUN 21057 DMA-UI-133 — cart_button 누르기(44.441초)는 2단계인데 끝에서 거꾸로 세면 1단계가 됐다
    const 시각 = (초: number) => new Date(Date.UTC(2026, 10, 7, 3, 48, 0) + 초 * 1000).toISOString();
    const 단계들 = [
      { seq: 1, durationMs: 5870, startedAt: 시각(38.5) },
      { seq: 2, durationMs: 2585, startedAt: 시각(44.37) },
      { seq: 3, durationMs: 2710, startedAt: 시각(46.96) },
    ];
    const 끝 = Date.parse(시각(54.321));
    expect(단계찾기(Date.parse(시각(44.441)), 끝, 단계들)).toBe(2);
    expect(단계찾기(Date.parse(시각(42.271)), 끝, 단계들)).toBe(1);
    expect(단계찾기(Date.parse(시각(30)), 끝, 단계들)).toBe(1);
    expect(단계찾기(Date.parse(시각(44.441)), 끝, 단계들.map(({ seq, durationMs }) => ({ seq, durationMs })))).toBe(1);
    // 건너뛴 단계는 시각이 없어도 나머지 시각으로 찾는다
    expect(단계찾기(Date.parse(시각(44.441)), 끝, [단계들[0]!, { seq: 2, durationMs: 0 }, { ...단계들[1]!, seq: 3 }])).toBe(3);
  });
});

describe('시각맞추기', () => {
  // 실행 21269 CAT-TP-001 의 단계 시작 시각이다. [게임 가이드] 그림은 VISION 시계로 16:09:54.381 에 찍혔고 그 시계가 서버보다 4,290ms 늦었다
  const 단계들 = (
    [
      ['CAT-FN-MENU-001', '09:53.830', 0], ['CAT-FN-MENU-001', '09:53.832', 282], ['CAT-FN-MENU-001', '09:54.116', 168], ['CAT-FN-MENU-002', '09:54.287', 147],
      ['CAT-FN-MENU-003', '09:54.435', 733], ['CAT-FN-MENU-003', '09:55.168', 817], ['CAT-FN-MENU-003', '09:55.986', 1198], ['CAT-FN-MENU-003', '09:57.184', 717],
      ['CAT-FN-MENU-003', '09:57.901', 766], ['CAT-FN-MENU-003', '09:58.668', 800], ['CAT-FN-MENU-003', '09:59.468', 1729], ['CAT-FN-MENU-003', '10:01.199', 0],
    ] as const
  ).map(([tcId, 분초, durationMs], i) => ({ seq: i + 1, tcId, durationMs, startedAt: `2026-12-08T16:${분초}Z` }));
  const 끝 = Date.parse('2026-12-08T16:10:02.615Z');
  const at = '2026-12-08T16:09:54.381Z';

  it('VISION 시계가 늦은 만큼 더해야 [게임 가이드] 그림이 그 창이 열려 있던 절차와 케이스로 간다. 차이가 0 이면 앞 케이스의 메뉴 화면으로 밀린다', () => {
    const 메뉴: 화면파일 = { file: 'main-menu', key: 'game:MainMenu', 글: '' };
    const 가이드: 화면파일 = { file: 'guide', key: 'game:MainMenu/MainMenu UI Canvas/GuideBook', 글: '' };
    const 점검 = 점검읽기({
      status: 'done',
      screens: [{ before: 'game key', at, status: 'done', issues: [], game: { scene: 'MainMenu', paths: ['/MainMenu UI Canvas', '/MainMenu UI Canvas/GuideBook'], visibleOnly: true } }],
    })!;
    const 붙은곳 = (시계차: number) =>
      [...프로시저화면줄들(시각맞추기(점검, 시계차), [{ tcId: 'CAT-FN-MENU-001', 파일들: [메뉴] }, { tcId: 'CAT-FN-MENU-002', 파일들: [메뉴] }, { tcId: 'CAT-FN-MENU-003', 파일들: [메뉴, 가이드] }], 끝, 단계들)]
        .flatMap(([tcId, 줄들]) => 줄들.map((x) => ({ tcId, step: x.step, key: x.key, at: x.at })));
    expect(붙은곳(4_290)).toEqual([{ tcId: 'CAT-FN-MENU-003', step: 10, key: 'game:MainMenu/MainMenu UI Canvas/GuideBook', at: '2026-12-08T16:09:58.671Z' }]);
    expect(붙은곳(0)).toEqual([{ tcId: 'CAT-FN-MENU-002', step: 4, key: 'game:MainMenu', at }]);
  });

  it('화면 수 상한에 걸린 시각도 같이 옮긴다', () => {
    const 걸린케이스 = (시계차: number) =>
      한도케이스(시각맞추기({ status: 'done', capped: { max: 400, at }, screens: [] }, 시계차), ['CAT-FN-MENU-001', 'CAT-FN-MENU-002', 'CAT-FN-MENU-003'], 끝, 단계들);
    expect(걸린케이스(4_290)).toEqual({ tcId: 'CAT-FN-MENU-003', max: 400 });
    expect(걸린케이스(0)).toEqual({ tcId: 'CAT-FN-MENU-002', max: 400 });
  });
});

describe('화면줄들', () => {
  it('못 찾은 화면은 unknown:<tcId>#<단계> 열쇠이고 찾은 파일이 다음 줄의 앞 파일이 된다', () => {
    const 줄 = 화면줄들(
      {
        status: 'done',
        screens: [
          화면({ at: '2026-11-07T00:00:01.000Z', locator: { using: 'id', value: 'order_button' } }),
          화면({ at: '2026-11-07T00:00:02.000Z', locator: { using: 'id', value: 'title' } }),
          화면({ at: '2026-11-07T00:00:03.000Z', before: 'actions' }),
        ],
      },
      'DMA-UI-031',
      앱파일들,
      Date.parse('2026-11-07T00:00:04.000Z'),
      [{ seq: 1, durationMs: 2500 }, { seq: 2, durationMs: 1000 }],
    );
    expect(줄.map((x) => x.key)).toEqual(['app:.MainActivity/order', 'app:.MainActivity/order', 'unknown:DMA-UI-031#2']);
  });

  it('옛 SDK PC 게임은 같은 장면 그림 모두에 있는 2단계 이상 경로를 단서에서 빼고, visibleOnly 면 그대로 쓴다 (실행 21266 EndingUI)', () => {
    const pc: 화면파일[] = [
      { file: 'hud', key: 'game:*/BossRoomHudCanvas', 글: '' },
      { file: 'ending', key: 'game:*/BossRoomHudCanvas/EndingUIRoot/EndingUI', 글: '' },
      { file: 'setting', key: 'game:MainMenu/MainMenu UI Canvas/SettingPanel', 글: '' },
    ];
    const 숨긴창 = ['/BossRoomHudCanvas', '/BossRoomHudCanvas/EndingUIRoot', '/BossRoomHudCanvas/EndingUIRoot/EndingUI'];
    const 줄들 = (visibleOnly?: true) =>
      화면줄들(
        점검읽기({
          status: 'done',
          screens: [
            { before: 'game key-down', at: '2026-12-08T00:00:01.000Z', status: 'done', issues: [], game: { scene: 'BossRoom1_2', paths: [...숨긴창, '/BossRoomHudCanvas/WaveRoot'], visibleOnly } },
            { before: 'game key-up', at: '2026-12-08T00:00:02.000Z', status: 'done', issues: [], game: { scene: 'BossRoom1_2', paths: 숨긴창, visibleOnly } },
            // 로딩 중이라 단서가 빈 줄은 늘 있는 경로를 정할 때 넣지 않는다
            { before: 'game key', at: '2026-12-08T00:00:02.500Z', status: 'done', issues: [], game: { scene: 'BossRoom1_2', paths: [], visibleOnly } },
            // 같은 장면 줄이 하나뿐이면 뺄 것을 정할 수 없어 그대로 쓴다
            { before: 'game click', at: '2026-12-08T00:00:03.000Z', status: 'done', issues: [], game: { scene: 'MainMenu', paths: ['/MainMenu UI Canvas', '/MainMenu UI Canvas/SettingPanel'], visibleOnly } },
          ],
        })!,
        'CAT-FN-PLANT-011',
        pc,
        Date.parse('2026-12-08T00:00:04.000Z'),
        [{ seq: 1, durationMs: 4000 }],
      ).map((x) => x.key);
    expect(줄들()).toEqual(['game:*/BossRoomHudCanvas', 'game:*/BossRoomHudCanvas', 'unknown:CAT-FN-PLANT-011#1', 'game:MainMenu/MainMenu UI Canvas/SettingPanel']);
    expect(줄들(true)).toEqual(['game:*/BossRoomHudCanvas/EndingUIRoot/EndingUI', 'game:*/BossRoomHudCanvas/EndingUIRoot/EndingUI', 'unknown:CAT-FN-PLANT-011#1', 'game:MainMenu/MainMenu UI Canvas/SettingPanel']);
  });

  it('VISION 이 글자 · 조작 요소가 보이는 경로만 실으면, 속이 빈 종료 팝업이 빠진 전투 그림은 HUD 로 가고 결과 글이 뜬 그림만 종료 팝업으로 간다 (실행 21269 EndingUI)', () => {
    const pc: 화면파일[] = [
      { file: 'hud', key: 'game:*/BossRoomHudCanvas', 글: '' },
      { file: 'ending', key: 'game:*/BossRoomHudCanvas/EndingUIRoot/EndingUI', 글: '' },
    ];
    const 그림 = (at: string, paths: string[]) => ({ before: 'game key', at, status: 'done', issues: [], game: { scene: 'BossRoom1_2', paths, visibleOnly: true } });
    const 전투 = ['/BossRoomHudCanvas', '/BossRoomHudCanvas/WaveRoot'];
    const 결과창 = ['/BossRoomHudCanvas/EndingUIRoot', '/BossRoomHudCanvas/EndingUIRoot/EndingUI', '/BossRoomHudCanvas/EndingUIRoot/EndingUI/Def'];
    const 점검 = 점검읽기({ status: 'done', screens: [그림('2026-12-08T16:11:00.000Z', 전투), 그림('2026-12-08T16:12:51.000Z', [...전투, ...결과창])] })!;
    expect(화면줄들(점검, 'CAT-FN-PLANT-016', pc, Date.parse('2026-12-08T16:12:53.000Z'), [{ seq: 1, durationMs: 173_000 }]).map((x) => x.key)).toEqual([
      'game:*/BossRoomHudCanvas',
      'game:*/BossRoomHudCanvas/EndingUIRoot/EndingUI',
    ]);
  });
});

describe('한도케이스', () => {
  it('처음 버린 화면의 때에 든 절차의 케이스다 — 절차가 없으면 첫 케이스', () => {
    const 단계들 = [
      { seq: 1, tcId: 'A-1', durationMs: 1_000, startedAt: '2026-11-25T01:00:00.000Z' },
      { seq: 2, tcId: 'A-2', durationMs: 1_000, startedAt: '2026-11-25T01:00:10.000Z' },
      { seq: 3, tcId: 'A-3', durationMs: 1_000, startedAt: '2026-11-25T01:00:20.000Z' },
    ];
    const 점검 = { status: 'done' as const, capped: { max: 400, at: '2026-11-25T01:00:12.000Z' }, screens: [] };
    expect(한도케이스(점검, ['A-1', 'A-2', 'A-3'], Date.parse('2026-11-25T01:00:30.000Z'), 단계들)).toEqual({ tcId: 'A-2', max: 400 });
    expect(한도케이스(점검, ['A-1', 'A-2'], 0, [])).toEqual({ tcId: 'A-1', max: 400 });
    expect(한도케이스(점검, ['A-1', 'A-3'], Date.parse('2026-11-25T01:00:30.000Z'), 단계들)).toEqual({ tcId: 'A-1', max: 400 });
    expect(한도케이스({ status: 'done', screens: [] }, ['A-1'], 0, 단계들)).toBeNull();
  });
});

describe('프로시저화면줄들', () => {
  it('찍은 시각이 든 절차의 케이스로 나누고 열쇠는 그 케이스의 화면 파일에서 찾는다', () => {
    const 나눔 = 프로시저화면줄들(
      {
        status: 'done',
        screens: [
          화면({ at: '2026-11-07T00:00:01.500Z', locator: { using: 'id', value: 'select_all' } }),
          화면({ at: '2026-11-07T00:00:03.500Z', locator: { using: 'id', value: 'title' } }),
          화면({ at: '2026-11-07T00:00:04.500Z', before: 'actions' }),
        ],
      },
      [
        { tcId: 'DMA-FN-101', 파일들: [앱파일들[0]!] },
        { tcId: 'DMA-FN-102', 파일들: [앱파일들[1]!] },
        { tcId: 'DMA-FN-103', 파일들: [] },
      ],
      Date.parse('2026-11-07T00:00:05.000Z'),
      [
        { seq: 1, durationMs: 1000, startedAt: '2026-11-07T00:00:01.000Z', tcId: 'DMA-FN-101' },
        { seq: 2, durationMs: 1000, startedAt: '2026-11-07T00:00:03.000Z', tcId: 'DMA-FN-102' },
        { seq: 3, durationMs: 1000, startedAt: '2026-11-07T00:00:04.000Z', tcId: 'DMA-FN-102' },
      ],
    );
    expect([...나눔].map(([t, 줄]) => [t, 줄.map((x) => x.key)])).toEqual([
      ['DMA-FN-101', ['app:.MainActivity/cart_list']],
      ['DMA-FN-102', ['app:.MainActivity/order', 'unknown:DMA-FN-102#3']],
      ['DMA-FN-103', []],
    ]);
  });
});
