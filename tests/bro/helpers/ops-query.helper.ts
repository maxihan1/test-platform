import type { APIResponse, Page } from '@playwright/test';

import { 운영자기록, 제재목록, type 운영자기록줄, type 제재종류 } from './ops-api.helper.js';

export interface 계정줄 {
  id: number;
  userName: string;
  email: string;
  characterCount: number;
}

export interface 계정상세몸 {
  id: number;
  userName: string;
  characters: { id: number; name: string }[];
  sanctions: { id: number }[];
}

export interface 지급기록 {
  id: number;
  subject: string;
  items: { itemName: string; quantity: number }[];
  currencyAmount: number;
  reason: string;
  createdBy: string;
  createdAt: string;
  recalledAt: string | null;
  recalledBy: string | null;
  mails: { playerCharacterId: number; characterName: string; mailMessageId: number; status: string }[];
}

async function 몸읽기<T>(답: APIResponse, 무엇: string): Promise<T> {
  if (!답.ok()) throw new Error(`${무엇} 실패 — ${String(답.status())} ${(await 답.text()).slice(0, 200)}`);
  return (await 답.json()) as T;
}

async function 유저쪽읽기(page: Page, 쪽: number): Promise<{ items: 계정줄[]; total: number }> {
  return 몸읽기(await page.request.get(`/api/ops/users?q=&page=${String(쪽)}&size=100`), `유저 목록 ${String(쪽)}쪽 읽기`);
}

async function 모든계정(page: Page): Promise<계정줄[]> {
  const 모두: 계정줄[] = [];
  for (let 쪽 = 1; 쪽 <= 50; 쪽 += 1) {
    const 몸 = await 유저쪽읽기(page, 쪽);
    모두.push(...몸.items);
    if (몸.items.length === 0 || 모두.length >= 몸.total) break;
  }
  return 모두;
}

async function 다시읽기<T>(읽기: () => Promise<T>, 됐나: (값: T) => boolean, 한도ms: number): Promise<T> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    const 값 = await 읽기();
    if (됐나(값) || Date.now() > 끝) return 값;
    await new Promise((r) => setTimeout(r, 500));
  }
}

export async function 유저총수(page: Page): Promise<number> {
  return (await 유저쪽읽기(page, 1)).total;
}

export async function 캐릭터수합(page: Page): Promise<number> {
  return (await 모든계정(page)).reduce((합, u) => 합 + u.characterCount, 0);
}

export async function 점검기록건수(page: Page, 찾을글: string, 한도ms = 10_000): Promise<number> {
  return 다시읽기(async () => (await 운영자기록(page, { area: 'MAINTENANCE', q: 찾을글 })).total, (수) => 수 > 0, 한도ms);
}

export async function 기록기다리기(page: Page, 지급번호: number, 행동: string, 한도ms = 10_000): Promise<운영자기록줄[]> {
  const 읽기 = async (): Promise<운영자기록줄[]> => (await 운영자기록(page, { area: 'GRANT', size: 50 })).items.filter((줄) => 줄.action === 행동 && 줄.target === `지급 #${String(지급번호)}`);
  return 다시읽기(읽기, (줄들) => 줄들.length > 0, 한도ms);
}

export async function 지급읽기(page: Page, 번호: number): Promise<지급기록> {
  const 몸 = await 몸읽기<{ items: 지급기록[] }>(await page.request.get('/api/ops/grants?page=1&size=50'), '지급 이력 읽기');
  const 줄 = 몸.items.find((g) => g.id === 번호);
  if (줄 === undefined) throw new Error(`지급 #${String(번호)} 이 최근 50건에 없다`);
  return 줄;
}

export async function 계정상세(page: Page, 계정: number): Promise<계정상세몸> {
  return 몸읽기<계정상세몸>(await page.request.get(`/api/ops/users/${String(계정)}`), `계정 상세 ${String(계정)}`);
}

export async function 캐릭터없는계정(page: Page): Promise<계정줄> {
  const 줄 = (await 모든계정(page)).find((u) => u.characterCount === 0);
  if (줄 === undefined) throw new Error('캐릭터가 없는 계정을 찾지 못했다');
  return 줄;
}

export async function 제재없는계정(page: Page): Promise<계정줄> {
  for (const 줄 of await 모든계정(page)) {
    if ((await 계정상세(page, 줄.id)).sanctions.length === 0) return 줄;
  }
  throw new Error('제재 이력이 없는 계정을 찾지 못했다');
}

export async function 이메일에만숫자든계정(page: Page): Promise<{ 계정: 계정줄; 숫자: string }> {
  for (const 줄 of await 모든계정(page)) {
    if (줄.characterCount !== 0) continue;
    for (const 묶음 of 줄.email.split('@')[0]?.match(/\d{6,}/g) ?? []) {
      for (let 앞 = 0; 앞 + 6 <= 묶음.length; 앞 += 1) {
        const 숫자 = 묶음.slice(앞, 앞 + 9);
        if (숫자.startsWith('0') || 줄.userName.includes(숫자) || 숫자 === String(줄.id)) continue;
        return { 계정: 줄, 숫자 };
      }
    }
  }
  throw new Error('이메일에만 숫자가 든 계정을 찾지 못했다');
}

export async function 캐릭터계정번호(page: Page, 이름: string): Promise<number> {
  const 목록 = await 몸읽기<{ name: string; accountId: number }[]>(await page.request.get(`/api/ops/characters?q=${encodeURIComponent(이름)}`), `캐릭터 찾기 ${이름}`);
  const 줄 = 목록.find((c) => c.name === 이름);
  if (줄 === undefined) throw new Error(`캐릭터 ${이름} 를 찾지 못했다`);
  return 줄.accountId;
}

export async function 적용중제재수(page: Page, 계정: number, 종류: 제재종류): Promise<number> {
  return (await 제재목록(page, 계정)).filter((s) => s.type === 종류 && s.releasedAt === null && (s.endsAt === null || new Date(s.endsAt).getTime() > Date.now())).length;
}
