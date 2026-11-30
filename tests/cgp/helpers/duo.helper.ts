import type { GameDriver } from '@platform/kit';

import { 쉬기, 장면, 스테이지로, 판상태 } from './stage.helper.js';
import { 걸어 } from './multi.helper.js';

const 이P칸 = async (game: GameDriver) =>
  ((await game.findAll('//*[@name=CharSelectSeatPanel]//*').catch(() => [])) as { path: string; active?: false }[]).some((o) => o.active !== false && /CharSelectSeatPanel\[1\]\/Plants\/1$/.test(o.path));

export async function 둘이캐릭터선택으로(game: GameDriver) {
  if ((await 장면(game)) !== 'MainMenu') return { 못감: await 장면(game) };
  await game.click('QuickStartBtn');
  await 쉬기(800);
  await game.key('RightArrow');
  await 쉬기(400);
  await game.key('Return');
  await 쉬기(800);
  await game.key('Q+E');
  await 쉬기(400);
  await game.key('Pad.L+Pad.R');
  await 쉬기(600);
  await game.key('Return');
  for (let i = 0; i < 30 && (await 장면(game)) !== 'CharSelectLocal'; i++) await 쉬기(500);
  await 쉬기(1500);
  const 자리수 = ((await game.findAll('//*[@name=CharSelectSeatPanel]').catch(() => [])) as unknown[]).length;
  return { 장면: await 장면(game), 자리수 };
}

export async function 패드확인재기(game: GameDriver) {
  const 들어감 = await 둘이캐릭터선택으로(game);
  if (들어감.장면 !== 'CharSelectLocal') return { 재패: { 못감: JSON.stringify(들어감) } };
  const 처음 = await 이P칸(game);
  await game.key('Pad.B');
  await 쉬기(800);
  const B뒤 = await 이P칸(game);
  await game.key('Pad.A');
  await 쉬기(800);
  const A뒤 = await 이P칸(game);
  return { 재패: { 자리수: 들어감.자리수, 처음칸열림: String(처음), B뒤칸열림: String(B뒤), A뒤칸열림: String(A뒤) } };
}

const 이P = '/Player(Clone)[1]';
const 수 = async (game: GameDriver, 곳: string, 칸: string) => Number(await game.get(곳, 칸).catch(() => NaN));
const 개수 = async (game: GameDriver, 무늬: string, 끝: RegExp) => ((await game.findAll(무늬).catch(() => [])) as { path: string }[]).filter((o) => 끝.test(o.path)).length;

async function 누름(game: GameDriver, 키들: string[], ms = 450) {
  for (const k of 키들) {
    await game.key(k);
    await 쉬기(ms);
  }
}

export async function 둘이판패드재기(game: GameDriver) {
  if ((await 장면(game)) === 'MainMenu') {
    const 들어감 = await 둘이캐릭터선택으로(game);
    if (들어감.장면 !== 'CharSelectLocal') return { 재둘: { 못감: JSON.stringify(들어감) } };
    await 누름(game, ['Pad.A', 'Pad.A', 'Pad.A', 'Pad.Right', 'Pad.A', 'Pad.Right', 'Pad.A', 'Pad.Right', 'Pad.A', 'Pad.Right', 'Pad.Right', 'Pad.A', 'Pad.Down', 'Pad.A']);
  }
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.장면 !== 'BossRoom3') return { 재둘: { 못감: `장면 ${판.장면}` } };
  await 쉬기(1000);
  const 쿨앞 = await 수(game, 이P, 'PlayerStatus.BombCoolTime');
  await game.key('Pad.R');
  await 쉬기(700);
  const 쿨뒤 = await 수(game, 이P, 'PlayerStatus.BombCoolTime');
  const 미리 = async () => 개수(game, "//*[contains(@name,'_Preview(Clone)')]", /_Preview\(Clone\)(\[\d+\])?$/);
  const 식물 = async () => 개수(game, "//*[contains(@name,'_Level')]", /_Level\d\(Clone\)(\[\d+\])?$/);
  const 고기앞 = await 수(game, 이P, 'PlayerStatus.MeatNum.Value');
  const 미리앞 = await 미리();
  const 식물앞 = await 식물();
  await game.key('Pad.Y');
  await 쉬기(700);
  const 미리뒤 = await 미리();
  await game.key('Pad.Y');
  await 쉬기(1000);
  const 식물뒤 = await 식물();
  const 고기뒤 = await 수(game, 이P, 'PlayerStatus.MeatNum.Value');
  return {
    재둘: {
      폭탄: { 앞: Number(쿨앞.toFixed(2)), 뒤: Number(쿨뒤.toFixed(2)), 걸림: String(쿨뒤 > 3) },
      심기: { 미리늘음: 미리뒤 - 미리앞, 식물늘음: 식물뒤 - 식물앞, 고기줄음: 고기앞 - 고기뒤 },
    },
  };
}

export async function 둘이끝읽기(game: GameDriver, 기다림초 = 50, 이P심음 = 'true') {
  const 받침 = async () => ((await game.findAll('//*[@name=RankLabel]').catch(() => [])) as { text?: string; active?: false }[]).filter((o) => o.active !== false && (o.text ?? '') !== '').map((o) => o.text as string);
  const 끝 = Date.now() + 기다림초 * 1000;
  let 본: string[] = [];
  while (Date.now() < 끝 && (본 = await 받침()).length < 2) await 쉬기(1000);
  if (본.length < 2) return { 재등대기: { 받침수: 본.length } };
  const 처치 = ((await game.findAll('//*[@name=KillPill]//*[@name=Num]').catch(() => [])) as { text?: string }[]).map((o) => o.text ?? '');
  const 수들 = 처치.map(Number);
  return { 재등: { 받침: 본.join(','), 같음: String(new Set(본).size === 1), 처치칸: 처치.join(','), 처치같음: String(new Set(수들).size === 1), 이P심음, 이P만처치: String(수들[0] === 0 && (수들[1] ?? 0) > 0) } };
}

export async function 둘이판만(game: GameDriver) {
  const 들어감 = await 둘이캐릭터선택으로(game);
  if (들어감.장면 !== 'CharSelectLocal') return { 재판: { 못감: JSON.stringify(들어감) } };
  await 누름(game, ['Pad.A', 'Pad.A', 'Pad.A', 'Pad.Right', 'Pad.A', 'Pad.Right', 'Pad.A', 'Pad.Right', 'Pad.A', 'Pad.Right', 'Pad.Right', 'Pad.A', 'Pad.Down', 'Pad.A']);
  const 판 = await 스테이지로(game, '소심한 눈사람');
  return { 재판: { 장면: 판.장면 } };
}

export async function 기절재기(game: GameDriver, 거리 = 4, 재는초 = 5) {
  const 일P = '/Player(Clone)[0]';
  for (let i = 0; i < 60 && !(await 판상태(game)).웨이브.startsWith('1/'); i++) await 쉬기(500);
  for (let i = 0; i < 12 && (await 수(game, 이P, 'PlayerStatus.BombCoolTime')) > 0; i++) await 쉬기(500);
  const 자 = (await game.get(이P, 'Transform.position')) as number[];
  const 각 = Number(((await game.get(이P, 'Transform.eulerAngles')) as number[])[1]);
  const r = (각 * Math.PI) / 180;
  const 닿음 = await 걸어(game, 일P, Number(자[0]) + 거리 * Math.sin(r), Number(자[2]) + 거리 * Math.cos(r));
  const 기절수 = async () => ((await game.findAll(`${일P}//*[@name='Stun_loop 1']`).catch(() => [])) as { active?: false }[]).filter((o) => o.active !== false).length;
  const 바닥 = async () => (await game.findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])).length;
  const 고기앞 = await 수(game, 일P, 'PlayerStatus.MeatNum.Value');
  const 바닥앞 = await 바닥();
  await game.key('Pad.R');
  let 기절봄 = false;
  const 끝 = Date.now() + 재는초 * 1000;
  while (Date.now() < 끝) {
    if ((await 기절수()) > 0) 기절봄 = true;
    await 쉬기(150);
  }
  const 고기뒤 = await 수(game, 일P, 'PlayerStatus.MeatNum.Value');
  return { 재절2: { 웨이브: (await 판상태(game)).웨이브, 닿음: String(닿음), 기절봄: String(기절봄), 고기앞, 고기뒤, 떨굼: 고기앞 - 고기뒤, 바닥늘음: (await 바닥()) - 바닥앞, 사분의일올림: Math.ceil(고기앞 / 4) } };
}

export async function 쌓인고기재기(game: GameDriver, 물러남 = 3, 더기다림초 = 0, 열쇠 = '재쌓2') {
  const 일P = '/Player(Clone)[0]';
  const 자리 = async (주소: string): Promise<[number, number]> => {
    const v = (await game.get(주소, 'Transform.position')) as number[];
    return [Number(v[0]), Number(v[2])];
  };
  const 고기들 = async () => {
    const 모두 = (await game.findAll("//*[contains(@name,'MeatDrop(Clone)')]").catch(() => [])) as { path: string; active?: false }[];
    const 자리들: [number, number][] = [];
    for (const o of 모두.filter((x) => x.active !== false)) {
      const p = await 자리(o.path).catch(() => null);
      if (p) 자리들.push(p);
    }
    return 자리들;
  };
  const 거 = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  await 쉬기(3500);
  const 나 = await 자리(일P);
  const 곁 = (await 고기들()).filter((g) => 거(g, 나) < 2);
  if (곁.length === 0) return { 재쌓: { 곁고기: 0 } };
  const 가운데: [number, number] = [곁.reduce((s, g) => s + g[0], 0) / 곁.length, 곁.reduce((s, g) => s + g[1], 0) / 곁.length];
  const 고기0 = await 수(game, 일P, 'PlayerStatus.MeatNum.Value');
  await 쉬기(1500);
  const 고기1 = await 수(game, 일P, 'PlayerStatus.MeatNum.Value');
  await 걸어(game, 일P, 가운데[0], 가운데[1] - 물러남);
  await 쉬기(더기다림초 * 1000);
  const 고기2 = await 수(game, 일P, 'PlayerStatus.MeatNum.Value');
  let 주운거리 = NaN;
  let 최소 = Infinity;
  await game.keyDown('UpArrow');
  try {
    for (let i = 0; i < 60; i++) {
      const 지금 = await 자리(일P);
      const 가까운 = Math.min(...곁.map((g) => 거(g, 지금)));
      최소 = Math.min(최소, 가까운);
      if ((await 수(game, 일P, 'PlayerStatus.MeatNum.Value')) > 고기2) {
        주운거리 = 가까운;
        break;
      }
      await 쉬기(60);
    }
  } finally {
    await game.keyUp('UpArrow');
  }
  await 쉬기(800);
  const 고기3 = await 수(game, 일P, 'PlayerStatus.MeatNum.Value');
  return { [열쇠]: { 더기다림초, 곁고기: 곁.length, 겹친채늘음: 고기1 - 고기0, 물러날때늘음: 고기2 - 고기1, 다가가늘음: 고기3 - 고기2, 주운거리: Number(주운거리.toFixed(2)), 최소거리: Number(최소.toFixed(2)), 거리15안팎: String(주운거리 > 1.0 && 주운거리 < 2.0) } };
}
