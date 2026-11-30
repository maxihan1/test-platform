import type { GameDriver } from '@platform/kit';

import { 로비로 } from './cat.helper.js';
import { 맵으로 } from './map.helper.js';
import { 메인으로 } from './tutorial-step.helper.js';
import { 걸어가기, 거리, 바닥고기, 쉬기, 악마들, 오른쪽보기, 위치, 스테이지로, 심긴식물, 심기, 장면, 판상태, type 식물 } from './stage.helper.js';

const 수 = async (game: GameDriver, 곳: string, 칸: string) => Number(await game.get(곳, 칸).catch(() => NaN));
const 둘 = (n: number) => Number(n.toFixed(2));

export async function 들어가기(game: GameDriver, 맵: string) {
  if ((await game.findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])).length > 0) {
    await game.key('F');
    await 쉬기(400);
  }
  if ((await 장면(game)) === 'Tutorial') await 메인으로(game);
  if ((await 장면(game)) === 'MainMenu') return (await 맵으로(game, 맵)).판;
  if ((await 장면(game)) !== 'CharSelectLocal') await 로비로(game);
  return 스테이지로(game, 맵);
}

async function 가까운식물(game: GameDriver, 자리: [number, number]): Promise<식물 | null> {
  const 모두 = await 심긴식물(game);
  모두.sort((a, b) => 거리(자리, [a.x, a.z]) - 거리(자리, [b.x, b.z]));
  return 모두[0] ?? null;
}

async function 웨이브까지(game: GameDriver, 한도초 = 40) {
  const 한도 = Date.now() + 한도초 * 1000;
  while (Date.now() < 한도 && !(await 판상태(game)).웨이브.startsWith('1/')) await 쉬기(500);
}

export async function 유령중반빠르기(game: GameDriver, 기다림초 = 25, 재는초 = 3) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 재중: { 못들어감: `장면 ${판.장면}` } };
  await 웨이브까지(game);
  await 쉬기(기다림초 * 1000);
  const 앞 = await 악마들(game);
  const 앞때 = Date.now();
  await 쉬기(재는초 * 1000);
  const 뒤 = await 악마들(game);
  const 걸린 = (Date.now() - 앞때) / 1000;
  const 움직임 = 앞.flatMap((a) => {
    const b = 뒤.find((x) => x.주소 === a.주소);
    return b ? [거리([a.x, a.z], [b.x, b.z]) / 걸린] : [];
  }).filter((v) => v > 1).sort((a, b) => a - b);
  const 가운데 = 움직임[Math.floor(움직임.length / 2)] ?? NaN;
  return { 재중: { 수: 움직임.length, 가운데: 둘(가운데), 반쯤: Math.round(가운데 * 2) / 2, 열넘음: String(움직임.length >= 10) } };
}

export async function 식물죽음재기(game: GameDriver, 심을: [number, number] = [16.8, 29.9], 설자리: [number, number] = [16.2, 37.5], 누를초 = 4) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  if (판.자리 === null) return { 재죽: { 못들어감: `장면 ${판.장면}` } };
  await 걸어가기(game, 심을[0], 심을[1], 6, 0.4);
  const 심음 = await 심기(game, 0);
  await 쉬기(400);
  const p = await 가까운식물(game, 심을);
  if (!심음.심음 || p === null) return { 재죽: { 못심음: true } };
  await 걸어가기(game, 설자리[0], 설자리[1], 8, 0.5);
  await game.key('UpArrow', { duration: 0.05 });
  await 웨이브까지(game);
  const 결과: Record<string, unknown> = { 종류: p.종류 };
  const 몰림한도 = Date.now() + 70000;
  let 곁수 = 0;
  while (Date.now() < 몰림한도) {
    const 나 = await 위치(game);
    곁수 = (await 악마들(game)).filter((a) => 거리([a.x, a.z], 나) < 3).length;
    if (곁수 >= 2) break;
    await 쉬기(500);
  }
  const 처치앞 = (await 판상태(game)).처치;
  await game.keyDown('Z');
  try {
    await 쉬기(누를초 * 1000);
  } finally {
    await game.keyUp('Z');
  }
  const Z늘음 = (await 판상태(game)).처치 - 처치앞;
  결과.Z = { 곁수, 늘음: Z늘음, 둘넘게: String(Z늘음 >= 2) };
  let 영때: number | null = null;
  let 사라짐 = false;
  const 끝 = Date.now() + 150000;
  while (Date.now() < 끝) {
    const 남 = (await 심긴식물(game)).some((q) => 거리([q.x, q.z], [p.x, p.z]) < 0.5);
    if (!남) {
      사라짐 = true;
      break;
    }
    const hp = await 수(game, p.주소, 'PlantStatus.CurHP.Value');
    if (영때 === null && hp <= 0.001) 영때 = Date.now();
    await 쉬기(500);
  }
  결과.죽음 = { 영봄: String(영때 !== null), 사라짐: String(사라짐), 영뒤초: 영때 === null ? -1 : Math.round((Date.now() - 영때) / 1000) };
  return { 재죽: 결과 };
}

export async function 심고만(game: GameDriver, 심을: [number, number] = [16.8, 29.9], 맵 = '소심한 눈사람', 장넘김 = 0) {
  const 판 = await 들어가기(game, 맵);
  if (판.자리 === null) return { 재심: { 못들어감: `장면 ${판.장면}` } };
  await 걸어가기(game, 심을[0], 심을[1], 6, 0.4);
  const 심음 = await 심기(game, 장넘김);
  await 쉬기(400);
  const p = await 가까운식물(game, 심을);
  return { 재심: { 심음: String(심음.심음 && p !== null), 종류: p?.종류 ?? null, 웨이브: (await 판상태(game)).웨이브 } };
}

export async function Z누르기(game: GameDriver, 설자리: [number, number] = [16.2, 37.5], 누를초 = 4, 기다림초 = 40, 최소곁 = 2) {
  await 걸어가기(game, 설자리[0], 설자리[1], 8, 0.5);
  await game.key('UpArrow', { duration: 0.05 });
  const 한도 = Date.now() + 기다림초 * 1000;
  let 곁수 = 0;
  while (Date.now() < 한도) {
    const 나 = await 위치(game);
    곁수 = (await 악마들(game)).filter((a) => 거리([a.x, a.z], 나) < 3).length;
    if (곁수 >= 최소곁) break;
    await 쉬기(400);
  }
  if (곁수 < 최소곁) return { 재Z대기: { 곁수 } };
  const 처치앞 = (await 판상태(game)).처치;
  await game.keyDown('Z');
  try {
    await 쉬기(누를초 * 1000);
  } finally {
    await game.keyUp('Z');
  }
  const 늘음 = (await 판상태(game)).처치 - 처치앞;
  return { 재Z: { 곁수, 늘음, 둘넘게: String(늘음 >= 2) } };
}

export async function 식물지켜보기(game: GameDriver, 심을: [number, number] = [16.8, 29.9], 초 = 50) {
  const p = await 가까운식물(game, 심을);
  if (p === null || 거리([p.x, p.z], 심을) > 1.5) return { 재죽대기: { 식물: '없음' } };
  let 영때: number | null = null;
  let 마지막 = NaN;
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    const 남 = (await 심긴식물(game)).some((q) => 거리([q.x, q.z], [p.x, p.z]) < 0.5);
    if (!남) return { 재죽: { 영봄: String(영때 !== null), 사라짐: 'true', 마지막체력: 둘(마지막) } };
    마지막 = await 수(game, p.주소, 'PlantStatus.CurHP.Value');
    if (영때 === null && 마지막 <= 0.001) 영때 = Date.now();
    await 쉬기(500);
  }
  return { 재죽대기: { 체력: 둘(마지막), 영봄: String(영때 !== null), 장면: await 장면(game) } };
}

export async function Z다가가누르기(game: GameDriver, 누를초 = 6, 기다림초 = 45) {
  const 한도 = Date.now() + 기다림초 * 1000;
  while (Date.now() < 한도) {
    const 나 = await 위치(game);
    const 악 = (await 악마들(game)).sort((a, b) => 거리([a.x, a.z], 나) - 거리([b.x, b.z], 나))[0];
    if (악 !== undefined && (await 판상태(game)).웨이브.startsWith('1/')) {
      const 간 = await 걸어가기(game, 악.x, 악.z, 6, 1.2);
      const 처치앞 = (await 판상태(game)).처치;
      await game.keyDown('Z');
      try {
        await 쉬기(누를초 * 1000);
      } finally {
        await game.keyUp('Z');
      }
      const 늘음 = (await 판상태(game)).처치 - 처치앞;
      return { 재Z2: { 닿음: String(간.닿음), 늘음, 둘넘게: String(늘음 >= 2) } };
    }
    await 쉬기(500);
  }
  return { 재Z대기: { 못봄: 'true' } };
}

export async function 유령지금빠르기(game: GameDriver, 기다림초 = 25, 재는초 = 3) {
  await 웨이브까지(game, 30);
  await 쉬기(기다림초 * 1000);
  const 앞 = await 악마들(game);
  const 앞때 = Date.now();
  await 쉬기(재는초 * 1000);
  const 뒤 = await 악마들(game);
  const 걸린 = (Date.now() - 앞때) / 1000;
  const 움직임 = 앞.flatMap((a) => {
    const b = 뒤.find((x) => x.주소 === a.주소);
    return b ? [거리([a.x, a.z], [b.x, b.z]) / 걸린] : [];
  }).filter((v) => v > 1).sort((a, b) => a - b);
  const 가운데 = 움직임[Math.floor(움직임.length / 2)] ?? NaN;
  return { 재중: { 수: 움직임.length, 가운데: 둘(가운데), 반쯤: Math.round(가운데 * 2) / 2, 열넘음: String(움직임.length >= 10) } };
}

export async function 맵만(game: GameDriver) {
  const 판 = await 들어가기(game, '소심한 눈사람');
  return { 재맵: { 장면: 판.장면, 웨이브: (await 판상태(game)).웨이브 } };
}

export async function 먹이며쏨재기(game: GameDriver, 심을: [number, number] = [16.8, 29.9], 누를초 = 3, 기다림초 = 40) {
  const p = await 가까운식물(game, 심을);
  if (p === null) return { 재먹쏨대기: { 식물: '없음' } };
  await 걸어가기(game, p.x - 1.3, p.z, 5, 0.35);
  await 오른쪽보기(game);
  const 한도 = Date.now() + 기다림초 * 1000;
  let 곁 = 0;
  while (Date.now() < 한도) {
    곁 = (await 악마들(game)).filter((a) => 거리([a.x, a.z], [p.x, p.z]) < 7).length;
    if (곁 >= 1) break;
    await 쉬기(400);
  }
  if (곁 === 0) return { 재먹쏨대기: { 곁: 0 } };
  const 씨앗 = async () => ((await game.findAll("//*[contains(@name,'BlasterProjectile(Clone)')]").catch(() => [])) as { active?: false }[]).filter((o) => o.active !== false).length;
  let 최대 = 0;
  let 먹임 = 'false';
  await game.keyDown('C');
  try {
    const 끝 = Date.now() + 누를초 * 1000;
    while (Date.now() < 끝) {
      최대 = Math.max(최대, await 씨앗());
      if (먹임 === 'false' && String(await game.get(p.주소, 'PlantStatus.IsBeingFed').catch(() => '')).toLowerCase() === 'true') 먹임 = 'true';
      await 쉬기(150);
    }
  } finally {
    await game.keyUp('C');
  }
  return { 재먹쏨: { 종류: p.종류, 곁, 먹임, 씨앗최대: 최대, 먹이며쏨: String(먹임 === 'true' && 최대 > 0) } };
}

export async function 묶음재기(game: GameDriver, 기다림초 = 40) {
  const 한도 = Date.now() + 기다림초 * 1000;
  let 고기들 = await 바닥고기(game);
  while (Date.now() < 한도 && 고기들.length < 3) {
    await 쉬기(1000);
    고기들 = await 바닥고기(game);
  }
  if (고기들.length < 2) return { 재묶대기: { 바닥: 고기들.length } };
  const 이웃 = (g: [number, number]) => 고기들.filter((h) => 거리(g, h) < 1.5).length;
  const g = [...고기들].sort((a, b) => 이웃(b) - 이웃(a))[0]!;
  const 덩이 = 고기들.filter((h) => 거리(g, h) < 1.5);
  await 걸어가기(game, g[0], g[1] - 3, 6, 0.4);
  const 고기수 = async () => (await 판상태(game)).고기 ?? NaN;
  const 시작고기 = await 고기수();
  let 앞거리 = NaN;
  let 뒤거리 = NaN;
  let 앞 = 거리(await 위치(game), g);
  for (let i = 0; i < 40; i++) {
    await game.key('UpArrow', { duration: 0.04 });
    await 쉬기(120);
    const 지금 = 거리(await 위치(game), g);
    if ((await 고기수()) > 시작고기) {
      앞거리 = 앞;
      뒤거리 = 지금;
      break;
    }
    앞 = 지금;
  }
  await 쉬기(800);
  const 늘음 = (await 고기수()) - 시작고기;
  return { 재묶: { 덩이수: 덩이.length, 늘음, 앞거리: 둘(앞거리), 뒤거리: 둘(뒤거리), 여럿한꺼번: String(덩이.length >= 2 && 늘음 >= 2) } };
}

export async function 더심기(game: GameDriver, 자리들: [number, number][] = [[13.8, 31.4], [22.9, 32.1]]) {
  const 됨: string[] = [];
  for (const [x, z] of 자리들) {
    await 걸어가기(game, x, z, 6, 0.4);
    됨.push(String((await 심기(game, 0)).심음));
    await 쉬기(300);
  }
  return { 재더: { 됨: 됨.join(','), 식물수: (await 심긴식물(game)).length } };
}

export async function 씨앗대상재기(game: GameDriver, 초 = 45) {
  const 앞: Map<string, { t: string; x: number; z: number }> = new Map();
  const 식물들 = (await 심긴식물(game)).map((q) => [q.x, q.z] as [number, number]);
  let 바뀜 = 0;
  let 읽기 = 0;
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    const 모두 = ((await game.findAll("//*[contains(@name,'BlasterProjectile(Clone)')]").catch(() => [])) as { path: string; id?: string; active?: false }[]).filter((o) => o.active !== false);
    const 지금 = new Set<string>();
    for (const o of 모두) {
      const 열쇠 = o.id ?? o.path;
      지금.add(열쇠);
      const t = String(await game.get(o.path, 'BlasterProjectile.m_TargetNetworkObjectId').catch(() => ''));
      const 자 = await 위치(game, o.path).catch(() => null);
      읽기 += 1;
      if (자 === null || t === '') continue;
      const 전 = 앞.get(열쇠);
      const 이어짐 = 전 !== undefined && 거리([전.x, 전.z], 자) < 1.5 && Math.min(...식물들.map((q) => 거리(q, 자))) > 1.2;
      if (전 !== undefined && 이어짐 && 전.t !== t && t !== '0') 바뀜 += 1;
      앞.set(열쇠, { t, x: 자[0], z: 자[1] });
    }
    for (const k of [...앞.keys()]) if (!지금.has(k)) 앞.delete(k);
    await 쉬기(60);
  }
  return { 재씨2: { 읽기, 바뀜, 바뀜봄: String(바뀜 >= 1) } };
}

export async function Z돌며누르기(game: GameDriver, 설자리: [number, number] = [17.0, 27.5], 누를초 = 6, 기다림초 = 50) {
  await 걸어가기(game, 설자리[0], 설자리[1], 8, 0.5);
  const 한도 = Date.now() + 기다림초 * 1000;
  let 곁수 = 0;
  while (Date.now() < 한도) {
    const 나 = await 위치(game);
    곁수 = (await 악마들(game)).filter((a) => 거리([a.x, a.z], 나) < 3).length;
    if (곁수 >= 1) break;
    await 쉬기(400);
  }
  if (곁수 < 1) return { 재Z대기: { 곁수 } };
  const 처치앞 = (await 판상태(game)).처치;
  await game.keyDown('Z');
  try {
    const 끝 = Date.now() + 누를초 * 1000;
    while (Date.now() < 끝) {
      const 나 = await 위치(game);
      const 악 = (await 악마들(game)).sort((a, b) => 거리([a.x, a.z], 나) - 거리([b.x, b.z], 나))[0];
      if (악 !== undefined && 거리([악.x, 악.z], 나) < 3) {
        const dx = 악.x - 나[0];
        const dz = 악.z - 나[1];
        await game.key(Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? 'RightArrow' : 'LeftArrow') : dz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.03 });
      }
      await 쉬기(250);
    }
  } finally {
    await game.keyUp('Z');
  }
  const 늘음 = (await 판상태(game)).처치 - 처치앞;
  return { 재Z3: { 곁수, 늘음, 둘넘게: String(늘음 >= 2) } };
}

export async function 원거리쏨재기(game: GameDriver, 심을: [number, number], 초 = 50) {
  const p = await 가까운식물(game, 심을);
  if (p === null || 거리([p.x, p.z], 심을) > 2) return { 재원대기: { 식물: '없음' } };
  const 한도 = Date.now() + 초 * 1000;
  let 곁초 = 0;
  let 앞체력 = await 수(game, p.주소, 'PlantStatus.CurHP.Value');
  let 앞때 = Date.now();
  let 곁줄음 = 0;
  while (Date.now() < 한도) {
    await 쉬기(1000);
    const 원거리 = (await 악마들(game)).filter((a) => /RangeDevil/.test(a.주소) && 거리([a.x, a.z], [p.x, p.z]) < 8).length;
    const hp = await 수(game, p.주소, 'PlantStatus.CurHP.Value');
    const 지난 = (Date.now() - 앞때) / 1000;
    if (원거리 > 0) {
      곁초 += 지난;
      곁줄음 += 앞체력 - hp;
    }
    앞체력 = hp;
    앞때 = Date.now();
  }
  if (곁초 < 3) return { 재원대기: { 곁초: 둘(곁초) } };
  const 초당 = 곁줄음 / 곁초;
  return { 재원: { 곁초: 둘(곁초), 초당: 둘(초당), 저절로만: String(초당 < 0.08) } };
}

export async function 불꽃같이재기(game: GameDriver, 꽃자리: [number, number], 초 = 50) {
  const p = await 가까운식물(game, 꽃자리);
  if (p === null || 거리([p.x, p.z], 꽃자리) > 2) return { 재같대기: { 식물: '없음' } };
  const 체력 = new Map<string, number>();
  const 같이: { 수: number; 사이: number }[] = [];
  let 읽기 = 0;
  const 끝 = Date.now() + 초 * 1000;
  while (Date.now() < 끝) {
    const 곁 = (await 악마들(game)).filter((a) => 거리([a.x, a.z], [p.x, p.z]) < 8);
    const 맞음: [number, number][] = [];
    for (const a of 곁) {
      const hp = await 수(game, a.주소, 'MonsterNetworkHP.HP.Value');
      const 전 = 체력.get(a.주소);
      if (전 !== undefined && hp < 전 - 0.5) 맞음.push([a.x, a.z]);
      체력.set(a.주소, hp);
    }
    if (곁.length > 0) 읽기 += 1;
    if (맞음.length >= 2) 같이.push({ 수: 맞음.length, 사이: 둘(Math.max(...맞음.flatMap((m) => 맞음.map((n) => 거리(m, n))))) });
  }
  if (읽기 < 3) return { 재같대기: { 읽기 } };
  return { 재같: { 종류: p.종류, 읽기, 같이수: 같이.length, 같이맞음: String(같이.length >= 1), 최대수: Math.max(0, ...같이.map((x) => x.수)), 사이들: 같이.slice(0, 5).map((x) => x.사이).join(',') } };
}
