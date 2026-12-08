import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';
import { 가림이걷힐때까지 } from '@platform/kit/parts';

import { 계정, 계정되돌리기, 방로비로, type 역할 } from './game-state.helper.js';

export const 가림주소 = ['/LoadingScreen'] as const;
const 창이름 = ['가방', '상점', '일일 퀘스트', '우편함', '친구 · 파티', '길드', '채팅'] as const;
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

export type 장면이름 = 'MainMenu' | 'CharSelect' | 'BossRoom' | 'PostGame' | '모름';

export async function 장면(game: GameDriver): Promise<장면이름> {
  if ((await game.find('/BossRoomHudCanvas')) !== null) return 'BossRoom';
  if ((await game.find('/CharacterSelectCanvas')) !== null) return 'CharSelect';
  if ((await game.find('/PostGameUICanvas')) !== null) return 'PostGame';
  if ((await game.find('Input 아이디')) !== null) return 'MainMenu';
  return '모름';
}

export async function 장면기다리기(game: GameDriver, 바람: 장면이름[], 한도ms = 40_000): Promise<장면이름> {
  const 끝 = Date.now() + 한도ms;
  let 지금 = await 장면(game);
  while (!바람.includes(지금)) {
    if (Date.now() > 끝) throw new Error(`장면이 ${바람.join(' · ')} 가 안 됐다 · 지금 ${지금}`);
    await 쉬기(500);
    지금 = await 장면(game);
  }
  await 가림이걷힐때까지(game, 가림주소);
  return 지금;
}

export async function 창모두닫기(game: GameDriver): Promise<void> {
  for (const 이름 of 창이름) {
    if ((await game.find(`/Showcase HUD/Window ${이름}`)) !== null) {
      await game.click(`/Showcase HUD/Window ${이름}/Panel ${이름}/Button 닫기`);
      await game.waitFor(`/Showcase HUD/Window ${이름}`, { gone: true, timeoutMs: 5_000 });
    }
  }
}

export async function 안내창닫기(game: GameDriver): Promise<void> {
  if ((await game.find('/PopupPanel(Clone)/Confirm Button')) !== null) {
    await game.click('/PopupPanel(Clone)/Confirm Button');
    await game.waitFor('/PopupPanel(Clone)/Confirm Button', { gone: true, timeoutMs: 5_000 });
  }
}

export async function 메인메뉴로(game: GameDriver): Promise<void> {
  const 지금 = await 장면기다리기(game, ['MainMenu', 'CharSelect', 'BossRoom', 'PostGame']);
  if (지금 === 'MainMenu') {
    await 안내창닫기(game);
    return;
  }
  await 창모두닫기(game);
  await game.click('Quit Button');
  await game.waitFor('/SettingsPanelCanvas/QuitPanel/Confirm Button', { timeoutMs: 5_000 });
  await game.click('/SettingsPanelCanvas/QuitPanel/Confirm Button');
  await 장면기다리기(game, ['MainMenu']);
  await 안내창닫기(game);
}

async function 들어온사람(game: GameDriver): Promise<string> {
  return ((await game.text('/Showcase HUD/PlayerBar/Label[0]/Text')) ?? '').replace(/<[^>]+>/g, '');
}

export async function 로그인하기(game: GameDriver, 아이디: string, 비밀번호: string): Promise<void> {
  const 지금 = await 장면기다리기(game, ['MainMenu', 'CharSelect', 'BossRoom', 'PostGame']);
  if (지금 !== 'MainMenu') {
    if ((await 들어온사람(game)).includes(아이디)) return;
    await 메인메뉴로(game);
  }
  await 안내창닫기(game);
  await game.type('Input 아이디', 아이디);
  await game.type('Input 비밀번호', 비밀번호);
  await game.click('Button 게임 시작');
  await 장면기다리기(game, ['CharSelect', 'BossRoom']);
}

export async function 로비로(game: GameDriver, admin: APIRequestContext): Promise<void> {
  const 지금 = await 장면기다리기(game, ['CharSelect', 'BossRoom', 'PostGame']);
  if (지금 !== 'CharSelect') {
    await 방로비로(admin);
    await 장면기다리기(game, ['CharSelect'], 60_000);
  }
  await 창모두닫기(game);
}

export async function 던전들어가기(game: GameDriver, 자리번호 = 0, 안내닫기 = true): Promise<void> {
  if ((await 장면기다리기(game, ['CharSelect', 'BossRoom'])) === 'BossRoom') {
    await 창모두닫기(game);
    return;
  }
  await 창모두닫기(game);
  await game.click(`/CharacterSelectCanvas/PlayerSeats/*[${String(자리번호)}]`);
  await game.waitFor('CurrentClass (TMP)', { timeoutMs: 5_000 });
  await game.click('Ready Btn');
  await 장면기다리기(game, ['BossRoom'], 60_000);
  if (!안내닫기) return;
  await game.waitFor('Confirmation Button', { timeoutMs: 15_000 });
  await game.click('Confirmation Button');
  await game.waitFor('Confirmation Button', { gone: true, timeoutMs: 5_000 });
}

export async function 역할로그인(game: GameDriver, 누구: 역할): Promise<void> {
  const 그 = 계정(누구);
  await 로그인하기(game, 그.아이디, 그.비밀번호);
}

export async function 기준상태로그인(game: GameDriver, admin: APIRequestContext, 아이디: string, 비밀번호: string): Promise<void> {
  await 계정되돌리기(admin, '일반 회원', 'base');
  const 끝 = Date.now() + 15_000;
  let 지금 = await 장면(game);
  while (지금 !== 'MainMenu' && Date.now() < 끝) {
    await 쉬기(500);
    지금 = await 장면(game);
  }
  if (지금 !== 'MainMenu') await 메인메뉴로(game);
  await 로그인하기(game, 아이디, 비밀번호);
}
