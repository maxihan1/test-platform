import type { APIRequestContext, APIResponse } from '@playwright/test';

export interface 게임로그인결과 {
  상태: number;
  계정번호: number;
  토큰: string;
}

export interface 운영자로그인결과 {
  상태: number;
  토큰: string;
  운영자번호: number;
  운영자아이디: string;
}

export interface 지급건 {
  id: number;
  recalledAt: string | null;
  mails: { playerCharacterId: number; mailMessageId: number; status: string }[];
}

type 본문 = Record<string, unknown>;

export async function JSON읽기(응답: APIResponse): Promise<unknown> {
  const 글 = (await 응답.text()).trim();
  if (!글.startsWith('{') && !글.startsWith('[')) return null;
  try {
    return JSON.parse(글) as unknown;
  } catch (오류) {
    throw new Error(`응답 본문을 JSON 으로 못 읽었다(${응답.url()} · ${String(응답.status())}): ${글.slice(0, 100)}`, { cause: 오류 });
  }
}

export async function 본문읽기(응답: APIResponse): Promise<본문> {
  const 값 = await JSON읽기(응답);
  return typeof 값 === 'object' && 값 !== null ? (값 as 본문) : {};
}

export async function 게임로그인(request: APIRequestContext, 아이디: string, 비밀번호: string): Promise<APIResponse> {
  return request.post('/api/login', { data: { UserName: 아이디, Password: 비밀번호 } });
}

export async function 게임토큰받기(request: APIRequestContext, 아이디: string, 비밀번호: string): Promise<게임로그인결과> {
  const 응답 = await 게임로그인(request, 아이디, 비밀번호);
  const 값 = await 본문읽기(응답);
  return { 상태: 응답.status(), 계정번호: Number(값.accountId ?? -1), 토큰: String(값.token ?? '') };
}

export async function 운영자토큰받기(request: APIRequestContext, 아이디: string, 비밀번호: string): Promise<운영자로그인결과> {
  const 응답 = await request.post('/opsapi/login', { data: { userName: 아이디, password: 비밀번호 } });
  const 값 = await 본문읽기(응답);
  const 운영자 = (값.operator ?? {}) as 본문;
  return { 상태: 응답.status(), 토큰: String(값.token ?? ''), 운영자번호: Number(운영자.id ?? -1), 운영자아이디: String(운영자.userName ?? '') };
}

export function 인증머리(토큰: string): Record<string, string> {
  return { Authorization: `Bearer ${토큰}` };
}

export function 토큰본문(토큰: string): 본문 {
  const 가운데 = 토큰.split('.')[1] ?? '';
  const 글 = Buffer.from(가운데.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8').trim();
  if (!글.startsWith('{')) return {};
  try {
    return JSON.parse(글) as 본문;
  } catch (오류) {
    throw new Error(`토큰 가운데 마디를 JSON 으로 못 읽었다: ${글.slice(0, 60)}`, { cause: 오류 });
  }
}

export function 서명바꾼토큰(토큰: string): string {
  const 마디 = 토큰.split('.');
  const 서명 = 마디[2] ?? '';
  const 끝 = 서명.at(-2) === 'A' ? 'B' : 'A';
  마디[2] = `${서명.slice(0, -2)}${끝}${서명.slice(-1)}`;
  return 마디.join('.');
}

export function 글자(개수: number, 바탕 = 'a'): string {
  return 바탕.repeat(개수);
}

export function 꼬리표(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;
}

export async function 서버시각(request: APIRequestContext): Promise<Date> {
  const 응답 = await request.get('/api/serverstatus');
  const 값 = await 본문읽기(응답);
  const 시각 = new Date(String(값.serverTime ?? ''));
  if (Number.isNaN(시각.getTime())) throw new Error(`GET /api/serverstatus 응답에 serverTime 이 없다(${String(응답.status())}): ${JSON.stringify(값).slice(0, 100)}`);
  return 시각;
}

export async function 서버기준시각(request: APIRequestContext, 분: number): Promise<string> {
  const 지금 = await 서버시각(request);
  return new Date(지금.getTime() + 분 * 60_000).toISOString();
}

export async function 목록조회(admin: APIRequestContext, 주소: string): Promise<{ 상태: number; 값: 본문 }> {
  const 응답 = await admin.get(주소);
  return { 상태: 응답.status(), 값: await 본문읽기(응답) };
}

export async function 계정번호찾기(admin: APIRequestContext, 아이디: string): Promise<number> {
  const { 값 } = await 목록조회(admin, `/opsapi/users?q=${encodeURIComponent(아이디)}&size=100`);
  const 줄 = ((값.items ?? []) as 본문[]).find((u) => String(u.userName).toLowerCase() === 아이디.toLowerCase());
  return 줄 === undefined ? -1 : Number(줄.id);
}

export async function 계정캐릭터찾기(admin: APIRequestContext, 아이디: string): Promise<{ 번호: number; 이름: string }> {
  const 계정번호 = await 계정번호찾기(admin, 아이디);
  if (계정번호 < 0) return { 번호: -1, 이름: '' };
  const { 값 } = await 목록조회(admin, `/opsapi/users/${계정번호}`);
  const 첫 = ((값.characters ?? []) as 본문[])[0];
  return 첫 === undefined ? { 번호: -1, 이름: '' } : { 번호: Number(첫.id), 이름: String(첫.name ?? '') };
}

export async function 제재걸기(admin: APIRequestContext, 계정번호: number, 값: 본문): Promise<APIResponse> {
  return admin.post(`/opsapi/users/${계정번호}/sanctions`, { data: 값 });
}

export async function 제재풀기(admin: APIRequestContext, 제재번호: number, 사유: string): Promise<APIResponse> {
  return admin.post(`/opsapi/sanctions/${제재번호}/release`, { data: { reason: 사유 } });
}

export async function 제재모두풀기(admin: APIRequestContext, 계정번호: number): Promise<void> {
  if (계정번호 < 0) return;
  const { 값 } = await 목록조회(admin, `/opsapi/users/${계정번호}`);
  for (const 제재 of (값.sanctions ?? []) as 본문[]) {
    if (제재.releasedAt === null) await 제재풀기(admin, Number(제재.id), '[QA] 정리');
  }
}

export async function 점검설정읽기(admin: APIRequestContext): Promise<본문> {
  return 본문읽기(await admin.get('/opsapi/maintenance'));
}

export async function 점검설정쓰기(admin: APIRequestContext, 값: 본문): Promise<APIResponse> {
  return admin.put('/opsapi/maintenance', { data: 값 });
}

export function 허용계정번호들(점검설정: 본문): number[] {
  return String(점검설정.allowedAccountIds ?? '')
    .split(',')
    .map((x) => x.trim())
    .filter((x) => x !== '')
    .map(Number);
}

export async function QA플레이어계정번호들(admin: APIRequestContext): Promise<number[]> {
  const { 값 } = await 목록조회(admin, '/opsapi/users?q=qa_player&size=100');
  return ((값.items ?? []) as 본문[]).filter((u) => String(u.userName).toLowerCase().startsWith('qa_player')).map((u) => Number(u.id));
}

export async function 점검허용번호들(admin: APIRequestContext, 앞설정: 본문, 더할번호들: number[] = []): Promise<number[]> {
  return [...new Set([...허용계정번호들(앞설정), ...(await QA플레이어계정번호들(admin)), ...더할번호들])];
}

export async function 점검되돌리기(admin: APIRequestContext, 앞설정: 본문): Promise<void> {
  const QA가켠점검 = 앞설정.enabled === true && String(앞설정.message ?? '').startsWith('[QA]');
  await 점검설정쓰기(admin, {
    enabled: QA가켠점검 ? false : 앞설정.enabled === true,
    message: QA가켠점검 ? '' : String(앞설정.message ?? ''),
    startsAt: QA가켠점검 ? null : (앞설정.startsAt ?? null),
    endsAt: QA가켠점검 ? null : (앞설정.endsAt ?? null),
    allowedAccountIds: 허용계정번호들(앞설정),
  });
}

export function QA공지본문(덧: Partial<Record<'title' | 'body' | 'startsAt' | 'endsAt' | 'enabled', unknown>> = {}): 본문 {
  return { title: `[QA] 공지 ${꼬리표()}`, body: '[QA] 자동 시험 공지', enabled: false, ...덧 };
}

export async function 공지만들기(admin: APIRequestContext, 값: 본문): Promise<APIResponse> {
  return admin.post('/opsapi/notices', { data: 값 });
}

export async function 공지지우기(admin: APIRequestContext, 번호: number): Promise<APIResponse | null> {
  if (번호 < 0) return null;
  return admin.delete(`/opsapi/notices/${번호}`);
}

export async function 공지목록(admin: APIRequestContext): Promise<본문[]> {
  const 값 = await JSON읽기(await admin.get('/opsapi/notices'));
  return Array.isArray(값) ? (값 as 본문[]) : [];
}

export function QA지급본문(캐릭터번호: number, 덧: 본문 = {}): 본문 {
  return {
    characterIds: [캐릭터번호],
    subject: `[QA] 지급 ${꼬리표()}`,
    body: '',
    items: [{ itemName: '체력 물약', quantity: 1 }],
    currencyAmount: 0,
    reason: '[QA] 자동 시험 지급',
    ...덧,
  };
}

export async function 지급하기(admin: APIRequestContext, 값: 본문): Promise<APIResponse> {
  return admin.post('/opsapi/grants', { data: 값 });
}

export async function 지급회수(admin: APIRequestContext, 번호: number, 사유 = '[QA] 정리'): Promise<APIResponse | null> {
  if (번호 < 0) return null;
  return admin.post(`/opsapi/grants/${번호}/recall`, { data: { reason: 사유 } });
}

export async function 지급건찾기(admin: APIRequestContext, 번호: number): Promise<지급건 | null> {
  const { 값 } = await 목록조회(admin, '/opsapi/grants?size=100');
  const 줄 = ((값.items ?? []) as 본문[]).find((g) => Number(g.id) === 번호);
  return 줄 === undefined ? null : (줄 as unknown as 지급건);
}
