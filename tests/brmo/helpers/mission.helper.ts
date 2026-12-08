import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { 가방창 } from '../pages/bag.page.js';
import { 던전화면 } from '../pages/dungeon.page.js';
import { 우편함창 } from '../pages/mail.page.js';
import { 계정, type 역할 } from './account.helper.js';
import { 초대창 } from '../pages/invite.page.js';
import { 퀘스트창 } from '../pages/quest.page.js';
import { GM레벨, GM골드, GM경험치, GM모두처치, GM무적, GM부르기, GM순간이동, GM읽기, 값꺼내기, 봇기록, 봇기록기다리기, 봇켜기, 봇시키기, 서버상태, 우편지급 } from './game-state.helper.js';
import { 던전들어가기, 로비로, 창모두닫기 } from './scene.helper.js';

const 시험 = 'https://bossroom.maxihan.com/test';
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export interface 사람칸 {
  user?: string;
  npc?: string;
  level?: number;
  job?: string;
  weapon?: string;
  armor?: string;
  accessory?: string;
}

export interface 로그줄 {
  seq: number;
  at: string;
  kind: string;
  players: number;
  from?: 사람칸;
  to?: 사람칸;
  by?: 사람칸;
  skill?: string;
  value?: number;
  hpBefore?: number;
  npc?: string;
  gold?: number;
  exp?: number;
  party?: number;
  item?: string;
  count?: number;
}

export function 미션로그(admin: APIRequestContext, 누구: 역할): (since: number | null) => Promise<{ last: number; lines: 로그줄[] }> {
  const 아이디 = 계정(누구).아이디;
  return async (since) => {
    const res = await admin.get(`${시험}/log?since=${String(since ?? 999999)}`);
    if (!res.ok()) throw new Error(`미션 로그 읽기 실패: ${String(res.status())}`);
    const 값 = (await res.json()) as { last: number; lines: 로그줄[] };
    if (since === null) return { last: 값.last, lines: [] };
    const 첫번호 = 값.lines[0]?.seq;
    if (첫번호 !== undefined && 첫번호 !== since + 1) throw new Error(`게임 로그 줄이 빠졌습니다 (since ${String(since)} · 첫 줄 ${String(첫번호)})`);
    const 내것 = (사람: 사람칸 | undefined): boolean => 사람?.user === 아이디;
    return { last: 값.last, lines: 값.lines.filter((l) => 내것(l.from) || 내것(l.to) || 내것(l.by)) };
  };
}

export function 받은피해줄(줄들: 로그줄[], npc?: string): 로그줄[] {
  return 줄들.filter((l) => l.kind === 'hit' && l.to?.user !== undefined && (npc === undefined || l.from?.npc === npc));
}

export function 준피해줄(줄들: 로그줄[], npc?: string): 로그줄[] {
  return 줄들.filter((l) => l.kind === 'hit' && l.from?.user !== undefined && (npc === undefined || l.to?.npc === npc));
}

export function 처치줄(줄들: 로그줄[], npc?: string): 로그줄[] {
  return 줄들.filter((l) => l.kind === 'kill' && (npc === undefined || l.npc === npc));
}

export function 회복줄(줄들: 로그줄[]): 로그줄[] {
  return 줄들.filter((l) => l.kind === 'heal');
}

export function 레벨업줄(줄들: 로그줄[]): 로그줄[] {
  return 줄들.filter((l) => l.kind === 'levelup');
}

export function 설명안되는줄(줄들: 로그줄[], 인원: number): 로그줄[] {
  return 줄들.filter((l) => !['hit', 'heal', 'kill', 'item', 'levelup'].includes(l.kind) || l.players !== 인원);
}

export async function 장비받아끼기(game: GameDriver, admin: APIRequestContext, 이름: string): Promise<void> {
  const 제목 = `[QA] 미션 장비 ${이름} ${String(Date.now() % 1_000_000)}`;
  await 우편지급(admin, '일반 회원', { 제목, 아이템: [{ itemName: 이름, quantity: 1 }] });
  const 우편 = await 우편함창.열기(game);
  if ((await 우편.줄기다리기(제목, 20_000)) === null) throw new Error(`장비 우편 "${제목}" 이 우편함에 안 왔다`);
  await 우편.받기(제목);
  await 창모두닫기(game);
  const 가방 = await 가방창.열기(game);
  await 가방.장착(이름);
  await 창모두닫기(game);
}

export interface 미션시작 {
  자리: number;
  레벨: number;
  경험치?: number;
  골드?: number;
  장비?: string[];
  동료?: 역할[];
  무적?: boolean;
  보스방?: boolean;
}

export async function 미션시작맞추기(game: GameDriver, admin: APIRequestContext, 시작: 미션시작): Promise<void> {
  await 로비로(game, admin);
  for (const 이름 of 시작.장비 ?? []) await 장비받아끼기(game, admin, 이름);
  const 동료봇: string[] = [];
  const 켜진봇 = (await 서버상태(admin)).bots;
  for (const [i, 누구] of (시작.동료 ?? []).entries()) {
    const 봇 = 켜진봇.includes(계정(누구).아이디) ? 계정(누구).아이디 : await 봇켜기(admin, 누구);
    await 봇시키기(admin, 봇, `seat:${String((시작.자리 + 2 + i * 2) % 8)}`);
    동료봇.push(봇);
  }
  for (const 봇 of 동료봇) await 봇시키기(admin, 봇, 'ready');
  await 던전들어가기(game, 시작.자리);
  for (const 봇 of 동료봇) await 봇시키기(admin, 봇, 'gm:faint');
  await GM모두처치(game);
  if (시작.무적 === true) await GM무적(game);
  if (시작.보스방 === true) await GM순간이동(game, 'boss');
  await GM레벨(game, 시작.레벨);
  if (시작.경험치 !== undefined) await GM경험치(game, 시작.경험치);
  if (시작.골드 !== undefined) await GM골드(game, 시작.골드);
}

export async function 가까운적공격(game: GameDriver, 이름: string, 초: number): Promise<void> {
  const 던전 = new 던전화면(game);
  const 끝 = Date.now() + 초 * 1000;
  let 적 = (await 던전.적들(이름))[0];
  if (적 === undefined) {
    await GM부르기(game, 이름 === 'ImpBoss' ? 'boss' : 이름 === 'VandalImp' ? 'thrower' : 'imp');
    적 = (await 던전.적들(이름))[0];
    if (적 === undefined) return;
  }
  await 던전.적고르기(적);
  while (Date.now() < 끝) {
    if ((await game.find(적)) === null) return;
    if (await 던전.행동버튼눌림(0)) await 던전.행동버튼누르기(0);
    await 쉬기(300);
  }
}

export async function 파티맺기(game: GameDriver, admin: APIRequestContext, 봇역할들: 역할[]): Promise<string[]> {
  const 나 = 계정('일반 회원').아이디;
  const 봇들: string[] = [];
  for (const 누구 of 봇역할들) 봇들.push(await 봇켜기(admin, 누구));
  const 장 = 봇들[0];
  if (장 === undefined) throw new Error('파티를 맺을 봇이 없다');
  await 봇시키기(admin, 장, `party_invite:${나}`);
  await (await 초대창.뜰때까지(game, '파티 초대')).수락();
  for (const 봇 of 봇들.slice(1)) {
    const 앞수 = (await 봇기록(admin, 봇)).length;
    await 봇시키기(admin, 장, `party_invite:${봇}`);
    await 봇기록기다리기(admin, 봇, 장, 앞수);
    await 봇시키기(admin, 봇, `party_accept:${장}`);
  }
  return 봇들;
}

export async function 스킬누르기(game: GameDriver, 글: string): Promise<void> {
  const 던전 = new 던전화면(game);
  const 단추 = (await 던전.행동버튼들()).find((b) => b.글.includes(글));
  if (단추 === undefined) throw new Error(`행동 버튼에 "${글}" 이 없다`);
  await 던전.풀린뒤누르기(단추.번호);
}

export async function 치유하기(game: GameDriver): Promise<void> {
  const 던전 = new 던전화면(game);
  await 던전.초상화누르기('나');
  await 스킬누르기(game, '치유');
}

export async function 방패켜고맞기(game: GameDriver): Promise<void> {
  const 던전 = new 던전화면(game);
  if ((await 던전.적들('Imp')).length === 0) await GM부르기(game, 'imp');
  const 단추 = (await 던전.행동버튼들()).find((b) => b.글.includes('방패'));
  if (단추 === undefined) throw new Error('행동 버튼에 방패 오라가 없다');
  const 손가락 = await game.touchDown(`/BossRoomHudCanvas/Hero Action Bar/Button${String(단추.번호)}`);
  try {
    await game.waitFor('/ChargeUpInput(Clone)', { timeoutMs: 3_000 });
  } finally {
    await game.touchUp(손가락);
  }
  const 앞 = await 던전.체력();
  const 끝 = Date.now() + 4_000;
  while ((await 던전.체력()) === 앞 && Date.now() < 끝) await 쉬기(200);
}

export async function 질주하기(game: GameDriver): Promise<void> {
  const 던전 = new 던전화면(game);
  let 적 = (await 던전.적들('Imp'))[0];
  if (적 === undefined) {
    await GM부르기(game, 'imp');
    적 = (await 던전.적들('Imp'))[0];
    if (적 === undefined) return;
  }
  await 던전.적고르기(적);
  await 스킬누르기(game, '질주');
}

interface 스탯 {
  레벨: number;
  경험치: number;
  다음레벨: number;
  골드: number;
}

function 스탯읽기(줄들: string[]): 스탯 {
  const 수 = (이름: string): number => Number(값꺼내기(줄들, 이름));
  return { 레벨: 수('레벨'), 경험치: 수('경험치'), 다음레벨: 수('다음레벨'), 골드: 수('골드') };
}

function 경험치차이(앞: 스탯, 뒤: 스탯): number {
  if (뒤.레벨 === 앞.레벨) return 뒤.경험치 - 앞.경험치;
  if (뒤.레벨 === 앞.레벨 + 1) return 앞.다음레벨 - 앞.경험치 + 뒤.경험치;
  throw new Error(`보상 하나로 레벨이 ${String(뒤.레벨 - 앞.레벨)}번 올라 누적 경험치를 셀 수 없다 (앞 ${JSON.stringify(앞)} · 뒤 ${JSON.stringify(뒤)})`);
}

export async function 퀘스트보상받기(game: GameDriver, 이름: string): Promise<{ 골드: number; 경험치: number }> {
  await 창모두닫기(game);
  const 앞 = 스탯읽기(await GM읽기(game, 'stat'));
  const 창 = await 퀘스트창.열기(game);
  await 창.보상받기(이름);
  await 창모두닫기(game);
  const 끝 = Date.now() + 15_000;
  let 뒤 = 스탯읽기(await GM읽기(game, 'stat'));
  while (뒤.골드 === 앞.골드 && Date.now() < 끝) {
    await 쉬기(1_000);
    뒤 = 스탯읽기(await GM읽기(game, 'stat'));
  }
  return { 골드: 뒤.골드 - 앞.골드, 경험치: 경험치차이(앞, 뒤) };
}

export async function 퀘스트진행수(game: GameDriver, 이름: string): Promise<number> {
  const 창 = await 퀘스트창.열기(game);
  const 글 = await 창.진행글(이름);
  await 창모두닫기(game);
  const m = /(\d+)\s*\/\s*\d+/.exec(글);
  if (m?.[1] === undefined) throw new Error(`[${이름}] 진행 글을 못 읽었다: ${글}`);
  return Number(m[1]);
}

export async function 봇스탯(admin: APIRequestContext, 봇: string): Promise<스탯> {
  const 앞수 = (await 봇기록(admin, 봇)).length;
  await 봇시키기(admin, 봇, 'gm:stat');
  const 끝 = Date.now() + 15_000;
  while (Date.now() < 끝) {
    const 줄들 = (await 봇기록(admin, 봇))
      .slice(앞수)
      .filter((l) => l.type === 'chat')
      .map((l) => String(l.data['Text'] ?? ''))
      .filter((g) => g.includes('[GM] stat'));
    if (줄들.some((g) => g.includes('골드='))) return 스탯읽기(줄들);
    await 쉬기(700);
  }
  throw new Error(`봇 ${봇} 의 GM stat 줄이 안 왔다`);
}

export function 로그값(값들: unknown[], 기대: number | { min: number; max: number }, 최소 = 1): unknown {
  const 맞나 = (v: unknown): boolean => (typeof 기대 === 'number' ? v === 기대 : typeof v === 'number' && v >= 기대.min && v <= 기대.max);
  if (값들.length < 최소) return `줄 ${String(값들.length)}개`;
  const 벗어남 = 값들.filter((v) => !맞나(v));
  if (벗어남.length === 0) return typeof 기대 === 'number' ? 기대 : `${String(기대.min)} ~ ${String(기대.max)}`;
  return `벗어난 값 ${벗어남.slice(0, 10).map(String).join(', ')} (줄 ${String(값들.length)}개)`;
}
