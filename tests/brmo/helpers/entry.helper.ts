import type { APIRequestContext } from '@playwright/test';
import { 폰상태에서 } from '@platform/kit/parts';
import type { GameDriver } from '@platform/kit';

import { HUD상단바, HUD알림 } from '../components/hud-window.component.js';
import { 가방창 } from '../pages/bag.page.js';
import { 채팅창 } from '../pages/chat.page.js';
import { 로그인화면 } from '../pages/login.page.js';
import { 안내창 } from '../pages/popup.page.js';
import { GM쓰러지기 } from './gm.helper.js';
import { 결과기다리기, 던전들어가기, 로비로, 지금장면 } from './play.helper.js';
import { 바뀔때까지읽기 } from './wait.helper.js';

const 운영 = 'https://bossroom-api.maxihan.com/opsapi';

type 폰 = Parameters<typeof 폰상태에서>[0];

export interface 안내기록 {
  초: number;
  글: string;
}

export interface 점검상태 {
  enabled: boolean;
  message: string;
  allowedAccountIds: number[];
}



export async function 캐릭터수(admin: APIRequestContext, 이름: string): Promise<number> {
  const 답 = await admin.get(`${운영}/characters?q=${encodeURIComponent(이름)}`);
  if (!답.ok()) throw new Error(`캐릭터 찾기(${이름}) 실패: ${String(답.status())} ${await 답.text()}`);
  return ((await 답.json()) as { name: string }[]).filter((c) => c.name === 이름).length;
}

export async function 점검읽기(admin: APIRequestContext): Promise<점검상태> {
  const 답 = await admin.get(`${운영}/maintenance`);
  if (!답.ok()) throw new Error(`점검 읽기 실패: ${String(답.status())} ${await 답.text()}`);
  return (await 답.json()) as 점검상태;
}

export async function 켜진공지수(admin: APIRequestContext): Promise<number> {
  const 답 = await admin.get(`${운영}/notices`);
  if (!답.ok()) throw new Error(`공지 목록 읽기 실패: ${String(답.status())} ${await 답.text()}`);
  return ((await 답.json()) as { enabled?: boolean }[]).filter((n) => n.enabled !== false).length;
}

export async function QA공지수(admin: APIRequestContext): Promise<number> {
  const 답 = await admin.get(`${운영}/notices`);
  if (!답.ok()) throw new Error(`공지 목록 읽기 실패: ${String(답.status())} ${await 답.text()}`);
  return ((await 답.json()) as { title: string; enabled?: boolean }[]).filter((n) => n.title.startsWith('[QA]') && n.enabled !== false).length;
}

async function 안내한번읽기(game: GameDriver): Promise<string | null> {
  if (!(await 안내창.떠있나(game))) return null;
  try {
    const 창 = await 안내창.뜰때까지(game, 2);
    return `${await 창.제목()}\n${await 창.본문()}`;
  } catch (오류) {
    if (await 안내창.떠있나(game)) throw 오류;
    return null;
  }
}

export async function 안내모으기(game: GameDriver, 한도초: number, 멈출글?: string): Promise<안내기록[]> {
  const 시작 = Date.now();
  const 기록: 안내기록[] = [];
  while (Date.now() - 시작 < 한도초 * 1000) {
    const 글 = (await 안내한번읽기(game)) ?? '';
    if (기록.at(-1)?.글 !== 글) 기록.push({ 초: (Date.now() - 시작) / 1000, 글 });
    if (멈출글 !== undefined && 글.includes(멈출글)) break;
  }
  기록.push({ 초: (Date.now() - 시작) / 1000, 글: '(끝)' });
  return 기록;
}

export async function 끊긴채안내모으기(game: GameDriver, driver: 폰, 한도초: number, 멈출글?: string): Promise<안내기록[]> {
  return 폰상태에서(driver, { 네트워크: '끊김' }, async () => 안내모으기(game, 한도초, 멈출글));
}

export function 글이뜬초(기록: 안내기록[], 글조각: string): number | null {
  return 기록.find((줄) => 줄.글.includes(글조각))?.초 ?? null;
}

export function 글이머문초(기록: 안내기록[], 글조각: string): number | null {
  const 처음 = 기록.findIndex((줄) => 줄.글.includes(글조각));
  if (처음 < 0) return null;
  const 다음 = 기록.slice(처음).findIndex((줄) => !줄.글.includes(글조각));
  const 끝줄 = 기록[처음 + 다음];
  const 첫줄 = 기록[처음];
  if (다음 < 0 || 끝줄 === undefined || 첫줄 === undefined) return null;
  return 끝줄.초 - 첫줄.초;
}

export async function 알림이머문초(game: GameDriver, 한도초: number): Promise<number> {
  const 알림 = new HUD알림(game);
  const 시작 = Date.now();
  let 뜬때: number | null = null;
  while (Date.now() - 시작 < 한도초 * 1000) {
    const 있음 = (await 알림.알림글들()).length > 0;
    if (있음 && 뜬때 === null) 뜬때 = Date.now();
    if (!있음 && 뜬때 !== null) return (Date.now() - 뜬때) / 1000;
  }
  throw new Error(`알림이 ${String(한도초)}초 안에 ${뜬때 === null ? '안 떴다' : '안 사라졌다'}`);
}

export async function 큰알림이머문초(game: GameDriver, 한도초: number): Promise<number> {
  const 알림 = new HUD알림(game);
  const 시작 = Date.now();
  let 뜬때: number | null = null;
  while (Date.now() - 시작 < 한도초 * 1000) {
    const 있음 = ((await 알림.큰알림()) ?? '') !== '';
    if (있음 && 뜬때 === null) 뜬때 = Date.now();
    if (!있음 && 뜬때 !== null) return (Date.now() - 뜬때) / 1000;
  }
  throw new Error(`큰 알림이 ${String(한도초)}초 안에 ${뜬때 === null ? '안 떴다' : '안 사라졌다'} · 마지막 글 ${(await 알림.큰알림()) ?? '없음'}`);
}

export async function 가방에든개수(game: GameDriver, 이름: string): Promise<number> {
  const 가방 = await 가방창.열기(game);
  const 줄들 = await 가방.줄순번들(이름);
  let 수 = 0;
  for (let 몇째 = 0; 몇째 < 줄들.length; 몇째 += 1) 수 += (await 가방.줄글(이름, 몇째)).개수 ?? 1;
  await 가방.닫기();
  return 수;
}

export async function 결과화면으로(game: GameDriver, admin: APIRequestContext, 아이디: string, 비밀번호: string): Promise<void> {
  if ((await 지금장면(game)) === '결과') return;
  await 로비로(game, admin, 아이디, 비밀번호);
  await 던전들어가기(game);
  await GM쓰러지기(game);
  await 결과기다리기(game, 30);
}

export async function 될때까지채팅보내기(game: GameDriver, 보낼글: string, 됐나: () => Promise<string | null>, 한도초: number): Promise<string> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 보낸수 = 0;
  while (Date.now() < 끝) {
    const 채팅 = await 채팅창.열기(game);
    await 채팅.보내기(보낼글);
    보낸수 += 1;
    const 본글 = await 바뀔때까지읽기(됐나, (글) => 글 !== null, 3);
    if (본글 !== null) return 본글;
  }
  throw new Error(`채팅 "${보낼글}" 을 ${String(한도초)}초 동안 ${String(보낸수)}번 보냈지만 바라는 글이 안 떴다`);
}

export async function 될때까지로그인시도(game: GameDriver, 아이디: string, 비밀번호: string, 한도초: number): Promise<string> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 장면: string = await 지금장면(game);
  while (장면 !== '로비' && Date.now() < 끝) {
    if (await 안내창.떠있나(game)) await (await 안내창.뜰때까지(game, 5)).확인누르기();
    const 로그인 = await 로그인화면.열기(game);
    await 로그인.시도하기(아이디, 비밀번호);
    장면 = await 바뀔때까지읽기(async (): Promise<string> => ((await 안내창.떠있나(game)) ? '안내' : await 지금장면(game)), (값) => 값 === '로비' || 값 === '안내', 20);
  }
  if (장면 !== '로비') throw new Error(`${String(한도초)}초 동안 로그인을 다시 해도 로비로 못 갔다 · 마지막 ${장면}`);
  return 장면;
}

function 색글(값: readonly number[] | null): string | null {
  if (값 === null || 값.length < 3) return null;
  return `#${값.slice(0, 3).map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('').toUpperCase()}`;
}

export function 색값빨강인가(값: readonly number[] | null): boolean {
  const [r, g, b] = 값 ?? [];
  if (r === undefined || g === undefined || b === undefined) return false;
  return r > 0.2 && r > 2 * Math.max(g, b);
}

export async function 골드글색(game: GameDriver): Promise<string | null> {
  const 값 = await game.get(HUD상단바.골드, 'TextMeshProUGUI.color');
  if (!Array.isArray(값) || !값.every((v): v is number => typeof v === 'number')) throw new Error(`상단 바 골드 글 TextMeshProUGUI.color 가 숫자 목록이 아니다 · ${JSON.stringify(값)}`);
  return 색글(값);
}

export function 하루뒤정각분(): Date {
  const 시각 = new Date(Date.now() + 24 * 3600 * 1000);
  시각.setUTCSeconds(0, 0);
  return 시각;
}

export function UTC분글(시각: Date): string {
  const 두자리 = (값: number): string => String(값).padStart(2, '0');
  return `${String(시각.getUTCFullYear())}-${두자리(시각.getUTCMonth() + 1)}-${두자리(시각.getUTCDate())} ${두자리(시각.getUTCHours())}:${두자리(시각.getUTCMinutes())} (UTC)`;
}

export async function 바뀐뒤더보기<T>(읽기: () => Promise<T>, 앞: T, 한도초: number, 더볼초: number): Promise<T> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 값 = await 읽기();
  while (값 === 앞 && Date.now() < 끝) 값 = await 읽기();
  if (값 === 앞) throw new Error(`${String(한도초)}초 안에 값이 안 바뀌었다 · 마지막 ${String(값)}`);
  const 더끝 = Date.now() + 더볼초 * 1000;
  while (Date.now() < 더끝) 값 = await 읽기();
  return 값;
}
