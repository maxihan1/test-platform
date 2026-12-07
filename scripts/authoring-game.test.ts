// 게임 작성의 앞뒤 — 창 기록 저장본 · 게임 지도 · 조작 맵 받기, 훑은 창 중 바뀐 것만 올리기 · 못 본 창은 안 지우기 · 비밀번호 든 기록 막기, 게임 지도 요소 올리기, 화면만이 찾은 창이 다 덮였나 · 바뀐 창
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 게임올리기, 게임준비, 안다룬요소줄 } from './authoring-game.js';
import { 목록지문 } from './authoring-game-crawl.js';
import { 바뀐틀읽기, 화면만다덮음 } from './authoring-upload-reverse.js';

const 통로 = { 주소기지: 'http://admin:3000', 토큰: 't', 번호: 7 };
const 저장된창 = { state: '로그아웃', url: 'game:Login', name: 'Login', textFp: 'bb01', structFp: 'aa01', record: '# scene:Login\n- Button LoginButton\n## 정리\n로그인 창', crawledAt: '2026-10-20T01:00:00Z' };
const 웹화면 = { ...저장된창, url: '/login', record: '# https://shop/login' };

let 자료 = '';
let 부름: ReturnType<typeof vi.fn>;
// 길마다 답을 정해 두고 부른 순서를 남긴다
const 서버 = (답들: Record<string, { status: number; 몸?: unknown }>) => {
  부름 = vi.fn(async (url: string, init?: RequestInit) => {
    const 길 = `${init?.method ?? 'GET'} ${url.replace('http://admin:3000/api/authoring/requests/7', '')}`;
    const 답 = 답들[길] ?? { status: 404, 몸: {} };
    return new Response(답.status === 204 ? null : JSON.stringify(답.몸 ?? {}), { status: 답.status });
  });
  vi.stubGlobal('fetch', 부름);
};
const 보낸몸 = (길: string) =>
  (부름.mock.calls as [string, RequestInit][]).filter(([url, init]) => `${init.method ?? 'GET'} ${url.replace('http://admin:3000', '')}` === 길).map(([, init]) => JSON.parse(init.body as string));

beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'game-'));
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  rmSync(자료, { recursive: true, force: true });
});

describe('게임준비', () => {
  it('게임 창 기록만 game-kept/ 로 넣고 게임 지도 글을 game-map.txt 로, 조작 맵 글을 game-route.txt 로 받는다', async () => {
    서버({
      'GET /screens': { status: 200, 몸: { screens: [저장된창, 웹화면], links: [] } },
      'GET /game-map': { status: 200, 몸: { text: '# 기대값의 근거가 아니다\n## 게임 데이터 (DATA) — 0개' } },
      'GET /game-route': { status: 200, 몸: { text: '# 조작 맵 — 행 1개\n\n## 상태 설정 (SETUP) — 1행\n- zone:Town → /gm killall → state:몬스터 없음 · 확인\n' } },
    });

    await 게임준비(통로, 자료);

    expect(JSON.parse(readFileSync(join(자료, 'game-kept', 'index.json'), 'utf8'))).toEqual([
      { 상태: '로그아웃', 키: 'game:Login', 지문: 'aa01', 글자지문: 'bb01', 훑은날: '2026-10-20', 기록: '001.yml' },
    ]);
    expect(readFileSync(join(자료, 'game-kept', '001.yml'), 'utf8')).toContain('로그인 창');
    expect(readFileSync(join(자료, 'game-map.txt'), 'utf8')).toContain('기대값의 근거가 아니다');
    expect(readFileSync(join(자료, 'game-route.txt'), 'utf8')).toContain('- zone:Town → /gm killall → state:몬스터 없음 · 확인');
  });

  it('못 받으면 앞 실행이 남긴 저장본 · 지도 · 맵도 지워 낡은 것을 안 보인다 — 작성은 간다', async () => {
    mkdirSync(join(자료, 'game-kept'));
    writeFileSync(join(자료, 'game-kept', 'index.json'), '[]');
    writeFileSync(join(자료, 'game-map.txt'), '옛 지도');
    writeFileSync(join(자료, 'game-route.txt'), '옛 맵');
    서버({});

    await expect(게임준비(통로, 자료)).resolves.toBeUndefined();

    expect(existsSync(join(자료, 'game-kept'))).toBe(false);
    expect(existsSync(join(자료, 'game-map.txt'))).toBe(false);
    expect(existsSync(join(자료, 'game-route.txt'))).toBe(false);
  });
});

describe('게임올리기', () => {
  // 견주기 명령이 남긴 꼴 — 상태 · list.json 지문 · 창마다 같음 표시. 상태가 null 이면 견주기를 안 돌린 폴더다
  const 훑기 = (이름: string, 상태: string | null, 목록: unknown[], 기록들: Record<string, string>, 같음: string[] = [], 구역?: string) => {
    const 폴더 = join(자료, 'game-crawl', 이름);
    mkdirSync(폴더, { recursive: true });
    const 목록글 = JSON.stringify(목록);
    writeFileSync(join(폴더, 'list.json'), 목록글);
    if (상태 !== null) writeFileSync(join(폴더, 'game.json'), JSON.stringify({ 상태, 구역, 목록: 목록지문(목록글), 창: 같음.map((키) => ({ 키, 저장본: '같음' })) }));
    for (const [파일, 글] of Object.entries(기록들)) writeFileSync(join(폴더, 파일), 글);
    return 폴더;
  };
  const 로그인목록 = [
    { 주소: 'scene:Login', 이름: 'Login', 틀: 'scene:Login', 파일: '001.yml', 지문: 'aa01', 글자지문: 'bb01', 연곳: null },
    { 주소: '/Canvas/SignupPanel', 이름: '회원가입', 틀: '/Canvas/SignupPanel', 파일: '002.yml', 지문: 'aa02', 글자지문: 'bb02', 연곳: { 창: 'scene:Login', 버튼: 'SignupButton', 글자: '가입' } },
  ];
  const 기본답 = {
    'GET /screens': { status: 200, 몸: { screens: [저장된창], links: [] } },
    'PUT /screens': { status: 204 },
    'POST /screens/done': { status: 200, 몸: { deleted: 0, viewport: null } },
    'PUT /game-elements': { status: 204 },
  };

  it('자식이 같음으로 본 창은 안 올리고 바뀐 · 새 창만 올린 뒤 본 창을 알린다 — 못 본 창은 지우지 않는다', async () => {
    훑기('logout', '로그아웃', 로그인목록, { '001.yml': '# scene:Login', '002.yml': '# /Canvas/SignupPanel\n## 정리\n가입 창' }, ['game:Login']);
    서버({ ...기본답, 'GET /screens': { status: 200, 몸: { screens: [저장된창], links: [{ state: '로그아웃', fromUrl: 'game:Login', toUrl: 'game:Login/Canvas/SignupPanel', via: 'SignupButton 「가입」' }] } } });

    const [창줄] = await 게임올리기(통로, 자료, [], new Date('2026-10-23T00:00:00Z'));

    expect(창줄).toBe('게임 창 기록 저장: 본 창 2개 · 그대로라 재사용 1개 · 새로 저장 1개');
    expect(보낸몸('PUT /api/authoring/requests/7/screens')).toEqual([
      { state: '로그아웃', url: 'game:Login/Canvas/SignupPanel', name: '회원가입', textFp: 'bb02', structFp: 'aa02', record: '# /Canvas/SignupPanel\n## 정리\n가입 창', crawledAt: '2026-10-23T00:00:00.000Z', links: [] },
    ]);
    expect(보낸몸('POST /api/authoring/requests/7/screens/done')).toEqual([
      { seen: [{ state: '로그아웃', url: 'game:Login', name: 'Login' }, { state: '로그아웃', url: 'game:Login/Canvas/SignupPanel', name: '회원가입' }], complete: [] },
    ]);
  });

  it('같음 창에서 서버가 모르는 창으로 가는 연결이 생겼으면 기록 · 지문 · 훑은 때는 서버 것 그대로 두고 연결만 보태 다시 올린다', async () => {
    훑기('logout', '로그아웃', 로그인목록, { '002.yml': '# 가입' }, ['game:Login']);
    서버({ ...기본답, 'GET /screens': { status: 200, 몸: { screens: [저장된창], links: [{ state: '로그아웃', fromUrl: 'game:Login', toUrl: 'game:Login/Canvas/Old', via: 'OldButton' }] } } });

    const [창줄] = await 게임올리기(통로, 자료, []);

    expect(창줄).toBe('게임 창 기록 저장: 본 창 2개 · 그대로라 재사용 1개(연결만 보탬 1개) · 새로 저장 1개');
    expect(보낸몸('PUT /api/authoring/requests/7/screens')[0]).toEqual({
      state: '로그아웃', url: 'game:Login', name: 'Login', textFp: 'bb01', structFp: 'aa01', record: 저장된창.record, crawledAt: 저장된창.crawledAt,
      links: [{ toUrl: 'game:Login/Canvas/Old', via: 'OldButton' }, { toUrl: 'game:Login/Canvas/SignupPanel', via: 'SignupButton 「가입」' }],
    });
  });

  it('버튼으로 넘어가 첫 화면만 찍은 장면 줄은 그 장면에서 시작한 훑기 기록을 덮지 않는다', async () => {
    const 마을 = [
      { ...로그인목록[0], 주소: 'scene:Town', 이름: 'Town', 틀: 'scene:Town' },
      { ...로그인목록[1], 연곳: { 창: 'scene:Town', 버튼: 'SignupButton', 글자: '' } },
    ];
    const 메뉴 = [
      { ...로그인목록[0], 주소: 'scene:MainMenu', 이름: 'MainMenu', 틀: 'scene:MainMenu' },
      { ...로그인목록[0], 주소: 'scene:Town', 이름: 'Town', 틀: 'scene:Town', 파일: '002.yml', 지문: 'cc02', 연곳: { 창: 'scene:MainMenu', 버튼: 'Play', 글자: '' } },
    ];
    훑기('a-town', '로그아웃', 마을, { '001.yml': '# scene:Town\n## 정리\n마을', '002.yml': '# 가입' });
    훑기('b-menu', '로그아웃', 메뉴, { '001.yml': '# scene:MainMenu', '002.yml': '# scene:Town 얕게' });
    서버(기본답);

    await 게임올리기(통로, 자료, [], new Date('2026-10-23T00:00:00Z'));

    const 마을창 = (보낸몸('PUT /api/authoring/requests/7/screens') as { url: string; record: string; links: unknown[] }[]).find((c) => c.url === 'game:Town');
    expect(마을창).toMatchObject({ record: '# scene:Town\n## 정리\n마을', links: [{ toUrl: 'game:Town/Canvas/SignupPanel', via: 'SignupButton' }] });
  });

  it('장소 훑기 폴더는 시작 화면을 장소 기록 열쇠(game:<장면>/zone:<구역>)로 올린다', async () => {
    훑기('zone-Town', '로그인:일반 회원', [{ ...로그인목록[0], 주소: 'scene:World', 틀: 'scene:World' }], { '001.yml': '# scene:World\n## 정리\n마을 — 상인 NPC' }, [], 'Town');
    서버(기본답);

    await 게임올리기(통로, 자료, [], new Date('2026-10-23T00:00:00Z'));

    expect((보낸몸('PUT /api/authoring/requests/7/screens') as { url: string }[]).map((c) => c.url)).toEqual(['game:World/zone:Town']);
  });

  it('견주기 뒤에 같은 폴더를 다시 훑었으면(목록 지문이 다르다) 낡은 상태로 올리지 않는다', async () => {
    const 폴더 = 훑기('a', '로그아웃', 로그인목록, { '001.yml': '# x', '002.yml': '# y' });
    writeFileSync(join(폴더, 'list.json'), JSON.stringify(로그인목록.slice(0, 1)));
    서버(기본답);

    expect((await 게임올리기(통로, 자료, []))[0]).toBe('게임 창 기록 저장: 견주기를 마친 훑기 폴더가 없어 건너뜀(폴더 1개)');
  });

  it('견주기를 안 한 폴더(game.json 상태 없음)는 건너뛴다', async () => {
    훑기('logout', null, 로그인목록, {});
    서버(기본답);

    expect((await 게임올리기(통로, 자료, []))[0]).toBe('게임 창 기록 저장: 견주기를 마친 훑기 폴더가 없어 건너뜀(폴더 1개)');
    expect(보낸몸('PUT /api/authoring/requests/7/screens')).toEqual([]);
  });

  it('기록에 테스트 계정 비밀번호가 들어 있으면 하나도 안 올린다', async () => {
    훑기('login', '로그인:일반 회원', 로그인목록, { '001.yml': '# scene:Login\n- InputField Pw "Secret!123"', '002.yml': '# 가입' });
    서버(기본답);

    expect((await 게임올리기(통로, 자료, ['Secret!123']))[0]).toBe('게임 창 기록 저장: 기록에 테스트 계정 비밀번호가 들어 있어 올리지 않음');
    expect(보낸몸('PUT /api/authoring/requests/7/screens')).toEqual([]);
    expect(보낸몸('POST /api/authoring/requests/7/screens/done')).toEqual([]);
  });

  it('게임 지도 요소 파일을 그대로 올리고 서버가 틀린 자리를 말하면 줄에 싣는다', async () => {
    const 요소 = { elements: [{ kind: 'DATA', key: 'item:sword_long', name: '장검', value: { 공격력: 14 }, reqIds: ['REQ-ITEM-001'] }], remove: ['item:old'] };
    writeFileSync(join(자료, 'game-elements.json'), JSON.stringify(요소));
    서버(기본답);

    expect((await 게임올리기(통로, 자료, []))[1]).toBe('게임 지도: 요소 1개 올림 · 1개 지움');
    expect(보낸몸('PUT /api/authoring/requests/7/game-elements')).toEqual([요소]);

    서버({ ...기본답, 'PUT /game-elements': { status: 400, 몸: { error: 'BAD_ELEMENT', detail: 'elements.0.key' } } });
    expect((await 게임올리기(통로, 자료, []))[1]).toBe('게임 지도: 못 올림 — 서버 400 (elements.0.key)');
  });

  it('게임 지도 요소 파일이 없거나 비밀번호가 들었으면 안 올리고 줄에 적는다', async () => {
    서버(기본답);
    expect((await 게임올리기(통로, 자료, []))[1]).toBe('게임 지도: game-elements.json 이 없어 안 올림');

    writeFileSync(join(자료, 'game-elements.json'), JSON.stringify({ elements: [{ kind: 'STATE', key: 'state:x', name: 'Secret!123' }] }));
    expect((await 게임올리기(통로, 자료, ['Secret!123']))[1]).toBe('게임 지도: 테스트 계정 비밀번호가 들어 있어 안 올림');
    expect(보낸몸('PUT /api/authoring/requests/7/game-elements')).toEqual([]);
  });

  it('JSON 원문에서 이스케이프로 숨은 비밀번호도 푼 값으로 보고 막는다', async () => {
    서버(기본답);
    writeFileSync(join(자료, 'game-elements.json'), '{"elements":[{"kind":"STATE","key":"state:x","name":"a","value":{"메모":"Se\\u0063ret\\"9"}}]}');

    expect((await 게임올리기(통로, 자료, ['Secret"9']))[1]).toBe('게임 지도: 테스트 계정 비밀번호가 들어 있어 안 올림');
    expect(보낸몸('PUT /api/authoring/requests/7/game-elements')).toEqual([]);
  });
});

describe('안다룬요소줄', () => {
  const 케이스글 = (tcId: string, 요소: string) => `export const spec = defineCase({ tcId: '${tcId}', name: '이름', platforms: ['android'], ${요소} params: null, expected: null });\n`;
  const 차리기 = (케이스들: Record<string, string>) => {
    writeFileSync(join(자료, 'game-map.txt'), '# 게임 지도 — 요소 2개\n\n## 월드 (WORLD) — 2개\n- zone:Town · 마을 · 서버 값 대조 전 · 거친 케이스 없음\n- zone:Field · 들판 · 서버 값 대조 전 · 거친 케이스 없음\n');
    writeFileSync(join(자료, 'game-elements.json'), JSON.stringify({ elements: [{ kind: 'DATA', key: 'item:sword_long', name: '장검' }], remove: ['zone:Field'] }));
    const 폴더 = join(자료, 'tests', 'ash');
    mkdirSync(폴더, { recursive: true });
    for (const [이름, 글] of Object.entries(케이스들)) writeFileSync(join(폴더, 이름), 글);
    return 폴더;
  };

  it('지도 열쇠 가운데 어느 케이스도 안 적은 것만 센다 — 이번에 지운 열쇠는 빼고 · 케이스가 아닌 파일은 안 본다', () => {
    const 폴더 = 차리기({ 'ASH-FN-001.spec.ts': 케이스글('ASH-FN-001', "elements: ['item:sword_long'],"), 'notes.ts': "export const elements = ['zone:Town'];\n" });
    expect(안다룬요소줄(자료, 폴더, [])).toEqual(['게임 지도: 아직 안 다룬 요소 1개 / 2개 — zone:Town']);
  });

  it('모두 다뤘으면 그렇게 적고 · 지도가 비면 줄이 없다', () => {
    const 폴더 = 차리기({ 'ASH-FN-001.spec.ts': 케이스글('ASH-FN-001', "elements: ['item:sword_long', 'zone:Town'],") });
    expect(안다룬요소줄(자료, 폴더, [])).toEqual(['게임 지도: 요소 2개를 모두 케이스가 다룸']);
    expect(안다룬요소줄(join(자료, '없음'), 폴더, [])).toEqual([]);
  });

  it('하위 폴더의 케이스도 다룬 것으로 센다 — 스캐너가 하위 폴더까지 읽는다', () => {
    const 폴더 = 차리기({});
    mkdirSync(join(폴더, 'enhance'));
    writeFileSync(join(폴더, 'enhance', 'ASH-FN-002.spec.ts'), 케이스글('ASH-FN-002', "elements: ['item:sword_long', 'zone:Town'],"));
    expect(안다룬요소줄(자료, 폴더, [])).toEqual(['게임 지도: 요소 2개를 모두 케이스가 다룸']);
  });

  it('열쇠에 계정 비밀번호가 섞였으면 열쇠를 적지 않는다', () => {
    const 폴더 = 차리기({});
    expect(안다룬요소줄(자료, 폴더, ['sword_long'])).toEqual(['게임 지도: 아직 안 다룬 요소 2개 / 2개 — 열쇠에 테스트 계정 비밀번호가 들어 있어 안 적음']);
  });
});

describe('화면만다덮음 · 바뀐틀읽기 — 게임', () => {
  const 목록 = [
    { 주소: 'scene:World', 이름: 'World', 틀: 'scene:World', 파일: '001.yml', 지문: 'aa01', 글자지문: 'bb01', 연곳: null },
    { 주소: '/Canvas/InventoryPanel', 이름: '가방', 틀: '/Canvas/InventoryPanel', 파일: '002.yml', 지문: 'aa02', 글자지문: 'bb02', 연곳: { 창: 'scene:World', 버튼: 'BagButton', 글자: '가방' } },
  ];
  const 차리기 = (덮은: string[], 견주기 = true, 바뀐: string[] = []) => {
    const 폴더 = join(자료, 'game-crawl', 'login');
    mkdirSync(폴더, { recursive: true });
    const 목록글 = JSON.stringify(목록);
    writeFileSync(join(폴더, 'list.json'), 목록글);
    if (견주기) writeFileSync(join(폴더, 'game.json'), JSON.stringify({ 상태: '로그인:일반 회원', 목록: 목록지문(목록글), 창: 바뀐.map((키) => ({ 키, 저장본: '바뀜' })) }));
    writeFileSync(join(자료, 'covered.json'), JSON.stringify(덮은));
  };

  it('훑은 창이 전부 테스트가 이미 확인한 창이면 그 장수다', () => {
    차리기(['game:World', 'game:World/Canvas/InventoryPanel']);
    expect(화면만다덮음(자료, true)).toBe(2);
  });

  it('덮지 않은 창이 있거나 견주기를 마친 폴더가 없으면 null — 웹 크롤 목록은 게임에서 안 본다', () => {
    차리기(['game:World']);
    expect(화면만다덮음(자료, true)).toBeNull();
    rmSync(join(자료, 'game-crawl'), { recursive: true });
    차리기(['game:World', 'game:World/Canvas/InventoryPanel'], false);
    expect(화면만다덮음(자료, true)).toBeNull();
    mkdirSync(join(자료, 'crawl'));
    writeFileSync(join(자료, 'crawl', 'list.json'), JSON.stringify([{ 주소: 'http://x/a', 틀: '/a', 덮음: true }]));
    expect(화면만다덮음(자료, true)).toBeNull();
    expect(화면만다덮음(자료, false)).toBe(1);
  });

  it('글자도 버튼도 없는 창 기록은 화면이 아니라 안 센다 — 기록 파일이 없는 창은 센다', () => {
    const 폴더 = join(자료, 'game-crawl', 'login');
    mkdirSync(폴더, { recursive: true });
    const 바람 = { 주소: '/WindZone', 이름: 'WindZone', 틀: '/WindZone', 파일: '003.yml', 지문: 'aa03', 글자지문: 'bb03', 연곳: { 창: 'scene:World', 버튼: 'Start', 글자: '' } };
    const 목록글 = JSON.stringify([...목록, 바람]);
    writeFileSync(join(폴더, 'list.json'), 목록글);
    writeFileSync(join(폴더, 'game.json'), JSON.stringify({ 상태: '로그인:일반 회원', 목록: 목록지문(목록글), 창: [] }));
    writeFileSync(join(폴더, '003.yml'), '# /WindZone\n# 연 곳: scene:World 의 Start\n');
    writeFileSync(join(자료, 'covered.json'), JSON.stringify(['game:World', 'game:World/Canvas/InventoryPanel']));
    expect(화면만다덮음(자료, true)).toBe(2);
  });

  it('장소 기록은 덮은 목록에 오르지 않아 안 센다 — 창이 다 덮였으면 그 장수다', () => {
    const 폴더 = join(자료, 'game-crawl', 'zone-Town');
    mkdirSync(폴더, { recursive: true });
    const 목록글 = JSON.stringify(목록.slice(0, 1));
    writeFileSync(join(폴더, 'list.json'), 목록글);
    writeFileSync(join(폴더, 'game.json'), JSON.stringify({ 상태: '로그인:일반 회원', 구역: 'Town', 목록: 목록지문(목록글), 창: [] }));
    차리기(['game:World', 'game:World/Canvas/InventoryPanel']);
    expect(화면만다덮음(자료, true)).toBe(2);
  });

  it('바뀐 창은 견주기 명령이 바뀜으로 찍은 열쇠다 — 견주기를 마친 폴더가 없으면 null', () => {
    expect(바뀐틀읽기(자료, true)).toBeNull();
    차리기([], true, ['game:World/Canvas/InventoryPanel']);
    expect(바뀐틀읽기(자료, true)).toEqual(new Set(['game:World/Canvas/InventoryPanel']));
    expect(바뀐틀읽기(자료, false)).toBeNull();
  });
});
