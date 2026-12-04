import type { GameDriver } from '@platform/kit';

import { 위치 } from './move.helper.js';

export const 주소 = {
  세계수: '/Lumikantle',
  고기글: '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/MeatPill/Num',
  처치글: '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/KillPill/Num',
  남은글: '/BossRoomHudCanvas/WaveRoot/Wave/R/LeftMonsterText',
};

const 숫자 = (글: string) => Number((글.replace(/<[^>]*>/g, '').match(/-?\d+(\.\d+)?/) ?? ['NaN'])[0]);

export async function 판값(game: GameDriver) {
  const 글 = async (a: string) => 숫자(await game.text(a).catch(() => ''));
  return {
    세계수: Number(await game.get(주소.세계수, 'Lumikantle.LumikantleHP.Value').catch(() => NaN)),
    고기: await 글(주소.고기글),
    처치: await 글(주소.처치글),
    남은: await 글(주소.남은글),
  };
}

export async function 악마들(game: GameDriver) {
  const 모두 = (await game.findAll("/PooledObjectsRoot/*/*[contains(@name,'Monster')]").catch(() => [])) as { path: string }[];
  const 줄: { 주소: string; x: number; z: number }[] = [];
  for (const m of 모두) {
    const 끝 = m.path.split('/').pop() ?? '';
    if (!/Monster.*\(Clone\)/.test(끝) || /Effect|Stationary/.test(끝)) continue;
    const hp = Number(await game.get(m.path, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
    if (!(hp > 0)) continue;
    const [x, z] = await 위치(game, m.path).catch(() => [NaN, NaN] as [number, number]);
    if (Number.isFinite(x)) 줄.push({ 주소: m.path, x, z });
  }
  return 줄;
}
