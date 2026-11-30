import type { GameDriver } from '@platform/kit';

import { 고양이골라맵, 로비로 } from './cat.helper.js';
import { 캐릭터선택으로 } from './play.helper.js';
import { 걸어가기, 방향, 쉬기, 스테이지로, 심긴식물, 위치, 판상태, 주소 } from './stage.helper.js';

const 오라 = async (game: GameDriver, 식물주소: string) => Number(await game.get(식물주소, 'PlantStatus.m_AuraDamageBonus.Value').catch(() => NaN));

async function 위보기(game: GameDriver, 한도ms = 700): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  await game.keyDown('UpArrow');
  try {
    for (;;) {
      const y = await 방향(game).catch(() => NaN);
      if (y <= 20 || y >= 340 || Date.now() >= 끝) return y;
    }
  } finally {
    await game.keyUp('UpArrow');
  }
}

type 글있는 = { text?: string; active?: false };
const 카드제목 = async (game: GameDriver): Promise<string | null> => {
  const 모두 = (await (game as GameDriver & { findAll(a: string): Promise<글있는[]> }).findAll('//*[@name=Title]').catch(() => [] as 글있는[])).filter((o) => o.active !== false);
  return 모두[0]?.text ?? null;
};

export async function 메인에서선택으로(game: GameDriver) {
  const 지난: string[] = [];
  const 장 = async () => (await (game as GameDriver & { scenes(): Promise<{ active: string }> }).scenes()).active;
  if ((await 장()) === 'Tutorial') {
    await game.key('Escape');
    await 쉬기(800);
    await game.click('//*[@name=ToMainBtn]');
    for (let i = 0; i < 30 && (await 장()) !== 'MainMenu'; i++) await 쉬기(500);
    지난.push(await 장());
    await 쉬기(1500);
  }
  if ((await 장()) === 'MainMenu') {
    await game.click('QuickStartBtn');
    await 쉬기(1000);
  }
  const 들어감 = await 캐릭터선택으로(game);
  return { 지난, 들어감, 장면: await 장() };
}

export async function 튜토리얼이동(game: GameDriver, 길: [number, number][] = [[32, 30.1], [32, 7.3], [28.8, 7.3]]) {
  const 지난: string[] = [];
  const 시작 = Date.now();
  while (Date.now() - 시작 < 60_000) {
    const 제목 = await 카드제목(game);
    if (제목 !== null && 지난.at(-1) !== 제목) 지난.push(제목);
    if (제목 === '이동') {
      await game.key('Return');
      await 쉬기(1500);
      if ((await 카드제목(game)) !== '이동') break;
      continue;
    }
    if (제목 !== null) await game.key('Return');
    await 쉬기(1200);
  }
  const 앞자리 = await 위치(game);
  const 걸음: string[] = [];
  let 다음: string | null = null;
  for (const [x, z] of 길) {
    const 간 = await 걸어가기(game, x, z, 10, 0.5);
    다음 = await 카드제목(game);
    걸음.push(`${x},${z} ${간.닿음 ? '닿음' : '못감'} @${간.자리.map((v) => v.toFixed(1)).join(',')} 카드${다음 ?? '-'}`);
    if (다음 !== null && 다음 !== '이동') break;
  }
  for (let i = 0; i < 20 && (다음 === null || 다음 === '이동'); i++) {
    await 쉬기(250);
    다음 = await 카드제목(game);
  }
  return { 지난, 앞자리, 걸음, 다음, 끝자리: (await 위치(game)).map((v) => v.toFixed(2)) };
}

export async function 아래서먹이기(game: GameDriver, 번 = 2, 누름초 = 0.15, 떨어짐 = 1.6) {
  const 식물 = (await 심긴식물(game))[0];
  if (!식물) return { 식물없음: true };
  const 줄: string[] = [];
  for (let i = 0; i < 번; i++) {
    const 섬 = await 걸어가기(game, 식물.x, 식물.z - 떨어짐, 5, 0.25);
    await game.key('UpArrow', { duration: 누름초 });
    await 쉬기(200);
    const y = await 방향(game).catch(() => NaN);
    const 나 = await 위치(game);
    const 앞고기 = (await 판상태(game)).고기;
    await game.key('C', { duration: 1 });
    await 쉬기(400);
    줄.push(`${섬.닿음 ? '' : '못감 '}y${y.toFixed(0)} dx${(식물.x - 나[0]).toFixed(2)} dz${(식물.z - 나[1]).toFixed(2)} 고기 ${앞고기}→${(await 판상태(game)).고기} L${(await 심긴식물(game))[0]?.레벨 ?? 0}`);
  }
  return { 식물: `${식물.종류}${식물.레벨}@${식물.x.toFixed(1)},${식물.z.toFixed(1)}`, 줄 };
}

export async function 루미시험(game: GameDriver, 자리: [number, number] = [13.8, 31.4], 먹일번 = 3) {
  const 장면 = await 로비로(game);
  const 골라 = await 고양이골라맵(game, '루미');
  if (!골라.됐다) return { 장면, 골라 };
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 판 };
  const t0 = Date.now();
  const 첫 = await 판상태(game);
  const 초 = () => Number(((Date.now() - t0) / 1000).toFixed(1));

  const 간 = await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 고기앞 = (await 판상태(game)).고기;
  await game.key('X');
  await 쉬기(1500);
  await game.key('X');
  await 쉬기(800);
  const 심기 = { 닿음: 간.닿음, 초: 초(), 고기: `${고기앞}→${(await 판상태(game)).고기}`, 자리: (await 위치(game)).map((v) => v.toFixed(1)).join(',') };
  const 식물 = (await 심긴식물(game))[0];
  if (!식물) return { 첫, 심기 };

  await 쉬기(1000);
  const 거리 = (나: [number, number]) => Number(Math.hypot(나[0] - 식물.x, 나[1] - 식물.z).toFixed(2));
  const 가까이 = { 보너스: await 오라(game, 식물.주소), 거리: 거리(await 위치(game)) };
  await game.key('RightArrow', { duration: 0.6 });
  await 쉬기(1200);
  const 멀리 = { 보너스: await 오라(game, 식물.주소), 거리: 거리(await 위치(game)), 초: 초() };

  const 카운트: string[] = [`0s ${첫.웨이브} ${첫.시간}`];
  let 앞 = `${첫.웨이브} ${첫.시간}`;
  while (Date.now() - t0 < 30_000) {
    const s = await 판상태(game);
    const 지금 = `${s.웨이브} ${s.시간}`;
    if (지금 !== 앞) 카운트.push(`${초()}s ${지금}`);
    앞 = 지금;
    if (s.웨이브.startsWith('1/')) break;
    await 쉬기(150);
  }

  const 먹이: string[] = [];
  for (let i = 0; i < 먹일번; i++) {
    const 섬 = await 걸어가기(game, 식물.x, 식물.z - 1.5, 5, 0.3);
    const y = await 위보기(game);
    const 나 = await 위치(game);
    const 앞고기 = (await 판상태(game)).고기;
    await game.key('C', { duration: 1 });
    await 쉬기(400);
    const 레벨 = (await 심긴식물(game))[0]?.레벨 ?? 0;
    먹이.push(`${섬.닿음 ? '' : '못감 '}y${y.toFixed(0)} 거리${거리(나)} dz${(식물.z - 나[1]).toFixed(2)} 고기 ${앞고기}→${(await 판상태(game)).고기} L${레벨}`);
  }
  return { 판초: 판.초, 첫: { 웨이브: 첫.웨이브, 시간: 첫.시간 }, 심기, 식물: `${식물.종류}${식물.레벨}@${식물.x.toFixed(1)},${식물.z.toFixed(1)}`, 가까이, 멀리, 카운트, 먹이, 고양이: String(await game.get(주소.고양이, 'PlayerStatus.Data.name').catch(() => '?')) };
}
