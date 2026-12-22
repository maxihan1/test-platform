// API 준비 검사. 원문 경로 읽기 · admin 경로 · 도우미 경로 대조 · 없어진 API 예외 · 보류 전 만들기 API 경고
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { API준비결과, admin경로들, 만들기있는보류, 없어진경로들, 원문경로들, 원문밖경로 } from './authoring-check-api-prep.js';

const 문서 = {
  openapi: '3.0.0',
  servers: [{ url: 'https://api.x.com/{base}', variables: { base: { default: 'v1' } } }],
  paths: {
    '/devices': { post: {}, get: {} },
    '/devices/{id}': { get: {}, delete: {} },
    '/admin/devices/{id}/reset': { post: {} },
    '/pushes': { $ref: '#/components/pathItems/Pushes' },
  },
  components: { pathItems: { Pushes: { post: {} } } },
};

describe('원문경로들', () => {
  it('메서드마다 경로 칸을 읽고 서버 주소의 앞 경로(변수는 기본값)를 붙인 것도 든다', () => {
    const 들 = 원문경로들(문서);
    expect(들).toContainEqual({ 메서드: 'POST', 틀: '/devices', 칸: ['devices'] });
    expect(들).toContainEqual({ 메서드: 'POST', 틀: '/devices', 칸: ['v1', 'devices'] });
    expect(들).toContainEqual({ 메서드: 'DELETE', 틀: '/devices/{id}', 칸: ['v1', 'devices', '*'] });
    expect(원문경로들(null)).toEqual([]);
  });

  it('$ref 로 적은 경로 항목도 따라가 메서드를 읽는다', () => {
    expect(원문경로들(문서)).toContainEqual({ 메서드: 'POST', 틀: '/pushes', 칸: ['v1', 'pushes'] });
  });
});

describe('admin경로들 · 원문밖경로', () => {
  const 감싼경로 = 'tests/ntf/helpers/wrap.helper.ts';
  const 아는 = 원문경로들(문서).map((r) => r.칸);

  it('케이스 파일은 admin 으로 부른 글자 경로만 본다. api(…) 로 부른 시험 대상 경로는 안 본다', () => {
    const 글 = "await admin.post('/v1/admin/devices/7/reset');\nawait admin.post('/v1/admin/wipe');\nawait api('고객사 A').get('/v1/nowhere');";
    expect(admin경로들(글).map((x) => x.주소)).toEqual(['/v1/admin/devices/7/reset', '/v1/admin/wipe']);
    expect(원문밖경로([{ 경로: 'tests/ntf/NTF-FN-001.spec.ts', 글 }], 아는)).toEqual([expect.stringMatching(/^tests\/ntf\/NTF-FN-001\.spec\.ts:2 \/v1\/admin\/wipe\. admin 으로 부른 경로가/)]);
  });

  it('도우미 파일은 받는 쪽 이름과 상관없이 부르는 경로 전부를 본다', () => {
    const 글 = 'export async function 등록(req: APIRequestContext) {\n  await req.post(`/v1/devices`);\n  await req.delete(`/v1/devices/${id}/all`);\n}';
    expect(원문밖경로([{ 경로: 'tests/ntf/helpers/api.helper.ts', 글 }], 아는)).toEqual([expect.stringMatching(/:3 \/v1\/devices\/\$\{id\}\/all\. 도우미가 부르는 경로가/)]);
  });

  it('도우미가 const 로 만든 주소 · 감싼 부르기에 넘긴 경로 글자도 본다', () => {
    const 글 = "const 지우기경로 = '/v1/admin/wipe';\nexport async function 정리(req: APIRequestContext) {\n  await req.post(지우기경로);\n  await req.post(주소(서버, '/v1/internal/seed'));\n}";
    expect(원문밖경로([{ 경로: 'tests/ntf/helpers/api.helper.ts', 글 }], 아는)).toEqual([expect.stringMatching(/:3 \/v1\/admin\/wipe\. 도우미가/), expect.stringMatching(/:4 \/v1\/internal\/seed\. 도우미가/)]);
  });

  it('도우미가 감싼 API 함수에 넘긴 경로도 본다. Map 의 get 에 넘긴 글자는 경로가 아니다 (LEFT-F1-39)', () => {
    const 감싼 = [{ 경로: 감싼경로, 글: 'export async function 관리지우기(admin: APIRequestContext, 경로: string, 대상: string) {\n  await admin.delete(`${경로}/${대상}`);\n}' }];
    const 글 = "import { 관리지우기 } from './wrap.helper.js';\nconst 표 = new Map<string, string>();\nexport async function 정리(admin: APIRequestContext) {\n  await 관리지우기(admin, '/v1/internal/blocks', '3');\n  표.get('/v1/not/path');\n}";
    expect(원문밖경로([{ 경로: 'tests/ntf/helpers/api.helper.ts', 글 }], 아는)).toEqual([]);
    expect(원문밖경로([{ 경로: 'tests/ntf/helpers/api.helper.ts', 글 }], 아는, null, 감싼)).toEqual([expect.stringMatching(/:4 \/v1\/internal\/blocks\. 도우미가/)]);
  });

  it('케이스가 감싼 API 함수에 admin 과 같이 넘긴 경로도 본다. request 로 넘긴 경로는 시험 대상이라 안 본다 (LEFT-F1-50)', () => {
    const 감싼 = [{ 경로: 감싼경로, 글: 'export async function 관리지우기(req: APIRequestContext, 경로: string, 대상: string) {\n  await req.delete(`${경로}/${대상}`);\n}' }];
    const 글 = "import { 관리지우기 } from './helpers/wrap.helper.js';\ntest('x', async ({ admin, request }) => {\n  await 관리지우기(admin, '/v1/internal/blocks', '3');\n  await 관리지우기(request, '/v1/devices', '3');\n  await 관리지우기(request, '/v1/internal/other', '3');\n});";
    const 경로 = 'tests/ntf/NTF-FN-001.spec.ts';
    expect(원문밖경로([{ 경로, 글 }], 아는, null, 감싼)).toEqual([expect.stringMatching(/^tests\/ntf\/NTF-FN-001\.spec\.ts:3 \/v1\/internal\/blocks\. admin 으로 부른 경로가/)]);
    expect(원문밖경로([{ 경로, 글 }], 아는, new Map([[경로, 글]]), 감싼)).toEqual([]);
    const 안에만든 = "async function 지우기(req: APIRequestContext, 경로: string) {\n  await req.delete(경로);\n}\ntest('x', async ({ admin }) => {\n  await 지우기(admin, '/v1/internal/x');\n});";
    expect(원문밖경로([{ 경로, 글: 안에만든 }], 아는)).toEqual([expect.stringMatching(/:5 \/v1\/internal\/x\. admin 으로 부른 경로가/)]);
  });

  it('admin 을 요청 도구 자리로 넘길 때만 본다. 요청은 request 로 하고 admin 은 다른 자리로 넘기면 시험 대상이다 (LEFT-F1-59)', () => {
    const 감싼 = [{ 경로: 감싼경로, 글: 'export async function 복사(req: APIRequestContext, 경로: string, 비교: APIRequestContext) {\n  await req.get(경로);\n}\nexport async function 바깥(경로: string, req: APIRequestContext, 비교: APIRequestContext) {\n  await 복사(req, 경로, 비교);\n}\nconst 관리 = {} as APIRequestContext;\nexport async function 쏘기(경로: string, x: APIRequestContext) {\n  await 관리.post(경로);\n}' }];
    const 글 = "import { 바깥, 복사, 쏘기 } from './helpers/wrap.helper.js';\ntest('x', async ({ admin, request }) => {\n  await 복사(request, '/v1/internal/a', admin);\n  await 복사(admin, '/v1/internal/b', request);\n  await 바깥('/v1/internal/c', request, admin);\n  await 바깥('/v1/internal/d', admin, request);\n  await 쏘기('/v1/internal/e', admin);\n});";
    expect(원문밖경로([{ 경로: 'tests/ntf/NTF-FN-001.spec.ts', 글 }], 아는, null, 감싼).map((x) => x.split('. ')[0])).toEqual([
      'tests/ntf/NTF-FN-001.spec.ts:4 /v1/internal/b',
      'tests/ntf/NTF-FN-001.spec.ts:6 /v1/internal/d',
      'tests/ntf/NTF-FN-001.spec.ts:7 /v1/internal/e',
    ]);
    const 둘 = [{ 경로: 감싼경로, 글: 'export async function 둘(a: APIRequestContext, 경로: string, b: APIRequestContext) {\n  await a.get(경로);\n  await b.post(경로);\n}' }];
    const 둘글 = "import { 둘 } from './helpers/wrap.helper.js';\ntest('x', async ({ admin, request }) => {\n  await 둘(request, '/v1/internal/f', admin);\n});";
    expect(원문밖경로([{ 경로: 'tests/ntf/NTF-FN-001.spec.ts', 글: 둘글 }], 아는, null, 둘)).toEqual([expect.stringMatching(/:3 \/v1\/internal\/f\. admin 으로 부른 경로가/)]);
  });

  it('기준 글에 이미 있던 주소는 앞 작성 것이라 안 보고, 이번에 더한 주소만 본다', () => {
    const 옛 = "export async function 씨앗(req: APIRequestContext) {\n  await req.post('/v1/internal/seed');\n}";
    const 글 = `${옛}\nexport async function 정리(req: APIRequestContext) {\n  await req.post('/v1/internal/wipe');\n}`;
    const 경로 = 'tests/ntf/helpers/api.helper.ts';
    expect(원문밖경로([{ 경로, 글 }], 아는, new Map([[경로, 옛]]))).toEqual([expect.stringContaining('/v1/internal/wipe')]);
  });

  it('감싼 함수의 앞 경로만 변경해도 기준 글은 기준 시점의 감싼 함수로 읽어 이번 작성 것으로 본다 (LEFT-F1-51)', () => {
    const 글 = (앞: string) => `async function 보내기(req: APIRequestContext, 경로: string) {\n  await req.post(\`${앞}\${경로}\`);\n}\nexport async function 씨앗(req: APIRequestContext) {\n  await 보내기(req, '/internal/seed');\n}`;
    const 경로 = 'tests/ntf/helpers/api.helper.ts';
    expect(원문밖경로([{ 경로, 글: 글('/v9') }], 아는, new Map([[경로, 글('/v1')]]))).toEqual([expect.stringMatching(/:5 \/v9\/internal\/seed\. 도우미가/)]);
    expect(원문밖경로([{ 경로, 글: 글('/v9') }], 아는, new Map([[경로, 글('/v9')]]))).toEqual([]);
  });
});

describe('없어진경로들', () => {
  it('바뀐 API 만 다시 작성 사본의 REMOVED 경로만 읽고 깨진 사본은 빈 목록이다', () => {
    const 사본 = JSON.stringify({ 작업: [{ change: 'REMOVED', path: '/v1/legacy/{id}' }, { change: 'CHANGED', path: '/v1/devices' }] });
    expect(없어진경로들(사본)).toEqual([['v1', 'legacy', '*']]);
    expect(없어진경로들('{')).toEqual([]);
  });

  it('서버 앞 경로를 주면 붙인 칸도 든다', () => {
    const 사본 = JSON.stringify({ 작업: [{ change: 'REMOVED', path: '/legacy/{id}' }] });
    expect(없어진경로들(사본, '/v1')).toEqual([['legacy', '*'], ['v1', 'legacy', '*']]);
  });
});

describe('만들기있는보류', () => {
  const 표 = [
    '## 요구사항',
    '',
    '| 요구 | tcId | 출처 |',
    '|---|---|---|',
    '| FN-1 | `NTF-FN-001` | 보류 — 등록된 기기가 없다 |',
    '| FN-2 | `NTF-FN-002` | 보류 — 어드민 키 계정 미등록 |',
    '| FN-3 | `NTF-FN-003` | 보류 — 서버 오류(5xx): POST /v1/pushes |',
    '| FN-4 | `NTF-FN-004` | NTF-REQ-004 |',
    '| FN-5 | `NTF-FN-005` | 보류 — 연말 결산이 없다 |',
    '| FN-6 | `NTF-FN-006` | 보류 — 끊김: GET /v1/devices |',
  ].join('\n');

  it('원문에 만들기 API 가 있으면 이번에 바뀐 보류 줄을 짚고 계정 미등록 · 서버 오류 · 끊김 보류는 뺀다', () => {
    const 줄들 = 만들기있는보류(표, 원문경로들(문서), new Set(['NTF-FN-001', 'NTF-FN-002', 'NTF-FN-003', 'NTF-FN-004', 'NTF-FN-006']));
    expect(줄들).toEqual([expect.stringMatching(/^요구 FN-1\(NTF-FN-001\)\. .*\(\/devices · \/admin\/devices\/\{id\}\/reset · \/pushes\)/)]);
  });

  it('원문에 만들기 API 가 없으면 짚지 않는다', () => {
    expect(만들기있는보류(표, [{ 메서드: 'GET', 틀: '/devices' }])).toEqual([]);
  });
});

describe('API준비결과', () => {
  let 트리 = '';
  let 자료 = '';
  beforeEach(() => {
    트리 = mkdtempSync(join(tmpdir(), 'api-prep-'));
    자료 = join(트리, 'data');
    mkdirSync(join(트리, 'tests', 'ntf', 'helpers'), { recursive: true });
    mkdirSync(join(트리, 'docs', 'cases'), { recursive: true });
    mkdirSync(자료);
    writeFileSync(join(트리, 'tests', 'ntf', 'NTF-FN-001.spec.ts'), "await admin.post('/v1/admin/devices/3/reset');\nawait admin.post('/v1/admin/wipe');");
  });
  afterEach(() => rmSync(트리, { recursive: true, force: true }));

  const 바뀐 = ['tests/ntf/NTF-FN-001.spec.ts'];
  const 새파일 = () => new Map<string, string>();

  it('원문에 없는 admin 경로를 막는다', () => {
    writeFileSync(join(자료, 'api-doc.json'), JSON.stringify(문서));
    expect(API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, 새파일)).toEqual([expect.objectContaining({ 이름: 'API admin · 도우미 경로', ok: false, 줄들: [expect.stringContaining('/v1/admin/wipe')] })]);
  });

  it('애플리케이션 가이드에 적힌 경로 · 없어진 API 경로는 아는 경로다', () => {
    writeFileSync(join(자료, 'api-doc.json'), JSON.stringify(문서));
    writeFileSync(join(트리, 'docs', 'cases', 'NTF.guide.md'), '## 테스트 데이터\n- 초기화: `POST /v1/admin/wipe`\n');
    expect(API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, 새파일)).toEqual([expect.objectContaining({ ok: true, 줄들: [] })]);
    rmSync(join(트리, 'docs', 'cases', 'NTF.guide.md'));
    writeFileSync(join(자료, 'api-apply.json'), JSON.stringify({ 작업: [{ change: 'REMOVED', path: '/admin/wipe' }] }));
    expect(API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, 새파일)).toEqual([expect.objectContaining({ ok: true, 줄들: [] })]);
  });

  it('가이드에 메서드를 앞에 적은 한 칸 경로도 아는 경로다', () => {
    writeFileSync(join(자료, 'api-doc.json'), JSON.stringify(문서));
    writeFileSync(join(트리, 'tests', 'ntf', 'NTF-FN-001.spec.ts'), "await admin.post('/reset');");
    expect(API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, 새파일)).toEqual([expect.objectContaining({ ok: false })]);
    writeFileSync(join(트리, 'docs', 'cases', 'NTF.guide.md'), '- 초기화: POST /reset\n');
    expect(API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, 새파일)).toEqual([expect.objectContaining({ ok: true, 줄들: [] })]);
  });

  it('기획서 현재 버전의 확정 항목 문장 · 근거 인용에 적힌 경로만 아는 경로다. 확인 필요 항목 · 현재 동작 · 이번 옮기기 결과 · 요구사항 목록 사본은 아니다 (AHI-F2-06)', () => {
    writeFileSync(join(자료, 'api-doc.json'), JSON.stringify(문서));
    const 결과 = () => API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, 새파일);
    const 경로글 = 'POST /v1/admin/wipe 는 등록된 기기를 모두 지운다';
    const 항목 = (status: string, 칸: object) => JSON.stringify({ items: [{ reqId: 'NTF-REQ-007', text: '등록된 기기를 모두 지운다', basis: [{ from: '기획서', quote: '관리자 초기화' }], status, ...칸 }] });
    writeFileSync(join(자료, 'prd-current.json'), 항목('NEEDS_CHECK', { text: 경로글 }));
    expect(결과()).toEqual([expect.objectContaining({ ok: false, 줄들: [expect.stringContaining('/v1/admin/wipe')] })]);
    writeFileSync(join(자료, 'prd-current.json'), 항목('CONFIRMED', { text: 경로글 }));
    expect(결과()).toEqual([expect.objectContaining({ ok: true, 줄들: [] })]);
    writeFileSync(join(자료, 'prd-current.json'), 항목('CONFIRMED', { basis: [{ from: '기획서', quote: 경로글 }] }));
    expect(결과()).toEqual([expect.objectContaining({ ok: true, 줄들: [] })]);
    writeFileSync(join(자료, 'prd-current.json'), 항목('CONFIRMED', { observed: { text: 경로글, proposal: 경로글, where: 'APP_EXPLORE' } }));
    expect(결과()).toEqual([expect.objectContaining({ ok: false })]);
    writeFileSync(join(자료, 'prd-current.json'), 항목('CONFIRMED', {}));
    mkdirSync(join(자료, 'out'), { recursive: true });
    writeFileSync(join(자료, 'out', 'prd.json'), 항목('CONFIRMED', { text: 경로글 }));
    writeFileSync(join(자료, 'ledger.json'), JSON.stringify({ 원장: { 항목: [{ 번호: 'NTF-REQ-007', 문장: 경로글 }] } }));
    expect(결과()).toEqual([expect.objectContaining({ ok: false })]);
  });

  it('가이드 경로 끝의 * 는 한 칸이다. "/v1/admin/* 는 어드민 키로 부른다" 한 줄이 그 아래 모든 경로를 열지 않는다 (AHI-F2-06)', () => {
    writeFileSync(join(자료, 'api-doc.json'), JSON.stringify(문서));
    writeFileSync(join(트리, 'tests', 'ntf', 'NTF-FN-001.spec.ts'), "await admin.post('/v1/admin/tags/7/approve');\nawait admin.get('/v1/admin/tags');");
    writeFileSync(join(트리, 'docs', 'cases', 'NTF.guide.md'), '- /v1/admin/* 는 어드민 키로 부른다\n');
    expect(API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, 새파일)).toEqual([expect.objectContaining({ ok: false, 줄들: [expect.stringContaining('/v1/admin/tags/7/approve')] })]);
  });

  it('기준 글을 못 읽으면 경로 대조는 경고로만 낸다', () => {
    writeFileSync(join(자료, 'api-doc.json'), JSON.stringify(문서));
    expect(API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, () => ({ 이유: '기준 없음' }))).toEqual([expect.objectContaining({ ok: true, 경고: true })]);
  });

  it('원문을 못 읽으면 경고로만 내고, 바뀐 파일을 못 읽으면 건너뛴다', () => {
    expect(API준비결과(트리, 바뀐, 'ntf', 'NTF', 자료, 새파일)).toEqual([expect.objectContaining({ ok: true, 경고: true })]);
    expect(API준비결과(트리, { 이유: 'x' }, 'ntf', 'NTF', 자료, 새파일)).toEqual([expect.objectContaining({ ok: true, 경고: true, 줄들: [expect.stringContaining('건너뛰었다')] })]);
  });

  it('이번에 바뀐 케이스 파일이 없으면 경로 줄을 안 낸다', () => {
    expect(API준비결과(트리, ['docs/cases/NTF.md'], 'ntf', 'NTF', 자료, 새파일)).toEqual([]);
  });
});
