import type { GameDriver } from '@platform/kit';

import { 걸어가기, 쉬기, 심긴식물, 판상태, type 식물 } from './stage.helper.js';

async function 식물읽기(game: GameDriver, 식: 식물) {
  const 읽 = async (칸: string) => Number(await game.get(식.주소, `PlantStatus.${칸}`).catch(() => NaN));
  return `${식.종류}L${식.레벨}@${식.x.toFixed(1)},${식.z.toFixed(1)} 체력${(await 읽('CurHP.Value')).toFixed(3)}/${await 읽('MaxHP')} 소모${await 읽('HPConsumeSpeed')}`;
}

export async function 만렙체력재기(game: GameDriver, 초 = 20, 사이ms = 2000) {
  const 처음 = await 심긴식물(game);
  const 줄: string[] = [];
  const 대상 = 처음[0];
  if (!대상) return { 식물없음: true };
  await 걸어가기(game, 대상.x, 대상.z + 1.2, 8, 0.3);
  await game.key('DownArrow', { duration: 0.06 });
  for (let i = 0; i < 25; i++) {
    const 지금 = (await 심긴식물(game)).find((p) => Math.hypot(p.x - 대상.x, p.z - 대상.z) < 0.5);
    if ((지금?.레벨 ?? 0) >= 5 || (await 판상태(game)).고기 < 1) break;
    await game.key('C');
    await 쉬기(600);
  }
  const 시작 = Date.now();
  while (Date.now() - 시작 < 초 * 1000) {
    const 상태 = await 판상태(game);
    const 글 = [];
    for (const 식 of await 심긴식물(game)) 글.push(await 식물읽기(game, 식));
    줄.push(`${((Date.now() - 시작) / 1000).toFixed(1)}s 나무${상태.세계수} 고기${상태.고기} ${글.join(' | ')}`);
    if (상태.끝) break;
    await 쉬기(사이ms);
  }
  return { 줄 };
}

export async function 만렙먹이(game: GameDriver, 번 = 3) {
  const 다큰 = (await 심긴식물(game)).find((p) => p.레벨 >= 5);
  if (!다큰) return { 다큰없음: true };
  await 걸어가기(game, 다큰.x, 다큰.z + 1.2, 8, 0.3);
  await game.key('DownArrow', { duration: 0.06 });
  const 앞 = (await 판상태(game)).고기;
  const 줄: string[] = [];
  for (let i = 0; i < 번; i++) {
    await game.key('C');
    await 쉬기(700);
    줄.push(`${i + 1} 고기${(await 판상태(game)).고기} ${await 식물읽기(game, 다큰)}`);
  }
  return { 앞고기: 앞, 줄 };
}

async function 값들(game: GameDriver, 주소: string) {
  const 칸 = ['Level', 'ShotNum', 'Damage', 'AttackTime', 'AttackRange', 'TargetNum'];
  const 글: string[] = [];
  for (const c of 칸) 글.push(`${c}=${await game.get(주소, `PlantStatus.TypeData.${c}`).catch(() => '?')}`);
  return 글.join(' ');
}

export async function 성장값재기(game: GameDriver, 자리: [number, number] = [24.9, 28.3], 목표레벨 = 3, 탄이름 = 'Projectile', 셀초 = 6, 넘김 = 0) {
  const 줄: string[] = [];
  const 앞 = (await 심긴식물(game)).length;
  await 걸어가기(game, 자리[0], 자리[1], 8, 0.3);
  await game.key('DownArrow', { duration: 0.06 });
  for (let i = 0; i < 3 && (await 심긴식물(game)).length === 앞; i++) {
    await game.key('X');
    await 쉬기(700);
    if (i === 0) for (let e = 0; e < 넘김; e++) {
      await game.key('E');
      await 쉬기(300);
    }
  }
  for (let 레벨 = 1; 레벨 <= 목표레벨; 레벨++) {
    const 나 = (await game.get('/Player(Clone)', 'Transform.position')) as number[];
    const 식 = (await 심긴식물(game)).filter((p) => Math.hypot(p.x - Number(나[0]), p.z - Number(나[2])) < 2.5).sort((a, b) => Math.hypot(a.x - Number(나[0]), a.z - Number(나[2])) - Math.hypot(b.x - Number(나[0]), b.z - Number(나[2])))[0];
    if (!식) {
      줄.push(`L${레벨} 식물 없음`);
      break;
    }
    const 탄 = new Set<string>();
    const 끝 = Date.now() + 셀초 * 1000;
    while (Date.now() < 끝) {
      for (const o of (await game.findAll(`//*[contains(@name,'${탄이름}')]`).catch(() => [])) as { id?: string; path: string }[]) 탄.add(o.id ?? o.path);
      await 쉬기(150);
    }
    줄.push(`${식.종류}L${식.레벨} ${await 값들(game, 식.주소)} ${셀초}초동안탄${탄.size} 고기${(await 판상태(game)).고기}`);
    if (레벨 === 목표레벨) break;
    for (let i = 0; i < 12; i++) {
      const 지금 = (await 심긴식물(game)).find((p) => Math.hypot(p.x - 식.x, p.z - 식.z) < 0.5);
      if ((지금?.레벨 ?? 0) > 식.레벨 || (await 판상태(game)).고기 < 1) break;
      await game.key('C');
      await 쉬기(600);
    }
  }
  return 줄;
}

export async function 종류키우기(game: GameDriver, 종류: string, 목표레벨 = 3) {
  const 줄: string[] = [];
  for (let 단계 = 0; 단계 < 목표레벨; 단계++) {
    const 식 = (await 심긴식물(game)).find((p) => p.종류 === 종류);
    if (!식) {
      줄.push(`${종류} 없음`);
      break;
    }
    줄.push(`${식.종류}L${식.레벨} ${await 값들(game, 식.주소)} 먹이칸${await game.get(식.주소, 'PlantStatus.TypeData.MaxMeatnum').catch(() => '?')} 고기${(await 판상태(game)).고기}`);
    if (식.레벨 >= 목표레벨) break;
    await 걸어가기(game, 식.x, 식.z + 1.2, 6, 0.3);
    await game.key('DownArrow', { duration: 0.06 });
    for (let i = 0; i < 12; i++) {
      const 지금 = (await 심긴식물(game)).find((p) => p.종류 === 종류);
      if ((지금?.레벨 ?? 0) > 식.레벨 || (await 판상태(game)).고기 < 1) break;
      await game.key('C');
      await 쉬기(600);
    }
  }
  return 줄;
}

async function 아래보기(game: GameDriver, 한도ms = 800) {
  const 끝 = Date.now() + 한도ms;
  await game.keyDown('DownArrow');
  try {
    for (;;) {
      const y = Number(((await game.get('/Player(Clone)', 'Transform.eulerAngles')) as number[])[1]);
      if ((y >= 155 && y <= 205) || Date.now() >= 끝) return y;
    }
  } finally {
    await game.keyUp('DownArrow');
  }
}

export async function 심고키우기(game: GameDriver, 자리: [number, number], 넘김 = 0, 목표레벨 = 3) {
  const 줄: string[] = [];
  const 앞 = new Set((await 심긴식물(game)).map((p) => p.주소));
  await 걸어가기(game, 자리[0], 자리[1], 8, 0.3);
  줄.push(`방향${(await 아래보기(game)).toFixed(0)}`);
  await game.key('X');
  await 쉬기(600);
  for (let e = 0; e < 넘김; e++) {
    await game.key('E');
    await 쉬기(300);
  }
  await game.key('X');
  await 쉬기(800);
  const 새 = (await 심긴식물(game)).find((p) => !앞.has(p.주소));
  if (!새) return [...줄, `안심김 고기${(await 판상태(game)).고기}`];
  const 종류 = 새.종류;
  for (let 단계 = 0; 단계 < 목표레벨; 단계++) {
    const 식 = (await 심긴식물(game)).find((p) => p.종류 === 종류 && Math.hypot(p.x - 새.x, p.z - 새.z) < 0.6);
    if (!식) break;
    줄.push(`${식.종류}L${식.레벨}@${식.x.toFixed(1)},${식.z.toFixed(1)} ${await 값들(game, 식.주소)} 먹이칸${await game.get(식.주소, 'PlantStatus.TypeData.MaxMeatnum').catch(() => '?')} 고기${(await 판상태(game)).고기}`);
    if (식.레벨 >= 목표레벨) break;
    await 걸어가기(game, 식.x, 식.z + 1.2, 5, 0.3);
    await 아래보기(game);
    for (let i = 0; i < 10; i++) {
      const 지금 = (await 심긴식물(game)).find((p) => p.종류 === 종류 && Math.hypot(p.x - 새.x, p.z - 새.z) < 0.6);
      if ((지금?.레벨 ?? 0) > 식.레벨 || (await 판상태(game)).고기 < 1) break;
      await game.key('C');
      await 쉬기(500);
    }
  }
  return 줄;
}

export async function 골라심고키우기(game: GameDriver, 자리: [number, number], 원하는: string, 목표레벨 = 3) {
  const 줄: string[] = [];
  const 앞 = new Set((await 심긴식물(game)).map((p) => p.주소));
  await 걸어가기(game, 자리[0], 자리[1], 8, 0.3);
  await 아래보기(game);
  await game.key('X');
  await 쉬기(600);
  const 본: string[] = [];
  for (let i = 0; i < 6; i++) {
    const 미 = ((await game.findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])) as { path: string }[]).map((o) => o.path.split('/').pop() ?? '');
    본.push(미.join('+') || '-');
    if (미.some((n) => n.startsWith(원하는))) break;
    await game.key('E');
    await 쉬기(400);
  }
  줄.push(`카드 ${본.join(' → ')}`);
  await game.key('X');
  await 쉬기(800);
  const 새 = (await 심긴식물(game)).find((p) => !앞.has(p.주소));
  if (!새) return [...줄, `안심김 고기${(await 판상태(game)).고기}`];
  for (let 단계 = 0; 단계 < 목표레벨; 단계++) {
    const 식 = (await 심긴식물(game)).find((p) => p.종류 === 새.종류 && Math.hypot(p.x - 새.x, p.z - 새.z) < 0.6);
    if (!식) break;
    줄.push(`${식.종류}L${식.레벨} ${await 값들(game, 식.주소)} 먹이칸${await game.get(식.주소, 'PlantStatus.TypeData.MaxMeatnum').catch(() => '?')} 고기${(await 판상태(game)).고기}`);
    if (식.레벨 >= 목표레벨) break;
    await 걸어가기(game, 식.x, 식.z + 1.2, 5, 0.3);
    await 아래보기(game);
    for (let i = 0; i < 10; i++) {
      const 지금 = (await 심긴식물(game)).find((p) => p.종류 === 새.종류 && Math.hypot(p.x - 새.x, p.z - 새.z) < 0.6);
      if ((지금?.레벨 ?? 0) > 식.레벨 || (await 판상태(game)).고기 < 1) break;
      await game.key('C');
      await 쉬기(500);
    }
  }
  return 줄;
}
