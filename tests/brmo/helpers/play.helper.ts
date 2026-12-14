import type { APIRequestContext } from '@playwright/test';
import type { GameDriver } from '@platform/kit';
import { 가림이걷힐때까지 } from '@platform/kit/parts';

import { 방로비로 } from './game-state.helper.js';
import { 열린창모두닫기 } from './gm.helper.js';
import { 안내창 } from '../pages/popup.page.js';

const 가림주소 = ['/LoadingScreen'] as const;
const 나가기확인버튼 = '/SettingsPanelCanvas/QuitPanel/Confirm Button';

export type 장면이름 = '로그인' | '로비' | '던전' | '결과' | '모름';

export async function 지금장면(game: GameDriver): Promise<장면이름> {
  if ((await game.find('/PostGameUICanvas')) !== null) return '결과';
  if ((await game.find('/BossRoomHudCanvas')) !== null) return '던전';
  if ((await game.find('/CharacterSelectCanvas')) !== null) return '로비';
  if ((await game.find('Button 게임 시작')) !== null) return '로그인';
  return '모름';
}

async function 장면기다리기(game: GameDriver, 바라는: 장면이름[], 한도초: number): Promise<장면이름> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 지금 = await 지금장면(game);
  while (!바라는.includes(지금) && Date.now() < 끝) 지금 = await 지금장면(game);
  if (!바라는.includes(지금)) throw new Error(`장면이 ${바라는.join(' · ')} 가 아니다 — 지금 ${지금}`);
  return 지금;
}

export async function 메인메뉴로(game: GameDriver): Promise<void> {
  const 지금 = await 장면기다리기(game, ['로그인', '로비', '던전', '결과'], 30);
  if (지금 === '로그인') return;
  if (지금 === '결과') {
    await game.click('MenuBtn');
  } else {
    await 열린창모두닫기(game);
    await game.click('Quit Button');
    await game.waitFor(나가기확인버튼, { timeoutMs: 10_000 });
    await game.click(나가기확인버튼);
  }
  await game.waitFor('Button 게임 시작', { timeoutMs: 30_000 });
}

export async function 로그인(game: GameDriver, 아이디: string, 비밀번호: string): Promise<void> {
  await game.waitFor('Button 게임 시작', { timeoutMs: 30_000 });
  await game.type('Input 아이디', 아이디);
  await game.type('Input 비밀번호', 비밀번호);
  await game.click('Button 게임 시작');
  await 장면기다리기(game, ['로비', '던전'], 40);
}

export async function 로비로(game: GameDriver, admin: APIRequestContext, 아이디: string, 비밀번호: string): Promise<void> {
  const 지금 = await 장면기다리기(game, ['로그인', '로비', '던전', '결과'], 40);
  if (지금 === '로그인') await 로그인(game, 아이디, 비밀번호);
  if ((await 지금장면(game)) !== '로비') {
    await 방로비로(admin);
    await 장면기다리기(game, ['로비', '로그인'], 60);
    if ((await 지금장면(game)) === '로그인') await 로그인(game, 아이디, 비밀번호);
  }
  await game.waitFor('Ready Btn', { timeoutMs: 30_000 });
  await 가림이걷힐때까지(game, 가림주소);
  await 열린창모두닫기(game);
}

export async function 자리고르기(game: GameDriver, 자리번호: number): Promise<void> {
  await game.click(`/CharacterSelectCanvas/PlayerSeats/PlayerSeat (${String(자리번호)})/AnimationContainer/ClickInteract`);
  await game.waitFor('CurrentClass (TMP)', { timeoutMs: 10_000 });
}

export async function 던전들어가기(game: GameDriver, 자리번호 = 0): Promise<void> {
  if ((await 지금장면(game)) === '던전') return;
  await 열린창모두닫기(game);
  await 자리고르기(game, 자리번호);
  await game.click('Ready Btn');
  await game.waitFor('/BossRoomHudCanvas', { timeoutMs: 60_000 });
  await 가림이걷힐때까지(game, 가림주소);
  await game.waitFor('Confirmation Button', { timeoutMs: 20_000 });
  await game.click('Confirmation Button');
  await game.waitFor('Confirmation Button', { gone: true, timeoutMs: 10_000 });
}

export async function 결과기다리기(game: GameDriver, 한도초 = 30): Promise<void> {
  await 장면기다리기(game, ['결과'], 한도초);
}

export async function 로비기다리기(game: GameDriver, 한도초 = 40): Promise<void> {
  await 장면기다리기(game, ['로비'], 한도초);
  await game.waitFor('Ready Btn', { timeoutMs: 30_000 });
}

export async function 다시켜고로그인화면(game: GameDriver): Promise<void> {
  await game.restart();
  await game.waitFor('Button 게임 시작', { timeoutMs: 60_000 });
  await 가림이걷힐때까지(game, 가림주소);
}

export async function 로그인화면으로(game: GameDriver): Promise<void> {
  await 메인메뉴로(game);
  if (await 안내창.떠있나(game)) await (await 안내창.뜰때까지(game, 5)).확인누르기();
}
