import type { GameDriver } from '@platform/kit';

import { 더, 쉬기 } from './stage.helper.js';

const 일P = '/Player(Clone)[0]';
const 이P = '/Player(Clone)[1]';

async function 자리(game: GameDriver, 주소: string): Promise<[number, number]> {
  const v = (await game.get(주소, 'Transform.position')) as number[];
  return [Number(v[0]), Number(v[2])];
}

export async function 걸어(game: GameDriver, 주소: string, x: number, z: number, 한도초 = 8) {
  const 끝 = Date.now() + 한도초 * 1000;
  let 눌린: string[] = [];
  const 바꾸기 = async (새: string[]) => {
    for (const k of 눌린) if (!새.includes(k)) await game.keyUp(k);
    for (const k of 새) if (!눌린.includes(k)) await game.keyDown(k);
    눌린 = 새;
  };
  try {
    while (Date.now() < 끝) {
      const [px, pz] = await 자리(game, 주소);
      const dx = x - px;
      const dz = z - pz;
      if (Math.hypot(dx, dz) < 0.4) return true;
      const 키: string[] = [];
      if (Math.abs(dx) > 0.25) 키.push(dx > 0 ? 'RightArrow' : 'LeftArrow');
      if (Math.abs(dz) > 0.25) 키.push(dz > 0 ? 'UpArrow' : 'DownArrow');
      await 바꾸기(키);
    }
    return false;
  } finally {
    await 바꾸기([]);
  }
}

async function 한눈(game: GameDriver, 주소: string) {
  const 기절 = ((await 더(game).findAll(`${주소}//*[@name='Stun_loop 1']`).catch(() => [])) as { active?: false }[]).filter((o) => o.active !== false).length;
  const 고기 = await game.get(주소, 'PlayerStatus.MeatNum.Value').catch(() => '?');
  const 바닥 = (await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])).length;
  const [x, z] = await 자리(game, 주소);
  return `기절${기절} 고기${고기} 바닥고기${바닥} @${x.toFixed(1)},${z.toFixed(1)}`;
}

export async function 고양이폭탄(game: GameDriver, 거리 = 4, 재는초 = 6) {
  const [x2, z2] = await 자리(game, 이P);
  const 각 = Number(((await game.get(이P, 'Transform.eulerAngles')) as number[])[1]);
  const r = (각 * Math.PI) / 180;
  const 목표: [number, number] = [x2 + 거리 * Math.sin(r), z2 + 거리 * Math.cos(r)];
  const 닿음 = await 걸어(game, 일P, 목표[0], 목표[1]);
  const 앞 = await 한눈(game, 일P);
  const 던짐 = Date.now();
  await game.key('Pad.R');
  const 줄: string[] = [];
  let 지난 = '';
  while (Date.now() - 던짐 < 재는초 * 1000) {
    const 지금 = await 한눈(game, 일P);
    if (지금 !== 지난) 줄.push(`${((Date.now() - 던짐) / 1000).toFixed(2)}s ${지금}`);
    지난 = 지금;
    await 쉬기(100);
  }
  return { 이P: [x2, z2], 각, 목표, 닿음, 앞, 줄, 이P폭탄쿨: await game.get(이P, 'PlayerStatus.BombCoolTime').catch(() => '?') };
}

async function 식물수(game: GameDriver) {
  return ((await 더(game).findAll("//*[contains(@name,'_Level')]").catch(() => [])) as { path: string }[]).filter((o) => /_Level\d\(Clone\)(\[\d+\])?$/.test(o.path)).length;
}

async function 미리보기수(game: GameDriver) {
  return (await 더(game).findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])).length;
}

export async function 둘다심기(game: GameDriver, 일P자리: [number, number] = [21, 30], 패드키들: string[] = ['Pad.Y', 'Pad.X', 'Pad.B', 'Pad.ZR', 'Pad.ZL']) {
  const 줄: string[] = [];
  await 걸어(game, 일P, 일P자리[0], 일P자리[1]);
  const 앞 = await 식물수(game);
  for (let i = 0; i < 2; i++) {
    await game.key('X');
    await 쉬기(700);
  }
  줄.push(`1P X 두번 식물${앞}→${await 식물수(game)} 고기${await game.get(일P, 'PlayerStatus.MeatNum.Value').catch(() => '?')}`);
  for (const 키 of 패드키들) {
    const 수 = await 식물수(game);
    const 미 = await 미리보기수(game);
    await game.key(키);
    await 쉬기(700);
    const 미뒤 = await 미리보기수(game);
    if (미뒤 > 미) {
      await game.key(키);
      await 쉬기(800);
      줄.push(`2P ${키} 미리보기${미}→${미뒤} 다시 눌러 식물${수}→${await 식물수(game)} 고기${await game.get(이P, 'PlayerStatus.MeatNum.Value').catch(() => '?')}`);
      break;
    }
    줄.push(`2P ${키} 미리보기 그대로`);
  }
  return 줄;
}

export async function 남의고기줍기(game: GameDriver, 거리 = 4) {
  const [x2, z2] = await 자리(game, 이P);
  await 걸어(game, 일P, x2 - 거리, z2);
  await game.keyDown('RightArrow');
  await 쉬기(120);
  await game.keyUp('RightArrow');
  const 고기 = async () => `1P${await game.get(일P, 'PlayerStatus.MeatNum.Value').catch(() => '?')} 2P${await game.get(이P, 'PlayerStatus.MeatNum.Value').catch(() => '?')} 바닥${(await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])).length}`;
  const 줄: string[] = [`던지기 전 ${await 고기()} 1P@${(await 자리(game, 일P)).map((v) => v.toFixed(1))}`];
  await game.key('Q');
  await 쉬기(2500);
  줄.push(`2.5초 뒤 ${await 고기()} 2P기절${await 한눈(game, 이P)}`);
  await 걸어(game, 일P, x2, z2, 5);
  await 쉬기(1000);
  줄.push(`2P 자리로 간 뒤 ${await 고기()}`);
  return 줄;
}

export async function 바닥고기줍기(game: GameDriver) {
  const 나 = await 자리(game, 일P);
  const 고기들: [number, number][] = [];
  for (const o of (await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])) as { path: string }[]) {
    const v = (await game.get(o.path, 'Transform.position').catch(() => null)) as number[] | null;
    if (v) 고기들.push([Number(v[0]), Number(v[2])]);
  }
  고기들.sort((a, b) => Math.hypot(a[0] - 나[0], a[1] - 나[1]) - Math.hypot(b[0] - 나[0], b[1] - 나[1]));
  const 고기 = async () => `1P${await game.get(일P, 'PlayerStatus.MeatNum.Value').catch(() => '?')} 2P${await game.get(이P, 'PlayerStatus.MeatNum.Value').catch(() => '?')} 바닥${(await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])).length}`;
  const 줄: string[] = [`앞 ${await 고기()} 1P@${나.map((v) => v.toFixed(1))} 가까운고기${고기들.slice(0, 3).map((p) => p.map((v) => v.toFixed(1)).join(',')).join(' ')}`];
  for (const [x, z] of 고기들.slice(0, 3)) {
    const 닿음 = await 걸어(game, 일P, x, z, 6);
    await 쉬기(600);
    줄.push(`${x.toFixed(1)},${z.toFixed(1)} ${닿음 ? '닿음' : '못감'} ${await 고기()}`);
  }
  return 줄;
}

async function 패드걸어(game: GameDriver, x: number, z: number, 한도초 = 6) {
  const 끝 = Date.now() + 한도초 * 1000;
  let 눌린: string[] = [];
  const 바꾸기 = async (새: string[]) => {
    for (const k of 눌린) if (!새.includes(k)) await game.keyUp(k);
    for (const k of 새) if (!눌린.includes(k)) await game.keyDown(k);
    눌린 = 새;
  };
  try {
    while (Date.now() < 끝) {
      const [px, pz] = await 자리(game, 이P);
      if (Math.hypot(x - px, z - pz) < 0.5) return true;
      const 키: string[] = [];
      if (Math.abs(x - px) > 0.3) 키.push(x > px ? 'Pad.Right' : 'Pad.Left');
      if (Math.abs(z - pz) > 0.3) 키.push(z > pz ? 'Pad.Up' : 'Pad.Down');
      await 바꾸기(키);
    }
    return false;
  } finally {
    await 바꾸기([]);
  }
}

export async function 고기주인시험(game: GameDriver) {
  const 고기 = async () => `1P${await game.get(일P, 'PlayerStatus.MeatNum.Value').catch(() => '?')} 2P${await game.get(이P, 'PlayerStatus.MeatNum.Value').catch(() => '?')} 바닥${(await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])).length}`;
  const 폭탄 = await 고양이폭탄(game, 4, 2.5);
  const 줄: string[] = [`기절뒤 ${await 고기()}`];
  const 일자리 = await 자리(game, 일P);
  await 걸어(game, 일P, 일자리[0] - 4, 일자리[1], 4);
  const 이앞 = await 자리(game, 이P);
  const 갔나 = await 패드걸어(game, 일자리[0], 일자리[1] + 0.3, 6);
  await 쉬기(800);
  줄.push(`2P 패드로 ${이앞.map((v) => v.toFixed(1))}→${(await 자리(game, 이P)).map((v) => v.toFixed(1))} ${갔나 ? '닿음' : '못감'} ${await 고기()}`);
  return { 폭탄: 폭탄.줄, 줄 };
}
