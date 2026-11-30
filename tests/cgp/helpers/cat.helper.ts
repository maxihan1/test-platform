import type { GameDriver } from '@platform/kit';

import { 모서리판 } from './play.helper.js';
import { 걸어가기, 더, 바닥고기, 쉬기, 스테이지로, 심긴식물, 심기, 위치, 판상태 } from './stage.helper.js';

const 고양이주소 = '/Player(Clone)';

async function 먹이글(game: GameDriver): Promise<string> {
  const 모두 = (await 더(game).findAll('//*[@name=MeatText]').catch(() => [])).filter((o) => o.active !== false && o.text);
  return 모두.map((o) => o.text!.replace(/<[^>]*>/g, '')).join(' ');
}

export async function 고양이값(game: GameDriver) {
  const 칸 = async (이름: string) => game.get(고양이주소, `PlayerStatus.Data.${이름}`).catch(() => null);
  return {
    고양이: String(await 칸('name')),
    공격: Number(await 칸('AttackDamage')),
    걷기: Number(await 칸('WalkSpeed')),
    달리기: Number(await 칸('RunSpeed')),
    오라: Number(await 칸('AuraDamageBonus')),
    오라반지름: Number(await 칸('AuraRadius')),
  };
}

const 먹인수 = async (game: GameDriver) => Number(await game.get(고양이주소, 'PlayerStatus.GrowthFeedCount').catch(() => NaN));

export async function 먹이재기(game: GameDriver, 자리: [number, number] | null = null, 한도초 = 12) {
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 판 };
  const 값 = await 고양이값(game);
  if (자리) {
    const 간 = await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
    if (!간.닿음) return { ...값, 못감: 간.자리 };
  }
  const 심은 = await 심기(game, 0);
  if (!심은.심음) return { ...값, 안심김: await 위치(game) };
  const 고기0 = (await 판상태(game)).고기;
  const 먹인0 = await 먹인수(game);
  const 줄: string[] = [];
  const 레벨오름: Record<string, number> = {};
  const 시작 = Date.now();
  let 앞레벨 = 1;
  let 앞고기 = 고기0;
  let 바뀐때 = Date.now();
  let 다시누름 = 0;
  await game.keyDown('C');
  try {
    while (Date.now() - 시작 < 한도초 * 1000) {
      const 고기 = (await 판상태(game)).고기;
      if (고기 !== 앞고기) {
        앞고기 = 고기;
        바뀐때 = Date.now();
      } else if (Date.now() - 바뀐때 > 600) {
        await game.keyUp('C');
        await 쉬기(150);
        await game.keyDown('C');
        다시누름++;
        바뀐때 = Date.now();
      }
      const 레벨 = (await 심긴식물(game))[0]?.레벨 ?? 0;
      const 먹인 = (await 먹인수(game)) - 먹인0;
      if (레벨 > 앞레벨) {
        레벨오름[`L${레벨}`] = 먹인;
        앞레벨 = 레벨;
      }
      줄.push(`${((Date.now() - 시작) / 1000).toFixed(1)}s 고기${고기} 먹인${먹인} L${레벨}`);
      if (고기 <= 0) break;
      await 쉬기(250);
    }
  } finally {
    await game.keyUp('C');
  }
  await 쉬기(500);
  const 고기끝 = (await 판상태(game)).고기;
  return { ...값, 고기0, 고기끝, 먹인: (await 먹인수(game)) - 먹인0, 레벨오름, 다시누름, 먹이글: await 먹이글(game), 줄: 줄.filter((_, i) => i % 2 === 0).slice(0, 30) };
}

const 이름글 = async (game: GameDriver) => ((await game.find('//*[@name=nametext]').catch(() => null)) as { text?: string } | null)?.text ?? null;

export async function 고양이골라맵(game: GameDriver, 이름: string): Promise<{ 됐다: boolean; 고양이: string | null; 맵: string | null }> {
  if ((await 이름글(game)) === null) {
    await game.key('Tab');
    await 쉬기(600);
  }
  for (let i = 0; i < 3 && (await 이름글(game)) !== 이름; i++) {
    await game.key('E');
    await 쉬기(700);
  }
  const 고양이 = await 이름글(game);
  if (고양이 !== 이름) return { 됐다: false, 고양이, 맵: null };
  await game.key('Tab');
  await 쉬기(400);
  await game.key('Return');
  await 쉬기(1200);
  await game.key('DownArrow');
  await 쉬기(400);
  await game.key('Return');
  let 맵: string | null = null;
  for (let i = 0; i < 8 && 맵 === null; i++) {
    await 쉬기(500);
    맵 = ((await 더(game).findAll('//*[@name=MapTitleText]').catch(() => [])).find((o) => o.active !== false)?.text) ?? null;
  }
  return { 됐다: 맵 !== null, 고양이, 맵 };
}

export async function 로비로(game: GameDriver): Promise<string> {
  const 장면 = (await 더(game).scenes()).active;
  if (장면 === 'CharSelectLocal') return 장면;
  const 결과화면 = (await game.find('//*[@name=RivalryResult]').catch(() => null)) !== null;
  if (결과화면 || (await game.find('//*[@name=CeremonyContinueGuide]').catch(() => null)) !== null || (await 판상태(game)).끝) {
    for (let i = 0; i < 6 && (await 더(game).scenes()).active !== 'CharSelectLocal'; i++) {
      await game.key('Return');
      await 쉬기(1500);
    }
  } else {
    await game.key('Escape');
    await 쉬기(600);
    await game.click('/BossRoomHudCanvas/PauseRootPanel/PauseWindow/ButtonsLayout/ToCharSelectBtn');
  }
  for (let i = 0; i < 16 && (await 더(game).scenes()).active !== 'CharSelectLocal'; i++) await 쉬기(500);
  await 쉬기(2500);
  return (await 더(game).scenes()).active;
}

export async function 고양이먹이재기(game: GameDriver, 이름: string, 자리: [number, number] = [17.5, 28.2]) {
  const 장면 = await 로비로(game);
  const 골라 = await 고양이골라맵(game, 이름);
  if (!골라.됐다) return { 장면, 골라 };
  return 먹이재기(game, 자리);
}

async function 오라값(game: GameDriver, 주소: string) {
  const 읽기 = async (칸: string) => Number(await game.get(주소, `PlantStatus.${칸}`).catch(() => NaN));
  return { 보너스: await 읽기('m_AuraDamageBonus.Value'), 켜짐: String(await game.get(`${고양이주소}/VisualRoot/AuraField`, 'GameObject.activeSelf').catch(() => '?')) };
}

export async function 고양이걷기오라(game: GameDriver, 이름: string, 자리: [number, number] = [17.5, 28.2], 키 = 'LeftArrow', 초 = 1.2) {
  await 로비로(game);
  const 골라 = await 고양이골라맵(game, 이름);
  if (!골라.됐다) return { 골라 };
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 판 };
  const 값 = await 고양이값(game);
  const 간 = await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  if (!간.닿음) return { ...값, 못감: 간.자리 };
  const 심은 = await 심기(game, 0);
  const 식물 = (await 심긴식물(game))[0];
  if (!심은.심음 || !식물) return { ...값, 안심김: true };
  await 쉬기(1000);
  const 가까이 = { ...(await 오라값(game, 식물.주소)), 거리: Math.hypot(...((await 위치(game)).map((v, i) => v - [식물.x, 식물.z][i]) as [number, number])) };
  const 자취: [number, number, number][] = [];
  const 시작 = Date.now();
  await game.keyDown(키);
  try {
    while (Date.now() - 시작 < 초 * 1000) {
      const [x, z] = await 위치(game);
      자취.push([(Date.now() - 시작) / 1000, x, z]);
    }
  } finally {
    await game.keyUp(키);
  }
  const 가운데 = 자취.filter(([t]) => t >= 0.3 && t <= 초 - 0.1);
  const [t0, x0, z0] = 가운데[0];
  const [t1, x1, z1] = 가운데[가운데.length - 1];
  const 빠르기 = Math.hypot(x1 - x0, z1 - z0) / (t1 - t0);
  await 쉬기(1200);
  const 나 = await 위치(game);
  const 멀리 = { ...(await 오라값(game, 식물.주소)), 거리: Math.hypot(나[0] - 식물.x, 나[1] - 식물.z) };
  return { ...값, 빠르기: Number(빠르기.toFixed(2)), 읽은수: 자취.length, 가까이, 멀리, 식물: `${식물.종류}${식물.레벨}@${식물.x.toFixed(1)},${식물.z.toFixed(1)}` };
}

export async function 고양이모서리판(game: GameDriver, 이름: string, 첫자리: [number, number][], 첫장: number[], 더자리: [number, number][], 더장: number[], 지킬초 = 370, 먹일선 = 0.6) {
  await 로비로(game);
  const 골라 = await 고양이골라맵(game, 이름);
  if (!골라.됐다) return { 이김: false, 골라 };
  return { 고양이: 이름, ...(await 모서리판(game, 첫자리, 첫장, 더자리, 더장, 지킬초, 먹일선)) };
}

export async function 고기분포(game: GameDriver) {
  const 칸: Record<string, number> = {};
  for (const [x, z] of await 바닥고기(game)) {
    const 열쇠 = `${Math.round(x / 2) * 2},${Math.round(z / 2) * 2}`;
    칸[열쇠] = (칸[열쇠] ?? 0) + 1;
  }
  return Object.entries(칸).sort((a, b) => b[1] - a[1]).slice(0, 25);
}

export async function 걸음재기(game: GameDriver, 키 = 'DownArrow', 초 = 1) {
  const 앞 = await 위치(game);
  await game.key(키, { duration: 초 });
  await 쉬기(300);
  const 뒤 = await 위치(game);
  return { 키, 초, 앞, 뒤, 거리: Math.hypot(뒤[0] - 앞[0], 뒤[1] - 앞[1]) };
}
