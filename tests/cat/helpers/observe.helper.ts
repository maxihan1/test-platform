import type { GameDriver } from '@platform/kit';
import { 웨이브넘기기, type 웨이브자리 } from '@platform/kit/parts';
import { 무적켜기 } from './game-call.helper.js';

const 악마이름 = /Monster.*\(Clone\)(\[\d+\])?$/;

export async function 악마주소들(game: GameDriver): Promise<string[]> {
  const 모두 = await game.findAll("/PooledObjectsRoot/*/*[contains(@name,'Monster')]");
  return 모두.map((m) => m.path).filter((p) => 악마이름.test(p.split('/').pop() ?? '') && !/Effect|Stationary/.test(p));
}

export async function 눈사람남은악마치우기(game: GameDriver): Promise<void> {
  await game.setupCall('/MonsterPath_bossroom3/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');
}

export async function 판이끝났나(game: GameDriver): Promise<boolean> {
  return String(await game.get('/Lumikantle', 'Lumikantle.IsGameOver')).toLowerCase() === 'true';
}

export function 출현기자리(game: GameDriver, 출현기주소: string): 웨이브자리 {
  return {
    넘기기: [
      { 주소: 출현기주소, 메서드: 'MonsterSpawner.ClearLiveMonsters' },
      { 주소: 출현기주소, 메서드: 'MonsterSpawner.SkipWave' },
    ],
    웨이브: { 주소: 출현기주소, 칸: 'MonsterSpawner.currentWaveIndex' },
    적수: async () => (await 악마주소들(game)).length,
  };
}

export async function 출현기웨이브(game: GameDriver, 출현기주소: string): Promise<number> {
  const 값 = Number(await game.get(출현기주소, 'MonsterSpawner.currentWaveIndex'));
  if (Number.isNaN(값)) throw new Error(`${출현기주소} 웨이브 번호(currentWaveIndex)를 숫자로 못 읽었다`);
  return 값;
}

export async function 웨이브까지넘기기(game: GameDriver, 출현기주소: string, 목표: number): Promise<number> {
  const 자리 = 출현기자리(game, 출현기주소);
  for (let 다음 = (await 출현기웨이브(game, 출현기주소)) + 1; 다음 <= 목표; 다음 = (await 출현기웨이브(game, 출현기주소)) + 1) {
    if (!(await 웨이브넘기기(game, 자리, async () => (await 출현기웨이브(game, 출현기주소)) >= 다음, { 최대넘김: 2 }))) {
      throw new Error(`${출현기주소} 웨이브를 ${목표} 까지 넘기지 못했다(지금 ${await 출현기웨이브(game, 출현기주소)} · 판 끝남 ${String(await 판이끝났나(game))})`);
    }
  }
  return 출현기웨이브(game, 출현기주소);
}

const 눈사람출현기 = '/MonsterPath_bossroom3/MonsterSpawner';

export async function 눈사람웨이브넘기기(game: GameDriver, 수: number): Promise<number> {
  await 무적켜기(game);
  return 웨이브까지넘기기(game, 눈사람출현기, (await 출현기웨이브(game, 눈사람출현기)) + 수);
}

async function 눈사람보스(game: GameDriver): Promise<string | undefined> {
  return (await 악마주소들(game)).find((주소) => /_boss\(Clone\)/.test(주소));
}

export async function 눈사람보스나올때까지(game: GameDriver): Promise<string | null> {
  const 치우기만: 웨이브자리 = { ...출현기자리(game, 눈사람출현기), 넘기기: [{ 주소: 눈사람출현기, 메서드: 'MonsterSpawner.ClearLiveMonsters' }] };
  const 나옴 = await 웨이브넘기기(game, 치우기만, async () => (await 눈사람보스(game)) !== undefined, { 최대넘김: 3 });
  return 나옴 ? ((await 눈사람보스(game)) ?? null) : null;
}
