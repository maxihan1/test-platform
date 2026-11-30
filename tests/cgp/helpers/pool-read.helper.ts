import type { GameDriver } from '@platform/kit';

export type 악마값 = { 체력: number; 속도: number; 공격간격: number };

const 쉬기 = (ms: number): Promise<void> => new Promise((끝) => setTimeout(끝, ms));

const 복제본 = (이름: string): string => `/PooledObjectsRoot/${이름}/${이름}(Clone)[0]`;

async function 풀이름들(game: GameDriver): Promise<Map<string, string>> {
  const 모두 = await game.findAll('/PooledObjectsRoot/*/*', { inactive: true });
  const 이름들 = new Map<string, string>();
  for (const o of 모두) {
    const m = /^\/PooledObjectsRoot\/([^/]+)\/([^/]+)\(Clone\)(\[\d+\])?$/.exec(o.path);
    if (m !== null && m[1] === m[2] && !이름들.has(m[1] as string)) 이름들.set(m[1] as string, o.path);
  }
  return 이름들;
}

async function 숫자(game: GameDriver, 곳: string, 칸: string): Promise<number> {
  return Number(await game.get(곳, 칸, { inactive: true }));
}

async function 악마값읽기(game: GameDriver, 곳: string): Promise<악마값> {
  return {
    체력: await 숫자(game, 곳, 'MonsterAI.TypeData.MaxHP'),
    속도: await 숫자(game, 곳, 'MonsterAI.TypeData.MaxSpeed'),
    공격간격: await 숫자(game, 곳, 'MonsterAI.TypeData.AttackTime'),
  };
}

export function 악마값글(값: 악마값 | undefined): string {
  return 값 === undefined ? '읽지 못함' : `체력 ${값.체력} · 속도 ${값.속도} · 공격 간격 ${값.공격간격}`;
}

async function 웨이브하나넘기기(game: GameDriver, 장면: string): Promise<void> {
  switch (장면) {
    case 'BossRoom3':
      await game.setupCall('/MonsterPath_bossroom3/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');
      await game.setupCall('/MonsterPath_bossroom3/MonsterSpawner', 'MonsterSpawner.SkipWave');
      return;
    case 'BossRoom3_2':
      await game.setupCall('/MonsterPath_bossroom3_2/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');
      await game.setupCall('/MonsterPath_bossroom3_2/MonsterSpawner', 'MonsterSpawner.SkipWave');
      return;
    case 'BossRoom2':
    case 'BossRoom2_2':
      await game.setupCall('/MonsterPath_bossroom2/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');
      await game.setupCall('/MonsterPath_bossroom2/MonsterSpawner', 'MonsterSpawner.SkipWave');
      return;
    case 'BossRoom':
    case 'BossRoom1_2':
      await game.setupCall('/MonsterPath/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');
      await game.setupCall('/MonsterPath/MonsterSpawner', 'MonsterSpawner.SkipWave');
      return;
    case 'BossRoom4':
    case 'BossRoom4_2':
      await game.setupCall('/MonsterPath_bossroom4/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');
      await game.setupCall('/MonsterPath_bossroom4/MonsterSpawner', 'MonsterSpawner.SkipWave');
      return;
    case 'BossRoom5':
    case 'BossRoom5_2':
      await game.setupCall('/MonsterPath_bossroom5/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');
      await game.setupCall('/MonsterPath_bossroom5/MonsterSpawner', 'MonsterSpawner.SkipWave');
      return;
    default:
      throw new Error(`장면 ${장면} 의 출현기 주소를 모릅니다 — 웨이브를 넘길 수 없습니다`);
  }
}

async function 풀에있는것담기(game: GameDriver, 이름들: string[], 표: Map<string, 악마값>): Promise<Set<string>> {
  const 있는 = await 풀이름들(game);
  for (const 이름 of 이름들) {
    const 곳 = 있는.get(이름);
    if (표.has(이름) || 곳 === undefined) continue;
    const 값 = await 악마값읽기(game, 곳).catch((e: unknown) => {
      if (e instanceof Error && e.message.includes('없습니다')) return null;
      throw e;
    });
    if (값 === null) continue;
    if (Number.isFinite(값.체력) && Number.isFinite(값.속도) && Number.isFinite(값.공격간격)) 표.set(이름, 값);
  }
  return new Set(있는.keys());
}

export async function 웨이브넘기며악마읽기(game: GameDriver, 장면: string, 이름들: string[], 한도ms = 90_000): Promise<Map<string, 악마값>> {
  const 표 = new Map<string, 악마값>();
  const 끝 = Date.now() + 한도ms;
  let 앞 = await 풀에있는것담기(game, 이름들, 표);
  while (표.size === 0 && Date.now() < 끝 - 75_000) {
    await 쉬기(500);
    앞 = await 풀에있는것담기(game, 이름들, 표);
  }
  for (let 넘김 = 0; 넘김 < 10 && 표.size < 이름들.length && Date.now() < 끝; 넘김++) {
    await 웨이브하나넘기기(game, 장면);
    const 새끝 = Math.min(Date.now() + 8_000, 끝);
    let 지금 = 앞;
    let 본것 = new Set(앞);
    let 새것때 = 0;
    while (Date.now() < 새끝) {
      지금 = await 풀에있는것담기(game, 이름들, 표);
      if ([...지금].some((이름) => !본것.has(이름))) {
        새것때 = Date.now();
        본것 = new Set([...본것, ...지금]);
      }
      const 덜읽음 = 이름들.some((이름) => 지금.has(이름) && !표.has(이름));
      if (새것때 > 0 && !덜읽음 && Date.now() - 새것때 >= 1_500) break;
      await 쉬기(400);
    }
    앞 = 지금;
  }
  return 표;
}

export async function 켜진악마값읽기(game: GameDriver, 이름: string, 한도ms = 10_000): Promise<악마값 | undefined> {
  const 끝 = Date.now() + 한도ms;
  for (;;) {
    const 찾음 = (await game.findAll(`//*[contains(@name,'${이름}')]`)).filter((o) => /\(Clone\)(\[\d+\])?$/.test(o.path));
    const 곳 = 찾음[0]?.path;
    if (곳 !== undefined) {
      return {
        체력: Number(await game.get(곳, 'MonsterAI.TypeData.MaxHP')),
        속도: Number(await game.get(곳, 'MonsterAI.TypeData.MaxSpeed')),
        공격간격: Number(await game.get(곳, 'MonsterAI.TypeData.AttackTime')),
      };
    }
    if (Date.now() >= 끝) return undefined;
    await 쉬기(400);
  }
}

export async function 풀악마읽기(game: GameDriver, 이름들: string[]): Promise<Map<string, 악마값>> {
  const 표 = new Map<string, 악마값>();
  await 풀에있는것담기(game, 이름들, 표);
  return 표;
}

export const 식물종류 = { 아기별꽃: 'Sniper', 독뿡이: 'Poisoner', 쌍둥이꽃: 'Blaster', 불꽃: 'RedFlower', 눈버섯: 'Mushroom' } as const;

export async function 식물칸읽기(game: GameDriver, 종류: string, 레벨: number, 칸: string): Promise<number> {
  return 숫자(game, 복제본(`${종류}_Level${레벨}`), `PlantStatus.TypeData.${칸}`);
}
