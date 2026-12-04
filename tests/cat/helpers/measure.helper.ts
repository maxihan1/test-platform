import type { GameDriver } from '@platform/kit';

import { 걸어가기, 쉬기, 위치 } from './move.helper.js';
import { 고기수, 미리보기, 식물값, 식물에붙기, 카드닫기, 판정 } from './plant.helper.js';
import { 악마들 } from './fight.helper.js';

const 반올림 = (n: number) => Math.round(n * 100) / 100;

async function 카드열기(game: GameDriver, 카드번호: number) {
  await 카드닫기(game);
  await game.key('X');
  await 쉬기(600);
  for (let i = 0; i < 카드번호; i++) {
    await game.key('E');
    await 쉬기(300);
  }
  return 미리보기(game);
}

async function 식물주소(game: GameDriver, 종류: string, 레벨: number): Promise<string | null> {
  const 모두 = (await game.findAll(`/PooledObjectsRoot/${종류}_Level${레벨}/*`).catch(() => [])) as { path: string }[];
  return 모두.find((p) => p.path.endsWith('(Clone)'))?.path ?? null;
}

export async function 자리판정재기(game: GameDriver, 선자리: [number, number], 보는쪽: string, 막는묶음: string, 카드번호 = 0, 보는초 = 4.5) {
  await 카드닫기(game);
  const 감 = await 걸어가기(game, 선자리[0], 선자리[1], 20, 0.3, true);
  if (보는쪽 !== '') await game.key(보는쪽, { duration: 0.05 });
  await 쉬기(300);
  const 미 = await 카드열기(game, 카드번호);
  if (미 === null) return { 막는묶음, 못함: '미리보기가 안 뜸', 도착: 감.자리 };
  await 쉬기(보는초 * 1000);
  const 미자리 = await 위치(game, 미).catch(() => [NaN, NaN] as [number, number]);
  return { 막는묶음, 닿음: 감.닿음, 도착: 감.자리.map(반올림), 미리보기: 미.split('/').pop(), 미리보기자리: 미자리.map(반올림), 판정: await 판정(game, 미) };
}

async function 겹친것(game: GameDriver, 미: string) {
  const 줄: string[] = [];
  for (let i = 0; i < 4; i++) {
    const v = String(await game.get(미, `PlantPreview.m_Overlaps[${i}]`).catch(() => 'null'));
    if (v !== 'null' && v !== '') 줄.push(v.replace(/ \(UnityEngine\.\w+\)$/, ''));
  }
  return 줄;
}

export async function 막힌자리심기(game: GameDriver, 선자리: [number, number], 보는쪽: string, 막는묶음: string, 카드번호 = 0, 경유: [number, number][] = []) {
  await 카드닫기(game);
  for (const [x, z] of 경유) await 걸어가기(game, x, z, 15, 0.5, true);
  const 감 = await 걸어가기(game, 선자리[0], 선자리[1], 25, 0.3, true);
  if (보는쪽 !== '') await game.key(보는쪽, { duration: 0.05 });
  await 쉬기(300);
  const 미 = await 카드열기(game, 카드번호);
  if (미 === null) return { 막는묶음: 막는묶음 === '빈땅' ? '빈땅실패' : 막는묶음, 못함: '미리보기가 안 뜸', 도착: 감.자리 };
  await 쉬기(500);
  const 미자리 = await 위치(game, 미).catch(() => [NaN, NaN] as [number, number]);
  const 판 = await 판정(game, 미);
  const 겹침 = await 겹친것(game, 미);
  const 고기앞 = await 고기수(game);
  await game.key('X');
  await 쉬기(1000);
  const 고기뒤 = await 고기수(game);
  await 카드닫기(game);
  await 쉬기(2600);
  const 이름표 = `${막는묶음 === '빈땅' && 고기뒤 === 고기앞 ? '빈땅실패' : 막는묶음}@${고기앞}`;
  return { 막는묶음: 이름표, 닿음: 감.닿음, 도착: 감.자리.map(반올림), 미리보기자리: 미자리.map(반올림), 판정: 판, 겹침, 고기앞, 고기뒤, 끝고기: await 고기수(game) };
}

export async function 비용재기(game: GameDriver, 후보: [number, number][], 종류 = 'Poisoner', 카드번호 = 0, 빈자리막는묶음 = '없음') {
  let 심은자리: [number, number] | null = null;
  let 심기앞 = NaN;
  let 심기뒤 = NaN;
  const 시도: unknown[] = [];
  for (const [x, z] of 후보) {
    const 감 = await 걸어가기(game, x, z, 12, 0.3, true);
    const 미 = await 카드열기(game, 카드번호);
    if (미 === null) {
      시도.push({ 도착: 감.자리.map(반올림), 못함: '미리보기 없음' });
      continue;
    }
    const 판 = await 판정(game, 미);
    시도.push({ 도착: 감.자리.map(반올림), 판정: 판 });
    if (판.IsPlantable !== 'true') continue;
    심기앞 = await 고기수(game);
    await game.key('X');
    await 쉬기(1000);
    심기뒤 = await 고기수(game);
    심은자리 = 감.자리;
    break;
  }
  await 카드닫기(game);
  const 일 = await 식물주소(game, 종류, 1);
  if (심은자리 === null || 일 === null) return { 못함: '못 심음', 시도 };
  const [px, pz] = await 위치(game, 일);
  await 식물에붙기(game, { x: px, z: pz });
  const 먹이앞 = await 고기수(game);
  const 처음 = await 식물값(game, 일);
  let 이 = await 식물주소(game, 종류, 2);
  const 시작 = Date.now();
  await game.keyDown('C');
  try {
    while (이 === null && Date.now() - 시작 < 8000) {
      이 = await 식물주소(game, 종류, 2);
    }
  } finally {
    await game.keyUp('C');
  }
  await 쉬기(400);
  const 먹이뒤 = await 고기수(game);
  if (이 === null) return { 못함: '레벨 2 가 안 됨', 시도, 심기앞, 심기뒤, 먹이앞, 먹이뒤, 처음 };
  const 이값 = await 식물값(game, 이);
  const [qx, qz] = await 위치(game, 이);
  await 식물에붙기(game, { x: qx, z: qz });
  const 회수앞 = await 고기수(game);
  await game.key('F', { duration: 0.3 });
  await 쉬기(1500);
  const 회수뒤 = await 고기수(game);
  const 남음 = await 식물주소(game, 종류, 2);
  const 빈자리 = await 자리판정재기(game, 심은자리, '', 빈자리막는묶음, 카드번호);
  return { 시도, 심기앞, 심기뒤, 먹이앞, 먹이뒤, 레벨2먹은: 이값.먹은고기, 처음, 회수앞, 회수뒤, 회수뒤식물남음: 남음 !== null, ...빈자리 };
}

export async function 빈땅찾아심기(game: GameDriver, 후보: [number, number][], 카드번호 = 0) {
  const 본: unknown[] = [];
  for (const 자리 of 후보) {
    await 카드닫기(game);
    const 감 = await 걸어가기(game, 자리[0], 자리[1], 12, 0.4, true);
    const 미 = await 카드열기(game, 카드번호);
    if (미 === null) continue;
    await 쉬기(400);
    const 판 = await 판정(game, 미);
    const 미자리 = (await 위치(game, 미).catch(() => [NaN, NaN] as [number, number])).map(반올림);
    본.push({ 도착: 감.자리.map(반올림), 미리보기자리: 미자리, 심기: 판.IsPlantable });
    if (판.IsPlantable !== 'true') continue;
    const 고기앞 = await 고기수(game);
    await game.key('X');
    await 쉬기(1000);
    const 고기뒤 = await 고기수(game);
    await 카드닫기(game);
    await 쉬기(2600);
    return { 막는묶음: `${고기뒤 < 고기앞 ? '빈땅' : '빈땅실패'}@${고기앞}`, 미리보기자리: 미자리, 판정: 판, 고기앞, 고기뒤, 끝고기: await 고기수(game), 본 };
  }
  await 카드닫기(game);
  return { 막는묶음: '빈땅못찾음', 본 };
}

export async function 한대치기(game: GameDriver, 기다림초 = 40) {
  const 끝 = Date.now() + 기다림초 * 1000;
  let 들 = await 악마들(game);
  while (들.length === 0 && Date.now() < 끝) {
    await 쉬기(1000);
    들 = await 악마들(game);
  }
  if (들.length === 0) return { 못함: '악마 없음' };
  const 나 = await 위치(game);
  const 대상 = 들.sort((a, b) => Math.hypot(a.x - 나[0], a.z - 나[1]) - Math.hypot(b.x - 나[0], b.z - 나[1]))[0];
  const 캐릭터 = String(await game.get('/Player(Clone)', 'PlayerStatus.Data').catch(() => '?')).split(' ')[0];
  const 공격력 = Number(await game.get('/Player(Clone)', 'PlayerStatus.Data.AttackDamage').catch(() => NaN));
  for (let i = 0; i < 6; i++) {
    const [mx, mz] = await 위치(game, 대상.주소).catch(() => [NaN, NaN] as [number, number]);
    const 지금 = await 위치(game);
    if (Math.hypot(mx - 지금[0], mz - 지금[1]) <= 1.4) break;
    await 걸어가기(game, mx, mz, 3, 1.2, true);
  }
  const [mx, mz] = await 위치(game, 대상.주소);
  const 지금 = await 위치(game);
  const dx = mx - 지금[0];
  const dz = mz - 지금[1];
  await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.08 });
  const 체력앞 = Number(await game.get(대상.주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
  const 누른때 = Date.now();
  await game.key('Z');
  let 체력뒤 = 체력앞;
  let 바뀐ms = -1;
  while (Date.now() - 누른때 < 1500) {
    체력뒤 = Number(await game.get(대상.주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
    if (체력뒤 !== 체력앞) {
      바뀐ms = Date.now() - 누른때;
      break;
    }
  }
  return { 캐릭터, 공격력, 악마: 대상.주소.split('/').pop(), 거리: 반올림(Math.hypot(dx, dz)), 체력앞, 체력뒤, 준피해: 체력앞 - 체력뒤, 바뀐ms };
}

export async function 폭탄쿨보기(game: GameDriver, 던진뒤초 = 0.5) {
  const 앞쿨 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN));
  await game.key('Q', { duration: 0.1 });
  await 쉬기(던진뒤초 * 1000);
  const 쿨 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN));
  const 글자 = await game.text("//*[@name='BombCoolText']").catch(() => '');
  return { 던진뒤초, 앞쿨: 반올림(앞쿨), 쿨: 반올림(쿨), 글자 };
}
