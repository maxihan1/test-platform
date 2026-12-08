import type { APIResponse, Page } from '@playwright/test';

export type 제재종류 = 'SUSPEND' | 'CHAT_MUTE';

export interface 제재 {
  id: number;
  type: 제재종류;
  reason: string;
  startsAt: string;
  endsAt: string | null;
  releasedAt: string | null;
  releasedBy: string | null;
  releaseReason: string | null;
}

export interface 지급몸 {
  characterIds: number[];
  subject: string;
  body?: string;
  items?: { itemName: string; quantity: number }[];
  currencyAmount?: number;
  reason: string;
}

export interface 공지몸 {
  title: string;
  body: string;
  startsAt?: string | null;
  endsAt?: string | null;
  enabled?: boolean;
}

export interface 점검몸 {
  enabled: boolean;
  message?: string;
  startsAt?: string | null;
  endsAt?: string | null;
  allowedAccountIds?: number[];
}

export interface 운영자기록줄 {
  id: number;
  operator: string;
  area: string;
  action: string;
  target: string;
  detail: string;
  at: string;
}


async function 몸읽기<T>(답: APIResponse, 무엇: string): Promise<T> {
  if (!답.ok()) throw new Error(`${무엇} 실패 — ${String(답.status())} ${(await 답.text()).slice(0, 200)}`);
  return (await 답.json()) as T;
}

export async function 계정번호(page: Page, 아이디: string): Promise<number> {
  const 몸 = await 몸읽기<{ items: { id: number; userName: string }[] }>(await page.request.get(`/api/ops/users?q=${encodeURIComponent(아이디)}&page=1&size=20`), `계정 찾기 ${아이디}`);
  const 줄 = 몸.items.find((u) => u.userName === 아이디);
  if (줄 === undefined) throw new Error(`계정 ${아이디} 를 찾지 못했다`);
  return 줄.id;
}

export async function 캐릭터번호(page: Page, 이름: string): Promise<number> {
  const 목록 = await 몸읽기<{ id: number; name: string }[]>(await page.request.get(`/api/ops/characters?q=${encodeURIComponent(이름)}`), `캐릭터 찾기 ${이름}`);
  const 줄 = 목록.find((c) => c.name === 이름);
  if (줄 === undefined) throw new Error(`캐릭터 ${이름} 를 찾지 못했다`);
  return 줄.id;
}

export async function 제재목록(page: Page, 계정: number): Promise<제재[]> {
  const 몸 = await 몸읽기<{ sanctions: 제재[] }>(await page.request.get(`/api/ops/users/${계정}`), `계정 상세 ${계정}`);
  return 몸.sanctions;
}

const 적용중인가 = (s: 제재): boolean => s.releasedAt === null && (s.endsAt === null || new Date(s.endsAt).getTime() > Date.now());

export async function 제재걸기(page: Page, 계정: number, 종류: 제재종류, 사유: string, 끝: string | null = null): Promise<number> {
  const 몸 = await 몸읽기<{ id: number }>(await page.request.post(`/api/ops/users/${계정}/sanctions`, { data: { type: 종류, reason: 사유, endsAt: 끝 } }), `제재 걸기 ${종류}`);
  return 몸.id;
}

export async function 제재풀기(page: Page, 제재번호: number, 사유: string): Promise<void> {
  await 몸읽기(await page.request.post(`/api/ops/sanctions/${제재번호}/release`, { data: { reason: 사유 } }), `제재 해제 ${제재번호}`);
}

export async function 제재모두풀기(page: Page, 계정: number, 사유 = '[QA] 정리'): Promise<number> {
  const 걸린 = (await 제재목록(page, 계정)).filter(적용중인가);
  for (const s of 걸린) await 제재풀기(page, s.id, 사유);
  return 걸린.length;
}

export async function 지급보내기(page: Page, 몸: 지급몸): Promise<number> {
  const 답 = await 몸읽기<{ id: number }>(await page.request.post('/api/ops/grants', { data: { body: '', items: [], currencyAmount: 0, ...몸 } }), `지급 보내기 ${몸.subject}`);
  return 답.id;
}

export async function 지급회수(page: Page, 지급번호: number, 사유: string): Promise<{ recalled: number; partlyRecalled: number; alreadyTaken: number }> {
  return 몸읽기(await page.request.post(`/api/ops/grants/${지급번호}/recall`, { data: { reason: 사유 } }), `지급 회수 ${지급번호}`);
}

export async function 제목으로지급찾기(page: Page, 제목: string): Promise<number[]> {
  const 몸 = await 몸읽기<{ items: { id: number; subject: string }[] }>(await page.request.get('/api/ops/grants?page=1&size=50'), '지급 이력 읽기');
  return 몸.items.filter((g) => g.subject === 제목).map((g) => g.id);
}

export async function 지급정리(page: Page, 지급번호들: readonly number[], 사유 = '[QA] 정리'): Promise<void> {
  for (const 번호 of 지급번호들) {
    const 답 = await page.request.post(`/api/ops/grants/${번호}/recall`, { data: { reason: 사유 } });
    if (답.ok() || 답.status() === 409) continue;
    throw new Error(`지급 정리 ${번호} 실패 — ${String(답.status())} ${(await 답.text()).slice(0, 200)}`);
  }
}

export async function 제목으로지급정리(page: Page, 제목: string): Promise<void> {
  await 지급정리(page, await 제목으로지급찾기(page, 제목));
}

export async function 공지만들기(page: Page, 몸: 공지몸): Promise<number> {
  const 답 = await 몸읽기<{ id: number }>(await page.request.post('/api/ops/notices', { data: { startsAt: null, endsAt: null, enabled: true, ...몸 } }), `공지 만들기 ${몸.title}`);
  return 답.id;
}

export async function 공지지우기(page: Page, 공지번호: number): Promise<void> {
  const 답 = await page.request.delete(`/api/ops/notices/${공지번호}`);
  if (답.ok() || 답.status() === 404) return;
  throw new Error(`공지 지우기 ${공지번호} 실패 — ${String(답.status())}`);
}

export async function 제목으로공지정리(page: Page, 제목: string): Promise<void> {
  const 목록 = await 몸읽기<{ id: number; title: string }[]>(await page.request.get('/api/ops/notices'), '공지 목록 읽기');
  for (const n of 목록.filter((x) => x.title === 제목)) await 공지지우기(page, n.id);
}

export async function 점검설정(page: Page, 몸: 점검몸): Promise<void> {
  await 몸읽기(await page.request.put('/api/ops/maintenance', { data: { message: '', startsAt: null, endsAt: null, allowedAccountIds: [], ...몸 } }), '점검 설정');
}

export async function 점검끄기(page: Page): Promise<void> {
  await 점검설정(page, { enabled: false });
}

export async function 운영자기록(page: Page, 거르기: { area?: string; q?: string; size?: number } = {}): Promise<{ total: number; items: 운영자기록줄[] }> {
  const 주소 = `/api/ops/logs/audit?area=${거르기.area ?? ''}&q=${encodeURIComponent(거르기.q ?? '')}&page=1&size=${String(거르기.size ?? 20)}`;
  return 몸읽기(await page.request.get(주소), '운영자 작업 기록 읽기');
}


export async function 요약숫자(page: Page): Promise<{ users: number; characters: number; suspended: number; chatMuted: number; maintenance: boolean; noticesShowing: number; grantsToday: number; unclaimedGrantMails: number }> {
  return 몸읽기(await page.request.get('/api/ops/summary'), '대시보드 숫자 읽기');
}
