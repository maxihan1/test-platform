import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 고양이고르기, 무기, 체력 } from './hit.helper.js';
import { 칸에식물 } from './menu.helper.js';
import { 걸어가기, 거리, 심긴식물, 심기, 쉬기, 스테이지로, 악마들, 위치, 판상태, 장면 } from './stage.helper.js';

export async function 별꽃심기(game: GameDriver, 자리: [number, number] = [12, 32], 비킬자리: [number, number] = [30, 36], 거쳐: [number, number] | null = null) {
  if (거쳐) await 걸어가기(game, 거쳐[0], 거쳐[1], 5, 0.6);
  const 간 = await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 심은 = await 심기(game, 0);
  const 식물 = (await 심긴식물(game)).map((p) => `${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  const 비킴 = await 걸어가기(game, 비킬자리[0], 비킬자리[1], 6, 0.6);
  return { 간: 간.자리, 심음: 심은.심음, 식물, 고양이: 비킴.자리, 상태: await 판상태(game) };
}

export async function 별꽃재기(game: GameDriver, 초 = 45) {
  const 식물 = (await 심긴식물(game))[0];
  const 앞체력 = new Map<string, number>();
  const 맞음: { 악마: string; 피해: number; 거리: number }[] = [];
  const 시작 = Date.now();
  const 남은앞 = (await 판상태(game)).남은;
  while (Date.now() - 시작 < 초 * 1000) {
    for (const 그 of await 악마들(game)) {
      const hp = await 체력(game, 그.주소);
      const 전 = 앞체력.get(그.주소);
      if (전 !== undefined && hp < 전 && 전 > 0) 맞음.push({ 악마: 그.주소.split('/').pop() ?? '', 피해: 전 - hp, 거리: 식물 ? 거리([식물.x, 식물.z], [그.x, 그.z]) : NaN });
      앞체력.set(그.주소, hp);
    }
    await 쉬기(250);
  }
  const 거리들 = 맞음.map((m) => m.거리);
  const 고양이 = String(await game.get('/Player(Clone)', 'PlayerStatus.Data.name').catch(() => '?'));
  const 덤 = Number(await game.get(식물?.주소 ?? '', 'PlantStatus.m_AuraDamageBonus.Value').catch(() => NaN));
  const 결과: Record<string, unknown> = {
    고양이,
    덤,
    식물: 식물 ? `${식물.종류}${식물.레벨}@${식물.x.toFixed(1)},${식물.z.toFixed(1)}` : null,
    맞은수: 맞음.length,
    피해들: [...new Set(맞음.map((m) => m.피해))],
    가장먼: 거리들.length ? Math.max(...거리들) : null,
    가장가까운: 거리들.length ? Math.min(...거리들) : null,
    남은앞,
    끝: await 판상태(game),
    줄: 맞음.slice(0, 12).map((m) => `${m.악마} -${m.피해} 거리${m.거리.toFixed(1)}`),
  };
  if (맞음.length > 0) 결과.별꽃피해 = 맞음[0].피해;
  return 결과;
}

export async function 심기점검(game: GameDriver, 자리들: [number, number][]) {
  const 더있는 = game as GameDriver & { findAll(주소: string): Promise<{ path: string; active?: false }[]> };
  const 줄: Record<string, unknown>[] = [];
  for (const [x, z] of 자리들) {
    const 간 = await 걸어가기(game, x, z, 6, 0.4);
    await game.key('X');
    await 쉬기(500);
    const 미리 = (await 더있는.findAll("//*[contains(@name,'_Preview')]").catch(() => [])).find((o) => o.active !== false && /_Preview(\(Clone\))?(\[\d+\])?$/.test(o.path));
    const 칸 = async (이름: string) => (미리 ? String(await game.get(미리.path, `PlantPreview.${이름}`).catch(() => '?')) : '?');
    줄.push({
      자리: 간.자리.map((v) => Math.round(v * 10) / 10),
      닿음: 간.닿음,
      미리보기: 미리?.path.split('/').pop() ?? null,
      심김: await 칸('IsPlantable'),
      빈자리: await 칸('IsPositionFree'),
      고기넉넉: await 칸('HasEnoughMeat'),
      세계수근처: await 칸('IsArroundLumikantle'),
    });
    await game.key('F');
    await 쉬기(400);
  }
  return { 줄, 상태: await 판상태(game) };
}

const 맵제목글 = async (game: GameDriver) => {
  const 더있는 = game as GameDriver & { findAll(주소: string): Promise<{ text?: string; active?: false }[]> };
  return (await 더있는.findAll('//*[@name=MapTitleText]').catch(() => [])).filter((o) => o.active !== false)[0]?.text ?? null;
};

export async function 식물바꿔들어가기(game: GameDriver, 이름: string, 칸0: string, 칸1: string, 맵 = '소심한 눈사람') {
  const 처음 = await 장면(game);
  if (처음 !== 'CharSelectLocal') await 로비로(game);
  const 고른 = await 고양이고르기(game, 이름);
  if (고른 !== 이름) return { 됐다: false, 까닭: `고양이 ${고른}` };
  await game.key('Return');
  await 쉬기(900);
  await game.key('UpArrow');
  await 쉬기(400);
  for (let i = 0; i < 3; i++) {
    await game.key('LeftArrow');
    await 쉬기(250);
  }
  const 가 = await 칸에식물(game, 0, 칸0);
  await game.key('UpArrow');
  await 쉬기(400);
  for (let i = 0; i < 3; i++) {
    await game.key('LeftArrow');
    await 쉬기(250);
  }
  const 나 = await 칸에식물(game, 1, 칸1);
  if (!가.됐다 || !나.됐다) return { 됐다: false, 가, 나 };
  await game.key('DownArrow');
  await 쉬기(400);
  await game.key('Return');
  for (let i = 0; i < 10 && (await 맵제목글(game)) === null; i++) await 쉬기(500);
  const 판 = await 스테이지로(game, 맵);
  return { 됐다: 판.자리 !== null, 가, 나, 맵: 판.맵, 상태: await 판상태(game), ...(await 무기(game)) };
}

export async function 둘심기(game: GameDriver, 첫자리: [number, number], 둘째자리: [number, number]) {
  const 줄: string[] = [];
  for (const [i, [x, z]] of [첫자리, 둘째자리].entries()) {
    const 간 = await 걸어가기(game, x, z, 6, 0.4);
    const 심은 = await 심기(game, i === 0 ? 0 : 1);
    줄.push(`${간.자리.map((v) => v.toFixed(1)).join(',')} 심음${심은.심음}`);
  }
  await 걸어가기(game, 30, 36, 6, 0.6);
  return { 줄, 식물: (await 심긴식물(game)).map((p) => `${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)}`), 상태: await 판상태(game) };
}

export async function 독느림재기(game: GameDriver, 초 = 45) {
  const 시작 = Date.now();
  const 앞체력 = new Map<string, { hp: number; t: number }>();
  const 독줄: string[] = [];
  const 독피해 = new Map<number, number>();
  const 느림단계 = new Map<number, number>();
  const 빠르기: Record<string, number[]> = { 느림: [], 보통: [] };
  while (Date.now() - 시작 < 초 * 1000) {
    for (const 그 of await 악마들(game)) {
      const hp = await 체력(game, 그.주소);
      if (!(hp > 0)) continue;
      const 독 = Number(await game.get(그.주소, 'MonsterAI.CurPoisonTime').catch(() => 0));
      const 단계 = Number(await game.get(그.주소, 'MonsterAI.SlowLevel').catch(() => 0));
      const 속 = Number(await game.get(그.주소, 'NavMeshAgent.speed').catch(() => NaN));
      if (단계 > 0) 느림단계.set(단계, (느림단계.get(단계) ?? 0) + 1);
      if (!Number.isNaN(속)) (단계 > 0 ? 빠르기.느림 : 빠르기.보통).push(Math.round(속 * 100) / 100);
      const 전 = 앞체력.get(그.주소);
      if (전 && hp < 전.hp) {
        const d = 전.hp - hp;
        if (독 > 0) 독피해.set(d, (독피해.get(d) ?? 0) + 1);
        if (독줄.length < 15) 독줄.push(`${그.주소.split('/').pop()} -${d} ${((Date.now() - 전.t) / 1000).toFixed(1)}초 독${독.toFixed(1)} 느림${단계}`);
      }
      if (!전 || hp !== 전.hp) 앞체력.set(그.주소, { hp, t: Date.now() });
    }
    await 쉬기(200);
  }
  const 셈 = (m: Map<number, number>) => Object.fromEntries([...m.entries()].sort((a, b) => b[1] - a[1]));
  const 평균 = (a: number[]) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 100) / 100 : null);
  const 독많은 = [...독피해.entries()].sort((a, b) => b[1] - a[1])[0];
  const 결과: Record<string, unknown> = { 독피해: 셈(독피해), 느림단계: 셈(느림단계), 느린빠르기: 평균(빠르기.느림), 보통빠르기: 평균(빠르기.보통), 줄: 독줄, 상태: await 판상태(game) };
  if (독많은) 결과.독한번 = 독많은[0];
  return 결과;
}

export async function 눈버섯재기(game: GameDriver, 초 = 30) {
  const 잰 = await 독느림재기(game, 초);
  const 결과: Record<string, unknown> = { 느림단계: 잰.느림단계, 보통빠르기: 잰.보통빠르기, 상태: 잰.상태 };
  if (잰.느린빠르기 !== null) 결과.눈버섯빠르기 = 잰.느린빠르기;
  return 결과;
}

const 먹인수 = async (game: GameDriver) => Number(await game.get('/Player(Clone)', 'PlayerStatus.GrowthFeedCount').catch(() => NaN));

async function 톡먹이(game: GameDriver, 떠날곳: [number, number] | null) {
  const 고기0 = (await 판상태(game)).고기;
  const 먹0 = await 먹인수(game);
  await game.key('C', { duration: 0.1 });
  if (떠날곳) {
    await 쉬기(250);
    await 걸어가기(game, 떠날곳[0], 떠날곳[1], 3, 0.6);
  }
  await 쉬기(4000);
  return { 먹임: (await 먹인수(game)) - 먹0, 고기: (고기0 ?? 0) - ((await 판상태(game)).고기 ?? 0) };
}

export async function 톡뒤떠나기(game: GameDriver, 가자리: [number, number], 나자리: [number, number], 떠날곳: [number, number]) {
  await 걸어가기(game, 가자리[0], 가자리[1], 6, 0.4);
  const 가심음 = await 심기(game, 0);
  const 머묾 = 가심음.심음 ? await 톡먹이(game, null) : null;
  await 걸어가기(game, 나자리[0], 나자리[1], 6, 0.4);
  const 나심음 = await 심기(game, 0);
  const 떠남 = 나심음.심음 ? await 톡먹이(game, 떠날곳) : null;
  const 결과: Record<string, unknown> = { 머묾, 떠남, 식물: (await 심긴식물(game)).map((p) => `${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)}`), 상태: await 판상태(game) };
  if (머묾 && 떠남) 결과.떠나면덜먹임 = 떠남.먹임 < 머묾.먹임;
  return 결과;
}

export async function 칸식물한대(game: GameDriver, 칸: number, 이름: string, 자리: [number, number], 초 = 30) {
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 심은 = await 심기(game, 칸);
  const 식물 = (await 심긴식물(game))[0];
  await 걸어가기(game, 30, 36, 6, 0.6);
  const 앞 = new Map<string, number>();
  const 피해 = new Map<number, number>();
  const 시작 = Date.now();
  while (식물 && Date.now() - 시작 < 초 * 1000) {
    for (const 그 of await 악마들(game)) {
      const hp = await 체력(game, 그.주소);
      const 전 = 앞.get(그.주소);
      if (전 !== undefined && 전 > 0 && hp < 전 && 거리([식물.x, 식물.z], [그.x, 그.z]) < 9) 피해.set(전 - hp, (피해.get(전 - hp) ?? 0) + 1);
      앞.set(그.주소, hp);
    }
    await 쉬기(150);
  }
  const 많은 = [...피해.entries()].sort((a, b) => b[1] - a[1])[0];
  const 결과: Record<string, unknown> = { 심음: 심은.심음, 식물: 식물 ? `${식물.종류}${식물.레벨}@${식물.x.toFixed(1)},${식물.z.toFixed(1)}` : null, 피해셈: Object.fromEntries(피해), 상태: await 판상태(game) };
  if (많은) 결과[`${이름}피해`] = 많은[0];
  return 결과;
}

export async function 칸식물한알(game: GameDriver, 칸: number, 이름: string, 자리: [number, number], 사거리 = 7, 초 = 30) {
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 심은 = await 심기(game, 칸);
  const 식물 = (await 심긴식물(game))[0];
  await 걸어가기(game, 30, 36, 6, 0.6);
  const 피해 = new Map<number, number>();
  const 간격 = new Map<number, number>();
  const 시작 = Date.now();
  while (식물 && Date.now() - 시작 < 초 * 1000) {
    const 곁 = [];
    for (const 그 of await 악마들(game)) if (거리([식물.x, 식물.z], [그.x, 그.z]) < 사거리 && (await 체력(game, 그.주소)) > 0) 곁.push(그);
    if (곁.length === 0) {
      await 쉬기(200);
      continue;
    }
    const 그 = 곁[0];
    let 전 = await 체력(game, 그.주소);
    const 따라시작 = Date.now();
    let 앞때 = 0;
    while (전 > 0 && Date.now() - 따라시작 < 6000) {
      await 쉬기(50);
      const hp = await 체력(game, 그.주소);
      if (hp < 전) {
        피해.set(전 - hp, (피해.get(전 - hp) ?? 0) + 1);
        const 때 = Date.now();
        if (앞때) {
          const d = Math.round((때 - 앞때) / 100) / 10;
          간격.set(d, (간격.get(d) ?? 0) + 1);
        }
        앞때 = 때;
      }
      전 = hp;
    }
  }
  const 많은 = [...피해.entries()].sort((a, b) => b[1] - a[1])[0];
  const 결과: Record<string, unknown> = { 심음: 심은.심음, 식물: 식물 ? `${식물.종류}${식물.레벨}` : null, 피해셈: Object.fromEntries(피해), 간격셈: Object.fromEntries(간격), 상태: await 판상태(game) };
  if (많은) 결과[`${이름}한알`] = 많은[0];
  return 결과;
}

export async function 톡L3떠나기(game: GameDriver, 자리: [number, number], 떠날곳: [number, number], 떠날까 = true) {
  await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 심은 = await 심기(game, 0);
  if (!심은.심음) return { 심음: false };
  const 첫 = await 톡먹이(game, null);
  const 레벨2 = (await 심긴식물(game))[0]?.레벨 ?? 0;
  const 둘 = await 톡먹이(game, 떠날까 ? 떠날곳 : null);
  const 레벨3 = (await 심긴식물(game))[0]?.레벨 ?? 0;
  return { 심음: true, L2먹임: 첫.먹임, 레벨2, L3먹임: 둘.먹임, 레벨3, 떠남: 떠날까, 상태: await 판상태(game) };
}

export async function 기절식물재기(game: GameDriver, 식물자리: [number, number], 서는곳: [number, number], 떨어질곳: [number, number], 초 = 40) {
  await 걸어가기(game, 식물자리[0], 식물자리[1], 6, 0.4);
  const 심은 = await 심기(game, 1);
  const 식물 = (await 심긴식물(game))[0];
  await 걸어가기(game, 서는곳[0], 서는곳[1], 6, 0.4);
  const 기절중 = new Map<number, number>();
  const 보통 = new Map<number, number>();
  const 앞 = new Map<string, number>();
  let 던짐 = 0;
  const 시작 = Date.now();
  while (식물 && Date.now() - 시작 < 초 * 1000) {
    const 쿨 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => 9));
    const 곁 = [];
    for (const 그 of await 악마들(game)) if (거리([식물.x, 식물.z], [그.x, 그.z]) < 7) 곁.push(그);
    if (쿨 <= 0.05 && 곁.some((그) => 거리([그.x, 그.z], 떨어질곳) < 2.5)) {
      const 나 = await 위치(game);
      const dx = 떨어질곳[0] - 나[0];
      const dz = 떨어질곳[1] - 나[1];
      await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.05 });
      await game.key('Q');
      던짐++;
    }
    for (const 그 of 곁) {
      const hp = await 체력(game, 그.주소);
      const 전 = 앞.get(그.주소);
      if (전 !== undefined && 전 > 0 && hp < 전) {
        const 표 = String(await game.get(그.주소, 'MonsterAI.IsStunned').catch(() => 'false')) === 'true' ? 기절중 : 보통;
        표.set(전 - hp, (표.get(전 - hp) ?? 0) + 1);
      }
      앞.set(그.주소, hp);
    }
    await 쉬기(40);
  }
  return { 심음: 심은.심음, 식물: 식물 ? `${식물.종류}${식물.레벨}` : null, 던짐, 기절중: Object.fromEntries(기절중), 보통: Object.fromEntries(보통), 상태: await 판상태(game) };
}
