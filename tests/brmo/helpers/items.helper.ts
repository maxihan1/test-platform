import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { HUD상단바 } from '../components/hud-window.component.js';
import { 가방창, type 장착칸이름 } from '../pages/bag.page.js';
import { 우편함창 } from '../pages/mail.page.js';
import { 상점창 } from '../pages/shop.page.js';
import { 가방에든개수 } from './entry.helper.js';
import { 우편지급 } from './game-state.helper.js';
import { GM상태, GM전리품, 열린창모두닫기 } from './gm.helper.js';
import { 지금장면 } from './play.helper.js';
import { 글색 } from './social.helper.js';
import { 바뀔때까지 } from './wait.helper.js';


export async function 저장될때까지(game: GameDriver, 한도초 = 30): Promise<string> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 값 = (await GM상태(game))['저장대기'] ?? '';
  while (값 !== '아니오' && Date.now() < 끝) 값 = (await GM상태(game))['저장대기'] ?? '';
  return 값;
}

export function 가방속개수(표: Record<string, Record<string, string>>, 이름: string): number {
  return Object.keys(표).filter((열쇠) => 열쇠.startsWith(`${이름}#`)).length;
}

export async function 상점에서사기(game: GameDriver, 이름: string, 개수 = 1): Promise<void> {
  const 바 = new HUD상단바(game);
  const 상점 = await 상점창.열기(game);
  for (let 번 = 0; 번 < 개수; 번 += 1) {
    const 앞 = await 바.골드();
    await 상점.구매(이름);
    const 뒤 = await 바뀔때까지(() => 바.골드(), 앞);
    if (뒤 === 앞) throw new Error(`상점에서 "${이름}" 을 못 샀다 — 골드 ${String(앞)} 그대로`);
  }
  await 상점.닫기();
}

export async function 가방개수맞추기(game: GameDriver, 이름: string, 수: number): Promise<number> {
  let 지금 = await 가방에든개수(game, 이름);
  while (지금 > 수) {
    const 가방 = await 가방창.열기(game);
    const 앞줄 = await 가방.줄이름글들();
    await 가방.판매(이름);
    const 뒤줄 = await 바뀔때까지(() => 가방.줄이름글들(), 앞줄);
    if (JSON.stringify(뒤줄) === JSON.stringify(앞줄)) throw new Error(`가방 "${이름}" 판매가 안 됐다 — ${앞줄.join(', ')}`);
    지금 = await 가방에든개수(game, 이름);
  }
  if (지금 < 수) {
    await 상점에서사기(game, 이름, 수 - 지금);
    지금 = await 가방에든개수(game, 이름);
  }
  await 열린창모두닫기(game);
  if (지금 !== 수) throw new Error(`가방 "${이름}" 을 ${String(수)}개로 못 맞췄다 — 지금 ${String(지금)}개`);
  return 지금;
}

export async function 장착칸비우기(game: GameDriver, 칸들: readonly 장착칸이름[] = ['무기', '갑옷', '장신구']): Promise<void> {
  const 가방 = await 가방창.열기(game);
  for (const 칸 of 칸들) {
    const 앞 = await 가방.장착칸(칸);
    if (!앞.단추들.includes('해제')) continue;
    await 가방.해제(칸);
    const 뒤 = await 바뀔때까지(async () => (await 가방.장착칸(칸)).이름, 앞.이름);
    if (뒤 === 앞.이름) throw new Error(`가방 ${칸} 칸 "${앞.이름}" 해제가 안 됐다`);
  }
  await 가방.닫기();
}

export async function 장착해두기(game: GameDriver, 이름: string, 칸: 장착칸이름): Promise<void> {
  let 가방 = await 가방창.열기(game);
  if ((await 가방.장착칸(칸)).이름 === 이름) {
    await 가방.닫기();
    return;
  }
  if ((await 가방.줄순번들(이름)).length === 0) {
    await 상점에서사기(game, 이름);
    가방 = await 가방창.열기(game);
  }
  const 앞 = (await 가방.장착칸(칸)).이름;
  await 가방.장착(이름);
  const 뒤 = await 바뀔때까지(async () => (await 가방.장착칸(칸)).이름, 앞);
  if (뒤 !== 이름) throw new Error(`"${이름}" 을 ${칸} 칸에 못 꼈다 — 지금 ${뒤}`);
  await 가방.닫기();
}

async function 우편줄기다리기(우편함: 우편함창, 제목: string, 한도초 = 10): Promise<void> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 제목들: string[] = [];
  do {
    if ((await 우편함.빈우편함안내()) === null) 제목들 = await 우편함.우편제목들();
    if (제목들.includes(제목)) return;
  } while (Date.now() < 끝);
  throw new Error(`우편함에 "${제목}" 우편이 ${String(한도초)}초 안에 안 보였다 · 보이는 우편 ${제목들.join(', ') || '없음'}`);
}

export async function 우편함열고기다리기(game: GameDriver, 제목: string): Promise<우편함창> {
  await 열린창모두닫기(game);
  const 우편함 = await 우편함창.열기(game);
  await 우편줄기다리기(우편함, 제목);
  return 우편함;
}

export async function 우편받아두기(game: GameDriver, admin: APIRequestContext, 이름: string, 제목: string, 아이템: { itemName: string; quantity: number }[], 골드 = 0): Promise<void> {
  await 우편지급(admin, 이름, 제목, 아이템, 골드);
  const 우편함 = await 우편함열고기다리기(game, 제목);
  const 앞 = (await 우편함.줄글(제목)).첨부;
  await 우편함.받기(제목);
  const 뒤 = await 바뀔때까지(async () => (await 우편함.줄글(제목)).첨부, 앞);
  if (뒤 === 앞) throw new Error(`우편 "${제목}" 받기가 안 됐다 — 첨부 ${앞} 그대로`);
  await 우편함.닫기();
}

export async function 우편함정리(game: GameDriver): Promise<string[]> {
  await 열린창모두닫기(game);
  const 우편함 = await 우편함창.열기(game);
  if ((await 우편함.빈우편함안내()) !== null) {
    await 우편함.닫기();
    return [];
  }
  for (const 제목 of await 우편함.우편제목들()) {
    const 앞 = (await 우편함.줄글(제목)).첨부;
    if (앞.includes('알 수 없는') || !(await 우편함.줄단추들(제목)).includes('받기')) continue;
    await 우편함.받기(제목);
    await 바뀔때까지(async () => (await 우편함.줄글(제목)).첨부, 앞);
  }
  for (const 제목 of await 우편함.우편제목들()) {
    if ((await 우편함.줄단추들(제목)).includes('받기')) continue;
    const 앞목록 = await 우편함.우편제목들();
    await 우편함.삭제(제목);
    await 바뀔때까지(async () => ((await 우편함.빈우편함안내()) !== null ? [] : 우편함.우편제목들()), 앞목록);
  }
  const 남은 = (await 우편함.빈우편함안내()) !== null ? [] : await 우편함.우편제목들();
  await 우편함.닫기();
  return 남은;
}

export async function 메뉴우편숫자(game: GameDriver): Promise<number | null> {
  const 글 = await new HUD상단바(game).메뉴단추글('우편');
  const 맞음 = /(\d+)\s*$/.exec(글);
  return 맞음?.[1] === undefined ? null : Number(맞음[1]);
}

export function 빨강인가(원문: string): boolean | null {
  const 색 = 글색(원문);
  if (색 === null) return null;
  const [r, g, b] = [1, 3, 5].map((자리) => parseInt(색.slice(자리, 자리 + 2), 16) / 255) as [number, number, number];
  return r > 0.2 && r > 2 * Math.max(g, b);
}

const 비율글 = (값: string | undefined): number => Math.round(Number(값 ?? '0') * 100);

export function 아이템줄글(줄: Record<string, string> | undefined): string | null {
  if (줄 === undefined) return null;
  const 조각 = [줄['분류'] ?? '', 줄['등급'] ?? '', `상점가 ${줄['상점가'] ?? ''}`, `판매가 ${줄['판매가'] ?? ''}`];
  if (비율글(줄['공격']) > 0) 조각.push(`공격 +${String(비율글(줄['공격']))}%`);
  if (비율글(줄['방어']) > 0) 조각.push(`받는 피해 −${String(비율글(줄['방어']))}%`);
  if (비율글(줄['골드획득']) > 0) 조각.push(`골드 획득 +${String(비율글(줄['골드획득']))}%`);
  if (비율글(줄['경험치획득']) > 0) 조각.push(`경험치 획득 +${String(비율글(줄['경험치획득']))}%`);
  조각.push(`"${줄['설명'] ?? ''}"`);
  return 조각.join(' · ');
}

export async function 전리품고정풀기(game: GameDriver): Promise<void> {
  const 지금 = await 지금장면(game);
  if (지금 === '로비' || 지금 === '던전') await GM전리품(game, 'off');
}
