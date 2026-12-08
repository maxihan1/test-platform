import type { APIRequestContext } from '@playwright/test';

import { 계정, type 역할 } from './account.helper.js';

const 운영 = 'https://bossroom-api.maxihan.com/opsapi';
const 건제재: number[] = [];

async function 운영부르기(admin: APIRequestContext, 방법: 'GET' | 'POST' | 'PUT' | 'DELETE', 경로: string, 본문?: Record<string, unknown>): Promise<unknown> {
  const 설정 = 본문 === undefined ? {} : { data: 본문 };
  const res =
    방법 === 'GET' ? await admin.get(`${운영}${경로}`) : 방법 === 'POST' ? await admin.post(`${운영}${경로}`, 설정) : 방법 === 'PUT' ? await admin.put(`${운영}${경로}`, 설정) : await admin.delete(`${운영}${경로}`);
  const 글 = await res.text();
  if (!res.ok()) throw new Error(`운영 API ${방법} ${경로} 실패: ${String(res.status())} ${글.slice(0, 200)}`);
  return 글 === '' ? null : (JSON.parse(글) as unknown);
}

export async function 계정정보(admin: APIRequestContext, 누구: 역할): Promise<{ id: number; suspended: boolean; chatMuted: boolean }> {
  const 아이디 = 계정(누구).아이디;
  const 값 = (await 운영부르기(admin, 'GET', `/users?q=${encodeURIComponent(아이디)}`)) as { items: { id: number; userName: string; suspended: boolean; chatMuted: boolean }[] };
  const 하나 = 값.items.find((x) => x.userName === 아이디);
  if (하나 === undefined) throw new Error(`운영 API 에 ${누구} 계정이 없다`);
  return 하나;
}

export interface 캐릭터값 {
  id: number;
  name: string;
  level: number;
  currencies: { CurrencyName: string; Amount: number }[];
  items: Record<string, number>;
}

export async function 캐릭터정보(admin: APIRequestContext, 누구: 역할): Promise<캐릭터값> {
  const 이름 = 계정(누구).아이디;
  const 값 = (await 운영부르기(admin, 'GET', `/characters?q=${encodeURIComponent(이름)}`)) as 캐릭터값[];
  const 하나 = 값.find((x) => x.name === 이름);
  if (하나 === undefined) throw new Error(`운영 API 에 ${누구} 캐릭터가 없다`);
  return 하나;
}

export function 골드값(캐릭터: 캐릭터값): number {
  return 캐릭터.currencies.find((c) => c.CurrencyName === 'Gold')?.Amount ?? 0;
}

export async function 우편지급(
  admin: APIRequestContext,
  누구: 역할,
  우편: { 제목: string; 본문?: string; 아이템?: { itemName: string; quantity: number }[]; 골드?: number },
): Promise<number> {
  if (!우편.제목.startsWith('[QA]')) throw new Error('테스트 우편 제목은 [QA] 로 시작한다');
  const 캐릭터 = await 캐릭터정보(admin, 누구);
  await 운영부르기(admin, 'POST', '/grants', {
    characterIds: [캐릭터.id],
    subject: 우편.제목,
    body: 우편.본문 ?? 우편.제목,
    items: 우편.아이템 ?? [],
    currencyAmount: 우편.골드 ?? 0,
    reason: 'QA 테스트',
  });
  const 이력 = await 지급이력(admin, 20);
  const 그 = 이력.find((g) => g.subject === 우편.제목 && g.mails.some((m) => m.playerCharacterId === 캐릭터.id));
  if (그 === undefined) throw new Error(`지급 이력에서 "${우편.제목}" 을 못 찾았다`);
  return 그.id;
}

export interface 지급줄 {
  id: number;
  subject: string;
  mails: { playerCharacterId: number; status: string }[];
}

export async function 지급이력(admin: APIRequestContext, size = 20): Promise<지급줄[]> {
  return ((await 운영부르기(admin, 'GET', `/grants?size=${String(size)}`)) as { items: 지급줄[] }).items;
}

export async function 지급상태기다리기(admin: APIRequestContext, 지급번호: number, 바람: string, 한도ms = 20_000): Promise<string> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = '';
  while (Date.now() < 끝) {
    지금 = (await 지급이력(admin, 30)).find((g) => g.id === 지급번호)?.mails[0]?.status ?? '없음';
    if (지금 === 바람) return 지금;
    await new Promise((r) => setTimeout(r, 1_000));
  }
  return 지금;
}

export async function 지급회수(admin: APIRequestContext, 지급번호: number): Promise<void> {
  await 운영부르기(admin, 'POST', `/grants/${String(지급번호)}/recall`, { reason: 'QA 테스트 회수' });
}

export async function QA우편회수(admin: APIRequestContext): Promise<void> {
  for (const g of await 지급이력(admin, 50)) {
    if (g.subject.startsWith('[QA]') && g.mails.some((m) => m.status === 'SENT')) await 지급회수(admin, g.id);
  }
}

export async function 제재걸기(admin: APIRequestContext, 누구: '두 번째 플레이어', 종류: 'SUSPEND' | 'CHAT_MUTE', 끝시각?: string, 사유 = 'QA 테스트'): Promise<number> {
  const { id } = await 계정정보(admin, 누구);
  const 값 = (await 운영부르기(admin, 'POST', `/users/${String(id)}/sanctions`, { type: 종류, reason: 사유, ...(끝시각 === undefined ? {} : { endsAt: 끝시각 }) })) as { id: number };
  건제재.push(값.id);
  return 값.id;
}

export async function 제재풀기(admin: APIRequestContext, 제재번호: number): Promise<void> {
  await 운영부르기(admin, 'POST', `/sanctions/${String(제재번호)}/release`, { reason: 'QA 테스트 끝' });
}

export async function 건제재풀기(admin: APIRequestContext): Promise<void> {
  while (건제재.length > 0) {
    const 번호 = 건제재.pop();
    if (번호 === undefined) break;
    const res = await admin.post(`${운영}/sanctions/${String(번호)}/release`, { data: { reason: 'QA 테스트 끝' } });
    if (!res.ok() && res.status() !== 404 && res.status() !== 409) throw new Error(`제재 ${String(번호)} 풀기 실패: ${String(res.status())}`);
  }
}

export async function 점검설정(admin: APIRequestContext, 켬: boolean, 문구 = '', 허용: 역할[] = [], 끝시각: string | null = null): Promise<void> {
  const 허용번호: number[] = [];
  for (const 누구 of 허용) 허용번호.push((await 계정정보(admin, 누구)).id);
  await 운영부르기(admin, 'PUT', '/maintenance', { enabled: 켬, message: 문구, startsAt: null, endsAt: 끝시각, allowedAccountIds: 허용번호 });
}

export interface 공지줄 {
  id: number;
  title: string;
}

export async function 공지올리기(admin: APIRequestContext, 제목: string, 본문: string): Promise<number> {
  if (!제목.startsWith('[QA]')) throw new Error('테스트 공지 제목은 [QA] 로 시작한다');
  const 지금 = Date.now();
  const 값 = (await 운영부르기(admin, 'POST', '/notices', {
    title: 제목,
    body: 본문,
    startsAt: new Date(지금 - 60_000).toISOString(),
    endsAt: new Date(지금 + 3_600_000).toISOString(),
    enabled: true,
  })) as 공지줄;
  return 값.id;
}

export async function QA공지지우기(admin: APIRequestContext): Promise<void> {
  for (const n of (await 운영부르기(admin, 'GET', '/notices')) as 공지줄[]) {
    if (n.title.startsWith('[QA]')) await 운영부르기(admin, 'DELETE', `/notices/${String(n.id)}`);
  }
}
