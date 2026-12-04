import type { GameDriver } from '@platform/kit';

import { 걸어가기, 쉬기, 위치, 장면이름 } from './move.helper.js';
import { 고기수, 레벨까지키우기, 식물값, 식물에붙기, 심긴식물, 여기심기, 카드닫기 } from './plant.helper.js';

const 감독 = '/TutorialDirector';

export async function 튜단계(game: GameDriver) {
  const 읽기 = async (칸: string) => String(await game.get(감독, `TutorialDirector.${칸}`).catch(() => '?'));
  return { 단계: await 읽기('m_Step'), 국면: await 읽기('m_Phase') };
}

function 점(값: unknown): [number, number] {
  const 수 = (Array.isArray(값) ? 값.map(Number) : String(값).match(/-?\d+(\.\d+)?/g)?.map(Number)) ?? [];
  return [수[0], 수[2]];
}

export async function 목표지점가기(game: GameDriver) {
  const 앞 = await 튜단계(game);
  const 목표 = 점(await game.get(감독, 'TutorialDirector.TargetPoint'));
  const 출발 = await 위치(game);
  const 결과 = await 걸어가기(game, 목표[0], 목표[1], 15, 1.0);
  for (let i = 0; i < 10; i++) {
    const s = await 튜단계(game);
    if (s.단계 !== 앞.단계 || s.국면 !== 앞.국면) break;
    await 쉬기(300);
  }
  return { 앞, 출발, 목표, 결과, 뒤: await 튜단계(game) };
}

async function 카드글(game: GameDriver): Promise<string> {
  try {
    const 제목 = await game.text('//Card/Title');
    const 본문 = await game.text('//Card/Body');
    return `${제목} | ${본문}`;
  } catch {
    return '';
  }
}

async function 안내글(game: GameDriver): Promise<string> {
  return game.text('/TutorialHudCanvas/TutorialMessage/TutorialMessageText').catch(() => '');
}

export async function 카드넘기기(game: GameDriver, 최대 = 1) {
  const 본: { 단계: string; 국면: string; 카드: string; 안내: string }[] = [];
  for (let i = 0; i < 최대; i++) {
    let s = await 튜단계(game);
    for (let w = 0; w < 20 && s.국면 !== 'Card'; w++) {
      await 쉬기(300);
      s = await 튜단계(game);
    }
    if (s.국면 !== 'Card') break;
    본.push({ ...s, 카드: await 카드글(game), 안내: '' });
    let 넘어감 = false;
    for (let w = 0; w < 8 && !넘어감; w++) {
      await 쉬기(1500);
      await game.key('Return');
      for (let r = 0; r < 4 && !넘어감; r++) {
        await 쉬기(250);
        const t = await 튜단계(game);
        넘어감 = t.단계 !== s.단계 || t.국면 !== s.국면;
      }
    }
    if (!넘어감) break;
  }
  const 끝 = await 튜단계(game);
  return { 본, 끝: { ...끝, 카드: await 카드글(game), 안내: await 안내글(game) } };
}

async function 유령주소(game: GameDriver): Promise<string | null> {
  const 모두 = (await game.findAll("//*[contains(@name,'Tutorial_MonsterGhost')]").catch(() => [])) as { path: string }[];
  return 모두[0]?.path ?? null;
}

export async function 유령치기(game: GameDriver, 최대타 = 20) {
  const 앞 = await 튜단계(game);
  const 주소 = await 유령주소(game);
  if (주소 === null) return { 앞, 못함: '유령 없음' };
  const 유령 = await 위치(game, 주소);
  const 체력 = async () => Number(await game.get(주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
  const 처음체력 = await 체력();
  const 다가감 = await 걸어가기(game, 유령[0] - 1.2, 유령[1], 12, 0.4);
  await game.key('RightArrow', { duration: 0.15 });
  const 타: { 체력: number; 고기: number }[] = [];
  for (let i = 0; i < 최대타; i++) {
    await game.key('Z');
    await 쉬기(450);
    const h = await 체력();
    타.push({ 체력: h, 고기: Number(await game.get('/Player(Clone)', 'PlayerStatus.MeatNum.Value').catch(() => NaN)) });
    if (!(h > 0)) break;
  }
  await 쉬기(1500);
  return { 앞, 주소, 유령, 처음체력, 다가감, 타, 뒤: await 튜단계(game) };
}

export async function 폭탄던지기(game: GameDriver, 떨어짐 = 5) {
  const 앞 = await 튜단계(game);
  const 주소 = await 유령주소(game);
  if (주소 === null) return { 앞, 못함: '유령 없음' };
  const 유령 = await 위치(game, 주소);
  const 다가감 = await 걸어가기(game, 유령[0] - 떨어짐, 유령[1], 12, 0.4);
  await game.key('RightArrow', { duration: 0.15 });
  const 체력앞 = Number(await game.get(주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
  await game.key('Q');
  const 줄: { ms: number; 기절: string; 체력: number; 쿨: number }[] = [];
  const 시작 = Date.now();
  for (let i = 0; i < 14; i++) {
    await 쉬기(250);
    줄.push({
      ms: Date.now() - 시작,
      기절: String(await game.get(주소, 'MonsterAI.IsStunned').catch(() => '?')),
      체력: Number(await game.get(주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN)),
      쿨: Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN)),
    });
  }
  return { 앞, 다가감, 체력앞, 줄, 뒤: await 튜단계(game) };
}

export async function 고기줍기(game: GameDriver) {
  const 앞 = await 튜단계(game);
  const 고기수 = async () => Number(await game.get('/Player(Clone)', 'PlayerStatus.MeatNum.Value').catch(() => NaN));
  const 고기들 = (await game.findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])) as { path: string }[];
  const 줄: { 고기자리: [number, number]; 앞고기: number; 닿음: boolean; 뒤고기: number; 남음: number }[] = [];
  for (const g of 고기들.slice(0, 5)) {
    const 자리 = await 위치(game, g.path).catch(() => null);
    if (자리 === null) continue;
    const 앞고기 = await 고기수();
    await 걸어가기(game, 자리[0] - 1.5, 자리[1], 6, 0.3);
    const r = await 걸어가기(game, 자리[0] + 0.8, 자리[1], 6, 0.2);
    await 쉬기(600);
    const 남음 = ((await game.findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])) as unknown[]).length;
    줄.push({ 고기자리: 자리, 앞고기, 닿음: r.닿음, 뒤고기: await 고기수(), 남음 });
  }
  await 쉬기(1000);
  return { 앞, 처음고기수: 고기들.length, 줄, 뒤: await 튜단계(game) };
}

export async function 붙어서먹이기(game: GameDriver, 누름초 = 0.6, 번 = 3) {
  const 앞 = await 튜단계(game);
  const 식물 = (await 심긴식물(game))[0];
  if (식물 === undefined) return { 앞, 못함: '식물 없음' };
  const 붙기 = await 식물에붙기(game, 식물);
  const 줄: unknown[] = [{ 처음: await 식물값(game, 식물.주소), 내고기: await 고기수(game) }];
  for (let i = 0; i < 번; i++) {
    await game.key('C', { duration: 누름초 });
    await 쉬기(500);
    줄.push({ 번: i + 1, ...(await 식물값(game, 식물.주소)), 내고기: await 고기수(game) });
  }
  return { 앞, 식물자리: [식물.x, 식물.z], 붙기, 줄, 뒤: await 튜단계(game) };
}

export async function 회수해보기(game: GameDriver) {
  const 앞 = await 튜단계(game);
  const 식물 = (await 심긴식물(game))[0];
  if (식물 === undefined) return { 앞, 못함: '식물 없음' };
  const 붙기 = await 식물에붙기(game, 식물);
  const 처음 = { 식물: 식물.주소.split('/').pop(), ...(await 식물값(game, 식물.주소)), 내고기: await 고기수(game) };
  await game.key('F', { duration: 0.3 });
  const 줄: { ms: number; 식물수: number; 내고기: number }[] = [];
  const 시작 = Date.now();
  for (let i = 0; i < 8; i++) {
    await 쉬기(300);
    줄.push({ ms: Date.now() - 시작, 식물수: (await 심긴식물(game)).length, 내고기: await 고기수(game) });
  }
  return { 앞, 붙기, 처음, 줄, 뒤: await 튜단계(game) };
}

export async function 튜토리얼들어가기(game: GameDriver) {
  const 장면 = async () => await 장면이름(game);
  for (let w = 0; w < 40 && (await 장면()) === 'Tutorial' && String(await game.get('/Lumikantle', 'Lumikantle.IsGameOver').catch(() => 'false')) === 'true'; w++) {
    await game.key('Return');
    await 쉬기(500);
  }
  if ((await 장면()) === 'Tutorial') return { 장면: 'Tutorial', 단계: await 튜단계(game) };
  for (let i = 0; i < 3 && (await 장면()) === 'MainMenu'; i++) {
    await game.click('SingleBtn').catch(() => undefined);
    for (let w = 0; w < 20 && (await 장면()) !== 'Tutorial'; w++) await 쉬기(500);
  }
  for (let w = 0; w < 20 && (await 튜단계(game)).단계 === '?'; w++) await 쉬기(500);
  return { 장면: await 장면(), 단계: await 튜단계(game) };
}

export async function 튜토리얼진행(game: GameDriver, 멈출단계 = 'DefendLumikantle', 한도초 = 50) {
  const 끝때 = Date.now() + 한도초 * 1000;
  const 한것: string[] = [];
  while (Date.now() < 끝때) {
    const s = await 튜단계(game);
    if (s.단계 === '?') return { 한것, 끝: s, 못함: '튜토리얼 진행기 없음' };
    if (s.단계 === 멈출단계 && (s.국면 === 'Action' || 멈출단계 !== 'DefendLumikantle')) return { 한것, 끝: s };
    if (s.국면 === 'Card') {
      await 카드넘기기(game, 1);
      한것.push(`카드:${s.단계}`);
      continue;
    }
    if (s.국면 !== 'Action') {
      await 쉬기(300);
      continue;
    }
    한것.push(`행동:${s.단계}`);
    if (s.단계 === 'MoveToTarget') await 목표지점가기(game);
    else if (s.단계 === 'AttackDevil' || s.단계 === 'KillDevil') await 유령치기(game, 6);
    else if (s.단계 === 'BombDevil') await 폭탄던지기(game, 5);
    else if (s.단계 === 'PickUpMeat') await 고기줍기(game);
    else if (s.단계 === 'PlantSeed') {
      await 카드닫기(game);
      await 걸어가기(game, 38.9, 11.7, 8, 0.3);
      await 여기심기(game, 0);
    }
    else if (s.단계 === 'HealPlant') await 붙어서먹이기(game, 0.6, 3);
    else if (s.단계 === 'UpgradePlant') await 레벨까지키우기(game, 5, 0.6, 30);
    else if (s.단계 === 'DismantlePlant') await 회수해보기(game);
    else await 쉬기(500);
  }
  return { 한것, 끝: await 튜단계(game), 시간끝: true };
}
