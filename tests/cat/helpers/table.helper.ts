import type { GameDriver } from '@platform/kit';

import { 쉬기, 장면이름 } from './move.helper.js';
import { 판들어가기 } from './select.helper.js';
import { 판에서로비로 } from './stage.helper.js';
import { 튜단계, 튜토리얼들어가기, 튜토리얼진행 } from './tutorial.helper.js';
import { 자리에심기, 튜토리얼행동까지 } from './combat.helper.js';
import { 고기수, 미리보기, 식물값, 켜진식물 } from './plant.helper.js';
import { 화면마지막웨이브, 화면웨이브, 화면웨이브까지넘기기 } from './stage-flow.helper.js';
import { 눈사람남은악마치우기, 판이끝났나 } from './observe.helper.js';
import { 무적켜기, 비홀더불러내기, 작은슬라임불러내기 } from './game-call.helper.js';

export const 출현기 = "//*[@name='MonsterSpawner']";
export const 내고양이 = '/Player(Clone)';
export const 고른캐릭터자리 = '/PersistentPlayer0';
export const 튜토리얼진행기 = '/TutorialDirector';

export type 값표 = Record<string, Record<string, number>>;

const 첫주소 = (목록: { path: string }[]): string | null => {
  const 첫 = 목록[0]?.path;
  if (첫 === undefined) return null;
  return 첫.endsWith(']') ? 첫 : `${첫}[0]`;
};

export async function 값오브젝트(game: GameDriver, 종류: string): Promise<string | null> {
  const 풀 = 첫주소(await game.findAll(`/PooledObjectsRoot/${종류}/*`));
  if (풀 !== null) return 풀;
  return 첫주소(await game.findAll(`//*[@name='${종류}(Clone)']`));
}

const 수로 = (값: unknown): unknown => (typeof 값 === 'string' && 값.trim() !== '' && !Number.isNaN(Number(값)) ? Number(값) : 값);

export async function 칸들읽기(game: GameDriver, 주소: string, 기대: Record<string, number>): Promise<Record<string, unknown>> {
  const 읽음: Record<string, unknown> = {};
  for (const 칸 of Object.keys(기대)) 읽음[칸] = 수로(await game.get(주소, 칸));
  return 읽음;
}

export async function 종류값읽기(game: GameDriver, 종류: string, 기대: Record<string, number>, 초 = 10): Promise<Record<string, unknown> | null> {
  if (!(await 나올때까지보기(game, 종류, 초))) return null;
  const 주소 = await 값오브젝트(game, 종류);
  return 주소 === null ? null : 칸들읽기(game, 주소, 기대);
}

const 기본식물 = ['불 꽃', '눈 버섯', '독뿡이'];

export async function 맵에있게(game: GameDriver, 맵: string, 장면: string, 식물: string[] = 기본식물, 새로 = false): Promise<string> {
  if (새로 || (await 장면이름(game)) !== 장면 || (await 판이끝났나(game))) await 판들어가기(game, { 캐릭터: 0, 식물, 맵 });
  return 장면이름(game);
}

export async function 튜토리얼에있게(game: GameDriver): Promise<string> {
  const 장면 = await 장면이름(game);
  if (장면 !== 'Tutorial' && 장면 !== 'MainMenu') {
    await 판에서로비로(game);
    for (let i = 0; i < 4 && (await 장면이름(game)) !== 'MainMenu'; i++) {
      await game.key('Escape');
      await 쉬기(1000);
    }
  }
  await 튜토리얼들어가기(game);
  return 장면이름(game);
}

export async function 고른캐릭터데이터(game: GameDriver): Promise<string> {
  return String(await game.get(내고양이, 'PlayerStatus.Data')).split(' ')[0];
}

export async function 캐릭터로들어가기(game: GameDriver, 데이터: string, 맵: string, 장면: string): Promise<string> {
  if ((await 장면이름(game)) === 장면 && (await 고른캐릭터데이터(game)) === 데이터) return 데이터;
  for (const 번호 of [0, 1, 2]) {
    await 판들어가기(game, { 캐릭터: 번호, 식물: ['불 꽃', '눈 버섯', '독뿡이'], 맵 });
    if ((await 고른캐릭터데이터(game)) === 데이터) return 데이터;
  }
  throw new Error(`캐릭터 번호 0 ~ 2 가운데 ${데이터} 캐릭터가 없다`);
}

const 장면출현기: Record<string, string> = {
  BossRoom: '/MonsterPath/MonsterSpawner',
  BossRoom1_2: '/MonsterPath/MonsterSpawner',
  BossRoom2: '/MonsterPath_bossroom2/MonsterSpawner',
  BossRoom2_2: '/MonsterPath_bossroom2/MonsterSpawner',
  BossRoom3: '/MonsterPath_bossroom3/MonsterSpawner',
  BossRoom3_2: '/MonsterPath_bossroom3_2/MonsterSpawner',
  BossRoom4: '/MonsterPath_bossroom4/MonsterSpawner',
  BossRoom4_2: '/MonsterPath_bossroom4/MonsterSpawner',
  BossRoom5: '/MonsterPath_bossroom5/MonsterSpawner',
  BossRoom5_2: '/MonsterPath_bossroom5/MonsterSpawner',
};

async function 다있나(game: GameDriver, 종류들: string[]): Promise<boolean> {
  for (const 종류 of 종류들) if ((await 값오브젝트(game, 종류)) === null) return false;
  return true;
}

const 장면맵: Record<string, string> = {
  BossRoom: '고양이 마을',
  BossRoom1_2: '고양이 마을 2',
  BossRoom2: '가을 밤의 허수아비',
  BossRoom2_2: '회오리 절벽',
  BossRoom3: '소심한 눈사람',
  BossRoom3_2: '메리 크리스마스',
  BossRoom4: '고요한 유적지',
  BossRoom4_2: '고요한 유적지 2',
  BossRoom5: '들쑥날쑥 해변',
  BossRoom5_2: '들쑥날쑥 해변 2',
};

const 이름웨이브 = (종류: string): number => Number(/_Wave ?(\d+)$/.exec(종류)?.[1] ?? Number.NaN);

async function 데이터웨이브(game: GameDriver, 주소: string, 종류: string): Promise<number | null> {
  const 웨이브수 = Number(await game.get(주소, 'MonsterSpawner.WaveDatas.Length'));
  for (let w = 0; w < 웨이브수; w++) {
    const 항목수 = Number(await game.get(주소, `MonsterSpawner.WaveDatas[${w}].MonsterSpawnData.Length`));
    for (let k = 0; k < 항목수; k++) {
      if (String(await game.get(주소, `MonsterSpawner.WaveDatas[${w}].MonsterSpawnData[${k}].Monster`)).startsWith(`${종류} (`)) return w + 1;
    }
  }
  return null;
}

export async function 나올때까지넘기기(game: GameDriver, 장면: string, 종류들: string[]): Promise<boolean> {
  const 주소 = 장면출현기[장면];
  if (주소 === undefined) throw new Error(`웨이브 넘기기를 배운 장면이 아니다: ${장면}`);
  if (await 다있나(game, 종류들)) return true;
  const 웨이브들: number[] = [];
  for (const 종류 of 종류들) 웨이브들.push(Number.isFinite(이름웨이브(종류)) ? 이름웨이브(종류) : ((await 데이터웨이브(game, 주소, 종류)) ?? (await 화면마지막웨이브(game))));
  const 웨이브 = Math.max(...웨이브들);
  if ((await 화면웨이브(game)) > 웨이브) await 맵에있게(game, 장면맵[장면], 장면, 기본식물, true);
  await 무적켜기(game);
  if (!(await 화면웨이브까지넘기기(game, 주소, 웨이브))) throw new Error(`${장면} 에서 화면 웨이브 ${웨이브} 까지 못 넘겼다 (지금 ${await 화면웨이브(game)})`);
  for (const 종류 of 종류들) {
    const 침 = /SlimeMini|Beholder/.test(종류) ? await 불러서나오게(game, 종류, 60) : { 나옴: await 나올때까지보기(game, 종류, 180), 마지막: '' };
    if (!침.나옴) throw new Error(`${장면} 화면 웨이브 ${웨이브} 에서 ${/SlimeMini|Beholder/.test(종류) ? 60 : 180}초 동안 ${종류} 가 안 나왔다${침.마지막 === '' ? '' : ` (${침.마지막})`} (지금 웨이브 ${await 화면웨이브(game)} · 판 끝남 ${String(await 판이끝났나(game))})`);
  }
  return true;
}

async function 불러서나오게(game: GameDriver, 종류: string, 한도초: number): Promise<{ 나옴: boolean; 마지막: string }> {
  const 수 = async (무늬: string) => (await game.findAll(`/PooledObjectsRoot/*/*[contains(@name,'${무늬}')]`)).length;
  if ((await 수(종류)) > 0) return { 나옴: true, 마지막: '' };
  const 비홀더 = /Beholder/.test(종류);
  const 부모 = 비홀더 ? 'MonsterMimic_' : 'MonsterSlime_';
  const 끝 = Date.now() + 한도초 * 1000;
  while ((await game.findAll(`/PooledObjectsRoot/*/*[contains(@name,'${부모}')]`)).length === 0) {
    if (Date.now() >= 끝) return { 나옴: false, 마지막: `${부모} 가 ${한도초}초 동안 안 나왔다` };
    await 쉬기(500);
  }
  if (비홀더) await 비홀더불러내기(game);
  else await 작은슬라임불러내기(game);
  while (Date.now() < 끝) {
    if ((await 수(종류)) > 0) return { 나옴: true, 마지막: '' };
    await 쉬기(500);
  }
  return { 나옴: false, 마지막: `${비홀더 ? 'MonsterAI.SpawnBeholder' : 'MonsterAI.SpawnSlime'} 를 부른 뒤 ${종류} 가 안 나왔다 · ${부모} ${await 수(부모)}` };
}

export async function 심어서레벨까지(game: GameDriver, 종류: string, 레벨: number): Promise<number> {
  await 눈사람남은악마치우기(game);
  if ((await 고기수(game)) < 60) await game.setupCall('/Player(Clone)', 'PlayerStatus.AddMeatNum', [100]);
  if ((await 켜진식물(game, 종류)) === null) await 자리에심기(game, 13, 30, 종류);
  let 지금 = { 레벨: 0, 먹은고기: 0, 다키움고기: 0 };
  for (let 번 = 0; 번 < 40; 번++) {
    const 주소 = await 켜진식물(game, 종류);
    if (주소 === null) throw new Error(`${종류} 가 사라졌다 (레벨 ${지금.레벨} 까지 봄)`);
    지금 = await 식물값(game, 주소);
    if (지금.레벨 >= 레벨) return 지금.레벨;
    await game.key('C', { duration: 0.6 });
  }
  throw new Error(`제자리에서 C 를 40번 눌러도 ${종류} 가 레벨 ${레벨} 이 안 됐다 (레벨 ${지금.레벨} · 먹은 고기 ${지금.먹은고기}/${지금.다키움고기} · 내 고기 ${await 고기수(game)})`);
}

export function 다른칸수(읽음: Record<string, unknown>, 기대: Record<string, number>): number {
  return Object.entries(기대).filter(([칸, 값]) => 읽음[칸] !== 값).length;
}

const 튜토리얼차례 = ['GoalWorldTree', 'GoalSpawnPoint', 'HudWorldTree', 'HudWave', 'HudMinimap', 'HudMeat', 'HudKills', 'MoveToTarget', 'AttackDevil', 'BombDevil', 'KillDevil', 'PickUpMeat', 'PlantSeed', 'PlantAutoAttack', 'HealPlant', 'UpgradePlant', 'MaxLevelInfo', 'DismantlePlant', 'GrantFinalMeat', 'DefendLumikantle'];

async function 튜토리얼단계앞인가(game: GameDriver, 단계: string): Promise<boolean> {
  const 지금 = 튜토리얼차례.indexOf((await 튜단계(game)).단계);
  return 지금 !== -1 && 지금 <= 튜토리얼차례.indexOf(단계);
}

async function 나올때까지보기(game: GameDriver, 종류: string, 초: number): Promise<boolean> {
  const 끝 = Date.now() + 초 * 1000;
  while ((await 값오브젝트(game, 종류)) === null) {
    if (Date.now() >= 끝) return false;
    await 쉬기(500);
  }
  return true;
}

export async function 판미리보기까지(game: GameDriver, 종류: string): Promise<boolean> {
  await 맵에있게(game, '소심한 눈사람', 'BossRoom3');
  if ((await 미리보기(game)) === null) await game.key('X', { duration: 0.1 });
  for (let i = 0; i < 6; i++) {
    if (await 나올때까지보기(game, 종류, 2)) return true;
    await game.key('E', { duration: 0.1 });
  }
  return false;
}

export async function 튜토리얼심기단계까지(game: GameDriver, 종류: string): Promise<boolean> {
  if ((await 값오브젝트(game, 종류)) !== null) return true;
  if (!종류.endsWith('_Preview')) {
    if (await 튜토리얼단계앞인가(game, 'AttackDevil')) await 튜토리얼행동까지(game, 'AttackDevil', 200);
    if (await 나올때까지보기(game, 종류, 10)) return true;
    if ((await 미리보기(game)) !== null) await game.key('F', { duration: 0.1 });
    if (await 튜토리얼단계앞인가(game, 'DefendLumikantle')) await 튜토리얼진행(game, 'DefendLumikantle', 300);
    await 무적켜기(game);
    return 나올때까지보기(game, 종류, 90);
  }
  if (await 튜토리얼단계앞인가(game, 'PlantSeed')) await 튜토리얼행동까지(game, 'PlantSeed', 200);
  if ((await 미리보기(game)) === null) await game.key('X', { duration: 0.1 });
  for (let i = 0; i < 4; i++) {
    if (await 나올때까지보기(game, 종류, 3)) return true;
    await game.key('E', { duration: 0.1 });
  }
  return 나올때까지보기(game, 종류, 3);
}
