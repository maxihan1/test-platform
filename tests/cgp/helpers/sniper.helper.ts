import type { GameDriver } from '@platform/kit';

import { 식물셋 } from './learn.helper.js';
import { 결과읽기, 캐릭터선택으로 } from './play.helper.js';
import { 거리, 걸어가기, 더, 바닥고기, 쉬기, 스테이지로, 식물체력, 심긴식물, 악마들, 위치, 장면, 판상태, type 식물 } from './stage.helper.js';

const 이름글 = async (game: GameDriver) => ((await game.find('//*[@name=nametext]').catch(() => null)) as { text?: string } | null)?.text ?? null;
const 맵제목 = async (game: GameDriver) => (((await 더(game).findAll('//*[@name=MapTitleText]').catch(() => [])) as { text?: string; active?: false }[]).find((o) => o.active !== false)?.text) ?? null;
const 칸안내 = async (game: GameDriver) => ((await 더(game).findAll('//*[@name=Plants]').catch(() => [])) as { active?: false }[]).some((o) => o.active !== false);

export async function 고양이칸맵(game: GameDriver, 고양이: string, 식물들: string[] | null) {
  const 들어감 = await 캐릭터선택으로(game);
  if (들어감.장면 !== 'CharSelectLocal') return { 됐다: false, 들어감 };
  for (let i = 0; i < 3 && ((await 맵제목(game)) !== null || (await 칸안내(game))); i++) {
    await game.key('Escape');
    await 쉬기(900);
  }
  if ((await 장면(game)) !== 'CharSelectLocal') return { 됐다: false, 장면: await 장면(game) };
  if ((await 이름글(game)) === null) {
    await game.key('Tab');
    await 쉬기(600);
  }
  for (let i = 0; i < 3 && (await 이름글(game)) !== 고양이; i++) {
    await game.key('E');
    await 쉬기(700);
  }
  const 고른 = await 이름글(game);
  if (고른 !== null) {
    await game.key('Tab');
    await 쉬기(500);
  }
  if (고른 !== 고양이) return { 됐다: false, 고른 };
  if (!(await 칸안내(game))) {
    await game.key('Return');
    await 쉬기(1000);
  }
  const 칸 = 식물들 === null ? [] : await 식물셋(game, 식물들, 0, 0);
  for (const 키들 of [['DownArrow', 'Return'], ['Return'], ['DownArrow', 'Return']]) {
    if ((await 맵제목(game)) !== null) break;
    for (const 키 of 키들) {
      await game.key(키);
      await 쉬기(500);
    }
    for (let i = 0; i < 6 && (await 맵제목(game)) === null; i++) await 쉬기(500);
  }
  return { 됐다: (await 맵제목(game)) !== null, 고른, 칸, 맵: await 맵제목(game) };
}

const 미리보기들 = async (game: GameDriver) => ((await 더(game).findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])) as { path: string; active?: false }[]).filter((o) => o.active !== false).map((o) => o.path);

async function 미리보기닫기(game: GameDriver) {
  for (let i = 0; i < 2 && (await 미리보기들(game)).length > 0; i++) {
    await game.key('F');
    await 쉬기(400);
  }
}

async function 별꽃심기(game: GameDriver, 종류 = 'Sniper'): Promise<{ 심음: boolean; 자리: [number, number] | null }> {
  if ((await 미리보기들(game)).length === 0) {
    await game.key('X');
    for (let i = 0; i < 8 && (await 미리보기들(game)).length === 0; i++) await 쉬기(200);
  }
  for (let i = 0; i < 4 && !(await 미리보기들(game)).some((p) => p.includes(종류)); i++) {
    await game.key('E');
    await 쉬기(350);
  }
  const 미리 = (await 미리보기들(game)).find((p) => p.includes(종류));
  if (!미리) {
    await 미리보기닫기(game);
    return { 심음: false, 자리: null };
  }
  const 처음 = await 위치(game);
  for (const [dx, dz] of [[0, 0], [1.2, 0], [-1.2, 0], [0, 1.2], [0, -1.2]]) {
    if (dx !== 0 || dz !== 0) await 걸어가기(game, 처음[0] + dx, 처음[1] + dz, 2.5, 0.4);
    await 쉬기(250);
    if (String(await game.get(미리, 'PlantPreview.IsPlantable').catch(() => 'false')) !== 'true') continue;
    const 앞 = (await 판상태(game)).고기;
    await game.key('X');
    for (let i = 0; i < 6; i++) {
      await 쉬기(200);
      if ((await 판상태(game)).고기 < 앞) return { 심음: true, 자리: await 위치(game) };
    }
  }
  await 미리보기닫기(game);
  return { 심음: false, 자리: null };
}

async function 먹이기(game: GameDriver, p: 식물, 누름초: number) {
  const 곳: [number, number, string][] = [[-1.3, 0, 'RightArrow'], [1.3, 0, 'LeftArrow'], [0, 1.3, 'DownArrow'], [0, -1.3, 'UpArrow']];
  for (const [dx, dz, 키] of 곳) {
    if (!(await 걸어가기(game, p.x + dx, p.z + dz, 4, 0.35)).닿음) continue;
    await game.key(키, { duration: 0.06 });
    const 앞 = (await 판상태(game)).고기;
    await game.key('C', { duration: 누름초 });
    await 쉬기(300);
    return { 닿음: true, 앞, 뒤: (await 판상태(game)).고기 };
  }
  return { 닿음: false, 앞: NaN, 뒤: NaN };
}

export type 별꽃설정 = { 자리: [number, number][]; 키울레벨: number; 먹일선: number; 줍기상자: [number, number, number, number]; 막기원?: [number, number, number]; 처음거쳐?: [number, number][]; 막기먼저?: number; 칠번?: number; 막기상자?: [number, number, number, number]; 서자리?: [number, number]; 길목?: [number, number][]; 웨이브전키우기?: boolean; 누르기?: number; 서반경?: number; 종류?: string; 폭탄만?: boolean };

let 막기쉼 = 0;
async function 곁악마들(game: GameDriver, 화면반경 = 420): Promise<{ 주소: string; x: number; z: number }[]> {
  const 나 = (await game.find('/Player(Clone)').catch(() => null)) as { x?: number; y?: number } | null;
  const 모두 = (await 더(game).findAll("//*[contains(@name,'Monster')]").catch(() => [])) as { path: string; x?: number; y?: number }[];
  const 고른 = 모두.filter((o) => /(Monster\w*|_Boss\w*|MiddleBoss\w*)\(Clone\)(\[\d+\])?$/.test(o.path) && !/Effect/.test(o.path) && (!나 || Math.hypot((o.x ?? 1e5) - (나.x ?? 960), (o.y ?? 1e5) - (나.y ?? 540)) < 화면반경));
  const 목록: { 주소: string; x: number; z: number }[] = [];
  for (const o of 고른.slice(0, 12)) {
    const 자리 = await 위치(game, o.path).catch(() => null);
    if (자리) 목록.push({ 주소: o.path, x: 자리[0], z: 자리[1] });
  }
  return 목록;
}
async function 길로가기(game: GameDriver, 설정: 별꽃설정, 곳: [number, number]) {
  const 길목 = 설정.길목 ?? [];
  let 나 = await 위치(game);
  for (let n = 0; n < 6 && 거리(나, 곳) > 1; n++) {
    const 바로 = await 걸어가기(game, 곳[0], 곳[1], 3, 0.6);
    if (바로.닿음) return 바로;
    나 = 바로.자리;
    const 다음 = 길목.filter((w) => 거리(w, 나) > 1).sort((a, b) => 거리(나, a) + 거리(a, 곳) - 거리(나, b) - 거리(b, 곳))[0];
    if (!다음) return 바로;
    await 걸어가기(game, 다음[0], 다음[1], 3, 0.6);
    나 = await 위치(game);
  }
  return { 닿음: 거리(나, 곳) <= 1, 자리: 나 };
}
async function 막기(game: GameDriver, 설정: 별꽃설정, 나: [number, number], 최소 = 1): Promise<string | null> {
  const 원 = 설정.막기원;
  if (!원 || Date.now() < 막기쉼) return null;
  if (설정.누르기 && 설정.서자리) {
    const 곁 = (await 곁악마들(game)).filter((m) => 거리([m.x, m.z], 설정.서자리 as [number, number]) < (설정.서반경 ?? 3));
    if (곁.length < 최소) return null;
    if (거리(나, 설정.서자리) > 1) await 걸어가기(game, 설정.서자리[0], 설정.서자리[1], 2, 0.6);
    const 지금 = await 위치(game);
    곁.sort((a, b) => 거리(지금, [a.x, a.z]) - 거리(지금, [b.x, b.z]));
    const [vx, vz] = [곁[0].x - 지금[0], 곁[0].z - 지금[1]];
    await game.key(Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 'RightArrow' : 'LeftArrow') : vz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.05 });
    const 앞처치 = (await 판상태(game)).처치;
    let 폭탄 = 0;
    const 끝 = Date.now() + 설정.누르기 * 1000;
    let 빈때 = 0;
    if (!설정.폭탄만) await game.keyDown('Z');
    try {
      while (Date.now() < 끝) {
        const 둘레 = (await 곁악마들(game)).filter((m) => 거리([m.x, m.z], 설정.서자리 as [number, number]) < (설정.서반경 ?? 3));
        if (둘레.length === 0) {
          if (++빈때 >= 3) break;
          await 쉬기(250);
          continue;
        }
        빈때 = 0;
        const 여기 = await 위치(game);
        둘레.sort((a, b) => 거리(여기, [a.x, a.z]) - 거리(여기, [b.x, b.z]));
        const [ux, uz] = [둘레[0].x - 여기[0], 둘레[0].z - 여기[1]];
        await game.key(Math.abs(ux) > Math.abs(uz) ? (ux > 0 ? 'RightArrow' : 'LeftArrow') : uz > 0 ? 'UpArrow' : 'DownArrow', { duration: !설정.폭탄만 && 거리(여기, [둘레[0].x, 둘레[0].z]) > 1.8 ? 0.2 : 0.04 });
        const 쿨 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN));
        if ((설정.폭탄만 || 둘레.filter((m) => 거리([m.x, m.z], 여기) < 4).length >= 3) && !(쿨 > 0)) {
          await game.key('Q');
          폭탄++;
        }
        await 쉬기(150);
      }
    } finally {
      if (!설정.폭탄만) await game.keyUp('Z');
    }
    return `누름 곁${곁.length} 처치+${(await 판상태(game)).처치 - 앞처치} 폭탄${폭탄}`;
  }
  const 상자 = 설정.막기상자;
  const 앞악마 = (await 악마들(game)).filter((m) => 거리([m.x, m.z], [원[0], 원[1]]) < 원[2] && (!상자 || (m.x >= 상자[0] && m.x <= 상자[1] && m.z >= 상자[2] && m.z <= 상자[3])));
  if (앞악마.length < 최소) return null;
  앞악마.sort((a, b) => 거리(나, [a.x, a.z]) - 거리(나, [b.x, b.z]));
  const m = 앞악마[0];
  const 곳들 = ([[-1.2, 0], [1.2, 0], [0, -1.2], [0, 1.2]] as [number, number][]).map(([dx, dz]) => [m.x + dx, m.z + dz] as [number, number]).sort((a, b) => 거리(나, a) - 거리(나, b));
  let 간 = { 닿음: false, 자리: 나 };
  for (const 곳 of 곳들.slice(0, 2)) {
    간 = await 걸어가기(game, 곳[0], 곳[1], 2.5, 0.7);
    if (간.닿음) break;
  }
  if (거리(간.자리, [m.x, m.z]) > 2.6) {
    막기쉼 = Date.now() + 5000;
    return `막기 못감 ${m.x.toFixed(1)},${m.z.toFixed(1)} 나${간.자리.map((v) => v.toFixed(1)).join(',')}`;
  }
  const [vx, vz] = [m.x - 간.자리[0], m.z - 간.자리[1]];
  await game.key(Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 'RightArrow' : 'LeftArrow') : vz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.06 });
  let 폭탄 = '';
  if (앞악마.filter((a) => 거리([a.x, a.z], [m.x, m.z]) < 4).length >= 4) {
    await game.key('Q');
    폭탄 = ' Q';
  }
  for (let i = 0; i < (설정.칠번 ?? 6); i++) {
    await game.key('Z');
    await 쉬기(200);
  }
  return `막기 ${앞악마.length} ${m.x.toFixed(1)},${m.z.toFixed(1)}${폭탄}`;
}

export async function 별꽃지키기(game: GameDriver, 초: number, 설정: 별꽃설정) {
  const 시작 = Date.now();
  const 기록: string[] = [];
  const 못감 = new Map<string, number>();
  const 못심음 = new Map<number, number>();
  const 때 = () => ((Date.now() - 시작) / 1000).toFixed(0);
  let 앞나무 = NaN;
  while (Date.now() - 시작 < 초 * 1000) {
    const 상태 = await 판상태(game);
    if (상태.끝) break;
    if ((await game.find('//*[@name=CeremonyContinueGuide]').catch(() => null)) !== null) return { 이김: true, 기록: 기록.slice(-40) };
    if ((await 미리보기들(game)).length > 0) await 미리보기닫기(game);
    const 식물들 = (await 심긴식물(game)).filter((p) => p.종류 === (설정.종류 ?? 'Sniper'));
    const 체력: [식물, number][] = [];
    for (const p of 식물들) 체력.push([p, await 식물체력(game, p)]);
    체력.sort((a, b) => a[1] - b[1]);
    const 머리 = `${때()}s w${상태.웨이브} 남${상태.남은} 나무${상태.세계수} 고기${상태.고기} 처치${상태.처치} 별${식물들.map((p) => p.레벨).join('')}`;
    if (상태.세계수 < 앞나무) {
      const 곁 = (await 악마들(game)).filter((m) => 설정.막기원 && 거리([m.x, m.z], [설정.막기원[0], 설정.막기원[1]]) < 설정.막기원[2] + 4);
      기록.push(`${머리} 깎임 ${앞나무}→${상태.세계수} 곁${곁.map((m) => `${m.x.toFixed(1)},${m.z.toFixed(1)}`).slice(0, 4).join(' ')}`);
    }
    앞나무 = 상태.세계수;
    const 쓸수 = (k: string) => Date.now() - (못감.get(k) ?? 0) > 15_000;
    const 아주약한 = 체력.some(([p, r]) => r < 0.25 && 쓸수(p.주소));
    if (설정.막기먼저 !== undefined && !(아주약한 && 상태.고기 >= 2)) {
      const 막음 = await 막기(game, 설정, await 위치(game), 설정.막기먼저);
      if (막음) {
        기록.push(`${머리} ${막음}`);
        continue;
      }
    }
    const 약한 = 체력.find(([p, r]) => r < 설정.먹일선 && 쓸수(p.주소));
    if (약한 && 상태.고기 >= 2) {
      await 길로가기(game, 설정, [약한[0].x - 1.3, 약한[0].z]);
      const 먹 = await 먹이기(game, 약한[0], 0.6);
      if (!먹.닿음) 못감.set(약한[0].주소, Date.now());
      기록.push(`${머리} 살리기 ${약한[0].x.toFixed(1)},${약한[0].z.toFixed(1)} ${(약한[1] * 100).toFixed(0)}% 고기${먹.앞}→${먹.뒤}`);
      continue;
    }
    const 빈 = 설정.자리.findIndex((자리, i) => Date.now() - (못심음.get(i) ?? 0) > 25_000 && !식물들.some((p) => 거리([p.x, p.z], 자리) < 1.8));
    const 목표레벨 = 빈 < 0 ? 5 : 설정.키울레벨;
    const 키울 = [...식물들].sort((a, b) => a.레벨 - b.레벨).find((p) => p.레벨 < 목표레벨 && 쓸수(p.주소));
    const 첫둘 = 식물들.length < 2;
    if (상태.고기 >= 5 && 빈 >= 0 && (첫둘 || !키울)) {
      const [x, z] = 설정.자리[빈];
      await 미리보기닫기(game);
      const 간 = await 길로가기(game, 설정, [x, z]);
      const 심은 = 간.닿음 || 거리(간.자리, [x, z]) < 2.5 ? await 별꽃심기(game, 설정.종류 ?? 'Sniper') : { 심음: false, 자리: null };
      if (!심은.심음) 못심음.set(빈, Date.now());
      else if (심은.자리) 설정.자리[빈] = 심은.자리;
      기록.push(`${머리} 심기 ${x},${z} ${심은.심음 ? `심음 ${심은.자리?.map((v) => v.toFixed(1)).join(',')}` : 간.닿음 ? '안심김' : `못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}`}`);
      continue;
    }
    const 웨이브전 = 상태.웨이브.startsWith('0');
    if (키울 && 상태.고기 >= 4 && !(웨이브전 && 설정.웨이브전키우기 === false)) {
      await 길로가기(game, 설정, [키울.x - 1.3, 키울.z]);
      const 먹 = await 먹이기(game, 키울, 1.2);
      if (!먹.닿음) 못감.set(키울.주소, Date.now());
      const 뒤 = (await 심긴식물(game)).find((p) => 거리([p.x, p.z], [키울.x, 키울.z]) < 0.5);
      기록.push(`${머리} 키우기 L${키울.레벨}→L${뒤?.레벨 ?? '?'} ${키울.x.toFixed(1)},${키울.z.toFixed(1)} 고기${먹.앞}→${먹.뒤}`);
      continue;
    }
    const 상자 = 설정.줍기상자;
    const 나 = await 위치(game);
    const 고기들 = (await 바닥고기(game)).filter((g) => g[0] >= 상자[0] && g[0] <= 상자[1] && g[1] >= 상자[2] && g[1] <= 상자[3] && 쓸수(`고기${g[0].toFixed(0)},${g[1].toFixed(0)}`));
    if (고기들.length > 0) {
      const 더미 = (g: [number, number]) => 고기들.filter((h) => 거리(g, h) < 2).length;
      고기들.sort((a, b) => 거리(나, a) - 2 * 더미(a) - 거리(나, b) + 2 * 더미(b));
      const g = 고기들[0];
      const 앞 = 상태.고기;
      const 간 = await 걸어가기(game, g[0], g[1], 5, 0.8);
      if (!간.닿음) 못감.set(`고기${g[0].toFixed(0)},${g[1].toFixed(0)}`, Date.now());
      기록.push(`${머리} 줍기 ${g.map((v) => v.toFixed(1)).join(',')} 더미${더미(g)} 고기${앞}→${(await 판상태(game)).고기}${간.닿음 ? '' : ' 못감'}`);
      continue;
    }
    const 막음 = await 막기(game, 설정, 나);
    if (막음) {
      기록.push(`${머리} ${막음}`);
      continue;
    }
    if (설정.서자리 && 거리(나, 설정.서자리) > 1.2) {
      await 길로가기(game, 설정, 설정.서자리);
      continue;
    }
    await 쉬기(400);
  }
  const 상태 = await 판상태(game);
  const 결과글 = 상태.끝 ? await 결과읽기(game) : null;
  return { 이김: false, 결과글, 상태, 기록: 기록.slice(-40) };
}

export async function 별꽃판(game: GameDriver, 맵이름: string, 고양이: string, 식물들: string[] | null, 초: number, 설정: 별꽃설정) {
  const 준비 = await 고양이칸맵(game, 고양이, 식물들);
  if (!준비.됐다) return { 이김: false, 준비 };
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 이김: false, 준비, 판 };
  for (const [x, z] of 설정.처음거쳐 ?? []) await 걸어가기(game, x, z, 6, 0.6);
  const 지킴 = await 별꽃지키기(game, 초, 설정);
  return { ...지킴, 준비: { 고른: 준비.고른, 칸: 준비.칸 }, 시작자리: 판.자리, 장면: await 장면(game) };
}

export async function 별꽃잇기(game: GameDriver, 초: number, 설정: 별꽃설정) {
  return 별꽃지키기(game, 초, 설정);
}

export async function 여기자리점검(game: GameDriver, 후보들: [number, number][], 한도초 = 50) {
  const 시작 = Date.now();
  const 줄: string[] = [];
  for (const [x, z] of 후보들) {
    if (Date.now() - 시작 > 한도초 * 1000) break;
    await 미리보기닫기(game);
    const 간 = await 걸어가기(game, x, z, 4, 0.5);
    await game.key('X');
    for (let i = 0; i < 6 && (await 미리보기들(game)).length === 0; i++) await 쉬기(150);
    const 미리 = (await 미리보기들(game))[0];
    const 칸 = async (이름: string) => (미리 ? String(await game.get(미리, `PlantPreview.${이름}`).catch(() => '?')) : '?');
    const 한줄 = `${x},${z} → ${간.자리.map((v) => v.toFixed(1)).join(',')} ${간.닿음 ? '닿음' : '못감'} 심김${await 칸('IsPlantable')} 세계수곁${await 칸('IsArroundLumikantle')}`;
    console.log(한줄);
    줄.push(한줄);
  }
  await 미리보기닫기(game);
  return { 줄, 상태: await 판상태(game) };
}

export async function 맵들어가기(game: GameDriver, 맵이름: string, 고양이: string) {
  const 준비 = await 고양이칸맵(game, 고양이, null);
  if (!준비.됐다) return { 준비 };
  const 판 = await 스테이지로(game, 맵이름);
  return { 판, 상태: await 판상태(game) };
}
