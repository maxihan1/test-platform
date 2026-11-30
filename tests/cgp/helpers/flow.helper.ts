import type { GameDriver } from '@platform/kit';

import { 알림창 } from '../pages/alert.page.js';
import { 캐릭터선택화면 } from '../pages/char-select.page.js';
import { 메인메뉴화면 } from '../pages/main-menu.page.js';
import { 결과창 } from '../pages/result.page.js';
import { 로딩이걷힐때까지, 스테이지화면 } from '../pages/stage.page.js';
import { 튜토리얼화면 } from '../pages/tutorial.page.js';

type 장면드라이버 = GameDriver & { scenes(): Promise<{ active: string }> };

export const 기본식물 = ['불 꽃', '쌍둥이 꽃', '아기별꽃'];

export interface 판옵션 {
  맵?: string;
  식물들?: string[];
  고양이?: string;
}

export async function 지금장면(game: GameDriver): Promise<string> {
  return (await (game as 장면드라이버).scenes()).active;
}

async function 장면이될때까지(game: GameDriver, 장면: string, 한도ms: number): Promise<boolean> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    if ((await 지금장면(game).catch(() => '')) === 장면) return true;
    if (Date.now() >= 끝) return false;
    await new Promise<void>((r) => setTimeout(r, 200));
  }
}

export async function 메인메뉴로(game: GameDriver, 한도ms = 60_000): Promise<메인메뉴화면> {
  const 메뉴 = new 메인메뉴화면(game);
  const 끝 = Date.now() + 한도ms;
  while (Date.now() < 끝) {
    await 로딩이걷힐때까지(game, Math.max(0, 끝 - Date.now()));
    const 장면 = await 지금장면(game).catch(() => '');
    if (장면 === 'MainMenu') {
      if (await 메뉴.메인메뉴인가(2_000)) return 메뉴;
      await game.key('Escape');
      continue;
    }
    if (장면 === 'CharSelectLocal') {
      const 알림 = new 알림창(game);
      await 알림.띄우기().catch(() => undefined);
      await 알림.확인누르기().catch(() => undefined);
      await 장면이될때까지(game, 'MainMenu', 10_000);
      continue;
    }
    if ((await game.find('//*[@name=CeremonyContinueGuide]').catch(() => null)) !== null || (await new 결과창(game).결과글().catch(() => '')) !== '') {
      await new 결과창(game).캐릭터선택으로().catch(() => undefined);
      continue;
    }
    await game.key('Escape');
    const 단추 = await game.waitFor('ToMainBtn', { timeoutMs: 3_000 }).then(() => true, () => false);
    if (단추) {
      await new 스테이지화면(game).열릴때까지(10_000).catch(() => undefined);
      let 눌림 = false;
      for (let 번 = 0; 번 < 5 && !눌림; 번++) {
        눌림 = await game.click('ToMainBtn').then(() => true, () => false);
        if (!눌림) await new Promise<void>((r) => setTimeout(r, 1_000));
      }
      if (!눌림) await game.click('ToMainBtn');
      await 장면이될때까지(game, 'MainMenu', 15_000);
    }
  }
  throw new Error(`${한도ms / 1000}초 안에 메인 메뉴로 돌아가지 못했습니다 (지금 장면 ${await 지금장면(game).catch(() => '모름')})`);
}

export async function 캐릭터선택으로(game: GameDriver): Promise<캐릭터선택화면> {
  if ((await 지금장면(game)) !== 'CharSelectLocal') {
    const 메뉴 = await 메인메뉴로(game);
    const 인원 = await 메뉴.빠른시작누르기();
    await 인원.인원선택하기(1);
    if (!(await 장면이될때까지(game, 'CharSelectLocal', 30_000))) throw new Error('「1P」를 눌렀는데 30초 안에 캐릭터 선택으로 가지 않았습니다');
  }
  const 화면 = new 캐릭터선택화면(game);
  await 화면.열기(20_000);
  return 화면;
}

export async function 판에들어가기(game: GameDriver, 옵션: 판옵션 = {}): Promise<스테이지화면> {
  const 화면 = await 캐릭터선택으로(game);
  if (옵션.고양이 !== undefined && (await 화면.지금고양이이름()) !== 옵션.고양이) await 화면.고양이고르기(옵션.고양이);
  await 화면.칸셋채우기(옵션.식물들 ?? 기본식물);
  const 맵선택 = await 화면.준비누르기();
  await 맵선택.들어가기(옵션.맵 ?? '소심한 눈사람');
  const 판 = new 스테이지화면(game);
  await 판.열릴때까지(30_000);
  return 판;
}

export async function 튜토리얼에들어가기(game: GameDriver): Promise<튜토리얼화면> {
  if ((await 지금장면(game)) !== 'Tutorial') {
    const 메뉴 = await 메인메뉴로(game);
    await 메뉴.튜토리얼누르기();
    if (!(await 장면이될때까지(game, 'Tutorial', 40_000))) throw new Error('「튜토리얼」을 눌렀는데 40초 안에 튜토리얼 장면으로 가지 않았습니다');
  }
  return 튜토리얼화면.열기(game);
}
