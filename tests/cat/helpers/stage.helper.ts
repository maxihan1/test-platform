import type { GameDriver } from '@platform/kit';

import { 고양이, 쉬기, 위치, 장면이름 } from './move.helper.js';

export async function 맵들어가기(game: GameDriver) {
  const 앞 = await 장면이름(game);
  await game.key('Return');
  for (let i = 0; i < 60; i++) {
    await 쉬기(500);
    const 장 = await 장면이름(game);
    if (장 !== 앞 && 장 !== '?' && (await 위치(game, 고양이).catch(() => null)) !== null) break;
  }
  return { 앞, 장면: await 장면이름(game), 자리: await 위치(game, 고양이).catch(() => null) };
}

export function 같은맵(글: string, 맵이름: string): boolean {
  const 뗀 = 글.replace(/<[^>]+>/g, '').trim();
  return 뗀 === 맵이름 || (뗀.includes(맵이름) && !뗀.includes(`${맵이름} 2`));
}

export async function 다시맵선택(game: GameDriver, 맵이름 = '소심한 눈사람') {
  for (let i = 0; i < 8 && (await 장면이름(game)) !== 'CharSelectLocal'; i++) {
    await game.key('Return');
    await 쉬기(1500);
  }
  for (let i = 0; i < 20 && (await 장면이름(game)) === 'CharSelectLocal'; i++) {
    const 맵 = await game.text('//*[@name=\'MapTitleText\']').catch(() => '');
    if (맵 !== '') {
      if (같은맵(맵, 맵이름)) return { 맵 };
      await game.key('E');
      await 쉬기(600);
      continue;
    }
    const 준비 = await game.text('//*[@text=\'준비\']').catch(() => '');
    if (준비 !== '') {
      await game.key('DownArrow');
      await 쉬기(500);
    }
    await game.key('Return');
    await 쉬기(1200);
  }
  return { 맵: await game.text('//*[@name=\'MapTitleText\']').catch(() => ''), 장면: await 장면이름(game) };
}

export async function 맵골라들어가기(game: GameDriver, 맵이름: string) {
  const 고름 = await 다시맵선택(game, 맵이름);
  if (!같은맵(String(고름.맵), 맵이름)) return { 들어감: false, ...고름 };
  return { 들어감: true, ...(await 맵들어가기(game)) };
}

export async function 판에서로비로(game: GameDriver) {
  for (let i = 0; i < 3 && (await 장면이름(game)) !== 'CharSelectLocal'; i++) {
    await game.key('Escape');
    await 쉬기(800);
    await game.click('ToCharSelectBtn').catch(() => undefined);
    for (let w = 0; w < 20 && (await 장면이름(game)) !== 'CharSelectLocal'; w++) await 쉬기(500);
  }
  return { 장면: await 장면이름(game) };
}

const 남은시간 = '//*[@name=\'LeftTimeText\']';

async function 남은시간읽기(game: GameDriver): Promise<string> {
  try {
    return (await game.text(남은시간)).replace(/<[^>]+>/g, '').trim();
  } catch (오류) {
    throw new Error(`판 HUD 남은 시간(LeftTimeText)을 읽다가 오류가 났다: ${String(오류)}`);
  }
}

export async function 남은시간이될때까지(game: GameDriver, 볼글 = '10s', 한도초 = 20): Promise<string> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 글 = await 남은시간읽기(game);
    if (글 === 볼글 || Date.now() >= 끝) return 글;
    await 쉬기(100);
  }
}

export async function 멈추고남은시간(game: GameDriver, 기다림초 = 3): Promise<string> {
  await game.key('Escape');
  await 쉬기(기다림초 * 1000);
  return 남은시간읽기(game);
}

export async function 결과창보기(game: GameDriver, 표시 = '') {
  const 세계수 = Number(await game.get('/Lumikantle', 'Lumikantle.LumikantleHP.Value').catch(() => NaN));
  const 끝남 = String(await game.get('/Lumikantle', 'Lumikantle.IsGameOver').catch(() => '?'));
  for (let i = 0; i < 4; i++) {
    const 글 = await game.text("//*[@name='EndingUI']//*[@name='Txt']").catch(() => '');
    if (글 !== '') return { 세계수구간: 세계수 > 0 ? '남음' : '0이하', 세계수, 끝남, 결과: 글, 표시, 식물처치: await game.text("//*[@name='Row0']/*[@name='Cell_Plant']/*[@name='Value']").catch(() => '') };
    await game.key('Return');
    await 쉬기(2500);
  }
  return { 세계수구간: 세계수 > 0 ? '남음' : '0이하', 세계수, 끝남, 결과: '' };
}
