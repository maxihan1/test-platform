// 앱 준비 도우미 검사 — 준비 도우미 근거(불러 본 기록 · 확인된 데이터 세팅 행)와 도우미 경로(가이드 · 앱 조작 맵)
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { API도우미들, 도우미읽기, 앱부르는경로들, 준비부름들 } from './authoring-check-app-helpers.js';
import { 가이드밖경로, 경로칸, 근거도우미들, 근거없는준비, 세팅줄없는준비, 아는경로들, 앱준비결과 } from './authoring-check-app-prep.js';

let 자료 = '';
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'app-prep-'));
});
afterEach(() => rmSync(자료, { recursive: true, force: true }));

const 맵 = [
  '## 데이터 세팅 (SETUP) — 3줄',
  '- 다른 계정이 API 로 글 올리기 → 남의 글 있음 → app:.StatusActivity/글 상세 · 확인 · 도우미 남의글올리기(request, 글) · ⚠ 먼저 팔로우',
  '- 알림 만들기 → 알림 있음 → app:.MainActivity/알림 · 다시 확인 · 도우미 알림만들기',
  '- 신고 만들기 → 신고 있음 → app:.AdminActivity/신고 · 진행 불가 — 관리 API 없음 · 도우미 신고만들기',
  '## API (API) — 1줄',
  '- app:.MainActivity/알림 → GET /api/v1/notifications · 확인',
].join('\n');

describe('준비부름들', () => {
  it('첫 인자가 request · admin 인 맨이름 부르기만 — 속성 부르기 · 화살표 함수 · 다른 첫 인자는 아니다', () => {
    const 글 = [
      "test.case('가', async ({ request, admin, driver }) => {",
      "  await 글올리기(request, '가');",
      '  await 신고만들기(admin);',
      '  await request.get("/x");',
      '  await 화면.열기(request);',
      '  await 로그인(driver, request);',
      '  const f = async (request) => request;',
      '});',
    ].join('\n');
    expect(준비부름들(글)).toEqual([{ 이름: '글올리기', 줄: 2 }, { 이름: '신고만들기', 줄: 3 }]);
  });
});

describe('근거없는준비', () => {
  it('확인된 데이터 세팅 행 · 던지지 않은 불러 본 기록은 근거이고, 다시 확인 · 진행 불가 행과 던진 기록은 아니다', () => {
    writeFileSync(join(자료, 'app-route.txt'), 맵);
    mkdirSync(join(자료, 'app-state'));
    writeFileSync(join(자료, 'app-state', '20261204000000000-글올리기.json'), JSON.stringify({ 함수: '글올리기', 인자: [], 걸린ms: 3, 값: 200 }));
    writeFileSync(join(자료, 'app-state', '20261204000000001-팔로우.json'), JSON.stringify({ 함수: '팔로우', 인자: [], 걸린ms: 3, 오류: '404' }));
    const 근거 = 근거도우미들(자료);
    expect([...근거].sort()).toEqual(['글올리기', '남의글올리기'].sort());
    const 케이스 = { 경로: 'tests/mta/a.spec.ts', 글: ['await 남의글올리기(request, 1);', 'await 글올리기(request);', 'await 알림만들기(request);', 'await 팔로우(request);', 'await 팔로우(request);'].join('\n') };
    const 도우미 = new Set(['남의글올리기', '글올리기', '알림만들기', '팔로우']);
    expect(근거없는준비([{ 경로: 'tests/mta/b.spec.ts', 글: 'await traced(request, 1);' }], 근거, 'mta', (x) => 도우미.has(x))).toEqual([]);
    expect(근거없는준비([케이스], 근거, 'mta', (x) => 도우미.has(x))).toEqual([
      expect.stringMatching(/^tests\/mta\/a\.spec\.ts:3 알림만들기 — .*authoring-app-state\.ts mta 알림만들기/),
      expect.stringMatching(/^tests\/mta\/a\.spec\.ts:4 팔로우 — /),
    ]);
  });

  it('이번 작성이 app-route.json 에 적은 데이터 세팅 행은 체크포인트로 받은 맵에 들어와도 근거가 아니다', () => {
    writeFileSync(join(자료, 'app-route.txt'), 맵);
    writeFileSync(join(자료, 'app-route.json'), JSON.stringify({ rows: [{ kind: 'SETUP', fromKey: '-', action: '다른 계정이 API 로 글 올리기', status: 'OK', helper: '남의글올리기(request, 글)' }] }));
    expect(근거도우미들(자료).size).toBe(0);
  });

  it('자료 폴더에 맵 · 기록이 없으면 근거가 없다', () => {
    expect(근거도우미들(자료).size).toBe(0);
  });
});

describe('경로칸', () => {
  it('바뀌는 칸은 * 이고 주소 앞 · 물음표 뒤는 뺀다', () => {
    expect(경로칸('/api/v1/accounts/${id}/follow?x=1')).toEqual(['api', 'v1', 'accounts', '*', 'follow']);
    expect(경로칸('https://m.example.com/api/v1/statuses/:id')).toEqual(['api', 'v1', 'statuses', '*']);
    expect(경로칸('/api/v1/statuses/{id}')).toEqual(['api', 'v1', 'statuses', '*']);
    expect(경로칸('/api/v1/statuses/109876543210')).toEqual(['api', 'v1', 'statuses', '*']);
    expect(경로칸('code')).toBeNull();
  });
});

describe('가이드밖경로', () => {
  it('가이드 요약 · 가이드 원본 첨부 · 받은 맵 API 줄 · 이번 줄 API 줄에 있는 경로는 지나고 없는 경로는 짚는다', () => {
    writeFileSync(join(자료, 'app-route.txt'), 맵);
    mkdirSync(join(자료, 'guide'));
    writeFileSync(join(자료, 'guide', 'api.txt'), '글 올리기: POST https://m.example.com/api/v1/statuses\n팔로우: POST /api/v1/accounts/:id/follow');
    writeFileSync(join(자료, 'app-route.json'), JSON.stringify({ rows: [{ kind: 'API', fromKey: 'app:.A/b', action: 'DELETE /api/v1/statuses/:n' }] }));
    const 아는 = 아는경로들(자료, '- 신고는 `POST /api/v1/reports` 로 만든다');
    const 도우미 = {
      경로: 'tests/mta/helpers/data.helper.ts',
      글: [
        "export const a = (request) => request.post('/api/v1/statuses', {});",
        'export const b = (request, id) => request.post(`/api/v1/accounts/${id}/follow`);',
        "export const c = (admin) => admin.post('/api/v1/reports');",
        'export const d = (request) => request.get("/api/v1/notifications?limit=5");',
        'export const e = (request, id) => request.delete(`/api/v1/statuses/${id}`);',
        "export const f = (admin) => admin.post('/api/v1/admin/accounts/1/action');",
        "export const g = (driver) => driver.url('/x');",
        "export const h = (req) => req.post('/api/v9/guessed');",
        'export const i = (req, base) => req.get(`${base}/api/v1/statuses`);',
      ].join('\n'),
    };
    expect(가이드밖경로([도우미], 아는)).toEqual([
      expect.stringMatching(/^tests\/mta\/helpers\/data\.helper\.ts:6 \/api\/v1\/admin\/accounts\/1\/action — /),
      expect.stringMatching(/:8 \/api\/v9\/guessed — /),
    ]);
  });

  it('가이드 글의 날짜 · 한 칸짜리 · 끝 문장 부호는 아는 경로로 안 친다', () => {
    const 아는 = 아는경로들(자료, '2026/12/04 기준. 신고는 /api/v1/reports. 그리고 and/or 도.');
    expect(아는).toEqual([['api', 'v1', 'reports']]);
    expect(가이드밖경로([{ 경로: 'h.ts', 글: "request.post('/foo/bar')" }], 아는)).toHaveLength(1);
  });
});

// 계정을 첫 인자로 받고 감싼 함수로 API 를 부르는 도우미(MTA 다시 작성 PR #1058 의 형태)
const 계정도우미 = [
  "async function 한번부르기(토큰, 방법, 경로) { return fetch(new URL(경로, 'https://m.example.com'), { method: 방법 }); }",
  "export async function api(누구, 방법, 경로, 본문) { return 한번부르기('t', 방법, 경로); }",
  "export function 글쓰기(누구, 본문) { return api(누구, 'POST', '/api/v1/statuses', { status: 본문 }); }",
  "export const 팔로우 = (누구, 사용자명) => 관계변경(누구, 사용자명, 'follow');",
  "async function 관계변경(누구, 사용자명, 동작) { return api(누구, 'POST', `/api/v1/accounts/${사용자명}/${동작}`); }",
  'export function 계정꺼내기(아이디, 암호) { return { 아이디, 암호 }; }',
  "export async function 글기다리기(driver, 누구) { return api(누구, 'GET', '/api/v1/timelines/home'); }",
  'export const 요청으로 = (request, 길) => request.get(길);',
  "const 안 = (누구) => api(누구, 'GET', '/api/v9/guessed');",
  'export { 안 as 바깥 };',
  "export const 내정보 = (누구) => fetch(new URL('/api/v1/accounts/verify_credentials', 'https://m.example.com'));",
].join('\n');

describe('API도우미들', () => {
  it('직접 부르거나 다른 도우미를 거쳐 API 를 부르는 내보낸 함수만 — driver 를 받는 것 · API 를 안 부르는 것 · 안 내보낸 것은 아니다', () => {
    const 이름들 = API도우미들([
      { 경로: 'tests/mta/helpers/api.helper.ts', 글: 계정도우미 },
      { 경로: 'tests/mta/helpers/low.ts', 글: "export const 낮은 = (누구) => fetch('/api/v1/markers');" },
      { 경로: 'tests/mta/helpers/flow.helper.ts', 글: 'export const 높은 = (누구) => 낮은(누구);\nexport const 길이글 = (n) => "가".repeat(n);' },
    ]);
    expect([...이름들].sort()).toEqual(['api', '글쓰기', '내정보', '높은', '바깥', '요청으로', '팔로우'].sort());
  });
});

// 디바이스 객체를 받거나 함수를 돌려주거나 방법 글자 없이 감싼 함수로 부르는 도우미(code-review 가 MTA · DMA 형태로 짚은 것)
const 형태도우미 = [
  "import type { 홈화면 } from '../pages/home.page.js';",
  "import { type 앱 } from '@platform/kit';",
  "import { type 계정, api } from './api.helper.js';",
  "export function 켜기(아이디칸: string, 암호칸: string) { return async (params: Record<string, string>) => api({ 아이디: params[아이디칸]!, 암호: params[암호칸]! }, 'GET', '/api/v1/apps'); }",
  "export async function 화면뒤글(홈: 홈화면, 누구: 계정) { await api(누구, 'GET', '/api/v1/timelines/home'); await 홈.다시그리기(); }",
  "export async function 앱으로(앱손: 앱, 누구: 계정) { return api(누구, 'GET', '/api/v1/markers'); }",
  "export const 둘다 = (request: unknown, driver: 앱) => api({ 아이디: '', 암호: '' }, 'GET', '/api/v1/statuses');",
  "async function 부르기(통: Map<string, string>, 경로: string) { return fetch(new URL(경로, 'https://m.example.com')); }",
  "export const 로그인 = (누구: 계정) => 부르기(new Map(), '/auth/sign_in');",
  "export const 첫화면 = () => fetch(new URL('/', 'https://m.example.com'));",
].join('\n');

describe('도우미읽기 — 디바이스 없이 부를 수 있는 것만 대상이다', () => {
  const 읽은 = 도우미읽기([
    { 경로: 'tests/mta/helpers/api.helper.ts', 글: 계정도우미 },
    { 경로: 'tests/mta/helpers/flow.helper.ts', 글: 형태도우미 },
  ]);

  it('화면 객체 · kit 타입 · driver 를 받는 도우미와 함수를 돌려주기만 하는 도우미는 대상이 아니다', () => {
    expect([...읽은.디바이스].sort()).toEqual(['글기다리기', '둘다', '앱으로', '화면뒤글'].sort());
    for (const 이름 of ['켜기', '화면뒤글', '앱으로', '둘다']) expect(읽은.대상.has(이름), 이름).toBe(false);
    for (const 이름 of ['로그인', '첫화면', '글쓰기']) expect(읽은.대상.has(이름), 이름).toBe(true);
  });

  it('API 를 부른다고 가린 함수에 넘긴 경로는 방법 글자가 없어도 보고, 칸이 없는 경로는 안 짚는다', () => {
    expect(앱부르는경로들(형태도우미).map((x) => x.주소)).not.toContain('/auth/sign_in');
    expect(앱부르는경로들(형태도우미, 읽은.부른다).map((x) => x.주소)).toContain('/auth/sign_in');
    const 밖 = 가이드밖경로([{ 경로: 'tests/mta/helpers/flow.helper.ts', 글: 형태도우미 }], [['api', 'v1', '*'], ['api', 'v1', 'timelines', 'home']], null, 읽은.부른다);
    expect(밖).toEqual([expect.stringMatching(/:9 \/auth\/sign_in — /)]);
  });
});

describe('준비부름들 — API 를 부르는 도우미', () => {
  it('이름을 변경해 가져온 도우미는 원래 이름으로 본다', () => {
    const 글 = "import { 글쓰기 as 글적기 } from './helpers/api.helper.js';\nawait 글적기(나, '가');\nawait 글쓰기(나, '나');";
    expect(준비부름들(글, new Set(['글쓰기']))).toEqual([{ 이름: '글쓰기', 줄: 2 }, { 이름: '글쓰기', 줄: 3 }]);
  });

  it('첫 인자와 상관없이 API 도우미 부르기를 보고, 도우미 파일을 통째로 가져온 이름으로 부른 것도 본다', () => {
    const 글 = [
      "import * as 도 from './helpers/api.helper.js';",
      "test.case('가', async ({ driver, params }) => {",
      '  const 나 = 계정꺼내기(params.loginId, params.loginPassword);',
      "  await 글쓰기(나, '가');",
      "  await 도.팔로우(나, 'x');",
      '  await 프로필.팔로우();',
      '});',
    ].join('\n');
    expect(준비부름들(글, new Set(['글쓰기', '팔로우']))).toEqual([{ 이름: '글쓰기', 줄: 4 }, { 이름: '팔로우', 줄: 5 }]);
  });
});

describe('근거없는준비 — 이번 작성이 넣은 부르기만', () => {
  it('기준 글에 이미 있던 부르기는 안 보고 신규 부르기만 짚는다', () => {
    const 케이스 = { 경로: 'tests/mta/MTA-TP-001.spec.ts', 글: "await 글쓰기(나, '가');\nawait 팔로우(나, 'x');" };
    const API = new Set(['글쓰기', '팔로우']);
    const 인가 = (): boolean => true;
    expect(근거없는준비([케이스], new Set(), 'mta', 인가, API)).toHaveLength(2);
    expect(근거없는준비([케이스], new Set(), 'mta', 인가, API, new Map([[케이스.경로, "await 글쓰기(나, '나');"]]))).toEqual([expect.stringMatching(/:2 팔로우 — .*\$loginId/)]);
    expect(근거없는준비([케이스], new Set(['팔로우']), 'mta', 인가, API, new Map([[케이스.경로, "await 글쓰기(나, '나');"]]))).toEqual([]);
  });
});

describe('앱부르는경로들', () => {
  it('HTTP 방법 글자와 같이 넘긴 경로 · new URL · fetch · 메서드 부르기의 경로를 본다', () => {
    expect(앱부르는경로들(계정도우미).map((x) => x.주소)).toEqual(['/api/v1/statuses', '/api/v1/accounts/${사용자명}/${동작}', '/api/v1/timelines/home', '/api/v9/guessed', '/api/v1/accounts/verify_credentials']);
    expect(앱부르는경로들("request.post('/api/a', {});\nfetch(`${base}/api/b`);\nmap.get('키');\n제목('GET', '글자');").map((x) => `${String(x.줄)}:${x.주소}`)).toEqual(['1:/api/a', '2:${base}/api/b']);
  });

  it('기준 글에 이미 있던 경로는 안 보고 신규 경로만 짚는다', () => {
    const 아는 = 아는경로들(자료, '글 쓰기: POST /api/v1/statuses');
    const 도우미 = { 경로: 'tests/mta/helpers/api.helper.ts', 글: 계정도우미 };
    expect(가이드밖경로([도우미], 아는)).toHaveLength(4);
    const 기준 = new Map([[도우미.경로, "api(누구, 'GET', '/api/v1/timelines/home');\napi(누구, 'POST', `/api/v1/accounts/${id}/follow`);\nfetch(new URL('/api/v1/accounts/verify_credentials', x));"]]);
    expect(가이드밖경로([도우미], 아는, 기준)).toEqual([expect.stringMatching(/:9 \/api\/v9\/guessed — /)]);
  });
});

describe('앱준비결과', () => {
  const 트리만들기 = (): string => {
    const 트리 = join(자료, '트리');
    mkdirSync(join(트리, 'tests', 'mta', 'helpers'), { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mta', 'helpers', 'api.helper.ts'), 계정도우미);
    writeFileSync(join(트리, 'tests', 'mta', 'helpers', 'flow.helper.ts'), 형태도우미);
    // 둘다 는 첫 인자가 request 여도 driver 를 받아 불러 볼 수 없고, 켜기 는 함수를 돌려줄 뿐이라 근거를 안 본다
    writeFileSync(join(트리, 'tests', 'mta', 'MTA-TP-001.spec.ts'), "await 글쓰기(나, '가');\nawait 팔로우(나, 'x');\nawait 둘다(request, driver);\nconst 켬 = 켜기('loginId', 'loginPassword');");
    writeFileSync(join(트리, 'docs', 'cases', 'MTA.guide.md'), '글 쓰기: POST /api/v1/statuses');
    return 트리;
  };
  const 바뀐 = ['tests/mta/MTA-TP-001.spec.ts', 'tests/mta/helpers/api.helper.ts'];

  it('신규 파일의 API 도우미 부르기와 경로를 짚고, 불러 본 기록이 생기면 근거는 Pass 다', () => {
    const 트리 = 트리만들기();
    const [근거, 경로] = 앱준비결과(트리, 바뀐, 'mta', 'MTA', 자료, () => new Map());
    expect(근거).toMatchObject({ 이름: '앱 준비 도우미 근거', ok: false });
    expect(근거!.줄들.map((l) => l.split(' ')[1])).toEqual(['글쓰기', '팔로우']);
    expect(경로).toMatchObject({ 이름: '앱 준비 도우미 경로', ok: false });
    expect(경로!.줄들).toHaveLength(4);
    mkdirSync(join(자료, 'app-state'));
    for (const 함수 of ['글쓰기', '팔로우']) writeFileSync(join(자료, 'app-state', `20261204000000000-${함수}.json`), JSON.stringify({ 함수, 인자: [], 걸린ms: 1, 값: 1 }));
    expect(앱준비결과(트리, 바뀐, 'mta', 'MTA', 자료, () => new Map())[0]).toMatchObject({ ok: true, 줄들: [] });
  });

  it('기획서 확정 항목에 적힌 경로는 가이드 · 맵에 없어도 지난다. 확인 필요 항목 · 깨진 기획서 파일은 경로를 안 준다 (AHI-F2-06)', () => {
    const 트리 = 트리만들기();
    const 경로줄들 = () => 앱준비결과(트리, 바뀐, 'mta', 'MTA', 자료, () => new Map())[1]!.줄들;
    const 기획서 = (status: string) =>
      writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [{ reqId: 'MTA-REQ-001', text: '홈 타임라인은 GET /api/v1/timelines/home 으로 읽는다', basis: [], status }] }));
    const 처음 = 경로줄들();
    expect(처음.some((l) => l.includes('/api/v1/timelines/home'))).toBe(true);
    기획서('NEEDS_CHECK');
    expect(경로줄들()).toEqual(처음);
    기획서('CONFIRMED');
    expect(경로줄들()).toEqual(처음.filter((l) => !l.includes('/api/v1/timelines/home')));
    writeFileSync(join(자료, 'prd-current.json'), '{ 깨짐');
    expect(경로줄들()).toEqual(처음);
  });

  it('가이드 · 맵 경로가 하나도 없으면 기획서 확정 항목 경로가 있어도 경로 줄은 경고로만 낸다 (AHI-F2-06)', () => {
    const 트리 = 트리만들기();
    writeFileSync(join(트리, 'docs', 'cases', 'MTA.guide.md'), '화면 그림만 첨부했다');
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [{ reqId: 'MTA-REQ-001', text: '홈 타임라인은 GET /api/v1/timelines/home 으로 읽는다', basis: [], status: 'CONFIRMED' }] }));
    expect(앱준비결과(트리, 바뀐, 'mta', 'MTA', 자료, () => new Map())[1]).toMatchObject({ 이름: '앱 준비 도우미 경로', ok: true, 경고: true });
  });

  it('바뀐 파일이나 기준 글을 못 읽으면 막지 않고 경고로만 낸다', () => {
    const 트리 = 트리만들기();
    expect(앱준비결과(트리, { 이유: '목록 없음' }, 'mta', 'MTA', 자료, () => new Map())).toEqual([expect.objectContaining({ ok: true, 경고: true })]);
    const 결과들 = 앱준비결과(트리, 바뀐, 'mta', 'MTA', 자료, () => ({ 이유: '기준 글 없음' }));
    expect(결과들.map((r) => [r.ok, r.경고])).toEqual([[true, true], [true, true], [true, false]]);
  });
});

describe('도우미읽기 · 준비부름들 — 두 파일이 같은 이름을 내보내면 파일별로 가른다 (LEFT-F1-34)', () => {
  const 읽은 = 도우미읽기([
    { 경로: 'tests/mta/helpers/app.helper.ts', 글: "import type { Browser } from 'webdriverio';\nexport async function 글읽기(driver: Browser, 번호: string) { await driver.$('~글').click(); }" },
    { 경로: 'tests/mta/helpers/api.helper.ts', 글: "async function api(누구, 방법, 경로) { return fetch(경로, { method: 방법 }); }\nexport function 글읽기(누구, 번호) { return api(누구, 'GET', `/api/v1/statuses/${번호}`); }" },
  ]);

  it('API 쪽 글읽기는 대상이고, 어느 파일이 대상인지 남긴다', () => {
    expect(읽은.대상.has('글읽기')).toBe(true);
    expect([...(읽은.갈린.get('글읽기') ?? [])]).toEqual(['tests/mta/helpers/api.helper.ts']);
  });

  it('케이스가 API 파일에서 가져온 부르기만 보고, 디바이스 파일에서 가져온 부르기 · 가져온 곳을 모르는 부르기는 안 본다', () => {
    const 부름 = (곳: string) => 준비부름들(`import { 글읽기 } from '${곳}';\nawait 글읽기(나, '1');`, 읽은.대상, 읽은.갈린, 'tests/mta/MTA-TP-001.spec.ts');
    expect(부름('./helpers/api.helper.js')).toEqual([{ 이름: '글읽기', 줄: 2 }]);
    expect(부름('./helpers/app.helper.js')).toEqual([]);
    expect(준비부름들("import * as 앱 from './helpers/app.helper.js';\nawait 앱.글읽기(driver, '1');", 읽은.대상, 읽은.갈린, 'tests/mta/a.spec.ts')).toEqual([]);
    expect(준비부름들("await 글읽기(나, '1');", 읽은.대상, 읽은.갈린, 'tests/mta/a.spec.ts')).toEqual([]);
  });
});

describe('앱부르는경로들 — 감싼 함수 · 변수 · 이어 붙이기와 API 가 아닌 get · delete (LEFT-F1-34)', () => {
  it('const 와 이어 붙인 경로를 읽고, 받는 쪽이 request · admin 이 아닌 get · delete 는 안 본다', () => {
    const 글 = [
      "const 길 = '/api/v1/lists';",
      'await request.post(길);',
      "await api(나, 'GET', '/api/v1/' + 'follow_requests');",
      'const 토큰들 = new Map();',
      "토큰들.get('/api/v1/x');",
      "토큰들.delete('/api/v1/y');",
      "await admin.delete('/api/v1/admin/z');",
      "await ctx.get('/api/v1/w');",
      "res.headers.get('/x/y');",
    ].join('\n');
    expect(앱부르는경로들(글).map((x) => `${String(x.줄)}:${x.주소}`)).toEqual(['2:/api/v1/lists', '3:/api/v1/follow_requests', '7:/api/v1/admin/z', '8:/api/v1/w']);
  });

  it('앱준비결과는 이번에 바뀐 케이스 파일이 직접 넘긴 경로도 가이드와 맞춰 본다', () => {
    const 트리 = join(자료, '트리');
    mkdirSync(join(트리, 'tests', 'mta', 'helpers'), { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    writeFileSync(join(트리, 'tests', 'mta', 'MTA-TP-002.spec.ts'), "await api(나, 'GET', '/api/v1/follow_requests');\nawait api(나, 'POST', '/api/v1/statuses');");
    writeFileSync(join(트리, 'docs', 'cases', 'MTA.guide.md'), '글 쓰기: POST /api/v1/statuses');
    const 경로 = 앱준비결과(트리, ['tests/mta/MTA-TP-002.spec.ts'], 'mta', 'MTA', 자료, () => new Map())[1];
    expect(경로).toMatchObject({ 이름: '앱 준비 도우미 경로', ok: false, 줄들: [expect.stringMatching(/^tests\/mta\/MTA-TP-002\.spec\.ts:1 \/api\/v1\/follow_requests — /)] });
  });
});

describe('세팅줄없는준비 — 디바이스에서 Pass 한 케이스의 준비 도우미는 데이터 세팅 줄로 남긴다 (LEFT-F1-34)', () => {
  const 케이스 = { 경로: 'tests/mta/MTA-TP-001.spec.ts', 글: "await 글쓰기(나, '가');\nawait 팔로우(나, 'x');" };
  const API = new Set(['글쓰기', '팔로우']);
  const 인가 = (): boolean => true;
  const 줄 = (helper: string, toKey?: string) => ({ kind: 'SETUP', fromKey: '-', action: `${helper} → 있음`, status: 'OK', helper, ...(toKey === undefined ? {} : { toKey }) });

  it('Pass 한 케이스의 도우미에 줄이 없으면 짚고, 이번 줄 · 받은 맵의 확인 줄이 있으면 지난다', () => {
    const Pass = new Set([케이스.경로]);
    expect(세팅줄없는준비([케이스], Pass, 자료, 인가, API).없음).toEqual([
      expect.stringMatching(/^tests\/mta\/MTA-TP-001\.spec\.ts:1 글쓰기 — 디바이스에서 Pass 한/),
      expect.stringMatching(/:2 팔로우 — /),
    ]);
    writeFileSync(join(자료, 'app-route.json'), JSON.stringify({ rows: [줄('글쓰기')] }));
    writeFileSync(join(자료, 'app-route.txt'), '## 데이터 세팅 (SETUP) — 1줄\n- 팔로우 하기 → 팔로우 있음 · 확인 · 도우미 팔로우(누구, 이름)');
    expect(세팅줄없는준비([케이스], Pass, 자료, 인가, API)).toEqual({ 없음: [], 화면키: [] });
    expect(세팅줄없는준비([케이스], new Set(), 자료, 인가, API).없음).toEqual([]);
  });

  it('verify · expect 인자 안에서 부른 확인용 읽기는 세팅 줄을 요구하지 않는다', () => {
    const 확인 = { 경로: 케이스.경로, 글: "await verify('글이 있다', await 글쓰기(나, '가'), true);\nexpect(await 팔로우(나, 'x')).toBe(1);" };
    expect(세팅줄없는준비([확인], new Set([확인.경로]), 자료, 인가, API).없음).toEqual([]);
  });

  it('이번에 적은 줄에 화면 키가 있으면 경고하고, 기준 글에 있던 부르기는 안 본다', () => {
    writeFileSync(join(자료, 'app-route.json'), JSON.stringify({ rows: [줄('글쓰기', 'app:.MainActivity/홈')] }));
    const 결과 = 세팅줄없는준비([케이스], new Set([케이스.경로]), 자료, 인가, API, new Map([[케이스.경로, "await 팔로우(나, 'y');"]]));
    expect(결과).toEqual({ 없음: [], 화면키: [expect.stringMatching(/^글쓰기 — 이번에 적은 데이터 세팅 줄에 화면 키\(app:\.MainActivity\/홈\)/)] });
  });
});
