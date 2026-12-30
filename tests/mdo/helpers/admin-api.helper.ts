import type { APIResponse, Page } from '@playwright/test';

const 범위 = 'read write admin:read admin:write';
const 돌아올곳 = 'urn:ietf:wg:oauth:2.0:oob';
const 토큰들 = new Map<string, string>();

type 심각도 = 'noop' | 'silence' | 'suspend';
type IP심각도 = 'sign_up_requires_approval' | 'sign_up_block' | 'no_access';
type 조치 = 'none' | 'sensitive' | 'disable' | 'silence' | 'suspend';
type 조치풀기 = 'enable' | 'unsilence' | 'unsuspend' | 'unsensitive' | 'approve' | 'reject';

async function 몸<T>(응답: APIResponse, 무엇: string): Promise<T> {
  if (!응답.ok()) throw new Error(`${무엇} 실패 — ${응답.status()} ${(await 응답.text()).slice(0, 200)}`);
  return (await 응답.json()) as T;
}

async function 세션열쇠(page: Page): Promise<string> {
  const 쿠키 = await page.context().cookies();
  return 쿠키.filter((c) => c.name.includes('session') || c.name.includes('remember')).map((c) => `${c.name}=${c.value}`).join(';');
}

export async function 관리토큰받기(page: Page): Promise<string> {
  const 열쇠 = await 세션열쇠(page);
  const 있던것 = 토큰들.get(열쇠);
  if (있던것 !== undefined) return 있던것;
  const 앱 = await 몸<{ client_id: string; client_secret: string }>(
    await page.request.post('/api/v1/apps', { form: { client_name: 'mdo-test-prep', redirect_uris: 돌아올곳, scopes: 범위 } }),
    '준비용 앱 만들기',
  );
  const 돌아갈곳 = page.url();
  await page.goto(`/oauth/authorize?response_type=code&client_id=${encodeURIComponent(앱.client_id)}&redirect_uri=${encodeURIComponent(돌아올곳)}&scope=${encodeURIComponent(범위)}`);
  if (!/[?&]code=/.test(page.url())) {
    await page.getByRole('button', { name: '승인', exact: true }).click();
    await page.waitForURL(/[?&]code=/);
  }
  const 코드 = new URL(page.url()).searchParams.get('code');
  if (코드 === null) throw new Error('관리 토큰 승인 코드를 못 받았다');
  const 토큰 = await 몸<{ access_token: string }>(
    await page.request.post('/oauth/token', { form: { grant_type: 'authorization_code', code: 코드, client_id: 앱.client_id, client_secret: 앱.client_secret, redirect_uri: 돌아올곳, scope: 범위 } }),
    '관리 토큰 받기',
  );
  토큰들.set(열쇠, 토큰.access_token);
  if (돌아갈곳.startsWith('http')) await page.goto(돌아갈곳);
  return 토큰.access_token;
}

async function 머리(page: Page): Promise<Record<string, string>> {
  return { Authorization: `Bearer ${await 관리토큰받기(page)}` };
}

export async function 계정번호찾기(page: Page, 아이디: string): Promise<string> {
  const 줄들 = await 몸<{ id: string; username: string }[]>(
    await page.request.get(`/api/v1/admin/accounts?local=true&username=${encodeURIComponent(아이디)}`, { headers: await 머리(page) }),
    `계정 ${아이디} 찾기`,
  );
  const 줄 = 줄들.find((a) => a.username === 아이디);
  if (줄 === undefined) throw new Error(`계정 ${아이디} 를 못 찾았다`);
  return 줄.id;
}

export async function 리모트계정찾기(page: Page): Promise<{ 번호: string; 도메인: string }> {
  const 차단 = await 몸<{ domain: string }[]>(await page.request.get('/api/v1/admin/domain_blocks?limit=200', { headers: await 머리(page) }), '도메인 차단 목록');
  const 줄들 = await 몸<{ id: string; domain: string | null }[]>(await page.request.get('/api/v1/admin/accounts?remote=true&active=true&limit=100', { headers: await 머리(page) }), '리모트 계정 목록');
  const 줄 = 줄들.find((a) => a.domain !== null && !차단.some((d) => a.domain === d.domain || a.domain?.endsWith(`.${d.domain}`)));
  if (줄 === undefined || 줄.domain === null) throw new Error('이 서버에 도메인 차단이 없는 리모트 계정이 없다');
  return { 번호: 줄.id, 도메인: 줄.domain };
}

export async function 신고만들기(page: Page, 대상아이디: string, 메모 = '자동 테스트 신고', 분류: 'other' | 'spam' | 'legal' = 'other'): Promise<string> {
  const 번호 = await 계정번호찾기(page, 대상아이디);
  const 신고 = await 몸<{ id: string }>(
    await page.request.post('/api/v1/reports', { headers: await 머리(page), form: { account_id: 번호, comment: 메모, category: 분류 } }),
    '신고 만들기',
  );
  return 신고.id;
}

export async function 신고해결(page: Page, 번호: string): Promise<void> {
  await 몸<unknown>(await page.request.post(`/api/v1/admin/reports/${번호}/resolve`, { headers: await 머리(page) }), '신고 해결');
}

export async function 계정조치하기(page: Page, 번호: string, 종류: 조치): Promise<void> {
  const 응답 = await page.request.post(`/api/v1/admin/accounts/${번호}/action`, { headers: await 머리(page), form: { type: 종류, send_email_notification: 'false' } });
  if (!응답.ok()) throw new Error(`계정 조치 ${종류} 실패 — ${응답.status()}`);
}

export async function 계정조치풀기(page: Page, 번호: string, 종류: 조치풀기): Promise<void> {
  await 몸<unknown>(await page.request.post(`/api/v1/admin/accounts/${번호}/${종류}`, { headers: await 머리(page) }), `계정 ${종류}`);
}

export async function 계정승인여부(page: Page, 번호: string): Promise<boolean> {
  return (await 몸<{ approved: boolean }>(await page.request.get(`/api/v1/admin/accounts/${번호}`, { headers: await 머리(page) }), '계정 승인 상태 읽기')).approved;
}

export async function 계정지우기(page: Page, 번호: string): Promise<void> {
  const 계정 = await 몸<{ approved: boolean; suspended?: boolean }>(await page.request.get(`/api/v1/admin/accounts/${번호}`, { headers: await 머리(page) }), '계정 읽기');
  if (!계정.approved) {
    await 계정조치풀기(page, 번호, 'reject');
    return;
  }
  if (계정.suspended !== true) await 계정조치하기(page, 번호, 'suspend');
  const 응답 = await page.request.delete(`/api/v1/admin/accounts/${번호}`, { headers: await 머리(page) });
  if (!응답.ok()) throw new Error(`계정 삭제 실패 — ${응답.status()}`);
}

export async function 도메인차단만들기(page: Page, 도메인: string, 정도: 심각도 = 'silence'): Promise<string> {
  return (await 몸<{ id: string }>(await page.request.post('/api/v1/admin/domain_blocks', { headers: await 머리(page), form: { domain: 도메인, severity: 정도 } }), '도메인 차단 만들기')).id;
}

export async function 도메인차단지우기(page: Page, 번호: string): Promise<void> {
  await 몸<unknown>(await page.request.delete(`/api/v1/admin/domain_blocks/${번호}`, { headers: await 머리(page) }), '도메인 차단 삭제');
}

export async function 도메인차단번호찾기(page: Page, 도메인: string): Promise<string | null> {
  const 줄들 = await 몸<{ id: string; domain: string }[]>(await page.request.get('/api/v1/admin/domain_blocks?limit=200', { headers: await 머리(page) }), '도메인 차단 목록');
  return 줄들.find((d) => d.domain === 도메인)?.id ?? null;
}

export async function 도메인차단수세기(page: Page, 도메인: string): Promise<number> {
  const 줄들 = await 몸<{ domain: string }[]>(await page.request.get('/api/v1/admin/domain_blocks?limit=200', { headers: await 머리(page) }), '도메인 차단 목록');
  return 줄들.filter((d) => d.domain === 도메인).length;
}

export async function 이메일도메인차단만들기(page: Page, 도메인: string): Promise<string> {
  return (await 몸<{ id: string }>(await page.request.post('/api/v1/admin/email_domain_blocks', { headers: await 머리(page), form: { domain: 도메인 } }), '이메일 도메인 차단 만들기')).id;
}

export async function 이메일도메인차단지우기(page: Page, 번호: string): Promise<void> {
  await 몸<unknown>(await page.request.delete(`/api/v1/admin/email_domain_blocks/${번호}`, { headers: await 머리(page) }), '이메일 도메인 차단 삭제');
}

export async function 이메일도메인차단번호찾기(page: Page, 도메인: string): Promise<string | null> {
  const 줄들 = await 몸<{ id: string; domain: string }[]>(await page.request.get('/api/v1/admin/email_domain_blocks?limit=200', { headers: await 머리(page) }), '이메일 도메인 차단 목록');
  return 줄들.find((d) => d.domain === 도메인)?.id ?? null;
}

export async function IP규칙만들기(page: Page, 주소: string, 정도: IP심각도 = 'no_access'): Promise<string> {
  return (await 몸<{ id: string }>(await page.request.post('/api/v1/admin/ip_blocks', { headers: await 머리(page), form: { ip: 주소, severity: 정도 } }), 'IP 규칙 만들기')).id;
}

export async function IP규칙지우기(page: Page, 번호: string): Promise<void> {
  await 몸<unknown>(await page.request.delete(`/api/v1/admin/ip_blocks/${번호}`, { headers: await 머리(page) }), 'IP 규칙 삭제');
}

export async function IP규칙번호찾기(page: Page, 주소: string): Promise<string | null> {
  const 줄들 = await 몸<{ id: string; ip: string }[]>(await page.request.get('/api/v1/admin/ip_blocks?limit=200', { headers: await 머리(page) }), 'IP 규칙 목록');
  return 줄들.find((d) => d.ip === 주소 || d.ip.startsWith(`${주소}/`))?.id ?? null;
}
