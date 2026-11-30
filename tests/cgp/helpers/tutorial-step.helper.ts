import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 걸어가기, 바닥고기, 쉬기, 심긴식물, 오른쪽보기, 위치, 장면, 주소, 판상태 } from './stage.helper.js';

export const 수 = async (game: GameDriver, 곳: string, 칸: string) => Number(await game.get(곳, 칸).catch(() => NaN));
export const 글 = async (game: GameDriver, 곳: string, 칸: string) => String(await game.get(곳, 칸).catch(() => '?'));
const 미리보기주소 = "//*[contains(@name,'_Preview(Clone)')]";
const 진행자 = '/TutorialDirector';
export const 단계 = async (game: GameDriver) => ({ 과제: await 글(game, 진행자, 'TutorialDirector.m_Step'), 때: await 글(game, 진행자, 'TutorialDirector.m_Phase') });
export const 고기수 = async (game: GameDriver) => (await 판상태(game)).고기;
const 끝글자리 = ['/BossRoomHudCanvas/EndingUIRoot/EndingUI/Victory/Txt', '/BossRoomHudCanvas/EndingUIRoot/EndingUI/Def/Txt'];

export async function 끝글읽기(game: GameDriver): Promise<string> {
  for (const 곳 of 끝글자리) {
    const 글자 = ((await game.text(곳).catch(() => '')) || '').replace(/<[^>]*>/g, '').trim();
    if (글자 !== '') return 글자;
  }
  return '';
}

export async function 미리보기(game: GameDriver): Promise<string | null> {
  const 모두 = (await game.findAll(미리보기주소).catch(() => [])) as { path: string }[];
  return 모두[0]?.path ?? null;
}

export async function 메인으로(game: GameDriver) {
  if ((await 미리보기(game)) !== null) await game.key('F');
  const 처음 = await 장면(game);
  if (처음 !== 'MainMenu' && 처음 !== 'CharSelectLocal' && 처음 !== 'Tutorial') await 로비로(game);
  for (let i = 0; i < 8; i++) {
    const 지금 = await 장면(game);
    if (지금 === 'MainMenu') return true;
    if (지금 === 'CharSelectLocal') {
      await game.key('Escape');
      await 쉬기(900);
      await game.key('Return');
    } else {
      await game.key('Escape');
      await 쉬기(800);
      await game.click('//*[@name=ToMainBtn]').catch(() => null);
    }
    for (let j = 0; j < 20 && (await 장면(game)) === 지금; j++) await 쉬기(500);
    await 쉬기(1500);
  }
  return (await 장면(game)) === 'MainMenu';
}

async function 악마곳(game: GameDriver): Promise<string | null> {
  const 모두 = (await game.findAll("//*[contains(@name,'Stationary')]").catch(() => [])) as { path: string }[];
  return 모두.find((o) => /\(Clone\)(\[\d+\])?$/.test(o.path))?.path ?? null;
}

async function 왼쪽에서보기(game: GameDriver, 곳: string, 떨어짐: number) {
  const [x, z] = await 위치(game, 곳);
  await 걸어가기(game, x - 떨어짐, z, 8, 0.3);
  await 오른쪽보기(game);
}

async function 방향보기(game: GameDriver, 키: string, 맞나: (y: number) => boolean, 한도ms = 700) {
  const 끝 = Date.now() + 한도ms;
  await game.keyDown(키);
  try {
    for (;;) {
      const 값 = (await game.get(주소.고양이, 'Transform.eulerAngles').catch(() => [0, 0, 0])) as number[];
      if (맞나(Number(값[1])) || Date.now() >= 끝) return;
    }
  } finally {
    await game.keyUp(키);
  }
}
const 아래보기 = (game: GameDriver) => 방향보기(game, 'DownArrow', (y) => y >= 160 && y <= 200);

async function 다음과제까지(game: GameDriver, 지금: string, 초 = 8) {
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝 && (await 단계(game)).과제 === 지금) await 쉬기(250);
}

export async function 끝났나(game: GameDriver): Promise<boolean> {
  if ((await 장면(game).catch(() => '')) !== 'Tutorial') return true;
  const s = await 판상태(game);
  return (s.웨이브.startsWith('1/') && s.남은.trim() === '0' && s.처치 >= 31) || (Number.isFinite(s.세계수) && s.세계수 <= 0);
}

async function 끊어걷기(game: GameDriver, x: number, z: number, 한도초: number, 가까이: number) {
  const 끝 = Date.now() + 한도초 * 1000;
  let 간 = { 닿음: false, 자리: [NaN, NaN] as [number, number] };
  while (Date.now() < 끝) {
    if (await 끝났나(game)) return { ...간, 닿음: false };
    간 = await 걸어가기(game, x, z, Math.min(1.5, (끝 - Date.now()) / 1000), 가까이);
    if (간.닿음) return 간;
  }
  return 간;
}

export async function 튜토리얼로걷기(game: GameDriver, x: number, z: number, 한도초: number, 가까이: number) {
  const [, 지금z] = await 위치(game);
  const 위 = (v: number) => v >= 20.5;
  if (위(지금z) !== 위(z)) {
    await 끊어걷기(game, 25, 위(지금z) ? 25 : 16, 8, 0.5);
    await 끊어걷기(game, 25, 위(지금z) ? 16 : 25, 8, 0.5);
  }
  return 끊어걷기(game, x, z, 한도초, 가까이);
}

export async function 튜토리얼과제(game: GameDriver, 이어서 = false, 볼때?: (과제: string) => Promise<void>): Promise<Record<string, unknown>> {
  if (!(이어서 && (await 장면(game)) === 'Tutorial')) {
    if (!(await 메인으로(game))) return { 못들어감: await 장면(game) };
    await game.click('SingleBtn');
    for (let i = 0; i < 40 && (await 장면(game)) !== 'Tutorial'; i++) await 쉬기(500);
    if ((await 장면(game)) !== 'Tutorial') return { 못들어감: await 장면(game) };
    await 쉬기(2000);
  }
  const 값: Record<string, unknown> = {};
  const 차례: string[] = [];
  const 시작 = Date.now();
  let 과제때 = Date.now();
  while (Date.now() - 시작 < 240_000) {
    const { 과제, 때 } = await 단계(game);
    if (차례.at(-1) !== 과제) {
      차례.push(과제);
      과제때 = Date.now();
      if (볼때 !== undefined) await 볼때(과제);
    }
    if (Date.now() - 과제때 > 40_000) break;
    if (과제 === 'DefendLumikantle' && 때 !== 'Card') break;
    if (때 === 'Card') {
      await game.key('Return');
      await 쉬기(900);
      continue;
    }
    if (과제 === 'MoveToTarget') {
      for (const [x, z] of [[25, 29], [25, 22], [25, 16], [30, 11]] as [number, number][]) await 걸어가기(game, x, z, 10, 0.5);
      await 다음과제까지(game, 과제);
    } else if (과제 === 'AttackDevil' || 과제 === 'KillDevil') {
      const 곳 = await 악마곳(game);
      if (곳 === null) {
        await 쉬기(500);
        continue;
      }
      await 왼쪽에서보기(game, 곳, 1.1);
      for (let 번 = 0; 번 < (과제 === 'AttackDevil' ? 1 : 6) && (await 단계(game)).과제 === 과제; 번++) {
        await game.key('Z');
        await 쉬기(700);
      }
      await 다음과제까지(game, 과제);
    } else if (과제 === 'BombDevil') {
      const 곳 = await 악마곳(game);
      if (곳 === null) {
        await 쉬기(500);
        continue;
      }
      await 왼쪽에서보기(game, 곳, 3);
      await game.key('Q');
      await 쉬기(1500);
      if ((await 단계(game)).과제 === 과제) await game.key('Q');
      await 다음과제까지(game, 과제);
    } else if (과제 === 'PickUpMeat') {
      const g = (await 바닥고기(game))[0];
      if (g !== undefined) {
        await 걸어가기(game, g[0] - 3, g[1], 4, 0.4);
        await 걸어가기(game, g[0], g[1], 5, 0.4);
      }
      await 다음과제까지(game, 과제);
    } else if (과제 === 'PlantSeed') {
      await 걸어가기(game, 33.8, 8.06, 5, 0.3);
      await game.key('X');
      await 쉬기(800);
      if ((await 단계(game)).때 === 'Card') {
        await game.key('Return');
        await 쉬기(800);
      }
      await game.key('X');
      await 쉬기(1000);
      await 다음과제까지(game, 과제);
    } else if (과제 === 'HealPlant' || 과제 === 'UpgradePlant' || 과제 === 'DismantlePlant') {
      const p = (await 심긴식물(game))[0];
      if (p === undefined) {
        await 쉬기(500);
        continue;
      }
      if (과제 === 'DismantlePlant') {
        await 걸어가기(game, p.x - 1.3, p.z, 4, 0.35);
        await 걸어가기(game, p.x - 0.5, p.z, 3, 0.25);
        const 앞 = await 고기수(game);
        await game.key('F');
        await 쉬기(1000);
        값.회수 = { 레벨: p.레벨, 돌려받음: (await 고기수(game)) - 앞 };
        await 다음과제까지(game, 과제, 4);
      } else {
        await 걸어가기(game, p.x, p.z + 1.6, 4, 0.3);
        await 아래보기(game);
        for (let i = 0; i < 60 && (await 단계(game)).과제 === 과제 && (await 고기수(game)) > 0; i++) {
          await game.key('C', { duration: 1 });
          await 쉬기(300);
        }
        await 다음과제까지(game, 과제);
      }
    } else await 쉬기(400);
  }
  값.차례 = 차례.join('>');
  if (차례.at(-1) !== 'DefendLumikantle') return { ...값, 막힌과제: 차례.at(-1) ?? null };
  return 값;
}

export async function 튜토리얼들어가기(game: GameDriver) {
  if ((await 장면(game)) !== 'Tutorial') {
    if (!(await 메인으로(game))) return { 못들어감: await 장면(game) };
    await game.click('SingleBtn');
    for (let i = 0; i < 40 && (await 장면(game)) !== 'Tutorial'; i++) await 쉬기(500);
  }
  return { 장면: await 장면(game) };
}
