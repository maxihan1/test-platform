import type { GameDriver } from '@platform/kit';

import { 일시정지창 } from '../pages/pause.page.js';
import { 결과창 } from '../pages/result.page.js';
import { 스테이지화면 } from '../pages/stage.page.js';
import { type 판옵션, 판에들어가기 } from './flow.helper.js';
import { 기절배율재기, 불꽃심기 } from './recheck3.helper.js';
import { 거리, 걸어가기, 바닥고기, 심긴식물, 악마들, 여러곳심기, 위치 } from './stage.helper.js';

type 점 = [number, number];

export const 방어식물 = ['아기별꽃', '쌍둥이 꽃', '불 꽃'];
export const 모서리자리: 점[] = [[24.9, 27.1], [34, 34.6], [17.5, 27.1], [7.8, 31.5]];
export const 왼쪽길끝자리: 점 = [14.5, 38.8];
export const 오른쪽길끝자리: 점 = [27.3, 38.8];

const 출현기 = '/MonsterPath_bossroom3/MonsterSpawner';
const 길끝들: 점[] = [[16.7, 40], [23.9, 40.2]];
const 고양이 = '/Player(Clone)';
const 숫자 = async (game: GameDriver, 주소: string, 칸: string): Promise<number> => Number(await game.get(주소, 칸).catch(() => NaN));

export async function 된때(조건: () => Promise<boolean>, 한도초: number, 간격ms = 150): Promise<number> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    if (await 조건().catch(() => false)) return Date.now();
    if (Date.now() >= 끝) return NaN;
    await new Promise<void>((r) => setTimeout(r, 간격ms));
  }
}

async function 읽으며(초: number, 읽기: () => Promise<number>): Promise<number[]> {
  const 값들: number[] = [];
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) 값들.push(await 읽기());
  return 값들;
}

export async function 다시판에들어가기(game: GameDriver, 옵션: 판옵션 = {}): Promise<스테이지화면> {
  const 결과 = new 결과창(game);
  const 졌다 = await new 스테이지화면(game).졌나().catch(() => false);
  if ((await 결과.끝연출떴나(졌다 ? 30_000 : 500)) || (await 결과.결과창떴나(500))) await 결과.캐릭터선택으로();
  return 판에들어가기(game, 옵션);
}

export async function 모서리심기(game: GameDriver): Promise<number> {
  await 여러곳심기(game, 모서리자리, 0, [1, 1, 1, 1]);
  return (await 심긴식물(game)).length;
}

export async function 왼쪽쌍둥이심기(game: GameDriver): Promise<number> {
  await 여러곳심기(game, [[7.8, 31.5]], 0, [1]);
  return (await 심긴식물(game)).length;
}

export async function 자리로걷기(game: GameDriver, 경유: 점[], 한도초 = 8): Promise<boolean> {
  let 닿음 = true;
  for (const [x, z] of 경유) 닿음 = (await 걸어가기(game, x, z, 한도초, 0.6)).닿음;
  return 닿음;
}

export async function 웨이브시작때(game: GameDriver, 번호: number, 한도초: number): Promise<number> {
  const 판 = new 스테이지화면(game);
  return 된때(async () => (await 판.웨이브()).지금 >= 번호, 한도초);
}

export async function 처치끝난때(game: GameDriver, 한도초: number): Promise<number> {
  const 판 = new 스테이지화면(game);
  return 된때(async () => (await 판.남은악마수()) === 0 && (await 판.처치수()) >= 30, 한도초);
}

export async function 패배까지걸린초(game: GameDriver, 열린때: number, 한도초: number, 끝에식물심기 = false): Promise<number> {
  const 판 = new 스테이지화면(game);
  let 심었나 = !끝에식물심기;
  if (끝에식물심기) await 걸어가기(game, 28, 34.3, 8, 0.4);
  const 때 = await 된때(async () => {
    if (!심었나 && (await 판.세계수체력()) <= 12) {
      심었나 = true;
      await 불꽃심기(game, [28, 34.3]);
    }
    return 판.졌나();
  }, 한도초 - (Date.now() - 열린때) / 1000, 100);
  return (때 - 열린때) / 1000;
}

export type 출현기록 = { 최대남은: number; 처음지점수: number; 길수: number; 벗어남: number; 추적수: number; 간격초: number };

export async function 출현관찰(game: GameDriver, 한도초: number): Promise<출현기록> {
  const 판 = new 스테이지화면(game);
  const 길수 = await 숫자(game, 출현기, 'MonsterSpawner.LaneCount');
  const 시작 = Date.now();
  const 본 = new Map<string, { 때: number; 쪽: number; 바뀜: boolean }>();
  const 늘때: number[] = [];
  let 앞수 = 0;
  let 최대남은 = 0;
  while (Date.now() - 시작 < 한도초 * 1000) {
    const 수 = await 숫자(game, 출현기, 'MonsterSpawner.spawnedCount');
    if (수 > 앞수) {
      늘때.push(Date.now());
      앞수 = 수;
    }
    const 남은 = await 판.남은악마수().catch(() => NaN);
    if (Number.isFinite(남은)) 최대남은 = Math.max(최대남은, 남은);
    for (const m of await 악마들(game).catch(() => [])) {
      const 쪽 = m.x < 20.8 ? 0 : 1;
      const 이전 = 본.get(m.주소);
      if (이전 === undefined) 본.set(m.주소, { 때: Date.now(), 쪽, 바뀜: false });
      else if (이전.쪽 !== 쪽) 이전.바뀜 = true;
    }
    if (수 >= 15 && 본.size >= 15) break;
  }
  const 처음 = Math.min(...[...본.values()].map((v) => v.때));
  const 처음쪽 = new Set([...본.values()].filter((v) => v.때 - 처음 <= 4000).map((v) => v.쪽));
  const 간격 = 늘때.slice(1, 12).map((t, i) => (t - 늘때[i]) / 1000);
  return {
    최대남은,
    처음지점수: 처음쪽.size,
    길수,
    벗어남: [...본.values()].filter((v) => v.바뀜).length,
    추적수: 본.size,
    간격초: 간격.length >= 4 ? 간격.reduce((a, b) => a + b, 0) / 간격.length : NaN,
  };
}

export async function 남은악마글빨강인가(game: GameDriver): Promise<boolean> {
  const 자리 = '//*[@name=LeftMonsterText]';
  const 글컴포 = (await game.components(자리)).find((c) => /TextMeshPro|TMP/.test(`${c.name} ${c.type}`));
  if (글컴포 === undefined) return false;
  const 값 = await game.get(자리, `${글컴포.name}.color`);
  const 수들 = Array.isArray(값) ? 값.map(Number) : (String(값).match(/\d+(\.\d+)?/g) ?? []).map(Number);
  const 크기 = Math.max(1, ...수들.slice(0, 3));
  const [r, g, b] = 수들.map((v) => v / 크기);
  return r > 0.2 && r > 2 * Math.max(g, b);
}

export type 피해기록 = { 낙폭횟수: number; 총낙폭: number; 악마초: number; 공격간격: number };

export async function 세계수피해관찰(game: GameDriver, 닿을때까지초: number, 잴초: number): Promise<피해기록> {
  const 판 = new 스테이지화면(game);
  const 곁악마 = async () => (await 악마들(game)).filter((m) => 길끝들.some((e) => 거리([m.x, m.z], e) <= 3.5));
  const 닿음 = await 된때(async () => (await 곁악마()).length > 0, 닿을때까지초);
  if (Number.isNaN(닿음)) return { 낙폭횟수: 0, 총낙폭: 0, 악마초: 0, 공격간격: NaN };
  const 처음곁 = await 곁악마();
  const 공격간격 = await 숫자(game, 처음곁[0].주소, 'MonsterAI.TypeData.AttackTime');
  let 앞체력 = await 판.세계수체력();
  let 앞때 = Date.now();
  const 끝 = 앞때 + 잴초 * 1000;
  const 기록: 피해기록 = { 낙폭횟수: 0, 총낙폭: 0, 악마초: 0, 공격간격 };
  while (Date.now() < 끝 && !(await 판.졌나().catch(() => true))) {
    const 곁수 = (await 곁악마()).length;
    const 체력 = await 판.세계수체력();
    const 지금 = Date.now();
    기록.악마초 += (곁수 * (지금 - 앞때)) / 1000;
    if (체력 < 앞체력) {
      기록.낙폭횟수 += 1;
      기록.총낙폭 += 앞체력 - 체력;
    }
    앞체력 = 체력;
    앞때 = 지금;
  }
  return 기록;
}

export async function 길옆고양이관찰(game: GameDriver, 자리: 점, 기다릴초: number, 잴초: number): Promise<{ 곁초: number; 맞은수: number }> {
  if (!(await 걸어가기(game, 자리[0], 자리[1], 8, 0.6)).닿음) return { 곁초: 0, 맞은수: NaN };
  const 곁 = async () => (await 악마들(game)).some((m) => 거리([m.x, m.z], 자리) <= 3);
  const 닿음 = await 된때(곁, 기다릴초);
  if (Number.isNaN(닿음)) return { 곁초: 0, 맞은수: NaN };
  const 끝 = Date.now() + 잴초 * 1000;
  let 곁초 = 0;
  let 맞은수 = 0;
  let 앞때 = Date.now();
  while (Date.now() < 끝) {
    const 동작 = String(await game.get(고양이, 'ActionHandler.CurrentActionId').catch(() => '?')).match(/-?\d+/)?.[0];
    const 나 = await 위치(game);
    if (동작 !== '-1' || 거리(나, 자리) > 0.8) 맞은수 += 1;
    if (await 곁()) 곁초 += (Date.now() - 앞때) / 1000;
    앞때 = Date.now();
  }
  return { 곁초, 맞은수 };
}

const 악마체력 = (game: GameDriver, 주소: string) => 숫자(game, 주소, 'MonsterNetworkHP.HP.Value');

async function 바라보기(game: GameDriver, 나: 점, 그: 점): Promise<void> {
  const [dx, dz] = [그[0] - 나[0], 그[1] - 나[1]];
  await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.06 });
}

async function 떨어져서기(game: GameDriver, 그: 점, 떨어질거리: number): Promise<void> {
  const 나 = await 위치(game);
  const [vx, vz] = [나[0] - 그[0], 나[1] - 그[1]];
  const 길이 = Math.hypot(vx, vz) || 1;
  await 걸어가기(game, 그[0] + (vx / 길이) * 떨어질거리, Math.min(그[1] + (vz / 길이) * 떨어질거리, 40.6), 3, 0.25);
}

export async function Z로악마처치(game: GameDriver, 한도초: number, 떨어질거리: number): Promise<{ 처치함: boolean; 자리: 점 | null }> {
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    const 나 = await 위치(game);
    const 곁 = (await 악마들(game)).filter((m) => m.z >= 24 && 거리(나, [m.x, m.z]) <= 12).sort((a, b) => 거리(나, [a.x, a.z]) - 거리(나, [b.x, b.z]));
    if (곁.length === 0) {
      await new Promise<void>((r) => setTimeout(r, 200));
      continue;
    }
    const 대상 = 곁[0];
    let 마지막: 점 = [대상.x, 대상.z];
    await 떨어져서기(game, 마지막, 떨어질거리);
    for (let i = 0; i < 8; i++) {
      const 그 = await 위치(game, 대상.주소).catch(() => null);
      if (그 === null) return { 처치함: true, 자리: 마지막 };
      마지막 = 그;
      if ((await 악마체력(game, 대상.주소)) <= 0) return { 처치함: true, 자리: 마지막 };
      await 바라보기(game, await 위치(game), 그);
      await game.key('Z', { duration: 0.05 });
      await new Promise<void>((r) => setTimeout(r, 350));
    }
  }
  return { 처치함: false, 자리: null };
}

export async function 새고기자리(game: GameDriver, 앞: 점[], 근처: 점, 한도초: number): Promise<점[]> {
  let 새것: 점[] = [];
  await 된때(async () => {
    새것 = (await 바닥고기(game)).filter((g) => 거리(g, 근처) <= 2.5 && !앞.some((h) => 거리(g, h) < 0.05));
    return 새것.length > 0;
  }, 한도초);
  return 새것;
}

export async function 고기줍는거리재기(game: GameDriver, 고기: 점): Promise<{ 앞거리: number; 뒤거리: number; 주움: boolean }> {
  const 판 = new 스테이지화면(game);
  await 걸어가기(game, 고기[0], 고기[1] - 2.8, 6, 0.3);
  const 시작고기 = await 판.고기();
  let 앞거리 = 거리(await 위치(game), 고기);
  for (let i = 0; i < 40; i++) {
    await game.key('UpArrow', { duration: 0.03 });
    await new Promise<void>((r) => setTimeout(r, 150));
    const 지금 = 거리(await 위치(game), 고기);
    if ((await 판.고기()) > 시작고기) return { 앞거리, 뒤거리: 지금, 주움: true };
    앞거리 = 지금;
  }
  return { 앞거리, 뒤거리: NaN, 주움: false };
}

export async function 덩이로한걸음(game: GameDriver, 덩이: 점[]): Promise<{ 늘어난수: number; 사라진수: number }> {
  const 판 = new 스테이지화면(game);
  const 가운데: 점 = [덩이.reduce((s, g) => s + g[0], 0) / 덩이.length, 덩이.reduce((s, g) => s + g[1], 0) / 덩이.length];
  await 걸어가기(game, 가운데[0], 가운데[1] - 2.8, 6, 0.3);
  const 앞고기 = await 판.고기();
  const 앞바닥 = await 바닥고기(game);
  for (let i = 0; i < 40 && (await 판.고기()) === 앞고기; i++) {
    await game.key('UpArrow', { duration: 0.03 });
    await new Promise<void>((r) => setTimeout(r, 150));
  }
  const 뒤바닥 = await 바닥고기(game);
  const 사라진수 = 앞바닥.filter((g) => !뒤바닥.some((h) => 거리(g, h) < 0.05)).length;
  return { 늘어난수: (await 판.고기()) - 앞고기, 사라진수 };
}

export async function 물러났다다가가기(game: GameDriver, 고기: 점): Promise<number> {
  const 판 = new 스테이지화면(game);
  await 걸어가기(game, 고기[0], 고기[1] - 3.5, 6, 0.4);
  const 앞 = await 판.고기();
  await 걸어가기(game, 고기[0], 고기[1], 5, 0.5);
  await 된때(async () => (await 판.고기()) > 앞, 2);
  return (await 판.고기()) - 앞;
}

export type 폭탄기록 = { 던짐: boolean; 거리: number; 기절함: boolean; 기절초: number; 체력앞: number; 체력뒤: number };

export async function 폭탄으로기절시키기(game: GameDriver, 자리: 점, 창: [number, number], 한도초: number): Promise<폭탄기록> {
  const 판 = new 스테이지화면(game);
  await 걸어가기(game, 자리[0], 자리[1], 8, 0.5);
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    const 나 = await 위치(game);
    const 둘레 = (await 악마들(game)).map((m) => ({ ...m, d: 거리(나, [m.x, m.z]) })).filter((m) => m.d >= 창[0] && m.d <= 창[1]).sort((a, b) => a.d - b.d);
    if ((await 판.폭탄쿨타임값()) > 0.05 || 둘레.length === 0) {
      await new Promise<void>((r) => setTimeout(r, 120));
      continue;
    }
    const 대상 = 둘레[0];
    const 체력앞 = await 악마체력(game, 대상.주소);
    await 바라보기(game, 나, [대상.x, 대상.z]);
    await game.key('Q');
    const 기절 = async () => String(await game.get(대상.주소, 'MonsterAI.IsStunned').catch(() => 'false')) === 'true';
    const 기절때 = await 된때(기절, 2.5, 40);
    if (Number.isNaN(기절때)) return { 던짐: true, 거리: 대상.d, 기절함: false, 기절초: NaN, 체력앞, 체력뒤: await 악마체력(game, 대상.주소) };
    const 풀린때 = await 된때(async () => !(await 기절()), 6, 40);
    return { 던짐: true, 거리: 대상.d, 기절함: true, 기절초: (풀린때 - 기절때) / 1000, 체력앞, 체력뒤: await 악마체력(game, 대상.주소) };
  }
  return { 던짐: false, 거리: NaN, 기절함: false, 기절초: NaN, 체력앞: NaN, 체력뒤: NaN };
}

export async function 기절배율읽기(game: GameDriver, 자리: 점, 한도초: number): Promise<{ 평소: number; 기절: number; 배율: number }> {
  const 결과 = await 기절배율재기(game, 자리, 한도초, [7, 9]);
  const 잰것 = '재기절' in 결과 ? 결과.재기절 : undefined;
  return 잰것 === undefined ? { 평소: 0, 기절: 0, 배율: NaN } : { 평소: 잰것.평소, 기절: 잰것.기절, 배율: 잰것.배율 };
}

export async function 움직인방향(game: GameDriver, 키: string): Promise<string> {
  const 앞 = await 위치(game);
  await game.key(키, { duration: 0.5 });
  const 뒤 = await 위치(game);
  const [dx, dz] = [뒤[0] - 앞[0], 뒤[1] - 앞[1]];
  if (Math.hypot(dx, dz) < 0.2) return '안 움직임';
  return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? '오른쪽' : '왼쪽') : dz > 0 ? '위' : '아래';
}

const 스태미나값 = (game: GameDriver) => 숫자(game, 고양이, 'PlayerMovement.CurStamina');
const 빠르기값 = (game: GameDriver) => 숫자(game, 고양이, 'PlayerMovement.MoveSpeed.Value');

export async function 달리며스태미나읽기(game: GameDriver, 방향키: string, 초: number): Promise<{ 처음: number; 끝: number }> {
  const 처음 = await 스태미나값(game);
  await game.keyDown('Space');
  await game.keyDown(방향키);
  try {
    await 읽으며(초, () => 스태미나값(game));
  } finally {
    await game.keyUp(방향키);
    await game.keyUp('Space');
  }
  return { 처음, 끝: await 스태미나값(game) };
}

export async function 바닥까지달리기(game: GameDriver, 한도초: number): Promise<{ 걷기빠르기: number; 바닥뒤빠르기: number; 바닥남: boolean }> {
  await game.keyDown('RightArrow');
  const 걷는값 = await 읽으며(0.5, () => 빠르기값(game));
  await game.keyUp('RightArrow');
  const 걷기빠르기 = Math.max(...걷는값);
  let 키 = 'RightArrow';
  let 바꾼때 = Date.now();
  await game.keyDown('Space');
  await game.keyDown(키);
  try {
    const 때 = await 된때(async () => {
      if (Date.now() - 바꾼때 > 1500) {
        await game.keyUp(키);
        키 = 키 === 'LeftArrow' ? 'RightArrow' : 'LeftArrow';
        await game.keyDown(키);
        바꾼때 = Date.now();
      }
      return (await 스태미나값(game)) <= 0.3;
    }, 한도초, 50);
    if (Number.isNaN(때)) return { 걷기빠르기, 바닥뒤빠르기: NaN, 바닥남: false };
    const 바닥뒤 = await 읽으며(0.5, () => 빠르기값(game));
    return { 걷기빠르기, 바닥뒤빠르기: Math.max(...바닥뒤), 바닥남: true };
  } finally {
    await game.keyUp(키);
    await game.keyUp('Space');
  }
}

export async function 스태미나가찰때까지(game: GameDriver, 목표: number, 한도초: number): Promise<number> {
  await 된때(async () => (await 스태미나값(game)) >= 목표, 한도초, 200);
  return 스태미나값(game);
}

export async function 가득찬뒤최대스태미나(game: GameDriver, 초: number): Promise<number> {
  return Math.max(...(await 읽으며(초, () => 스태미나값(game))));
}

export async function 다시눌러야달리나(game: GameDriver): Promise<boolean> {
  const 바닥 = await 바닥까지달리기(game, 25);
  if (!바닥.바닥남) return false;
  await game.keyDown('RightArrow');
  await game.keyDown('Space');
  try {
    await 스태미나가찰때까지(game, 3, 8);
    const 누른채 = Math.max(...(await 읽으며(0.4, () => 빠르기값(game))));
    await game.keyUp('Space');
    await game.keyDown('Space');
    const 다시누름 = Math.max(...(await 읽으며(0.5, () => 빠르기값(game))));
    return 누른채 <= 바닥.걷기빠르기 + 0.5 && 다시누름 > 바닥.걷기빠르기 + 1.5;
  } finally {
    await game.keyUp('Space');
    await game.keyUp('RightArrow');
  }
}

export async function Z거리로맞히기(game: GameDriver, 떨어진거리: number, 기다릴초: number): Promise<'맞음' | '안 맞음' | '악마 없음'> {
  const 담음: { 대상?: { 주소: string; x: number; z: number } } = {};
  await 된때(async () => {
    const 나 = await 위치(game);
    담음.대상 = (await 악마들(game)).filter((m) => m.z >= 38).sort((a, b) => 거리(나, [a.x, a.z]) - 거리(나, [b.x, b.z]))[0];
    return 담음.대상 !== undefined;
  }, 기다릴초);
  const 대상 = 담음.대상;
  if (대상 === undefined) return '악마 없음';
  const 앞체력 = await 악마체력(game, 대상.주소);
  await 떨어져서기(game, [대상.x, 대상.z], 떨어진거리);
  await 바라보기(game, await 위치(game), [대상.x, 대상.z]);
  await game.key('Z', { duration: 0.05 });
  await 된때(async () => (await 악마체력(game, 대상.주소)) < 앞체력, 1.2, 60);
  return (await 악마체력(game, 대상.주소)) < 앞체력 ? '맞음' : '안 맞음';
}

export async function Z누르고있기(game: GameDriver, 초: number): Promise<number> {
  const 동작들: string[] = [];
  await game.keyDown('Z');
  try {
    const 끝 = Date.now() + 초 * 1000;
    while (Date.now() < 끝) {
      동작들.push(String(await game.get(고양이, 'ActionHandler.CurrentActionId').catch(() => '?')).match(/-?\d+/)?.[0] ?? '?');
      await new Promise<void>((r) => setTimeout(r, 30));
    }
  } finally {
    await game.keyUp('Z');
  }
  return 동작들.filter((a) => a !== '-1' && a !== '?').length / Math.max(1, 동작들.length);
}

export const 무기그림읽기 = (game: GameDriver): Promise<number> => 숫자(game, 고양이, 'GraphicsHandler.weaponGraphicIndex.Value');

export async function 판시간변화초(game: GameDriver, 초: number): Promise<number> {
  const 판 = new 스테이지화면(game);
  const 값들 = await 읽으며(초, () => 판.판시간ms().catch(() => NaN));
  return (Math.max(...값들) - Math.min(...값들)) / 1000;
}

export async function 일시정지열어두기(game: GameDriver): Promise<일시정지창> {
  const 창 = new 일시정지창(game);
  if (!(await 창.떴나(1_000))) await 창.열기();
  return 창;
}
