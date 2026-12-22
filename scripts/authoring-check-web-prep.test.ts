// 웹 준비 도우미 검사. 손본 준비 도우미 가르기 · 표본 실행 Pass 근거(직접 · 화면 객체 거쳐 · 별칭 · 이름공간) · 지도 · 가이드 경로 대조 · 보류 전 준비 후보 경고
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 감싼API들 } from './authoring-check-prep-paths.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 닿는케이스들, 부른도우미들, 손본준비도우미들, 웹준비결과, 웹표본기록, 준비도우미들, 지도밖경로, 지도줄들, 파일안부르는것들, 표본없는준비, 후보있는보류 } from './authoring-check-web-prep.js';

const 도우미글 = [
  "import type { Page } from '@playwright/test';",
  'export async function 글만들기(page: Page, 내용: string) {',
  "  const r = await page.request.post('/api/v1/statuses', { data: { status: 내용 } });",
  '  return (await r.json()).id as string;',
  '}',
  'export const 글지우기 = async (page: Page, id: string) => {',
  '  await page.request.delete(`/api/v1/statuses/${id}`);',
  '};',
  'export async function 로그인(page: Page) {',
  "  await page.goto('/auth/sign_in');",
  '}',
  'export async function 내아이디(page: Page) {',
  "  return (await page.request.get('/api/v1/accounts/verify_credentials')).json();",
  '}',
].join('\n');
const 도우미경로 = 'tests/mtw/helpers/data.helper.ts';
const 감싼경로 = 'tests/mtw/helpers/api.helper.ts';
const 바뀐 = new Set([도우미경로]);
const 가져오기 = "import { 글만들기 } from './helpers/data.helper.js';\n";

describe('준비도우미들 · 손본준비도우미들', () => {
  it('내보낸 함수 가운데 쓰는 요청(POST · PUT · PATCH · DELETE)을 보내는 것만 준비 도우미다. 화면 로그인 · 읽기만 하는 GET 은 아니다', () => {
    const 들 = 준비도우미들({ 경로: 도우미경로, 글: 도우미글 });
    expect(들.map((d) => [d.이름, d.줄, d.길들])).toEqual([
      ['글만들기', 2, [{ 주소: '/api/v1/statuses', 줄: 3 }]],
      ['글지우기', 6, [{ 주소: '/api/v1/statuses/${id}', 줄: 7 }]],
    ]);
  });

  it('주소를 글자로 안 적은 쓰는 요청도 준비 도우미다. 경로는 비어 있다', () => {
    const 글 = "export async function 신고(page: Page, url: string) {\n  await page.request.fetch(url, { method: 'POST' });\n}";
    expect(준비도우미들({ 경로: 도우미경로, 글 }).map((d) => [d.이름, d.길들])).toEqual([['신고', []]]);
  });

  it('같은 파일 const 주소 · 감싼 부르기 안의 경로 글자 · 글자를 이어 붙여 만든 주소도 경로로 읽고, 매개변수로 받은 주소는 못 읽는다', () => {
    const 글 = [
      "const 글경로 = '/api/v1/statuses';",
      "const 기본 = '/api/v1';",
      'export async function 글쓰기(page: Page) {',
      '  await page.request.post(글경로, {});',
      '}',
      'export async function 신고(page: Page) {',
      "  await page.request.post(주소(서버, '/api/v1/reports'), {});",
      '}',
      'export async function 차단풀기(page: Page, id: string) {',
      "  await page.request.delete(기본 + '/blocks');",
      '}',
      'export async function 보내기(page: Page, url: string) {',
      '  await page.request.post(url, {});',
      '}',
    ].join('\n');
    expect(준비도우미들({ 경로: 도우미경로, 글 }).map((d) => [d.이름, d.길들])).toEqual([
      ['글쓰기', [{ 주소: '/api/v1/statuses', 줄: 4 }]],
      ['신고', [{ 주소: '/api/v1/reports', 줄: 7 }]],
      ['차단풀기', [{ 주소: '/api/v1/blocks', 줄: 10 }]],
      ['보내기', []],
    ]);
  });

  it('결과를 모르는 메서드 부르기 · 한쪽을 못 읽는 이어 붙이기 · 매개변수가 가린 const · 다른 함수 안 const 는 경로로 읽지 않는다', () => {
    const 글 = [
      "const url = '/api/v1/health';",
      'export async function 가(page: Page, url: string, base: string) {',
      "  await page.request.post(posix.join('/api', 'v1', 'statuses'));",
      "  await page.request.post(주소.replace('/v1/old', '/v1/new'));",
      "  await page.request.post(base + '/statuses');",
      '  await page.request.post(url);',
      '}',
      "export async function 나(page: Page) { const 경로 = '/api/v1/lists'; await page.request.post(경로); }",
      'export async function 다(page: Page) { await page.request.post(경로); }',
    ].join('\n');
    expect(준비도우미들({ 경로: 도우미경로, 글 }).map((d) => [d.이름, d.길들.map((g) => g.주소)])).toEqual([
      ['가', []],
      ['나', ['/api/v1/lists']],
      ['다', []],
    ]);
  });

  it('함수 글이 같아도 파일 위 const 주소가 변경되면 손본 것이다', () => {
    const 글 = (주소: string) => `const 글경로 = '${주소}';\nexport async function 글쓰기(page: Page) {\n  await page.request.post(글경로);\n}`;
    expect(손본준비도우미들([{ 경로: 도우미경로, 글: 글('/api/v1/made-up') }], 바뀐, new Map([[도우미경로, 글('/api/v1/statuses')]])).map((d) => d.이름)).toEqual(['글쓰기']);
    expect(손본준비도우미들([{ 경로: 도우미경로, 글: 글('/api/v1/statuses') }], 바뀐, new Map([[도우미경로, 글('/api/v1/statuses')]]))).toEqual([]);
  });

  it('기준 글과 같은 함수는 안 손본 것이고, 기준을 못 읽으면 다 손본 것으로 본다', () => {
    const 옛 = 도우미글.replace("{ data: { status: 내용 } }", '{ data: { status: 내용, visibility: "public" } }');
    expect(손본준비도우미들([{ 경로: 도우미경로, 글: 도우미글 }], 바뀐, new Map([[도우미경로, 옛]])).map((d) => d.이름)).toEqual(['글만들기']);
    expect(손본준비도우미들([{ 경로: 도우미경로, 글: 도우미글 }], 바뀐, new Map()).map((d) => d.이름)).toEqual(['글만들기', '글지우기']);
    expect(손본준비도우미들([{ 경로: 도우미경로, 글: 도우미글 }], 바뀐, null)).toHaveLength(2);
  });

  it('감싼 함수만 GET 에서 POST 로 변경하면 그 함수를 부르는 도우미도 손본 것이다. 부르는 파일은 이번 작성이 변경하지 않았어도 본다 (LEFT-F1-51)', () => {
    const 감싼 = (방법: string) => `export async function api부르기(page: Page, 경로: string) {\n  return page.request.${방법}(경로);\n}`;
    const 부르는 = "import { api부르기 } from './api.helper.js';\nexport async function 글만들기(page: Page) {\n  await api부르기(page, '/api/v1/statuses');\n}";
    const 도우미들 = [{ 경로: 감싼경로, 글: 감싼('post') }, { 경로: 도우미경로, 글: 부르는 }];
    expect(손본준비도우미들(도우미들, new Set([감싼경로]), new Map([[감싼경로, 감싼('get')]])).map((d) => [d.경로, d.이름])).toEqual([
      [감싼경로, 'api부르기'],
      [도우미경로, '글만들기'],
    ]);
    expect(손본준비도우미들(도우미들, new Set([감싼경로]), new Map([[감싼경로, 감싼('post')]]))).toEqual([]);
  });

  it('기준 글을 못 읽으면 변경한 파일을 새 파일로 보고, 그 파일의 감싼 함수를 부르는 다른 파일 도우미도 손본 것으로 본다 (LEFT-F1-60)', () => {
    const 감싼 = "export async function api부르기(page: Page, 경로: string) {\n  return page.request.post(경로);\n}";
    const 부르는 = "import { api부르기 } from './api.helper.js';\nexport async function 글만들기(page: Page) {\n  await api부르기(page, '/api/v1/statuses');\n}";
    const 다른 = "export async function 신고(page: Page) {\n  await page.request.post('/api/v1/reports');\n}";
    const 다른경로 = 'tests/mtw/helpers/report.helper.ts';
    const 도우미들 = [{ 경로: 감싼경로, 글: 감싼 }, { 경로: 도우미경로, 글: 부르는 }, { 경로: 다른경로, 글: 다른 }];
    expect(손본준비도우미들(도우미들, new Set([감싼경로]), null).map((d) => [d.경로, d.이름])).toEqual([
      [감싼경로, 'api부르기'],
      [도우미경로, '글만들기'],
    ]);
  });
});

const 감싼글 = [
  'export async function apiGet(page: Page, 경로: string) {',
  '  return page.request.get(경로);',
  '}',
  'export const apiPost = async (page: Page, 경로: string, 본문?: unknown) => page.request.post(경로, { data: 본문 });',
  'export async function 관리지우기(admin: APIRequestContext, 경로: string, 대상: string) {',
  '  await admin.delete(`${경로}/${대상}`);',
  '}',
  'const 토큰들 = new Map<string, string>();',
  'export function 토큰(이름: string) {',
  '  return 토큰들.get(이름);',
  '}',
].join('\n');

describe('감싼API들 · 감싼 함수에 넘긴 경로 (LEFT-F1-39)', () => {
  it('경로를 매개변수로 받아 HTTP 메서드에 넘기는 함수와 그 자리 · 쓰는 메서드인지를 읽는다. Map 의 get 은 아니다', () => {
    expect([...감싼API들([{ 경로: 감싼경로, 글: 감싼글 }]).get(감싼경로)!]).toEqual([
      ['apiGet', { 자리: 1, 쓰기: false, 앞: '', 도구: 0 }],
      ['apiPost', { 자리: 1, 쓰기: true, 앞: '', 도구: 0 }],
      ['관리지우기', { 자리: 1, 쓰기: true, 앞: '', 도구: 0 }],
    ]);
  });

  it('앞에 글자를 붙인 경로 · fetch 의 method · 감싼 함수를 또 감싼 함수 · this 매개변수를 따라가고, 매개변수로 받은 Set 의 delete 는 아니다', () => {
    const 글 = [
      'export function apiDelete(page: Page, 경로: string) {',
      "  return 요청(page, 'DELETE', `/api/v1${경로}`);",
      '}',
      'export async function 요청(page: Page, 방법: string, 경로: string) {',
      '  return page.request.fetch(경로, { method: 방법 });',
      '}',
      'export function 읽기(this: Ctx, 경로: string) {',
      "  return this.page.request.fetch(경로, { method: 'GET' });",
      '}',
      'export function 빼기(목록: Set<string>, 이름: string) {',
      '  목록.delete(이름);',
      '}',
    ].join('\n');
    const 감싼 = 감싼API들([{ 경로: 감싼경로, 글 }]).get(감싼경로)!;
    expect([...감싼]).toEqual([
      ['요청', { 자리: 2, 쓰기: false, 앞: '', 도구: 0, 방법: 1 }],
      ['읽기', { 자리: 0, 쓰기: false, 앞: '', 도구: -1 }],
      ['apiDelete', { 자리: 1, 쓰기: true, 앞: '/api/v1', 도구: 0 }],
    ]);
    const 도우미 = "export async function 목록지우기(page: Page) {\n  await apiDelete(page, '/lists/3');\n  빼기(본것, '/x/y');\n}";
    expect(준비도우미들({ 경로: 도우미경로, 글: 도우미 }, 감싼).map((d) => [d.이름, d.길들])).toEqual([['목록지우기', [{ 주소: '/api/v1/lists/3', 줄: 2 }]]]);
  });

  it('fetch 에 method 를 줄여 쓴 것(`{ method }`)도 매개변수로 받은 method 로 보고, 부르는 쪽이 넘긴 글자로 쓰기를 정한다 (LEFT-F1-61)', () => {
    const 글 = [
      "async function 부름(page: Page, method: 'GET' | 'POST', url: string) {",
      '  return page.request.fetch(url, { method, ...(data === undefined ? {} : { data }) });',
      '}',
      'export async function 주문만들기(page: Page) {',
      "  await 부름(page, 'POST', '/api/orders');",
      '}',
      'export async function 장바구니(page: Page) {',
      "  return 부름(page, 'GET', '/api/cart');",
      '}',
    ].join('\n');
    const 감싼 = 감싼API들([{ 경로: 감싼경로, 글 }]).get(감싼경로)!;
    expect([...감싼]).toEqual([['부름', { 자리: 2, 쓰기: false, 앞: '', 도구: 0, 방법: 1 }]]);
    expect(준비도우미들({ 경로: 도우미경로, 글 }, 감싼).map((d) => d.이름)).toEqual(['주문만들기']);
  });

  it('fetch 의 method 가 보이는 const 글자면 그 글자로, 옵션을 통째로 받거나 펼쳐 넘기면 쓸 수도 있다고 본다', () => {
    const 글 = [
      'function 읽기(page: Page, url: string) {',
      "  const method = 'GET';",
      "  return page.request.fetch(url, { method, 'headers': {} });",
      '}',
      'function 통째(page: Page, url: string, init: object) {',
      '  return page.request.fetch(url, init);',
      '}',
      'function 펼침(page: Page, url: string, init: object) {',
      '  return page.request.fetch(url, { ...init });',
      '}',
      'function 글자키(page: Page, url: string) {',
      "  return page.request.fetch(url, { 'method': 'POST' });",
      '}',
    ].join('\n');
    expect([...감싼API들([{ 경로: 감싼경로, 글 }]).get(감싼경로)!].map(([이름, { 쓰기 }]) => [이름, 쓰기])).toEqual([
      ['읽기', false],
      ['통째', true],
      ['펼침', true],
      ['글자키', true],
    ]);
  });

  it('쓰는 메서드를 감싼 함수를 부르는 도우미는 준비 도우미이고 넘긴 경로를 읽는다. 읽기만 감싼 함수만 부르면 아니다', () => {
    const 글 = [
      "import { apiGet, apiPost } from './api.helper.js';",
      'export async function 목록만들기(page: Page, 이름: string) {',
      "  await apiPost(page, '/api/v1/lists', { title: 이름 });",
      '}',
      'export async function 내목록(page: Page) {',
      "  return apiGet(page, '/api/v1/lists');",
      '}',
    ].join('\n');
    expect(준비도우미들({ 경로: 도우미경로, 글 })).toEqual([]);
    expect(준비도우미들({ 경로: 도우미경로, 글 }, 감싼API들([{ 경로: 감싼경로, 글: 감싼글 }, { 경로: 도우미경로, 글 }]).get(도우미경로)).map((d) => [d.이름, d.길들])).toEqual([['목록만들기', [{ 주소: '/api/v1/lists', 줄: 3 }]]]);
  });

  it('같은 이름의 감싼 함수가 여러 파일에 있으면 그 파일에 만든 것, 없으면 import 한 파일의 것으로 잇는다 (LEFT-F1-51)', () => {
    const 받기 = (방법: string) => `export async function 받기(page: Page, 경로: string) {\n  return page.request.${방법}(경로);\n}`;
    const 읽는곳 = 'tests/mtw/helpers/read.helper.ts';
    const 쓰는곳 = 'tests/mtw/helpers/write.helper.ts';
    const 부르는 = "import { 받기 as 읽기 } from './read.helper.js';\nexport async function 목록(page: Page) {\n  return 읽기(page, '/api/v1/lists');\n}";
    const 표 = 감싼API들([{ 경로: 읽는곳, 글: 받기('get') }, { 경로: 쓰는곳, 글: 받기('post') }, { 경로: 도우미경로, 글: 부르는 }]);
    expect(표.get(읽는곳)?.get('받기')?.쓰기).toBe(false);
    expect(표.get(쓰는곳)?.get('받기')?.쓰기).toBe(true);
    expect([...표.get(도우미경로)!]).toEqual([['읽기', { 자리: 1, 쓰기: false, 앞: '', 도구: 0 }]]);
    expect(준비도우미들({ 경로: 도우미경로, 글: 부르는 }, 표.get(도우미경로))).toEqual([]);
  });

  it('다시 내보낸 파일(export { } from · export * from)과 .ts 로 적은 import 도 따라간다 (LEFT-F1-51)', () => {
    const 쓰는곳 = 'tests/mtw/helpers/sub/write.helper.ts';
    const 모음 = 'tests/mtw/helpers/index.ts';
    const 표 = 감싼API들([
      { 경로: 쓰는곳, 글: 'export async function 보내기(page: Page, 경로: string) {\n  return page.request.post(경로);\n}' },
      { 경로: 모음, 글: "export { 보내기 as 쓰기 } from './sub/write.helper.js';\nexport * from './sub/write.helper.ts';" },
      { 경로: 도우미경로, 글: "import { 쓰기, 보내기 } from './index.ts';" },
    ]);
    expect([...표.get(도우미경로)!]).toEqual([
      ['쓰기', { 자리: 1, 쓰기: true, 앞: '', 도구: 0 }],
      ['보내기', { 자리: 1, 쓰기: true, 앞: '', 도구: 0 }],
    ]);
  });
});

describe('부른도우미들 · 닿는케이스들', () => {
  it('이름 import · 별칭 · 이름공간 부르기를 가져온 모듈과 원래 이름으로 센다. 가져오지 않은 같은 이름은 안 센다', () => {
    const 글 = [
      "import { 글만들기 as 만들기 } from './helpers/data.helper.js';",
      "import * as 관리 from './helpers/admin.helper';",
      'await 만들기(page); await 관리.글지우기(page); await 로그인(page);',
    ].join('\n');
    expect([...부른도우미들({ 경로: 'mtw/a.spec.ts', 글 }).부름].sort()).toEqual(['mtw/helpers/admin.helper#글지우기', 'mtw/helpers/data.helper#글만들기']);
  });

  it('화면 객체를 거쳐 부르는 케이스도 닿고, 같은 이름의 다른 파일 함수만 부르는 케이스는 안 닿는다', () => {
    const 파일들 = [
      { 경로: 'mtw/pages/timeline.page.ts', 글: "import { 글만들기 } from '../helpers/data.helper.js';\nexport const 준비 = (page) => 글만들기(page, '가');" },
      { 경로: 'mtw/a.spec.ts', 글: "import { 준비 } from './pages/timeline.page.js';\nawait 준비(page);" },
      { 경로: 'mtw/b.spec.ts', 글: "import { 글만들기 } from './helpers/admin.helper.js';\nawait 글만들기(page);" },
    ];
    expect(닿는케이스들('mtw/helpers/data.helper#글만들기', 파일들)).toEqual(['mtw/a.spec.ts']);
  });
});

describe('표본없는준비', () => {
  const 준비 = 준비도우미들({ 경로: 도우미경로, 글: 도우미글 });
  const 파일들 = [
    { 경로: 'mtw/timeline.spec.ts', 글: `${가져오기}await 글만들기(page, '가');` },
    { 경로: 'mtw/other.spec.ts', 글: "import { 로그인 } from './helpers/data.helper.js';\nawait 로그인(page);" },
  ];
  const 판 = (시작: number, 상태들: string[]): 돌린판 => ({ 기록: 'once-a-1.json', 시작, 느림: false, 끝: false, 상태들, 시간들: [], 오류: null });
  const 때 = new Map([['mtw/helpers/data.helper.ts', 1000]]);

  it('도우미를 손본 뒤 닿는 케이스가 Pass 하면 근거다. 닿는 케이스가 없는 도우미(글지우기)는 경고로 짚는다', () => {
    const 결과 = 표본없는준비(준비, 파일들, new Map([['mtw/timeline.spec.ts\0desktop', [판(2000, ['expected'])]]]), 때);
    expect(결과.막음).toEqual([]);
    expect(결과.경고).toEqual([expect.stringMatching(/^tests\/mtw\/helpers\/data\.helper\.ts:6 준비 도우미 글지우기\. 이 도우미에 닿는 케이스를 못 찾아/)]);
  });

  it('같은 파일의 다른 함수를 거쳐 부르는 케이스도 닿는다', () => {
    const 글 = [
      'export async function 글만들기(page: Page) {',
      "  await page.request.post('/api/v1/statuses', {});",
      '}',
      'const 둘만들기 = async (page: Page) => { await 글만들기(page); await 글만들기(page); };',
      'export async function 타임라인준비(page: Page) {',
      '  await 둘만들기(page);',
      '}',
    ].join('\n');
    expect(파일안부르는것들(글, '글만들기').sort()).toEqual(['둘만들기', '타임라인준비']);
    const 들 = 준비도우미들({ 경로: 도우미경로, 글 });
    const 케이스 = [
      { 경로: 'mtw/helpers/data.helper.ts', 글 },
      { 경로: 'mtw/home.spec.ts', 글: "import { 타임라인준비 } from './helpers/data.helper.js';\nawait 타임라인준비(page);" },
    ];
    expect(표본없는준비(들, 케이스, new Map(), 때)).toEqual({ 막음: [expect.stringMatching(/준비 도우미 글만들기\. .*tests\/mtw\/home\.spec\.ts/)], 경고: [] });
    expect(표본없는준비(들, 케이스, new Map([['mtw/home.spec.ts\0desktop', [판(2000, ['expected'])]]]), 때)).toEqual({ 막음: [], 경고: [] });
  });

  it('손보기 전 기록 · 빨간 기록 · 다른 케이스 기록은 근거가 아니다', () => {
    const 판들 = new Map([
      ['mtw/timeline.spec.ts\0desktop', [판(500, ['expected']), 판(2000, ['unexpected'])]],
      ['mtw/other.spec.ts\0desktop', [판(2000, ['expected'])]],
    ]);
    expect(표본없는준비(준비, 파일들, 판들, 때).막음).toEqual([expect.stringMatching(/^tests\/mtw\/helpers\/data\.helper\.ts:2 준비 도우미 글만들기\. .*한번 <묶음> tests\/mtw\/timeline\.spec\.ts/)]);
  });
});

describe('웹표본기록', () => {
  const 판 = (시작: number, 상태들: string[]): 돌린판 => ({ 기록: 'once-a-1.json', 시작, 느림: false, 끝: false, 상태들, 시간들: [], 오류: null });
  const 파일들 = [{ 경로: 'mtw/timeline.spec.ts', 글: `${가져오기}await 글만들기(page, '가');` }];

  it('닿는 케이스의 기록 수 · Fail 수 · 가장 새 기록의 Pass 여부를 내고, 기록이 없으면 undefined', () => {
    const 판들 = new Map([
      ['mtw/timeline.spec.ts\0desktop', [판(1000, ['expected']), 판(3000, ['unexpected'])]],
      ['mtw/other.spec.ts\0desktop', [판(4000, ['expected'])]],
    ]);
    const d = { 경로: 도우미경로, 이름: '글만들기' };
    expect(웹표본기록(d, 파일들, 판들)).toEqual({ 건수: 2, 오류: 1, 결과: '표본 실행 마지막 Fail' });
    expect(웹표본기록(d, 파일들, new Map([['mtw/timeline.spec.ts\0desktop', [판(1000, ['expected'])]]]))).toEqual({ 건수: 1, 오류: 0, 결과: '표본 실행 마지막 Pass' });
    expect(웹표본기록({ 경로: 도우미경로, 이름: '글지우기' }, 파일들, 판들)).toBeUndefined();
    expect(웹표본기록(d, 파일들, 판들, 2000)).toEqual({ 건수: 1, 오류: 1, 결과: '표본 실행 마지막 Fail' });
    expect(웹표본기록(d, 파일들, 판들, 5000)).toBeUndefined();
  });
});

describe('지도줄들 · 지도밖경로', () => {
  const 지도 = ['POST mastodon.test/api/v1/statuses · 케이스 MTW-1', 'GET mastodon.test/api/v1/timelines/home · 화면 홈 https://x/home', '깨진 줄'].join('\n');

  it('지도 줄에서 메서드와 경로 칸을 읽는다', () => {
    expect(지도줄들(지도)).toEqual([
      { 메서드: 'POST', 칸: ['api', 'v1', 'statuses'] },
      { 메서드: 'GET', 칸: ['api', 'v1', 'timelines', 'home'] },
    ]);
  });

  it('지도 · 가이드에 있는 경로(바뀌는 칸은 *)는 통과하고 없는 경로는 짚는다', () => {
    const 준비 = 준비도우미들({ 경로: 도우미경로, 글: 도우미글.replace('/api/v1/statuses/${id}', '/api/v1/admin/accounts/${id}') });
    const 아는 = [...지도줄들(지도).map((r) => r.칸), ['api', 'v1', 'statuses', '*']];
    expect(지도밖경로(준비.slice(0, 1), 아는)).toEqual([]);
    expect(지도밖경로(준비, 아는)).toEqual([expect.stringMatching(/^tests\/mtw\/helpers\/data\.helper\.ts:7 \/api\/v1\/admin\/accounts\/\$\{id\}\. 애플리케이션 지도에도/)]);
  });
});

describe('후보있는보류', () => {
  const 표 = [
    '## 요구사항',
    '',
    '| 요구 | tcId | 출처 |',
    '|---|---|---|',
    '| FN-1 | `MTW-FN-001` | 보류 — 신고된 글이 없다 |',
    '| FN-2 | `MTW-FN-002` | 보류 — 관리자 계정 미등록 |',
    '| FN-3 | `MTW-FN-003` | FN-3 |',
    '| FN-4 | `MTW-FN-004` | 보류 — 차단한 계정이 없다 |',
  ].join('\n');

  it('지도에 만들기 · 변경 · 삭제 줄이 있으면 이번에 바뀐 보류 줄을 짚고 계정 미등록은 뺀다', () => {
    const 줄들 = 후보있는보류(표, 'POST h/api/v1/reports\nGET h/api/v1/reports', new Set(['MTW-FN-001', 'MTW-FN-002', 'MTW-FN-003']));
    expect(줄들).toEqual([expect.stringMatching(/^요구 FN-1\(MTW-FN-001\)\. .*줄 1개/)]);
  });

  it('지도에 읽기 줄만 있으면 짚지 않는다', () => {
    expect(후보있는보류(표, 'GET h/api/v1/reports')).toEqual([]);
  });
});

describe('웹준비결과', () => {
  let 트리 = '';
  let 자료 = '';
  let 기록 = '';
  beforeEach(() => {
    트리 = mkdtempSync(join(tmpdir(), 'web-prep-'));
    자료 = join(트리, 'data');
    기록 = join(트리, 'gate3');
    mkdirSync(join(트리, 'tests', 'mtw', 'helpers'), { recursive: true });
    mkdirSync(자료);
    mkdirSync(기록);
    writeFileSync(join(트리, 도우미경로), 도우미글);
    writeFileSync(join(트리, 'tests', 'mtw', 'timeline.spec.ts'), `${가져오기}await 글만들기(page, '가');`);
    writeFileSync(join(자료, 'api-map.txt'), 'POST h/api/v1/statuses\nDELETE h/api/v1/statuses/:id\n');
  });
  afterEach(() => rmSync(트리, { recursive: true, force: true }));

  const 결과 = (기준: Map<string, string> | { 이유: string } = new Map()) => 웹준비결과(트리, [도우미경로], 'mtw', 'MTW', 자료, 기록, () => 기준);

  it('표본 실행 기록이 없으면 막고, 경로는 지도에 있어 통과한다', () => {
    const 들 = 결과();
    expect(들.find((r) => r.이름 === '웹 준비 도우미 표본 실행')).toMatchObject({ ok: false });
    expect(들.find((r) => r.이름 === '웹 준비 도우미 경로')).toMatchObject({ ok: true, 줄들: [] });
  });

  it('도우미를 손본 뒤 한번 기록에서 Pass 하면 통과한다', () => {
    const 몸 = { stats: { startTime: new Date(Date.now() + 60_000).toISOString() }, suites: [{ file: 'mtw/timeline.spec.ts', specs: [{ tests: [{ projectName: 'desktop', status: 'expected', results: [{ duration: 10, startTime: new Date().toISOString() }] }] }] }] };
    writeFileSync(join(기록, 'once-a-1.json'), JSON.stringify(몸));
    expect(결과().find((r) => r.이름 === '웹 준비 도우미 표본 실행')).toMatchObject({ ok: true, 경고: true, 줄들: [expect.stringContaining('글지우기. 이 도우미에 닿는 케이스를 못 찾아')] });
  });

  it('손본 준비 도우미가 없으면 실행 기록 자리가 없어도 줄을 안 낸다', () => {
    expect(웹준비결과(트리, ['tests/mtw/timeline.spec.ts'], 'mtw', 'MTW', 자료, undefined, () => new Map())).toEqual([]);
  });

  it('다른 도우미 파일의 감싼 API 함수에 넘긴 경로도 손본 준비 도우미의 경로로 본다', () => {
    writeFileSync(join(트리, 'tests', 'mtw', 'helpers', 'api.helper.ts'), 감싼글);
    writeFileSync(join(트리, 도우미경로), "import { apiPost } from './api.helper.js';\nexport async function 글만들기(page: Page) {\n  await apiPost(page, '/api/v1/lists', { title: '가' });\n}");
    expect(결과().find((r) => r.이름 === '웹 준비 도우미 경로')).toMatchObject({ ok: false, 줄들: [expect.stringMatching(/data\.helper\.ts:3 \/api\/v1\/lists\. 애플리케이션 지도에도/)] });
  });

  it('지도 · 가이드 경로가 하나도 없으면 기획서 확정 항목 경로가 있어도 경로 줄은 경고로만 낸다 (AHI-F2-06)', () => {
    writeFileSync(join(자료, 'api-map.txt'), '');
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [{ reqId: 'MTW-REQ-001', text: '목록은 POST /api/v1/lists 로 만든다', basis: [], status: 'CONFIRMED' }] }));
    expect(결과().find((r) => r.이름 === '웹 준비 도우미 경로')).toMatchObject({ ok: true, 경고: true });
  });

  it('기획서 확정 항목에 적힌 경로는 지도 · 가이드에 없어도 통과한다 (AHI-F2-06)', () => {
    writeFileSync(join(트리, 'tests', 'mtw', 'helpers', 'api.helper.ts'), 감싼글);
    writeFileSync(join(트리, 도우미경로), "import { apiPost } from './api.helper.js';\nexport async function 글만들기(page: Page) {\n  await apiPost(page, '/api/v1/lists', { title: '가' });\n}");
    writeFileSync(join(자료, 'prd-current.json'), JSON.stringify({ items: [{ reqId: 'MTW-REQ-001', text: '목록은 POST /api/v1/lists 로 만든다', basis: [], status: 'CONFIRMED' }] }));
    expect(결과().find((r) => r.이름 === '웹 준비 도우미 경로')).toMatchObject({ ok: true, 줄들: [] });
  });

  it('기준 글을 못 읽으면 경고로만 내고, 바뀐 파일을 못 읽으면 건너뛴다', () => {
    expect(결과({ 이유: '기준 없음' }).find((r) => r.이름 === '웹 준비 도우미 표본 실행')).toMatchObject({ ok: true, 경고: true });
    expect(웹준비결과(트리, { 이유: 'x' }, 'mtw', 'MTW', 자료, 기록, () => new Map())).toEqual([expect.objectContaining({ ok: true, 경고: true })]);
  });
});
