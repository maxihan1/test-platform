import type { GameDriver } from '@platform/kit';

import { 걸어가기, 고양이, 쉬기, 위치 } from './move.helper.js';
import { 악마주소들 } from './observe.helper.js';
import { 가까운식물, 고기수, 닿은식물, 식물값, 식물에붙기, 심긴식물, 켜진식물, 제자리심기 } from './plant.helper.js';
import { 캐릭터, 판들어가기 } from './select.helper.js';
import { 결과창보기 } from './stage.helper.js';
import { 카드넘기기, 튜단계, 튜토리얼진행 } from './tutorial.helper.js';
import { 무적켜기 } from './game-call.helper.js';

export const 보스이름 = /_boss\(Clone\)/;

type 자리 = [number, number];
type 식물줄 = { 주소: string; x: number; z: number };
type 표본줄 = { 주소: string; 체력: number; x: number; z: number };
export type 느림줄 = { 주소: string; 느려짐: boolean; 단계: number };

const 태그뗀 = (글: string): string => 글.replace(/<[^>]+>/g, '').trim();
const 거리 = (a: 자리, b: 자리): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

async function 칸읽기(game: GameDriver, 주소: string, 칸: string): Promise<string | null> {
  try {
    return String(await game.get(주소, 칸));
  } catch (오류) {
    if ((await game.find(주소)) !== null) throw 오류;
    return null;
  }
}

async function 살아있는위치(game: GameDriver, 주소: string): Promise<자리 | null> {
  try {
    return await 위치(game, 주소);
  } catch (오류) {
    if ((await game.find(주소)) !== null) throw 오류;
    return null;
  }
}

async function 바라보기(game: GameDriver, 대상: string): Promise<number> {
  const [mx, mz] = await 위치(game, 대상);
  const [x, z] = await 위치(game);
  const dx = mx - x;
  const dz = mz - z;
  const 키: string[] = [];
  if (Math.abs(dx) > Math.abs(dz) * 0.4) 키.push(dx > 0 ? 'RightArrow' : 'LeftArrow');
  if (Math.abs(dz) > Math.abs(dx) * 0.4) 키.push(dz > 0 ? 'UpArrow' : 'DownArrow');
  if (키.length > 0) await game.key(키.join('+'), { duration: 0.06 });
  return Math.hypot(dx, dz);
}

async function 표본(game: GameDriver): Promise<표본줄[]> {
  const 줄: 표본줄[] = [];
  for (const 주소 of await 악마주소들(game)) {
    const 체력 = await 칸읽기(game, 주소, 'MonsterNetworkHP.HP.Value');
    const 자리값 = 체력 === null ? null : await 살아있는위치(game, 주소);
    if (체력 !== null && 자리값 !== null && Number(체력) > 0) 줄.push({ 주소, 체력: Number(체력), x: 자리값[0], z: 자리값[1] });
  }
  return 줄;
}

function 맞은주소들(앞: 표본줄[], 뒤: 표본줄[]): string[] {
  return 앞.filter((m) => {
    const 지금 = 뒤.find((n) => n.주소 === m.주소);
    return 지금 === undefined || 지금.체력 < m.체력;
  }).map((m) => m.주소);
}

export async function 폭탄쿨이풀릴때까지(game: GameDriver, 한도초 = 12): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    if (Number(await game.get(고양이, 'PlayerStatus.BombCoolTime')) <= 0.05) return true;
    if (Date.now() >= 끝) return false;
    await 쉬기(200);
  }
}

export async function 던질거리에악마가올때까지(game: GameDriver, 칸수 = 5, 한도초 = 60, 이름?: RegExp): Promise<string | null> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 나 = await 위치(game);
    for (const 주소 of await 악마주소들(game)) {
      if (이름 !== undefined && !이름.test(주소)) continue;
      const 곳 = await 살아있는위치(game, 주소);
      if (곳 !== null && 거리(나, 곳) >= 칸수 - 0.7 && 거리(나, 곳) <= 칸수 + 0.5) return 주소;
    }
    if (Date.now() >= 끝) return null;
    await 쉬기(200);
  }
}

export async function 악마앞칸수로가기(game: GameDriver, 칸수 = 5, 한도초 = 60): Promise<string> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 마지막 = '기절 안 한 악마 없음';
  let 막힌수 = 0;
  for (;;) {
    const 나 = await 위치(game);
    const 줄: { 주소: string; 곳: 자리; 떨어짐: number }[] = [];
    for (const 주소 of await 악마주소들(game)) {
      const 곳 = await 살아있는위치(game, 주소);
      if (곳 !== null && (await 칸읽기(game, 주소, 'MonsterAI.IsStunned')) !== 'true') 줄.push({ 주소, 곳, 떨어짐: 거리(나, 곳) });
    }
    const 맞음 = 줄.find((m) => m.떨어짐 >= 칸수 - 0.7 && m.떨어짐 <= 칸수 + 0.5);
    if (맞음 !== undefined) return 맞음.주소;
    if (Date.now() >= 끝) throw new Error(`${한도초}초 안에 기절 안 한 악마 ${칸수}칸 앞에 못 섰다 — 마지막: ${마지막}`);
    if (줄.length === 0) {
      await 쉬기(300);
      continue;
    }
    줄.sort((p, q) => p.떨어짐 - q.떨어짐);
    const 악마 = 줄[Math.floor(막힌수 / 4) % Math.min(3, 줄.length)];
    const 자리들 = Array.from({ length: 8 }, (_, i): 자리 => [악마.곳[0] + Math.cos((i * Math.PI) / 4) * 칸수, 악마.곳[1] + Math.sin((i * Math.PI) / 4) * 칸수]);
    자리들.sort((p, q) => 거리(나, p) - 거리(나, q));
    const [x, z] = 자리들[막힌수 % 4];
    const 감 = await 걸어가기(game, x, z, 3, 0.4, true);
    if (감.막힘 !== undefined) 막힌수++;
    마지막 = `${악마.주소} 까지 ${악마.떨어짐.toFixed(2)} · (${x.toFixed(1)}, ${z.toFixed(1)}) ${감.닿음 ? '도착' : 감.막힘 !== undefined ? '막힘' : '가는 중'}`;
  }
}

export async function 보스가나올때까지(game: GameDriver, 한도초 = 90): Promise<string | null> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 보스 = (await 악마주소들(game)).find((주소) => 보스이름.test(주소));
    if (보스 !== undefined) return 보스;
    if (Date.now() >= 끝) return null;
    await 쉬기(300);
  }
}

export async function 보스5칸앞으로가기(game: GameDriver): Promise<void> {
  const 보스 = await 보스가나올때까지(game, 30);
  if (보스 === null) return;
  const [bx, bz] = await 위치(game, 보스);
  const [x, z] = await 위치(game);
  const 길이 = Math.hypot(x - bx, z - bz) || 1;
  await 걸어가기(game, bx + ((x - bx) / 길이) * 5, bz + ((z - bz) / 길이) * 5, 10, 0.5, true);
}

export async function 폭탄던져기절보기(game: GameDriver, 악마: string): Promise<boolean> {
  await 바라보기(game, 악마);
  await game.key('Q', { duration: 0.1 });
  const 끝 = Date.now() + 3000;
  while (Date.now() < 끝) {
    const 값 = await 칸읽기(game, 악마, 'MonsterAI.IsStunned');
    if (값 === 'true') return true;
    if (값 === null) return false;
  }
  return false;
}

export async function 맞을때까지폭탄던져기절시키기(game: GameDriver, 첫악마: string, 다시칸수 = 5, 번수 = 3): Promise<string | null> {
  let 악마 = 첫악마;
  for (let 번 = 0; 번 < 번수; 번++) {
    if (번 > 0) {
      if (!(await 폭탄쿨이풀릴때까지(game))) throw new Error(`폭탄이 ${번}번 빗나간 뒤 쿨타임이 안 풀린다`);
      악마 = await 악마앞칸수로가기(game, 다시칸수, 60);
    }
    if (await 폭탄던져기절보기(game, 악마)) return 악마;
  }
  return null;
}

export async function 맞을때까지폭탄던져기절보기(game: GameDriver, 첫악마: string, 다시칸수 = 7, 번수 = 3): Promise<boolean> {
  return (await 맞을때까지폭탄던져기절시키기(game, 첫악마, 다시칸수, 번수)) !== null;
}

export async function 악마가기절중인가(game: GameDriver, 악마: string): Promise<boolean> {
  return (await 칸읽기(game, 악마, 'MonsterAI.IsStunned')) === 'true';
}

export async function 악마앞으로가기(game: GameDriver, 악마: string, 붙음 = 1.6, 한도초 = 4): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    const 곳 = await 살아있는위치(game, 악마);
    if (곳 === null) return false;
    if (거리(await 위치(game), 곳) <= 붙음) {
      await 바라보기(game, 악마);
      return true;
    }
    await 걸어가기(game, 곳[0], 곳[1], 0.6, 붙음 * 0.9, true);
  }
  return false;
}

export async function 악마한대치기(game: GameDriver, 악마: string): Promise<{ 체력앞: number; 체력뒤: number; 공격력: number }> {
  const 공격력 = Number(await game.get(고양이, 'PlayerStatus.Data.AttackDamage'));
  const 체력앞 = Number(await game.get(악마, 'MonsterNetworkHP.HP.Value'));
  await game.key('Z');
  const 끝 = Date.now() + 1500;
  let 체력뒤 = 체력앞;
  while (Date.now() < 끝 && 체력뒤 === 체력앞) {
    const 값 = await 칸읽기(game, 악마, 'MonsterNetworkHP.HP.Value');
    체력뒤 = 값 === null ? 0 : Number(값);
  }
  return { 체력앞, 체력뒤, 공격력 };
}

const 심은자리 = new Map<string, [number, number]>();

export async function 자리에심기(game: GameDriver, x: number, z: number, 종류: string): Promise<string | null> {
  심은자리.set(종류, [x, z]);
  const 못심음: string[] = [];
  for (const [dx, dz] of [[0, 0], [-1.5, 0], [0, -1.5], [1.5, 0], [0, 1.5]]) {
    await 걸어가기(game, x + dx, z + dz, 8, 0.3, true);
    try {
      await 제자리심기(game, 종류);
      return 켜진식물(game, 종류);
    } catch (오류) {
      못심음.push(`${x + dx},${z + dz}: ${(오류 as Error).message}`);
    }
  }
  throw new Error(`${x},${z} 와 주변 1.5칸 네 곳 모두 ${종류} 를 못 심었다 (${못심음.join(' / ')})`);
}

export async function 새판에심기(game: GameDriver, 식물셋: string[], 종류: string, x: number, z: number, 레벨 = 1): Promise<void> {
  await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: 식물셋, 맵: '소심한 눈사람' });
  await 무적켜기(game);
  await game.setupCall('/Player(Clone)', 'PlayerStatus.AddMeatNum', [200]);
  await 자리에심기(game, x, z, 종류);
  if (레벨 > 1) await 식물키우기(game, 종류, 레벨);
}

export async function 세계수자리(game: GameDriver): Promise<[number, number]> {
  const 끝 = new Map<string, { 번: number; 주소: string }>();
  for (const 점 of await game.findAll("//*[contains(@name,'WayPoint')]")) {
    const 맞음 = /WayPoint(\d+)_(\d+)$/.exec(점.path);
    if (맞음 === null) continue;
    const 앞 = 끝.get(맞음[1]);
    if (앞 === undefined || Number(맞음[2]) > 앞.번) 끝.set(맞음[1], { 번: Number(맞음[2]), 주소: 점.path });
  }
  if (끝.size === 0) throw new Error('악마 길 끝 WayPoint 가 없어 세계수 자리를 못 정한다');
  const 자리들: [number, number][] = [];
  for (const { 주소 } of 끝.values()) 자리들.push(await 위치(game, 주소));
  return [자리들.reduce((a, p) => a + p[0], 0) / 자리들.length, 자리들.reduce((a, p) => a + p[1], 0) / 자리들.length];
}

export async function 악마모이면심기(game: GameDriver, 식물셋: string[], 종류: string, x: number, z: number, 모임: { 기준?: 자리; 반경: number; 수: number }, 레벨 = 1): Promise<void> {
  await 판들어가기(game, { 캐릭터: 캐릭터.루미, 식물: 식물셋, 맵: '소심한 눈사람' });
  await 무적켜기(game);
  await game.setupCall('/Player(Clone)', 'PlayerStatus.AddMeatNum', [200]);
  await 걸어가기(game, x, z, 8, 0.3, true);
  const 기준 = 모임.기준 ?? (await 세계수자리(game));
  const 끝 = Date.now() + 120_000;
  while ((await 표본(game)).filter((m) => 거리([m.x, m.z], 기준) <= 모임.반경).length < 모임.수) {
    if (Date.now() >= 끝) throw new Error(`120초 동안 (${기준.join(', ')}) ${모임.반경}칸 안에 악마가 ${모임.수}마리 모이지 않았다`);
    await 쉬기(200);
  }
  await 자리에심기(game, x, z, 종류);
  if (레벨 > 1) await 식물키우기(game, 종류, 레벨);
}

export async function 식물능력치(game: GameDriver, 종류: string, 칸: string): Promise<number> {
  const 식물 = await 종류식물(game, 종류);
  if (식물 === null) throw new Error(`${종류} 가 심겨 있지 않다`);
  return Number(await game.get(식물.주소, `PlantStatus.TypeData.${칸}`));
}

export async function 식물살려두기(game: GameDriver, 종류: string): Promise<void> {
  const 곳 = 심은자리.get(종류);
  if (곳 === undefined) throw new Error(`${종류} 를 심은 자리가 없다`);
  const 식물 = await 종류식물(game, 종류);
  if (식물 !== null) {
    const 값 = await 식물값(game, 식물.주소);
    if (값.체력 >= 값.최대체력 * 0.5) return;
    await 식물에붙기(game, 식물);
    await game.key('F', { duration: 0.3 });
    await 쉬기(500);
  }
  await 자리에심기(game, 곳[0], 곳[1], 종류);
}

export async function 종류식물(game: GameDriver, 종류: string): Promise<식물줄 | null> {
  return (await 심긴식물(game)).find((p) => p.주소.includes(`/${종류}_Level`)) ?? null;
}

export async function 보스마법까지기다리기(game: GameDriver, 식물: string, 한도초 = 90): Promise<boolean> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 값 = await 칸읽기(game, 식물, 'PlantAI.m_IsStunMarked');
    if (값 === 'true') return true;
    if (값 === null || Date.now() >= 끝) return false;
    await 쉬기(300);
  }
}

export async function 튜토리얼행동까지(game: GameDriver, 단계: string, 한도초 = 150): Promise<void> {
  await game.waitFor('/TutorialDirector', { timeoutMs: 120_000 });
  await 튜토리얼진행(game, 단계, 한도초);
  if ((await 튜단계(game)).국면 === 'Card') await 카드넘기기(game, 1);
}

export async function 식물옆으로가기(game: GameDriver, 종류?: string): Promise<boolean> {
  const 식물 = 종류 === undefined ? await 가까운식물(game) : await 종류식물(game, 종류);
  if (식물 === undefined || 식물 === null) return false;
  await 식물에붙기(game, 식물);
  return 식물에닿았나(game);
}

export async function 식물에닿았나(game: GameDriver): Promise<boolean> {
  const 닿음 = await 닿은식물(game);
  return 닿음 !== 'null' && 닿음 !== '';
}

export async function 가까운식물체력(game: GameDriver): Promise<number> {
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('가까운 식물이 없다');
  return (await 식물값(game, 식물.주소)).체력;
}

export async function 가까운식물레벨(game: GameDriver): Promise<number> {
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('가까운 식물이 없다');
  return (await 식물값(game, 식물.주소)).레벨;
}

export async function 종류식물레벨(game: GameDriver, 종류: string): Promise<number> {
  const 식물 = await 종류식물(game, 종류);
  if (식물 === null) throw new Error(`${종류} 가 심겨 있지 않다`);
  return (await 식물값(game, 식물.주소)).레벨;
}

export async function 식물머리글(game: GameDriver, 칸: 'LevelText' | 'MeatText'): Promise<string> {
  const 주소 = `//*[@name='PlantUI(Clone)']//*[@name='${칸}']`;
  await game.waitFor(주소, { timeoutMs: 10_000 });
  return 태그뗀(await game.text(주소));
}

export async function C키로먹이기(game: GameDriver, 누름초 = 0.6): Promise<{ 체력늘음: number; 고기줄음: number }> {
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('먹일 식물이 없다');
  const 체력앞 = (await 식물값(game, 식물.주소)).체력;
  const 고기앞 = await 고기수(game);
  await game.key('C', { duration: 누름초 });
  await 쉬기(400);
  const 지금 = (await 가까운식물(game)) ?? 식물;
  return { 체력늘음: Math.round(((await 식물값(game, 지금.주소)).체력 - 체력앞) * 1000) / 1000, 고기줄음: 고기앞 - (await 고기수(game)) };
}

export async function 곁에서기다려체력읽기(game: GameDriver, 초: number): Promise<number> {
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('곁에 둘 식물이 없다');
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) await 쉬기(500);
  return (await 식물값(game, 식물.주소)).체력;
}

export async function 회수로늘어난고기(game: GameDriver): Promise<number> {
  const 앞 = await 고기수(game);
  await game.key('F', { duration: 0.3 });
  const 끝 = Date.now() + 3000;
  for (;;) {
    const 지금 = await 고기수(game);
    if (지금 !== 앞) return 지금 - 앞;
    if (Date.now() >= 끝) return 0;
    await 쉬기(100);
  }
}

export async function 쓰인고기재기(game: GameDriver, 목표레벨: number): Promise<number> {
  const 식물 = await 가까운식물(game);
  if (식물 === undefined) throw new Error('키울 식물이 없다');
  const 앞 = await 고기수(game);
  const 시작 = (await 식물값(game, 식물.주소)).레벨;
  await 식물에붙기(game, 식물);
  for (let i = 0; i < 40; i++) {
    const 지금 = (await 가까운식물(game)) ?? 식물;
    if ((await 식물값(game, 지금.주소)).레벨 >= 목표레벨) break;
    if (!(await 식물에닿았나(game))) await 식물에붙기(game, 지금);
    await game.key('C', { duration: 0.6 });
    await 쉬기(400);
  }
  const 뒤레벨 = (await 식물값(game, ((await 가까운식물(game)) ?? 식물).주소)).레벨;
  if (뒤레벨 < 목표레벨) throw new Error(`레벨 ${목표레벨} 까지 못 키웠다 (시작 ${시작} · 지금 ${뒤레벨})`);
  return 앞 - (await 고기수(game));
}

export async function 식물키우기(game: GameDriver, 종류: string, 목표레벨: number): Promise<number> {
  const 식물 = await 종류식물(game, 종류);
  if (식물 === null) throw new Error(`${종류} 가 심겨 있지 않다`);
  await 식물에붙기(game, 식물);
  for (let i = 0; i < 40; i++) {
    const 지금 = await 종류식물(game, 종류);
    if (지금 === null) throw new Error(`${종류} 가 사라졌다`);
    const 레벨 = (await 식물값(game, 지금.주소)).레벨;
    if (레벨 >= 목표레벨) return 레벨;
    if (!(await 식물에닿았나(game))) await 식물에붙기(game, 지금);
    await game.key('C', { duration: 0.6 });
    await 쉬기(400);
  }
  throw new Error(`${종류} 를 레벨 ${목표레벨} 까지 못 키웠다`);
}

export async function 튜토리얼결과제목(game: GameDriver): Promise<string> {
  return (await 결과창보기(game, '튜토리얼')).결과;
}

export async function 세계수체력(game: GameDriver): Promise<number> {
  return Number(await game.get('/Lumikantle', 'Lumikantle.LumikantleHP.Value'));
}

export async function 같은터짐에줄어든수(game: GameDriver, 한도초 = 90): Promise<number> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 가장많이 = 0;
  let 앞 = await 표본(game);
  while (Date.now() < 끝) {
    await 쉬기(150);
    const 뒤 = await 표본(game);
    가장많이 = Math.max(가장많이, 맞은주소들(앞, 뒤).length);
    if (가장많이 >= 2) return 가장많이;
    앞 = 뒤;
  }
  return 가장많이;
}

export async function 사거리안에악마가모일때까지(game: GameDriver, 종류: string, 최소: number, 한도초 = 60): Promise<number> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 식물 = await 종류식물(game, 종류);
    if (식물 === null) return 0;
    const 사거리 = Number(await game.get(식물.주소, 'PlantStatus.TypeData.AttackRange'));
    const 수 = (await 표본(game)).filter((m) => 거리([m.x, m.z], [식물.x, 식물.z]) <= 사거리).length;
    if (수 >= 최소 || Date.now() >= 끝) return 수;
    await 쉬기(200);
  }
}

async function 느림표본(game: GameDriver, 식물: 식물줄, 사거리: number): Promise<느림줄[]> {
  const 줄: 느림줄[] = [];
  for (const 주소 of await 악마주소들(game)) {
    const 곳 = await 살아있는위치(game, 주소);
    if (곳 === null || 거리(곳, [식물.x, 식물.z]) > 사거리) continue;
    const 느림 = await 칸읽기(game, 주소, 'MonsterAI.IsSlowed');
    if (느림 !== null) 줄.push({ 주소, 느려짐: 느림 === 'true', 단계: Number(await 칸읽기(game, 주소, 'MonsterAI.SlowLevel')) });
  }
  return 줄;
}

export async function 여럿앞에서새로느려진수(game: GameDriver, 종류: string, 최소 = 2, 한도초 = 60): Promise<{ 안느린앞: number; 새로느려짐: number; 단계: number }> {
  const 끝 = Date.now() + 한도초 * 1000;
  const 표본읽기 = async (): Promise<느림줄[]> => {
    const 식물 = await 종류식물(game, 종류);
    if (식물 === null) throw new Error(`${종류} 식물이 사라져 사거리 안 악마를 못 본다`);
    return 느림표본(game, 식물, Number(await game.get(식물.주소, 'PlantStatus.TypeData.AttackRange')));
  };
  let 앞 = await 표본읽기();
  for (;;) {
    const 뒤 = await 표본읽기();
    const 안느린 = 앞.filter((m) => !m.느려짐);
    const 새로들 = 뒤.filter((n) => n.느려짐 && 안느린.some((m) => m.주소 === n.주소));
    const 새로 = 새로들.length;
    if ((새로 > 0 && 안느린.length >= 최소) || Date.now() >= 끝) return { 안느린앞: 안느린.length, 새로느려짐: 새로, 단계: Math.max(0, ...새로들.map((n) => n.단계)) };
    앞 = 뒤;
  }
}

export async function 느린것과안느린것이섞일때까지(game: GameDriver, 종류: string, 한도초 = 60): Promise<느림줄[]> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 식물 = await 종류식물(game, 종류);
    if (식물 === null) return [];
    const 사거리 = Number(await game.get(식물.주소, 'PlantStatus.TypeData.AttackRange'));
    const 줄 = await 느림표본(game, 식물, 사거리);
    if ((줄.some((m) => m.느려짐) && 줄.some((m) => !m.느려짐)) || Date.now() >= 끝) return 줄;
    await 쉬기(200);
  }
}

export async function 다음공격으로느려진모양(game: GameDriver, 종류: string, 앞: 느림줄[], 한도초 = 20): Promise<{ 새로느려짐: number; 더느려짐: number; 안느린채: number }> {
  const 끝 = Date.now() + 한도초 * 1000;
  for (;;) {
    const 식물 = await 종류식물(game, 종류);
    if (식물 === null) break;
    const 사거리 = Number(await game.get(식물.주소, 'PlantStatus.TypeData.AttackRange'));
    const 뒤 = await 느림표본(game, 식물, 사거리);
    const 새로 = 앞.filter((m) => !m.느려짐 && 뒤.some((n) => n.주소 === m.주소 && n.느려짐)).length;
    const 더 = 앞.filter((m) => m.느려짐 && 뒤.some((n) => n.주소 === m.주소 && n.단계 > m.단계)).length;
    if (새로 + 더 > 0) return { 새로느려짐: 새로, 더느려짐: 더, 안느린채: 앞.filter((m) => !m.느려짐 && 뒤.some((n) => n.주소 === m.주소 && !n.느려짐)).length };
    if (Date.now() >= 끝) break;
    await 쉬기(200);
  }
  return { 새로느려짐: 0, 더느려짐: 0, 안느린채: 0 };
}

async function 독걸린악마(game: GameDriver): Promise<string | null> {
  for (const 주소 of await 악마주소들(game)) {
    if (Number((await 칸읽기(game, 주소, 'MonsterAI.CurPoisonTime')) ?? 0) > 0) return 주소;
  }
  return null;
}

export async function 독지속피해(game: GameDriver, 한도초 = 60): Promise<{ 대상있음: boolean; 줄어든횟수: number; 줄어든양: number }> {
  const 끝 = Date.now() + 한도초 * 1000;
  while ((await 독걸린악마(game)) !== null && Date.now() < 끝) await 쉬기(300);
  let 대상: string | null = null;
  while (대상 === null && Date.now() < 끝) {
    대상 = await 독걸린악마(game);
    if (대상 === null) await 쉬기(150);
  }
  if (대상 === null) return { 대상있음: false, 줄어든횟수: 0, 줄어든양: 0 };
  let 앞 = Number(await 칸읽기(game, 대상, 'MonsterNetworkHP.HP.Value'));
  let 횟수 = 0;
  let 양 = 0;
  const 시작 = Date.now();
  while (Date.now() - 시작 < 12_000) {
    await 쉬기(250);
    const 체력 = await 칸읽기(game, 대상, 'MonsterNetworkHP.HP.Value');
    if (체력 === null) {
      if (앞 > 0) {
        횟수++;
        양 += 앞;
      }
      break;
    }
    if (Number(체력) < 앞) {
      횟수++;
      양 += 앞 - Number(체력);
      앞 = Number(체력);
    }
    if (Number((await 칸읽기(game, 대상, 'MonsterAI.CurPoisonTime')) ?? 0) <= 0) break;
  }
  return { 대상있음: true, 줄어든횟수: 횟수, 줄어든양: 양 };
}

type 표적줄 = 표본줄 & { 표적: boolean };

async function 별똥별표본(game: GameDriver): Promise<표적줄[]> {
  const 줄: 표적줄[] = [];
  for (const m of await 표본(game)) {
    const 표적 = await 칸읽기(game, m.주소, 'MonsterAI.IsDoomedBySniper');
    if (표적 !== null) 줄.push({ ...m, 표적: 표적 === 'true' });
  }
  return 줄;
}

async function 길점들(game: GameDriver): Promise<[number, number][][]> {
  const 길 = new Map<string, { 번: number; 자리: [number, number] }[]>();
  for (const 점 of await game.findAll("//*[contains(@name,'WayPoint')]")) {
    const 맞음 = /WayPoint(\d+)_(\d+)$/.exec(점.path);
    if (맞음 === null) continue;
    const 줄 = 길.get(맞음[1]) ?? [];
    줄.push({ 번: Number(맞음[2]), 자리: await 위치(game, 점.path) });
    길.set(맞음[1], 줄);
  }
  return [...길.values()].map((줄) => 줄.sort((a, b) => a.번 - b.번).map((p) => p.자리));
}

const 선분거리 = (p: 자리, a: 자리, b: 자리): number => {
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const 길이 = dx * dx + dz * dz;
  const t = 길이 === 0 ? 0 : Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / 길이));
  return 거리(p, [a[0] + t * dx, a[1] + t * dz]);
};

async function 남은길(game: GameDriver, 악마: { 주소: string; x: number; z: number }, 길들: [number, number][][]): Promise<number> {
  const 번 = await 칸읽기(game, 악마.주소, 'MonsterAI.WayPointIndex');
  if (번 === null) return Infinity;
  const 다음 = Math.max(1, Number(번));
  const 자리값: 자리 = [악마.x, 악마.z];
  let 붙음최소 = Infinity;
  let 답 = Infinity;
  for (const 점들 of 길들) {
    const 끝번 = Math.min(다음, 점들.length) - 1;
    const 앞점 = 끝번 > 0 ? 점들[끝번 - 1]! : 점들[0]!;
    const 붙음 = 선분거리(자리값, 앞점, 점들[끝번]!);
    if (붙음 >= 붙음최소) continue;
    붙음최소 = 붙음;
    답 = 거리(자리값, 점들[끝번]!);
    for (let k = 끝번; k < 점들.length - 1; k++) 답 += 거리(점들[k]!, 점들[k + 1]!);
  }
  return 답;
}

export async function 첫피해보기(game: GameDriver, 한도초 = 90): Promise<{ 맞은수: number; 식물과거리: number; 세계수순위: number; 악마수: number }> {
  const 끝 = Date.now() + 한도초 * 1000;
  const 별 = await 종류식물(game, 'Sniper');
  let 앞 = await 별똥별표본(game);
  const 새표적 = (줄: 표적줄[]) => 줄.filter((m) => m.표적 && !앞.some((n) => n.주소 === m.주소 && n.표적));
  while (Date.now() < 끝) {
    await 쉬기(150);
    const 뒤 = await 별똥별표본(game);
    const 처음 = 새표적(뒤);
    if (처음.length > 0) {
      await 쉬기(300);
      const 이어 = 새표적(await 별똥별표본(game)).filter((m) => !처음.some((n) => n.주소 === m.주소));
      const 맞음 = [...처음, ...이어];
      const 길들 = await 길점들(game);
      const 남음 = new Map<string, number>();
      for (const m of [...뒤, ...맞음]) if (!남음.has(m.주소)) 남음.set(m.주소, await 남은길(game, m, 길들));
      const 첫 = [...맞음].sort((a, b) => 남음.get(a.주소)! - 남음.get(b.주소)!)[0]!;
      return {
        맞은수: 맞음.length,
        식물과거리: 별 === null ? NaN : 거리([첫.x, 첫.z], [별.x, 별.z]),
        세계수순위: 뒤.filter((m) => 남음.get(m.주소)! < 남음.get(첫.주소)!).length + 1,
        악마수: 뒤.length,
      };
    }
    앞 = 뒤;
  }
  return { 맞은수: 0, 식물과거리: NaN, 세계수순위: -1, 악마수: 0 };
}
