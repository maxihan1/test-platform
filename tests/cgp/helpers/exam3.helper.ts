import type { GameDriver } from '@platform/kit';

import { 고양이골라맵, 로비로 } from './cat.helper.js';
import { 무방비판 } from './confirm.helper.js';
import { 첫판앞 } from './examrun.helper.js';
import { 별꽃재기 } from './plant.helper.js';
import { 심기종류 } from './play.helper.js';
import { 걸어가기, 심긴식물, 쉬기, 스테이지로, 판상태 } from './stage.helper.js';

export async function 로비에서첫판(game: GameDriver, 지킬초 = 300) {
  const 장면 = await 로비로(game);
  const 고양이 = String(await game.find('//*[@name=nametext]').then((o) => (o as { text?: string } | null)?.text ?? '?').catch(() => '?'));
  return { 로비: 장면, 고양이, ...(await 첫판앞(game, 지킬초)) };
}

async function 단추들(game: GameDriver): Promise<string[]> {
  const 모두 = (await game.findAll('/BossRoomHudCanvas/PauseRootPanel/PauseWindow/ButtonsLayout/*').catch(() => [])) as { path: string; active?: false }[];
  return 모두.filter((o) => o.active !== false).map((o) => o.path.split('/').pop() ?? '');
}

export async function 고양이첫맵(game: GameDriver, 이름: string) {
  const 장면 = await 로비로(game);
  const 골라 = await 고양이골라맵(game, 이름);
  if (!골라.됐다) return { 장면, 골라 };
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 골라, 판 };
  const 첫 = await 판상태(game);
  const 길수 = Number(await game.get('/MonsterPath_bossroom3/MonsterSpawner', 'MonsterSpawner.LaneCount').catch(() => NaN));
  const 고양이 = String(await game.get('/Player(Clone)', 'PlayerStatus.Data.name').catch(() => '?'));
  return { 골라, 장면: 판.장면, 상태: { 고기: 첫.고기, 웨이브: 첫.웨이브, 시간: 첫.시간 }, 출현: { LaneCount: 길수 }, 고양이 };
}

export async function 고양이별꽃판(game: GameDriver, 이름: string, 자리: [number, number] = [13.8, 31.4], 잴초 = 40) {
  const 들어감 = await 고양이첫맵(game, 이름);
  if (!('상태' in 들어감)) return { 들어감 };
  return { 들어감, ...(await 별꽃과일시정지(game, 자리, [30, 36], 잴초)) };
}

export async function 고양이무방비(game: GameDriver, 이름: string) {
  const 장면 = await 로비로(game);
  const 골라 = await 고양이골라맵(game, 이름);
  if (!골라.됐다) return { 장면, 골라 };
  const 판 = await 무방비판(game);
  return { 골라: 골라.고양이, ...판 };
}

export async function 별꽃과일시정지(game: GameDriver, 자리: [number, number] = [7.8, 31.5], 비킬자리: [number, number] = [30, 36], 잴초 = 40) {
  const 간 = await 걸어가기(game, 자리[0], 자리[1], 6, 0.4);
  const 심은 = await 심기종류(game, -3);
  const 비킴 = await 걸어가기(game, 비킬자리[0], 비킬자리[1], 6, 0.6);
  const 식물 = (await 심긴식물(game)).map((p) => `${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)}`);
  const 심음 = { 심음: 심은.심음 && 간.닿음, 식물, 고양이: 비킴.자리 };
  if (!식물.some((x) => x.startsWith('Sniper'))) return { 심음, 아기별꽃아님: true };
  for (let i = 0; i < 80 && !(await 판상태(game)).웨이브.startsWith('1/'); i++) await 쉬기(500);
  await 쉬기(4000);
  const 웨이브 = (await 판상태(game)).웨이브;
  await game.key('Escape');
  await 쉬기(800);
  const 단추 = await 단추들(game);
  await game.click('/BossRoomHudCanvas/PauseRootPanel/PauseWindow/ButtonsLayout/ToReturnBtn');
  await 쉬기(600);
  const 일시정지 = { 단추수: 단추.length, 단추: 단추.join(','), 웨이브 };
  const 잰 = await 별꽃재기(game, 잴초);
  return { 심음: { 심음: 심음.심음, 식물: 심음.식물, 고양이자리: 심음.고양이 }, 일시정지, ...잰 };
}
