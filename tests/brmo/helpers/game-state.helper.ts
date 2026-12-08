import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { 가리기, 계정, type 역할 } from './account.helper.js';

export { 계정, type 역할 } from './account.helper.js';
export * from './ops.helper.js';

const 시험 = 'https://bossroom.maxihan.com/test';
const 채팅창 = '/Showcase HUD/Window 채팅';
const 채팅패널 = `${채팅창}/Panel 채팅`;
const 채팅줄글 = `${채팅패널}/Scroll/Content/Row/Text`;
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));
const 색떼기 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();

async function 시험부르기(admin: APIRequestContext, 경로: string, 본문?: Record<string, unknown>): Promise<Record<string, unknown>> {
  const res = 본문 === undefined ? await admin.get(`${시험}${경로}`) : await admin.post(`${시험}${경로}`, { data: 본문, timeout: 90_000 });
  const 글 = await res.text();
  if (!res.ok()) throw new Error(`시험 주소 ${경로} 실패: ${String(res.status())} ${가리기(글)}`);
  const 값 = JSON.parse(글) as Record<string, unknown>;
  if (값['ok'] === false) throw new Error(`시험 주소 ${경로} 가 ok:false 를 줬다: ${가리기(글)}`);
  return 값;
}

export interface 서버상태값 {
  scene: string;
  clients: number;
  players: { user: string; name: string; level: number; bot: boolean }[];
  bots: string[];
}

export async function 서버상태(admin: APIRequestContext): Promise<서버상태값> {
  return (await 시험부르기(admin, '/state')) as unknown as 서버상태값;
}

export async function 봇켜기(admin: APIRequestContext, 누구: 역할): Promise<string> {
  const 그 = 계정(누구);
  await 시험부르기(admin, '/bot/start', { user: 그.아이디, pass: 그.비밀번호 });
  return 그.아이디;
}

export async function 손님봇켜기(admin: APIRequestContext, 이름: string): Promise<string> {
  await 시험부르기(admin, '/bot/start', { bot: 이름 });
  return 이름;
}

export async function 봇시키기(admin: APIRequestContext, 봇: string, cmd: string): Promise<void> {
  await 시험부르기(admin, '/bot/do', { bot: 봇, cmd });
}

export interface 봇줄 {
  type: string;
  data: Record<string, unknown>;
}

export async function 봇기록(admin: APIRequestContext, 봇: string): Promise<봇줄[]> {
  const 값 = await 시험부르기(admin, `/bot/log?bot=${encodeURIComponent(봇)}`);
  return (값['lines'] as 봇줄[] | undefined) ?? [];
}

export async function 봇기록기다리기(admin: APIRequestContext, 봇: string, 글: string, 앞 = 0, 한도ms = 15_000): Promise<봇줄> {
  const 끝 = Date.now() + 한도ms;
  let 마지막: 봇줄[] = [];
  while (Date.now() < 끝) {
    마지막 = (await 봇기록(admin, 봇)).slice(앞);
    const 찾음 = 마지막.find((l) => JSON.stringify(l.data).includes(글));
    if (찾음 !== undefined) return 찾음;
    await 쉬기(700);
  }
  throw new Error(`봇 ${봇} 기록에 "${글}" 이 안 왔다 · 마지막 줄 ${JSON.stringify(마지막.slice(-3))}`);
}

export async function 봇모두끄기(admin: APIRequestContext): Promise<void> {
  await 시험부르기(admin, '/bot/stop', { all: true });
}

export async function 실패걸기(admin: APIRequestContext, path: string, count = 1): Promise<void> {
  await 시험부르기(admin, '/fail', { path, count });
}

export async function 접속끊기(admin: APIRequestContext, 누구: 역할, status?: string): Promise<void> {
  await 시험부르기(admin, '/kick', { user: 계정(누구).아이디, ...(status === undefined ? {} : { status }) });
}

export async function 계정되돌리기(admin: APIRequestContext, 누구: 역할, mode: 'base' | 'new'): Promise<void> {
  if (mode === 'new' && 누구 !== '새 계정') throw new Error('mode new 는 새 계정에만 쓴다');
  const 그 = 계정(누구);
  await 시험부르기(admin, '/reset', { user: 그.아이디, pass: 그.비밀번호, mode });
}

export async function 캐릭터값넣기(admin: APIRequestContext, 누구: 역할, 값: { level?: number; charName?: string }): Promise<void> {
  const 그 = 계정(누구);
  await 시험부르기(admin, '/reset', { user: 그.아이디, pass: 그.비밀번호, mode: 'raw', ...값 });
}

export async function 기록없는우편넣기(admin: APIRequestContext, 누구: 역할, 제목: string): Promise<void> {
  const 그 = 계정(누구);
  await 시험부르기(admin, '/mail', { user: 그.아이디, pass: 그.비밀번호, cmd: 제목 });
}

export async function 방로비로(admin: APIRequestContext): Promise<void> {
  await 시험부르기(admin, '/lobby', {});
}

async function 채팅창열기(game: GameDriver): Promise<void> {
  if ((await game.find(채팅창)) === null) {
    for (const 이름 of ['가방', '상점', '일일 퀘스트', '우편함', '친구 · 파티', '길드']) {
      if ((await game.find(`/Showcase HUD/Window ${이름}`)) !== null) {
        await game.click(`/Showcase HUD/Window ${이름}/Panel ${이름}/Button 닫기`);
        await game.waitFor(`/Showcase HUD/Window ${이름}`, { gone: true, timeoutMs: 5_000 });
      }
    }
    await game.click('ChatStrip');
    await game.waitFor(`${채팅패널}/Button 보내기`, { timeoutMs: 10_000 });
  }
  await game.click(`${채팅패널}/Button 전체`);
}

async function 채팅창닫기(game: GameDriver): Promise<void> {
  if ((await game.find(채팅창)) !== null) {
    await game.click(`${채팅패널}/Button 닫기`);
    await game.waitFor(채팅창, { gone: true, timeoutMs: 5_000 });
  }
}

async function GM보내기(game: GameDriver, 명령: string, 기다릴글: string, 한도ms: number): Promise<void> {
  await 채팅창열기(game);
  const 알림 = async (): Promise<string[]> => (await game.findAll('/Showcase HUD/Toasts/*/Text')).map((t) => 색떼기(t.text ?? '')).filter((g) => g !== '');
  const 앞수 = (await 알림()).filter((g) => g.includes(기다릴글)).length;
  await game.type('Input 메시지 입력 (100자)', `/gm ${명령}`);
  await game.click(`${채팅패널}/Button 보내기`);
  const 끝 = Date.now() + 한도ms;
  const 본글: string[] = [];
  let 줄었나 = false;
  while (Date.now() < 끝) {
    const 지금 = await 알림();
    for (const 글 of 지금) if (!본글.includes(글)) 본글.push(글);
    const 거절 = 지금.find((g) => g.startsWith('[GM] 쓸 수 있는 명령'));
    if (거절 !== undefined) throw new Error(`/gm ${명령} 을 게임이 거절했다: ${거절.slice(0, 120)}`);
    const 맞은수 = 지금.filter((g) => g.includes(기다릴글)).length;
    if (맞은수 < 앞수) 줄었나 = true;
    if (맞은수 > 앞수 || (줄었나 && 맞은수 > 0)) {
      await 채팅창닫기(game);
      return;
    }
    await 쉬기(300);
  }
  throw new Error(`/gm ${명령} 뒤 "${기다릴글}" 알림이 안 왔다 · 본 글 ${본글.slice(-5).join(' | ')}`);
}

export async function GM(game: GameDriver, 명령: string): Promise<void> {
  await GM보내기(game, 명령, `[GM] ${명령}`, 15_000);
}

export async function GM읽기(game: GameDriver, 명령: string): Promise<string[]> {
  await 채팅창열기(game);
  const 앞 = (await game.findAll(채팅줄글)).length;
  await game.type('Input 메시지 입력 (100자)', `/gm ${명령}`);
  await game.click(`${채팅패널}/Button 보내기`);
  const 끝 = Date.now() + 20_000;
  let 모은: string[] = [];
  let 그대로 = 0;
  while (Date.now() < 끝) {
    const 새 = (await game.findAll(채팅줄글)).slice(앞).map((x) => 색떼기(x.text ?? '')).filter((g) => g.includes(`[GM] ${명령.split(' ')[0] ?? 명령}`));
    그대로 = 새.length > 0 && 새.length === 모은.length ? 그대로 + 1 : 0;
    모은 = 새;
    if (그대로 >= 4) {
      await 채팅창닫기(game);
      return 모은;
    }
    await 쉬기(400);
  }
  throw new Error(`/gm ${명령} 값 줄이 안 왔다 · 모은 줄 ${String(모은.length)}`);
}

export function 값꺼내기(줄들: string[], 이름: string): string | null {
  for (const 줄 of 줄들) {
    const m = new RegExp(`(?:^| )${이름}=(.*?)(?= [^ =]+=|$)`).exec(줄);
    if (m?.[1] !== undefined) return m[1].trim();
  }
  return null;
}

export async function GM골드(game: GameDriver, 골드: number): Promise<void> {
  await GM(game, `gold ${String(골드)}`);
}

export async function GM레벨(game: GameDriver, 레벨: number): Promise<void> {
  await GM(game, `level ${String(레벨)}`);
}

export async function GM경험치(game: GameDriver, 경험치: number): Promise<void> {
  await GM(game, `exp ${String(경험치)}`);
}

export async function GM체력(game: GameDriver, 체력: number): Promise<void> {
  await GM(game, `hp ${String(체력)}`);
}

export async function GM무적(game: GameDriver): Promise<void> {
  await GM(game, 'god');
}

export async function GM회복(game: GameDriver): Promise<void> {
  await GM(game, 'heal');
}

export async function GM쓰러지기(game: GameDriver): Promise<void> {
  await GM(game, 'faint');
}

export async function GM모두처치(game: GameDriver): Promise<void> {
  await GM(game, 'killall');
}

export async function GM부르기(game: GameDriver, 종류: 'imp' | 'thrower' | 'boss' | 'pot'): Promise<void> {
  await GM(game, `spawn ${종류}`);
}

export async function GM순간이동(game: GameDriver, 곳: 'boss' | 'switch'): Promise<void> {
  await GM보내기(game, `tp ${곳}`, `[GM] tp ${곳} 도착`, 40_000);
}

export async function GM보스처치(game: GameDriver): Promise<void> {
  await GM(game, 'killboss');
}

export async function GM전리품(game: GameDriver, 값: string): Promise<void> {
  await GM(game, `loot ${값}`);
}

export async function GM퀘스트처음(game: GameDriver): Promise<void> {
  await GM(game, 'quest reset');
}

export async function GM퀘스트채우기(game: GameDriver): Promise<void> {
  await GM(game, 'quest done');
}
