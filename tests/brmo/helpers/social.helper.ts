import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';

import { 초대창 } from '../components/hud-window.component.js';
import { 채팅창 } from '../pages/chat.page.js';
import { 친구파티창 } from '../pages/friend-party.page.js';
import { 길드창 } from '../pages/guild.page.js';
import { 봇기록, 봇시키기, 봇켜기, 접속읽기, 캐릭터읽기, type 봇줄 } from './game-state.helper.js';
import { GM골드, 열린창모두닫기 } from './gm.helper.js';
import { 바뀔때까지읽기 } from './wait.helper.js';

export type 친구파티찾을구역 = '받은 친구 신청' | '파티' | '친구';

export async function 봇접속상태(admin: APIRequestContext, 아이디: string): Promise<string> {
  const 지금 = await 접속읽기(admin);
  const 봇 = 지금.players.find((p) => p.user === 아이디 && p.bot);
  if (봇 === undefined) return '접속 안 함';
  return 지금.scene === 'CharSelect' ? '로비 접속' : `접속(${지금.scene})`;
}

export async function 봇켜두기(admin: APIRequestContext, 아이디: string, 비밀번호: string): Promise<string> {
  if ((await 봇접속상태(admin, 아이디)) === '로비 접속') return 아이디;
  return 봇켜기(admin, 아이디, 비밀번호);
}

export async function 봇새줄(admin: APIRequestContext, 봇: string, 앞수: number, 종류: 'toast' | 'chat' | 'invite', 한도초 = 10, 맞나: (줄: 봇줄) => boolean = () => true): Promise<봇줄[]> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 본줄: 봇줄[] = [];
  do {
    본줄 = (await 봇기록(admin, 봇)).slice(앞수);
    const 새줄 = 본줄.filter((줄) => 줄.type === 종류 && 맞나(줄));
    if (새줄.length > 0) return 새줄;
  } while (Date.now() < 끝);
  throw new Error(`${봇} 봇 기록에 맞는 ${종류} 줄이 ${String(한도초)}초 안에 안 왔다 · 새로 온 줄: ${JSON.stringify(본줄.slice(-5))}`);
}

export async function 봇새줄모으기(admin: APIRequestContext, 봇: string, 앞수: number, 종류: 'toast' | 'chat' | 'invite', 초: number): Promise<봇줄[]> {
  const 끝 = Date.now() + 초 * 1000;
  let 새줄: 봇줄[] = [];
  do 새줄 = (await 봇기록(admin, 봇)).slice(앞수).filter((줄) => 줄.type === 종류);
  while (Date.now() < 끝);
  return 새줄;
}

export function 봇줄글(줄들: 봇줄[], 칸: string): string | null {
  const 글들 = 줄들.map((줄) => 줄.data[칸]).filter((x) => x !== undefined && x !== null).map((x) => (typeof x === 'string' ? x : JSON.stringify(x)));
  return 글들.length === 0 ? null : 글들.join(' / ');
}

export function 글색(원문: string | null | undefined): string | null {
  const 맞음 = /<color=(#[0-9A-Fa-f]{6})/.exec(원문 ?? '');
  return 맞음?.[1] === undefined ? null : 맞음[1].toUpperCase();
}

export function 앞글색(원문: string | null | undefined, 글: string): string | null {
  const 맞음 = new RegExp(`<color=(#[0-9A-Fa-f]{6})>\\s*${글.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}`).exec(원문 ?? '');
  return 맞음?.[1] === undefined ? null : 맞음[1].toUpperCase();
}

export function 줄종류들(줄들: string[]): string {
  return ['전체', '파티', '길드', '알림'].filter((종류) => 줄들.some((줄) => 줄.startsWith(`[${종류}]`))).join(' · ');
}

export function 채팅본문(줄: string | null): string | null {
  if (줄 === null) return null;
  const 자리 = 줄.indexOf(': ');
  return 자리 < 0 ? 줄 : 줄.slice(자리 + 2);
}

async function 이름줄(창: 친구파티창, 구역: 친구파티찾을구역, 이름: string): Promise<string | null> {
  const 줄 = 구역 === '받은 친구 신청' ? await 창.신청줄찾기(이름) : 구역 === '파티' ? await 창.파티원줄찾기(이름) : await 창.친구줄찾기(이름);
  return 줄 === null ? null : 줄.글;
}

export async function 친구파티줄기다리기(창: 친구파티창, 구역: 친구파티찾을구역, 이름: string, 한도초 = 15): Promise<string | null> {
  return 바뀔때까지읽기(() => 이름줄(창, 구역, 이름), (글) => 글 !== null, 한도초);
}

export async function 친구파티줄남은글(창: 친구파티창, 구역: 친구파티찾을구역, 이름: string, 한도초 = 10): Promise<string | null> {
  return 바뀔때까지읽기(() => 이름줄(창, 구역, 이름), (글) => 글 === null, 한도초);
}

export async function 파티머리글(창: 친구파티창): Promise<string | null> {
  return (await 창.줄목록()).find((줄) => 줄.머리 && 줄.구역 === '파티')?.글 ?? null;
}

export async function 파티머리기다리기(창: 친구파티창, 앞글: string, 한도초 = 15): Promise<string | null> {
  return 바뀔때까지읽기(() => 파티머리글(창), (글) => 글 !== null && 글.startsWith(앞글), 한도초);
}

export async function 친구파티새로열기(game: GameDriver): Promise<친구파티창> {
  await 열린창모두닫기(game);
  return 친구파티창.열기(game);
}

export async function 길드새로열기(game: GameDriver): Promise<길드창> {
  await 열린창모두닫기(game);
  return 길드창.열기(game);
}

export async function 길드원줄기다리기(길드: 길드창, 이름: string, 한도초 = 15): Promise<string | null> {
  return 바뀔때까지읽기(async () => (await 길드.길드원줄찾기(이름))?.글 ?? null, (글) => 글 !== null, 한도초);
}

export async function 길드원줄남은글(길드: 길드창, 이름: string, 한도초 = 10): Promise<string | null> {
  return 바뀔때까지읽기(async () => (await 길드.길드원줄찾기(이름))?.글 ?? null, (글) => 글 === null, 한도초);
}

export async function 길드있음기다리기(길드: 길드창, 바라는: boolean, 한도초 = 15): Promise<boolean> {
  return 바뀔때까지읽기(() => 길드.길드있음(), (있음) => 있음 === 바라는, 한도초);
}

export async function 길드만들어두기(game: GameDriver, 이름: string): Promise<길드창> {
  let 길드 = await 길드새로열기(game);
  if (await 길드.길드있음()) return 길드;
  await GM골드(game, 600);
  길드 = await 길드새로열기(game);
  await 길드.만들기(이름);
  if (!(await 길드있음기다리기(길드, true))) throw new Error(`길드 ${이름} 을 만들었는데 15초 안에 길드 있음 화면이 안 떴다 · 머리글 ${await 길드.머리글()}`);
  return 길드;
}

export async function 봇길드원두기(game: GameDriver, admin: APIRequestContext, 봇: string, 내이름: string): Promise<void> {
  const 길드 = await 길드새로열기(game);
  if ((await 길드.길드원줄찾기(봇)) !== null) return;
  const 앞수 = (await 봇기록(admin, 봇)).length;
  await 길드.초대(봇);
  if ((await 봇새줄(admin, 봇, 앞수, 'invite')).length === 0) throw new Error(`${봇} 봇 기록에 길드 초대가 10초 안에 안 왔다`);
  await 봇시키기(admin, 봇, `guild_accept:${내이름}`);
  const 새길드 = await 길드새로열기(game);
  if ((await 길드원줄기다리기(새길드, 봇)) === null) throw new Error(`${봇} 가 길드 초대를 수락했는데 길드원 줄이 15초 안에 안 떴다 · 본 줄: ${(await 새길드.길드원줄들()).join(' / ')}`);
}

export async function 봇과파티(game: GameDriver, admin: APIRequestContext, 봇: string, 내이름: string, 초대한쪽: '나' | '봇'): Promise<void> {
  const 창 = await 친구파티새로열기(game);
  if ((await 창.파티원줄찾기(봇)) !== null) return;
  if (초대한쪽 === '나') {
    const 앞수 = (await 봇기록(admin, 봇)).length;
    await 창.파티초대(봇);
    if ((await 봇새줄(admin, 봇, 앞수, 'invite')).length === 0) throw new Error(`${봇} 봇 기록에 파티 초대가 10초 안에 안 왔다`);
    await 봇시키기(admin, 봇, `party_accept:${내이름}`);
  } else {
    await 봇시키기(admin, 봇, `party_invite:${내이름}`);
    await (await 초대창.뜰때까지(game, '파티 초대')).수락();
  }
  const 새창 = await 친구파티새로열기(game);
  if ((await 친구파티줄기다리기(새창, '파티', 봇)) === null) throw new Error(`${봇} 와 파티를 맺었는데 파티원 줄이 15초 안에 안 떴다 · 본 줄: ${(await 새창.줄들()).join(' / ')}`);
}

export async function 봇과친구(game: GameDriver, admin: APIRequestContext, 봇: string, 내이름: string): Promise<void> {
  const 창 = await 친구파티새로열기(game);
  if ((await 창.친구줄찾기(봇)) !== null) return;
  await 봇시키기(admin, 봇, `friend_add:${내이름}`);
  await (await 초대창.뜰때까지(game, '친구 신청')).수락();
  const 새창 = await 친구파티새로열기(game);
  if ((await 친구파티줄기다리기(새창, '친구', 봇)) === null) throw new Error(`${봇} 친구 신청을 수락했는데 친구 줄이 15초 안에 안 떴다 · 본 줄: ${(await 새창.줄들()).join(' / ')}`);
}

export async function 파티나와두기(game: GameDriver): Promise<string | null> {
  const 창 = await 친구파티새로열기(game);
  if (await 창.파티나가기버튼있나()) await 창.파티나가기();
  return 파티머리기다리기(창, '파티 없음');
}

export async function 초대창치우기(game: GameDriver, 방법: '수락' | '거절'): Promise<boolean> {
  if (!(await 초대창.떠있나(game))) return false;
  const 창 = new 초대창(game);
  if (방법 === '수락') await 창.수락();
  else await 창.거절();
  return true;
}

export async function 구역줄수(창: 친구파티창, 구역: 친구파티찾을구역): Promise<number> {
  return (await 창.줄목록()).filter((줄) => 줄.구역 === 구역 && !줄.머리).length;
}

export function 색이름(색: string | null): string | null {
  if (색 === null) return null;
  const 값 = [1, 3, 5].map((자리) => parseInt(색.slice(자리, 자리 + 2), 16) / 255);
  const 큰값 = Math.max(...값);
  const 작은값 = Math.min(...값);
  return 큰값 - 작은값 <= 0.16 && 큰값 >= 0.3 && 큰값 <= 0.9 ? '회색' : 색;
}

export async function 초대본문기다리기(game: GameDriver, 글조각: string, 한도초 = 15): Promise<string | null> {
  return 바뀔때까지읽기(async () => ((await 초대창.떠있나(game)) ? new 초대창(game).본문() : null), (본문) => 본문 !== null && 본문.includes(글조각), 한도초);
}

export async function 파티장이름(창: 친구파티창): Promise<string | null> {
  const 줄 = (await 창.줄목록()).find((x) => x.구역 === '파티' && !x.머리 && x.글.startsWith('★'));
  return 줄 === undefined ? null : (줄.글.replace(/^★\s*/, '').split(/\s+/)[0] ?? null);
}

export function 길드이름(머리글: string | null): string | null {
  const 맞음 = /[‘'’「]([^‘’'「」]+)[’'」]/.exec(머리글 ?? '');
  return 맞음?.[1] ?? null;
}

export async function 길드나와두기(game: GameDriver): Promise<boolean> {
  const 길드 = await 길드새로열기(game);
  if (await 길드.길드있음()) {
    await 길드.탈퇴누르기();
    return 길드있음기다리기(길드, false);
  }
  return false;
}

const 길드원이름 = (글: string): string => 글.replace(/^●\s*/, '').replace(/^\[길드장\]\s*/, '').split(/\s+/)[0] ?? '';

export async function 길드장이름(길드: 길드창): Promise<string | null> {
  const 줄 = (await 길드.길드원줄들()).find((글) => 글.includes('[길드장]'));
  return 줄 === undefined ? null : 길드원이름(줄);
}

export async function 길드원이름들(길드: 길드창): Promise<string[]> {
  return (await 길드.길드원줄들()).map((글) => `${글.includes('[길드장]') ? '[길드장] ' : ''}${길드원이름(글)}`);
}

export async function 봇길드만들기(admin: APIRequestContext, 봇: string, 길드이름: string): Promise<string> {
  let 글 = '';
  for (let 번 = 0; 번 < 2; 번 += 1) {
    await 봇시키기(admin, 봇, 'gm:gold 600');
    const 앞수 = (await 봇기록(admin, 봇)).length;
    await 봇시키기(admin, 봇, `guild_create:${길드이름}`);
    const 답 = await 봇새줄(admin, 봇, 앞수, 'toast', 10, (줄) => String(줄.data['Text']).includes('길드'));
    글 = 답.map((줄) => String(줄.data['Text'])).join(' / ');
    if (!글.includes('이미 길드에')) return 글;
    await 봇시키기(admin, 봇, 'guild_leave');
  }
  throw new Error(`${봇} 봇이 길드를 나간 뒤에도 ${길드이름} 길드를 못 만들었다 · 마지막 알림: ${글}`);
}

export async function 봇길드장두기(game: GameDriver, admin: APIRequestContext, 봇: string, 내이름: string, 길드이름: string): Promise<void> {
  await 길드나와두기(game);
  await 봇길드만들기(admin, 봇, 길드이름);
  await 봇시키기(admin, 봇, `guild_invite:${내이름}`);
  await (await 초대창.뜰때까지(game, '길드 초대')).수락();
  const 길드 = await 길드새로열기(game);
  if ((await 길드원줄기다리기(길드, 봇)) === null) throw new Error(`${봇} 길드 초대를 수락했는데 ${봇} 길드원 줄이 15초 안에 안 떴다 · 본 줄: ${(await 길드.길드원줄들()).join(' / ')}`);
}

export async function 캐릭터골드기다리기(admin: APIRequestContext, 이름: string, 골드: number, 한도초 = 25): Promise<number> {
  return 바뀔때까지읽기(async () => (await 캐릭터읽기(admin, 이름)).골드, (지금) => 지금 === 골드, 한도초);
}

export async function 가장밝은탭(채팅: 채팅창): Promise<string> {
  const 밝기들: [string, number][] = [];
  for (const 이름 of ['전체', '파티', '길드'] as const) {
    const [r = 0, g = 0, b = 0] = await 채팅.탭색(이름);
    밝기들.push([이름, r + g + b]);
  }
  밝기들.sort((x, y) => y[1] - x[1]);
  const [첫, 둘] = 밝기들;
  return 첫 !== undefined && 둘 !== undefined && 첫[1] > 둘[1] ? 첫[0] : `가장 밝은 탭 없음(${밝기들.map(([이름, 값]) => `${이름} ${값.toFixed(2)}`).join(' · ')})`;
}

export function 시각글(): string {
  return String(Date.now()).slice(-5);
}

export function 시각이름(글자수: number): string {
  let 수 = Date.now();
  let 이름 = '';
  for (let 번 = 0; 번 < 글자수; 번 += 1) {
    이름 += String.fromCharCode(0xac00 + (수 % 11172));
    수 = Math.floor(수 / 11172) + 번 * 7919;
  }
  return 이름;
}

export async function 구역줄수최대(창: 친구파티창, 구역: 친구파티찾을구역, 초: number): Promise<number> {
  const 끝 = Date.now() + 초 * 1000;
  let 최대 = 0;
  do 최대 = Math.max(최대, await 구역줄수(창, 구역));
  while (Date.now() < 끝);
  return 최대;
}

export async function 초대창가림막(game: GameDriver): Promise<string> {
  if (!(await 초대창.떠있나(game))) return '가림막 없음';
  const 값 = await game.get(`${초대창.루트}/Shade`, 'Image.color');
  if (!Array.isArray(값)) throw new Error(`초대 창 가림막 Image.color 를 색 배열로 못 읽었다 · ${JSON.stringify(값)}`);
  const [r = 1, g = 1, b = 1, a = 0] = 값.map(Number);
  return a > 0 && Math.max(r, g, b) < 1 ? '어둡게 덮음' : `어둡게 덮지 않음([${[r, g, b, a].join(', ')}])`;
}
