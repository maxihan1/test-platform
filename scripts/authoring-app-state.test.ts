// 앱 준비 도우미 부르기 검사 — request 로 대상 서버에 부르고 오류에서 비밀번호를 가리며 링크 · 없는 함수는 안 부른다
import { createServer, type Server } from 'node:http';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { 내보내나, 도우미찾기, 실행, 앱기록자리 } from './authoring-app-state.js';

const 도우미 = `
export async function 계정만들기(request, 아이디, 비밀번호) {
  const res = await request.post('/api/accounts', { data: { 아이디, 비밀번호 } });
  if (!res.ok()) throw new Error(\`계정 만들기 실패: \${String(res.status())} \${await res.text()}\`);
  return res.json();
}
export const 한줄도우미 = async (request) => (await request.get('/api/ping')).status();
export async function 비밀되비침(request, 비밀번호) {
  throw new Error(\`되비침: \${비밀번호}\`);
}
export const 숫자 = 3;
export async function 계정으로부르기(누구, 본문) {
  return { 받은아이디: 누구.아이디, 아이디길이: 누구.아이디.length, 암호길이: 누구.암호.length, 본문, 인자수: arguments.length };
}
export const 관리만들기 = async (admin, 이름) => (await admin.post('/api/admin/things', { data: { 이름 } })).status();
export async function 타입으로(req: APIRequestContext, 길: string) {
  return (await req.get(길)).status();
}
const 안쪽 = async (누구) => 누구.아이디;
export { 안쪽 as 바깥계정 };
export async function 아이디되비침(누구) {
  throw new Error(\`로그인 실패: \${누구.아이디}\`);
}
export const 읽다던짐 = async (request) => (await request.get('/api/missing')).json().then(() => { throw new Error('본문이 틀렸다'); });
export const 조용한실패 = async (request) => (await request.post('/api/missing?token=t1', { data: {} })).status();
export async function 계정조용한실패(누구) {
  await fetch(누구.주소 + '/api/ping');
  return (await fetch(누구.주소 + '/api/missing/' + (누구.아이디 ?? 'x'), { method: 'DELETE' })).status;
}
`;

let 서버: Server;
let 주소 = '';
let 받은길: string[] = [];
let 받은머리: string[] = [];

beforeAll(async () => {
  서버 = createServer((req, res) => {
    받은길.push(`${req.method} ${req.url}`);
    받은머리.push(String(req.headers['x-admin'] ?? ''));
    let 몸 = '';
    req.on('data', (c: Buffer) => (몸 += c.toString()));
    req.on('end', () => {
      res.setHeader('content-type', 'application/json');
      if (req.url?.startsWith('/api/missing') === true) res.statusCode = 404;
      res.end(JSON.stringify({ ok: true, 받음: 몸 === '' ? null : JSON.parse(몸) }));
    });
  });
  await new Promise<void>((풀림) => 서버.listen(0, '127.0.0.1', 풀림));
  const 자리 = 서버.address();
  주소 = typeof 자리 === 'object' && 자리 !== null ? `http://127.0.0.1:${자리.port}` : '';
});

afterAll(async () => {
  await new Promise((풀림) => 서버.close(풀림));
});

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  받은길 = [];
  받은머리 = [];
  vi.restoreAllMocks();
});

function 트리(): string {
  const t = mkdtempSync(join(tmpdir(), 'app-state-'));
  자리들.push(t);
  mkdirSync(join(t, 'tests', 'a', 'helpers'), { recursive: true });
  writeFileSync(join(t, 'tests', 'a', 'helpers', 'account.helper.ts'), 도우미);
  return t;
}

describe('실행 — request 형태 도우미 하나를 대상 서버로 부른다', () => {
  it('앱 줄 주소로 부르고 돌려준 값을 찍는다 — 화살표 함수 내보내기도 부른다', async () => {
    const 찍힘 = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 실행(['a', '계정만들기', '["u1", "pw-1"]'], 트리(), { PLATFORM_BASE_URL: 주소 })).toBe(0);
    expect(받은길).toEqual(['POST /api/accounts']);
    expect(찍힘.mock.calls[0]?.[0]).toContain('"아이디": "u1"');
    expect(await 실행(['a', '한줄도우미'], 트리(), { PLATFORM_BASE_URL: 주소 })).toBe(0);
    expect(찍힘.mock.calls[1]?.[0]).toContain('200');
  });

  it('계정 줄의 주소가 환경 주소보다 먼저다 — 앱 서버 확인과 같은 주소로 부른다', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const env = { PLATFORM_BASE_URL: 'http://127.0.0.1:1', PLATFORM_ACCOUNTS: JSON.stringify([{ loginId: 'a', loginPassword: 'pw-secret-1', baseUrl: 주소 }]) };
    expect(await 실행(['a', '한줄도우미'], 트리(), env)).toBe(0);
    expect(받은길).toEqual(['GET /api/ping']);
  });

  it('도우미가 던지면 1 — 오류 글의 비밀번호는 가린다', async () => {
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const env = { PLATFORM_BASE_URL: 주소, PLATFORM_ACCOUNTS: JSON.stringify([{ loginId: 'a', loginPassword: 'pw-secret-1' }]) };
    expect(await 실행(['a', '비밀되비침', '["pw-secret-1"]'], 트리(), env)).toBe(1);
    expect(오류.mock.calls[0]?.[0]).toContain('되비침: ••••••');
    expect(오류.mock.calls[0]?.[0]).not.toContain('pw-secret-1');
  });

  it('앱 자료 폴더가 있으면 불러 본 결과와 던진 오류를 app-state 에 남기고 비밀번호는 가린다', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const 자료 = mkdtempSync(join(tmpdir(), 'app-state-'));
    try {
      const env = { PLATFORM_BASE_URL: 주소, AUTHORING_APP_DIR: 자료, PLATFORM_ACCOUNTS: JSON.stringify([{ loginId: 'a', loginPassword: 'pw-secret-1' }]) };
      expect(await 실행(['a', '한줄도우미'], 트리(), env)).toBe(0);
      expect(await 실행(['a', '비밀되비침', '["pw-secret-1"]'], 트리(), env)).toBe(1);
      const 파일들 = readdirSync(join(자료, 앱기록자리)).sort();
      expect(파일들.map((f) => f.replace(/^\d{17}-/, ''))).toEqual(expect.arrayContaining(['한줄도우미.json', '비밀되비침.json']));
      const 불렀다 = JSON.parse(readFileSync(join(자료, 앱기록자리, 파일들.find((f) => f.endsWith('한줄도우미.json'))!), 'utf8')) as Record<string, unknown>;
      expect(불렀다).toMatchObject({ 함수: '한줄도우미', 인자: [], 값: 200 });
      expect(typeof 불렀다.걸린ms).toBe('number');
      const 던졌다 = readFileSync(join(자료, 앱기록자리, 파일들.find((f) => f.endsWith('비밀되비침.json'))!), 'utf8');
      expect(던졌다).toContain('"오류"');
      expect(던졌다).not.toContain('pw-secret-1');
    } finally {
      rmSync(자료, { recursive: true, force: true });
    }
  });

  it('도우미가 던지지 않아도 4xx · 5xx 응답을 받았으면 1 — 실패 기록으로 남겨 근거가 되지 않는다', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 자료 = mkdtempSync(join(tmpdir(), 'app-state-'));
    자리들.push(자료);
    const env = { PLATFORM_BASE_URL: 주소, AUTHORING_APP_DIR: 자료 };
    expect(await 실행(['a', '조용한실패'], 트리(), env)).toBe(1);
    expect(오류.mock.calls.at(-1)?.[0]).toContain('404 POST /api/missing');
    expect(오류.mock.calls.at(-1)?.[0]).not.toContain('token=t1');
    const 계정 = JSON.stringify([{ loginId: 'qa-user01-long', loginPassword: 'pw-secret-1' }]);
    expect(await 실행(['a', '계정조용한실패', JSON.stringify([{ 주소, 아이디: '$loginId' }])], 트리(), { ...env, PLATFORM_ACCOUNTS: 계정 })).toBe(1);
    expect(오류.mock.calls.at(-1)?.[0]).toContain('404 DELETE /api/missing/');
    expect(오류.mock.calls.at(-1)?.[0]).not.toContain('qa-user01-long');
    expect(오류.mock.calls.at(-1)?.[0]).not.toContain('200');
    const 기록들 = readdirSync(join(자료, 앱기록자리)).map((f) => JSON.parse(readFileSync(join(자료, 앱기록자리, f), 'utf8')) as Record<string, unknown>);
    expect(기록들).toHaveLength(2);
    for (const r of 기록들) expect(r.오류).toMatch(/^응답 404 /);
    expect(await 실행(['a', '읽다던짐'], 트리(), env)).toBe(1);
    expect(오류.mock.calls.at(-1)?.[0]).toContain('본문이 틀렸다 (응답 404 GET /api/missing)');
    expect(globalThis.fetch.name).toBe('fetch');
  });

  it('--admin 이면 어드민 키 헤더를 실은 request 로 부르고, 키가 없으면 부르지 않고 2', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 키 = JSON.stringify({ header: 'X-Admin', value: 'adm-secret-1', baseUrl: 주소 });
    expect(await 실행(['a', '한줄도우미', '--admin'], 트리(), { PLATFORM_BASE_URL: 주소, PLATFORM_ADMIN_KEY: 키 })).toBe(0);
    expect(await 실행(['a', '한줄도우미'], 트리(), { PLATFORM_BASE_URL: 주소, PLATFORM_ADMIN_KEY: 키 })).toBe(0);
    expect(받은머리).toEqual(['adm-secret-1', '']);
    // 키는 키 JSON 의 줄 주소로만 간다 — 계정 줄 주소가 달라도, AI 가 명령 앞에 다른 PLATFORM_BASE_URL 을 붙여도(2026-12-04 LEFT-F1-34)
    const 계정 = JSON.stringify([{ loginId: 'a', loginPassword: 'pw-secret-1', baseUrl: 'http://127.0.0.1:1' }]);
    expect(await 실행(['a', '한줄도우미', '--admin'], 트리(), { PLATFORM_BASE_URL: 주소, PLATFORM_ADMIN_KEY: 키, PLATFORM_ACCOUNTS: 계정 })).toBe(0);
    expect(받은머리.at(-1)).toBe('adm-secret-1');
    expect(await 실행(['a', '한줄도우미', '--admin'], 트리(), { PLATFORM_BASE_URL: 'http://127.0.0.1:1', PLATFORM_ADMIN_KEY: 키 })).toBe(0);
    expect(받은머리.at(-1)).toBe('adm-secret-1');
    받은길 = 받은길.slice(0, 2);
    expect(await 실행(['a', '한줄도우미', '--admin'], 트리(), { PLATFORM_BASE_URL: 주소 })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/어드민 키 없음/);
    // 키 JSON 에 줄 주소가 없으면 PLATFORM_BASE_URL 로 대신 보내지 않는다
    expect(await 실행(['a', '한줄도우미', '--admin'], 트리(), { PLATFORM_BASE_URL: 주소, PLATFORM_ADMIN_KEY: JSON.stringify({ header: 'X-Admin', value: 'adm-secret-1' }) })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/키 줄 주소가 없다/);
    expect(받은길).toHaveLength(2);
  });

  it('첫 매개변수가 request · admin 이 아닌 도우미는 request 를 넣지 않고 준 인자 그대로 부른다 — 대상 서버 주소가 없어도 된다', async () => {
    const 찍힘 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await 실행(['a', '계정으로부르기', '[{"아이디":"u1","암호":"pw"},"글"]'], 트리(), {})).toBe(0);
    expect(찍힘.mock.calls[0]?.[0]).toContain('"받은아이디": "u1"');
    expect(찍힘.mock.calls[0]?.[0]).toContain('"인자수": 2');
    // request 를 안 받는 도우미에 --admin 을 붙이면 키가 실린 줄 알게 되니 부르지 않는다
    const 키 = JSON.stringify({ header: 'X-Admin', value: 'adm-secret-1' });
    expect(await 실행(['a', '계정으로부르기', '[]', '--admin'], 트리(), { PLATFORM_BASE_URL: 주소, PLATFORM_ADMIN_KEY: 키 })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/request 를 받지 않아/);
  });

  it('계정 자리표($loginId · $loginPassword)는 등록된 그 역할 계정 값으로 채워 넘기고 기록에는 자리표로 남긴다', async () => {
    const 찍힘 = vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 자료 = mkdtempSync(join(tmpdir(), 'app-state-'));
    자리들.push(자료);
    const 계정 = JSON.stringify([{ role: '일반 회원', loginId: 'user-1', loginPassword: 'pw-secret-1' }, { role: '관리자', loginId: 'adm-9', loginPassword: 'pw-secret-22' }]);
    const env = { AUTHORING_APP_DIR: 자료, PLATFORM_ACCOUNTS: 계정 };
    expect(await 실행(['a', '계정으로부르기', '[{"아이디":"$loginId","암호":"$loginPassword"},"글"]'], 트리(), env)).toBe(0);
    // 채운 아이디는 출력에서도 가린다. 맞게 채웠는지는 길이로 본다
    expect(찍힘.mock.calls[0]?.[0]).toContain('"아이디길이": 6');
    expect(찍힘.mock.calls[0]?.[0]).toContain('"암호길이": 11');
    expect(await 실행(['a', '계정으로부르기', '[{"아이디":"$loginId:관리자","암호":"$loginPassword:관리자"},"글"]'], 트리(), env)).toBe(0);
    expect(찍힘.mock.calls[1]?.[0]).toContain('"아이디길이": 5');
    expect(찍힘.mock.calls[1]?.[0]).toContain('"암호길이": 12');
    expect(찍힘.mock.calls.map((c) => String(c[0])).join('\n')).not.toMatch(/user-1|adm-9/);
    const 기록들 = readdirSync(join(자료, 앱기록자리)).map((f) => readFileSync(join(자료, 앱기록자리, f), 'utf8'));
    expect(기록들).toHaveLength(2);
    expect(JSON.parse(기록들[0]!)).toMatchObject({ 함수: '계정으로부르기', 인자: [{ 아이디: expect.stringMatching(/^\$loginId/), 암호: expect.stringMatching(/^\$loginPassword/) }, '글'] });
    expect(기록들.join('\n')).not.toMatch(/pw-secret|user-1|adm-9/);
    expect(await 실행(['a', '계정으로부르기', '[{"아이디":"$loginId:없는역할"}]'], 트리(), env)).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/"없는역할" 계정이 없다/);
  });

  it('첫 매개변수가 admin 인 도우미는 --admin 을 적어야 어드민 키를 싣는다 — 안 적으면 부르지 않고 2', async () => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 키 = JSON.stringify({ header: 'X-Admin', value: 'adm-secret-1', baseUrl: 주소 });
    expect(await 실행(['a', '관리만들기', '["가"]'], 트리(), { PLATFORM_BASE_URL: 주소, PLATFORM_ADMIN_KEY: 키 })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/--admin 을 붙여/);
    expect(받은길).toEqual([]);
    expect(await 실행(['a', '관리만들기', '["가"]', '--admin'], 트리(), { PLATFORM_BASE_URL: 주소, PLATFORM_ADMIN_KEY: 키 })).toBe(0);
    expect(받은길).toEqual(['POST /api/admin/things']);
    expect(받은머리).toEqual(['adm-secret-1']);
  });

  it('첫 매개변수 이름이 달라도 타입이 APIRequestContext 면 request 를 넣고, 이름을 변경해 내보낸 도우미는 안쪽 선언을 본다', async () => {
    const 찍힘 = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 실행(['a', '타입으로', '["/api/ping"]'], 트리(), { PLATFORM_BASE_URL: 주소 })).toBe(0);
    expect(받은길).toEqual(['GET /api/ping']);
    expect(await 실행(['a', '바깥계정', '[{"아이디":"u9"}]'], 트리(), {})).toBe(0);
    expect(찍힘.mock.calls.at(-1)?.[0]).toContain('u9');
  });

  it('계정 자리표는 앱 줄과 대상 서버가 같은 계정만 쓰고, 잘못 적은 자리표는 부르지 않고 2', async () => {
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const 계정 = JSON.stringify([{ baseUrl: 주소, role: '일반 회원', loginId: 'user-1', loginPassword: 'pw-secret-1' }, { baseUrl: 'http://other.example', role: '관리자', loginId: 'adm-9', loginPassword: 'pw-secret-22' }]);
    const env = { PLATFORM_ACCOUNTS: 계정 };
    expect(await 실행(['a', '계정으로부르기', '[{"아이디":"$loginId","암호":"$loginPassword"},"글"]'], 트리(), env)).toBe(0);
    // 다른 대상 서버 줄의 관리자 계정을 앱 서버 도우미에 넘기지 않는다
    expect(await 실행(['a', '계정으로부르기', '[{"아이디":"$loginId:관리자","암호":"$loginPassword:관리자"},"글"]'], 트리(), env)).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/"관리자" 계정이 없다/);
    for (const 틀린 of ['$loginId:', '$loginid', '$login']) {
      expect(await 실행(['a', '계정으로부르기', JSON.stringify([{ 아이디: 틀린, 암호: 'x' }])], 트리(), env), 틀린).toBe(2);
      expect(오류.mock.calls.at(-1)?.[0]).toMatch(/자리표/);
    }
  });

  it('자리표로 채운 아이디는 오류 글과 기록에서도 가린다', async () => {
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    const 자료 = mkdtempSync(join(tmpdir(), 'app-state-'));
    자리들.push(자료);
    const env = { AUTHORING_APP_DIR: 자료, PLATFORM_ACCOUNTS: JSON.stringify([{ role: '일반 회원', loginId: 'user-1', loginPassword: 'pw-secret-1' }]) };
    expect(await 실행(['a', '아이디되비침', '[{"아이디":"$loginId"}]'], 트리(), env)).toBe(1);
    expect(오류.mock.calls[0]?.[0]).toContain('로그인 실패: ••••••');
    expect(오류.mock.calls.map((c) => String(c[0])).join('\n')).not.toContain('user-1');
    expect(readdirSync(join(자료, 앱기록자리)).map((f) => readFileSync(join(자료, 앱기록자리, f), 'utf8')).join('\n')).not.toContain('user-1');
  });

  it('주소가 없거나 함수가 없거나 함수가 아니거나 인자가 배열이 아니면 부르지 않고 2', async () => {
    const 오류 = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await 실행(['a', '계정만들기'], 트리(), {})).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/대상 서버 주소를 모른다/);
    expect(await 실행(['a', '없는함수'], 트리(), { PLATFORM_BASE_URL: 주소 })).toBe(2);
    expect(await 실행(['a', '숫자'], 트리(), { PLATFORM_BASE_URL: 주소 })).toBe(2);
    expect(오류.mock.calls.at(-1)?.[0]).toMatch(/함수가 아니다/);
    expect(await 실행(['a', '계정만들기', '{"a":1}'], 트리(), { PLATFORM_BASE_URL: 주소 })).toBe(2);
    expect(await 실행(['없는폴더', '계정만들기'], 트리(), { PLATFORM_BASE_URL: 주소 })).toBe(2);
    expect(받은길).toEqual([]);
  });
});

describe('도우미찾기', () => {
  it('이름을 내보내는 도우미 파일을 찾고 이름이 앞부분만 같으면 안 찾는다', () => {
    const t = 트리();
    expect(도우미찾기(t, 'a', '계정만들기')).toBe(join(t, 'tests', 'a', 'helpers', 'account.helper.ts'));
    expect(도우미찾기(t, 'a', '계정')).toBeNull();
    expect(도우미찾기(t, '../a', '계정만들기')).toBeNull();
  });

  it('두 파일이 같은 이름을 내보내면 디바이스 없이 API 를 부르는 파일을 고른다 — 이름 순으로 앞선 디바이스 파일이 아니라 (LEFT-F1-34)', () => {
    const t = 트리();
    const 자리 = join(t, 'tests', 'a', 'helpers');
    writeFileSync(join(자리, 'a-screen.helper.ts'), 'export async function 글읽기(driver, 번호) { await driver.$("~글").click(); }\n');
    writeFileSync(join(자리, 'b-api.helper.ts'), "export function 글읽기(누구, 번호) { return fetch(`/api/v1/statuses/${번호}`); }\n");
    expect(도우미찾기(t, 'a', '글읽기')).toBe(join(자리, 'b-api.helper.ts'));
    expect(도우미찾기(t, 'a', '계정만들기')).toBe(join(자리, 'account.helper.ts'));
  });

  it('let · var · function* · async function* 선언과 export { 이름 } · export { 안 as 이름 } 목록도 찾고, as 앞 이름과 목록에 없는 이름은 안 찾는다', () => {
    const 글 = "export let 엘 = async (request) => 1;\nexport var 브이 = 1;\nexport async function* 제너(request) {}\nconst 내부 = 1;\nconst 가 = 1;\nconst 나 = 2;\nexport { 내부, 가 as 바깥, type 형 };\n";
    for (const 이름 of ['엘', '브이', '제너', '내부', '바깥', '형']) expect(내보내나(글, 이름), 이름).toBe(true);
    for (const 이름 of ['가', '나', '엘엘']) expect(내보내나(글, 이름), 이름).toBe(false);
  });

  it('도우미 파일이 링크거나 helpers 폴더가 링크면 안 부른다 — 트리 밖 코드를 돌리지 않게', () => {
    const t = 트리();
    const 밖 = mkdtempSync(join(tmpdir(), 'app-state-밖-'));
    자리들.push(밖);
    writeFileSync(join(밖, 'x.helper.ts'), 도우미);
    symlinkSync(join(밖, 'x.helper.ts'), join(t, 'tests', 'a', 'helpers', 'link.helper.ts'));
    rmSync(join(t, 'tests', 'a', 'helpers', 'account.helper.ts'));
    expect(도우미찾기(t, 'a', '계정만들기')).toBeNull();
    rmSync(join(t, 'tests', 'a', 'helpers'), { recursive: true });
    symlinkSync(밖, join(t, 'tests', 'a', 'helpers'));
    expect(도우미찾기(t, 'a', '계정만들기')).toBeNull();
  });
});
