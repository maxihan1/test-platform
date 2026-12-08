import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { 캐릭터정보, 골드값, GM읽기, 값꺼내기, type 역할 } from './game-state.helper.js';

const 운영 = 'https://bossroom-api.maxihan.com/opsapi';
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

async function 운영보내기(admin: APIRequestContext, 방법: 'GET' | 'POST' | 'PUT', 경로: string, 본문?: Record<string, unknown>): Promise<unknown> {
  const res = 방법 === 'GET' ? await admin.get(`${운영}${경로}`) : 방법 === 'POST' ? await admin.post(`${운영}${경로}`, { data: 본문 }) : await admin.put(`${운영}${경로}`, { data: 본문 });
  const 글 = await res.text();
  if (!res.ok()) throw new Error(`운영 API ${방법} ${경로} 실패: ${String(res.status())} ${글.slice(0, 200)}`);
  return 글 === '' ? null : (JSON.parse(글) as unknown);
}

export async function 점검켜짐(admin: APIRequestContext): Promise<boolean> {
  const 값 = (await 운영보내기(admin, 'GET', '/maintenance')) as { enabled?: boolean } | null;
  return 값?.enabled === true;
}

export async function 공지수(admin: APIRequestContext): Promise<number> {
  const 지금 = Date.now();
  const 줄들 = (await 운영보내기(admin, 'GET', '/notices')) as { enabled?: boolean; startsAt?: string | null; endsAt?: string | null }[];
  return 줄들.filter((n) => n.enabled !== false && (n.startsAt == null || Date.parse(n.startsAt) <= 지금) && (n.endsAt == null || Date.parse(n.endsAt) > 지금)).length;
}

export async function 골드값기다리기(admin: APIRequestContext, 누구: 역할, 바람: number, 한도ms = 20_000): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = 골드값(await 캐릭터정보(admin, 누구));
  while (지금 !== 바람 && Date.now() < 끝) {
    await 쉬기(1_000);
    지금 = 골드값(await 캐릭터정보(admin, 누구));
  }
  return 지금;
}

export async function 레벨값기다리기(admin: APIRequestContext, 누구: 역할, 바람: number, 한도ms = 20_000): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = (await 캐릭터정보(admin, 누구)).level;
  while (지금 !== 바람 && Date.now() < 끝) {
    await 쉬기(1_000);
    지금 = (await 캐릭터정보(admin, 누구)).level;
  }
  return 지금;
}

export async function 아이템수기다리기(admin: APIRequestContext, 누구: 역할, 이름: string, 바람: number, 한도ms = 20_000): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = (await 캐릭터정보(admin, 누구)).items[이름] ?? 0;
  while (지금 !== 바람 && Date.now() < 끝) {
    await 쉬기(1_000);
    지금 = (await 캐릭터정보(admin, 누구)).items[이름] ?? 0;
  }
  return 지금;
}

export async function 저장될때까지(game: GameDriver, 한도ms = 30_000): Promise<void> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = 값꺼내기(await GM읽기(game, 'stat'), '저장대기');
  while (지금 !== '아니오') {
    if (Date.now() > 끝) throw new Error(`저장이 끝나지 않았다 · GM stat 저장대기=${String(지금)}`);
    await 쉬기(2_000);
    지금 = 값꺼내기(await GM읽기(game, 'stat'), '저장대기');
  }
}
