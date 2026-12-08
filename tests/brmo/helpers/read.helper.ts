import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { HUD부품 } from '../components/hud.component.js';
import { type 초대종류, 초대창 } from '../pages/invite.page.js';
import { 봇기록, 서버상태, 지급이력 } from './game-state.helper.js';

const 운영 = 'https://bossroom-api.maxihan.com/opsapi';
type 사각 = [number, number, number, number];

const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export async function 메뉴우편숫자(game: GameDriver): Promise<number> {
  const 글 = await new HUD부품(game).메뉴글('우편');
  const 숫자 = /(\d+)/.exec(글)?.[1];
  return 숫자 === undefined ? 0 : Number(숫자);
}

export async function 메뉴우편숫자기다리기(game: GameDriver, 바람: number, 한도ms = 40_000): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = await 메뉴우편숫자(game);
  while (지금 !== 바람 && Date.now() < 끝) {
    await 쉬기(500);
    지금 = await 메뉴우편숫자(game);
  }
  return 지금;
}

export async function 메뉴우편숫자색(game: GameDriver): Promise<string | null> {
  const 원문 = await new HUD부품(game).메뉴글원문('우편');
  return /<color=(#[0-9A-Fa-f]{6,8})>\s*\d/.exec(원문)?.[1]?.toUpperCase() ?? null;
}

export async function 골드수(game: GameDriver): Promise<number> {
  const 글 = (await new HUD부품(game).골드글()).replace(/[^\d]/g, '');
  if (글 === '') throw new Error('상단 바 골드 글에서 숫자를 못 읽었다');
  return Number(글);
}

export function 태그색(글: string): string | null {
  return /<color=(#[0-9A-Fa-f]{6})/.exec(글)?.[1]?.toUpperCase() ?? null;
}

export function 색16진(색: number[]): string {
  const 칸 = (값: number | undefined): string =>
    Math.round(Math.min(1, Math.max(0, 값 ?? 0)) * 255)
      .toString(16)
      .padStart(2, '0')
      .toUpperCase();
  return `#${칸(색[0])}${칸(색[1])}${칸(색[2])}`;
}

export function 빨강인가(hex: string | null): boolean {
  if (hex === null || !/^#[0-9A-Fa-f]{6}/.test(hex)) return false;
  const r = parseInt(hex.slice(1, 3), 16) / 255;
  const g = parseInt(hex.slice(3, 5), 16) / 255;
  const b = parseInt(hex.slice(5, 7), 16) / 255;
  return r > 0.2 && r > 2 * Math.max(g, b);
}

export async function 지급우편상태(admin: APIRequestContext, 제목: string): Promise<string> {
  const 그 = (await 지급이력(admin, 30)).find((g) => g.subject === 제목);
  return 그?.mails[0]?.status ?? '없음';
}

export async function 지급번호찾기(admin: APIRequestContext, 제목: string): Promise<number> {
  const 그 = (await 지급이력(admin, 30)).find((g) => g.subject === 제목);
  if (그 === undefined) throw new Error(`지급 이력에서 "${제목}" 을 못 찾았다`);
  return 그.id;
}

export async function 봇기록수(admin: APIRequestContext, 봇: string): Promise<number> {
  return (await 봇기록(admin, 봇)).length;
}

export function 회색인가(hex: string | null): boolean {
  if (hex === null || !/^#[0-9A-Fa-f]{6}/.test(hex)) return false;
  const 값 = [1, 3, 5].map((자리) => parseInt(hex.slice(자리, 자리 + 2), 16) / 255);
  const 큰 = Math.max(...값);
  const 작은 = Math.min(...값);
  return 큰 - 작은 <= 0.16 && 큰 >= 0.3 && 큰 <= 0.9;
}

export function 왼쪽아래인가(버튼: 사각, 창: 사각): boolean {
  const [버튼x, 버튼y, 버튼w, 버튼h] = 버튼;
  const [창x, 창y, 창w, 창h] = 창;
  return 버튼x + 버튼w / 2 < 창x + 창w / 2 && 버튼y + 버튼h / 2 < 창y + 창h / 2;
}

export async function 알림없을때까지(game: GameDriver, 한도ms = 15_000): Promise<boolean> {
  const hud = new HUD부품(game);
  const 끝 = Date.now() + 한도ms;
  let 남은 = await hud.알림들();
  while (남은.length > 0) {
    if (Date.now() >= 끝) throw new Error(`알림이 ${String(한도ms)}ms 안에 다 걷히지 않았다 · 남은 알림 ${남은.join(' | ')}`);
    await 쉬기(300);
    남은 = await hud.알림들();
  }
  return true;
}

export async function 초대창수기다리기(game: GameDriver, 종류: 초대종류, 바람: number, 한도ms = 15_000): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = await 초대창.수(game, 종류);
  while (지금 !== 바람 && Date.now() < 끝) {
    await 쉬기(300);
    지금 = await 초대창.수(game, 종류);
  }
  return 지금;
}

export async function 초대창문구기다리기(game: GameDriver, 종류: 초대종류, 든글: string, 한도ms = 15_000): Promise<초대창> {
  const 끝 = Date.now() + 한도ms;
  let 마지막 = '';
  for (;;) {
    if ((await 초대창.수(game, 종류)) > 0) {
      const 창 = await 초대창.뜰때까지(game, 종류, 1_000);
      마지막 = await 창.문구();
      if (마지막.includes(든글)) return 창;
    }
    if (Date.now() >= 끝) throw new Error(`"${든글}" 이 든 ${종류} 창이 안 떴다 · 마지막 문구 ${마지막 === '' ? '없음' : 마지막}`);
    await 쉬기(300);
  }
}

export async function 아이템이름후보글(admin: APIRequestContext): Promise<string> {
  const res = await admin.get(`${운영}/items/known`);
  const 글 = await res.text();
  if (!res.ok()) throw new Error(`운영 API GET /items/known 실패: ${String(res.status())} ${글.slice(0, 200)}`);
  return 글;
}

export async function 접속끊길때까지(admin: APIRequestContext, 아이디: string, 한도ms = 15_000): Promise<boolean> {
  const 끝 = Date.now() + 한도ms;
  let 접속자 = (await 서버상태(admin)).players.map((p) => p.user);
  while (접속자.includes(아이디)) {
    if (Date.now() >= 끝) throw new Error(`${아이디} 접속이 ${String(한도ms)}ms 안에 안 끊겼다 · 접속자 ${접속자.join(', ')}`);
    await 쉬기(500);
    접속자 = (await 서버상태(admin)).players.map((p) => p.user);
  }
  return true;
}
