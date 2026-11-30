import type { GameDriver } from '@platform/kit';

import { 결과읽기, 캐릭터선택으로 } from './play.helper.js';
import { 걸으며심기, 미리닫기 } from './swarm.helper.js';
import { 끝막기, 둘레막기, type 막기설정 } from './swarm-block.helper.js';
import { 거리, 걸어가기, 바닥고기, 쉬기, 스테이지로, 식물체력, 심긴식물, 위치, 판상태, type 식물 } from './stage.helper.js';

type 점 = [number, number];

export type 여럿설정 = { 심기길: 점[]; 최대: number; 줍기상자: [number, number, number, number]; 서자리: 점; 먹일선: number; 키울레벨?: number; 오름길?: 점[]; 갈래z?: number; 막기?: 막기설정; 둘레?: { 중심: 점; 반경: number; 초: number; 설자리?: 점 }; 섬길?: 점[]; 섬상자?: [number, number, number, number]; 심기부터?: number; 종류?: string; 웨이브중심기?: { 고기: number; 길: 점[]; 수: number }; 더종류?: string; 웨이브중키우기?: number; 바닥레벨?: number };

async function 갈래따라(game: GameDriver, 설정: 여럿설정, 목표: 점) {
  const 길 = 설정.오름길;
  const 선 = 설정.갈래z;
  if (!길 || 선 === undefined) return;
  const 나 = await 위치(game);
  if ((나[1] < 선) === (목표[1] < 선)) return;
  const 차례 = 나[1] < 선 ? 길 : [...길].reverse();
  const 가까운 = 차례.reduce((b, w, i) => (거리(나, w) < 거리(나, 차례[b]) ? i : b), 0);
  const 끝 = 차례.reduce((b, w, i) => (거리(목표, w) < 거리(목표, 차례[b]) ? i : b), 0);
  for (const w of 차례.slice(가까운, Math.max(가까운, 끝) + 1)) await 걸어가기(game, w[0], w[1], 3, 0.7);
}

async function 보고톡먹이기(game: GameDriver, p: 식물, 누름초 = 0.1) {
  const 곳: [number, number, string][] = [[-1.3, 0, 'RightArrow'], [1.3, 0, 'LeftArrow'], [0, -1.3, 'UpArrow'], [0, 1.3, 'DownArrow']];
  for (const [dx, dz, 키] of 곳) {
    if (!(await 걸어가기(game, p.x + dx, p.z + dz, 2.5, 0.4)).닿음) continue;
    await game.key(키, { duration: 0.06 });
    const 앞 = (await 판상태(game)).고기;
    await game.key('C', { duration: 누름초 });
    await 쉬기(350);
    return { 닿음: true, 앞, 뒤: (await 판상태(game)).고기 };
  }
  return { 닿음: false, 앞: NaN, 뒤: NaN };
}

export async function 별꽃여럿지키기(game: GameDriver, 초: number, 설정: 여럿설정) {
  const 시작 = Date.now();
  const 기록: string[] = [];
  const 못감 = new Map<string, number>();
  const 때 = () => ((Date.now() - 시작) / 1000).toFixed(0);
  const 쓸수 = (k: string) => Date.now() - (못감.get(k) ?? 0) > 12_000;
  let 앞나무 = NaN;
  let 심기못함 = 0;
  const 남김 = (줄: string) => {
    기록.push(줄);
    console.log(줄);
  };
  while (Date.now() - 시작 < 초 * 1000) {
    const 상태 = await 판상태(game);
    if (상태.끝) break;
    if (설정.웨이브중키우기 && !상태.웨이브.startsWith('0/') && 상태.고기 >= 설정.웨이브중키우기) {
      const 키울것 = (await 심긴식물(game)).filter((p) => p.종류 === (설정.종류 ?? 'Sniper') && p.레벨 < (설정.키울레벨 ?? 3)).sort((a, b) => a.레벨 - b.레벨)[0];
      if (키울것) {
        await 갈래따라(game, 설정, [키울것.x, 키울것.z]);
        const 먹 = await 보고톡먹이기(game, 키울것);
        if (먹.닿음) {
          for (let i = 0; i < 2; i++) {
            await game.key('C', { duration: 0.1 });
            await 쉬기(400);
          }
          먹.뒤 = (await 판상태(game)).고기;
        }
        const 뒤 = (await 심긴식물(game)).find((p) => 거리([p.x, p.z], [키울것.x, 키울것.z]) < 0.5);
        남김(`${때()}s w${상태.웨이브} 나무${상태.세계수} 처치${상태.처치} 웨이브중키우기 L${키울것.레벨}→L${뒤?.레벨 ?? '?'} 고기${먹.앞}→${먹.뒤}`);
        if (설정.막기) {
          await 갈래따라(game, 설정, 설정.막기.자리);
          await 걸어가기(game, 설정.막기.자리[0], 설정.막기.자리[1], 4, 0.8);
        }
        continue;
      }
    }
    const 중심기 = 설정.웨이브중심기;
    if (중심기 && !상태.웨이브.startsWith('0/') && 상태.고기 >= 중심기.고기) {
      const 심 = await 걸으며심기(game, 중심기.길, 중심기.수, 14, 설정.종류 ?? 'Sniper');
      남김(`${때()}s w${상태.웨이브} 나무${상태.세계수} 고기${상태.고기} 처치${상태.처치} 웨이브중심기 ${심.심은.length} ${심.초.toFixed(1)}초`);
      if (설정.막기) await 걸어가기(game, 설정.막기.자리[0], 설정.막기.자리[1], 6, 0.8);
      continue;
    }
    if (설정.둘레 && 설정.막기 && !상태.웨이브.startsWith('0/') && Number(상태.남은) > 0) {
      if (거리(await 위치(game), 설정.막기.자리) > 5) {
        await 갈래따라(game, 설정, 설정.막기.자리);
        await 걸어가기(game, 설정.막기.자리[0], 설정.막기.자리[1], 3, 0.8);
      }
      const 막음 = await 둘레막기(game, 설정.둘레);
      남김(`${때()}s w${상태.웨이브} 남${상태.남은} 나무${상태.세계수} 고기${상태.고기} 처치${상태.처치} ${막음}`);
      if (막음.includes('처치+0 ')) await 쉬기(300);
      continue;
    }
    const 별 = (await 심긴식물(game)).filter((p) => p.종류 === (설정.종류 ?? 'Sniper'));
    const 머리 = `${때()}s w${상태.웨이브} 남${상태.남은} 나무${상태.세계수} 고기${상태.고기} 처치${상태.처치} 별${별.map((p) => p.레벨).join('')}`;
    if (상태.세계수 < 앞나무) 남김(`${머리} 깎임 ${앞나무}→${상태.세계수}`);
    앞나무 = 상태.세계수;
    const 체력: [식물, number][] = [];
    for (const p of 별) 체력.push([p, await 식물체력(game, p)]);
    체력.sort((a, b) => a[1] - b[1]);
    const 웨이브중 = !상태.웨이브.startsWith('0/') && Number(상태.남은) > 0;
    if (설정.막기 && 웨이브중) {
      const 막 = 설정.막기;
      const 막음 = await 끝막기(game, 막);
      if (막음) {
        남김(`${머리} ${막음}`);
        continue;
      }
      const 나 = await 위치(game);
      const 곁고기 = (await 바닥고기(game)).filter((g) => 거리(g, 막.자리) < 4 && 쓸수(`고기${g[0].toFixed(0)},${g[1].toFixed(0)}`)).sort((a, b) => 거리(나, a) - 거리(나, b))[0];
      if (곁고기) {
        const 간 = await 걸어가기(game, 곁고기[0], 곁고기[1], 1.5, 1.1);
        if (!간.닿음) 못감.set(`고기${곁고기[0].toFixed(0)},${곁고기[1].toFixed(0)}`, Date.now());
        남김(`${머리} 막는곳고기 ${곁고기.map((v) => v.toFixed(1)).join(',')}${간.닿음 ? '' : ' 못감'}`);
        continue;
      }
      if (거리(나, 막.자리) > 1.2) {
        await 갈래따라(game, 설정, 막.자리);
        await 걸어가기(game, 막.자리[0], 막.자리[1], 3, 0.8);
        남김(`${머리} 막는곳으로`);
      } else await 쉬기(150);
      continue;
    }
    const 약한 = 체력.find(([p, r]) => r < 설정.먹일선 && 쓸수(p.주소));
    if (약한 && 상태.고기 >= 1) {
      await 갈래따라(game, 설정, [약한[0].x, 약한[0].z]);
      const 먹 = await 보고톡먹이기(game, 약한[0]);
      if (!먹.닿음) 못감.set(약한[0].주소, Date.now());
      남김(`${머리} 살리기 ${약한[0].x.toFixed(1)},${약한[0].z.toFixed(1)} ${(약한[1] * 100).toFixed(0)}% 고기${먹.앞}→${먹.뒤}`);
      continue;
    }
    if (상태.고기 >= 5 && 별.length < 설정.최대 && Date.now() > 심기못함) {
      const 길 = 설정.섬길 && 별.length >= 8 ? 설정.섬길 : 설정.심기길;
      await 갈래따라(game, 설정, 길[0]);
      const 심 = await 걸으며심기(game, 길, 1, 10, 설정.더종류 ?? 설정.종류 ?? 'Sniper');
      if (심.심은.length === 0) 심기못함 = Date.now() + 15_000;
      남김(`${머리} 심기 ${심.심은.length > 0 ? 심.심은[0].join(',') : '못함'} ${심.초.toFixed(1)}초`);
      continue;
    }
    const 키울후보 = 별.length >= 설정.최대 && 상태.고기 >= 5 ? 체력.filter(([p, r]) => r >= 0.8 && p.레벨 < (설정.키울레벨 ?? 3) && 쓸수(p.주소)) : [];
    const 바닥선 = 설정.바닥레벨;
    const 높은먼저 = 바닥선 !== undefined && !키울후보.some(([p]) => p.레벨 < 바닥선);
    const 키울 = 키울후보.sort((a, b) => (높은먼저 ? b[0].레벨 - a[0].레벨 : a[0].레벨 - b[0].레벨))[0];
    if (키울) {
      await 갈래따라(game, 설정, [키울[0].x, 키울[0].z]);
      const 먹 = await 보고톡먹이기(game, 키울[0]);
      if (!먹.닿음) 못감.set(키울[0].주소, Date.now());
      남김(`${머리} 키우기 L${키울[0].레벨} ${키울[0].x.toFixed(1)},${키울[0].z.toFixed(1)} 고기${먹.앞}→${먹.뒤}`);
      continue;
    }
    const 상자 = 설정.줍기상자;
    const 나 = await 위치(game);
    const 안 = (g: 점, b: [number, number, number, number]) => g[0] >= b[0] && g[0] <= b[1] && g[1] >= b[2] && g[1] <= b[3];
    const 바닥 = (await 바닥고기(game)).filter((g) => 쓸수(`고기${g[0].toFixed(0)},${g[1].toFixed(0)}`));
    const 섬고기 = 설정.섬상자 ? 바닥.filter((g) => 안(g, 설정.섬상자 as [number, number, number, number])) : [];
    const 고기들 = 섬고기.length > 0 ? 섬고기 : 바닥.filter((g) => 안(g, 상자));
    if (고기들.length > 0) {
      고기들.sort((a, b) => 거리(나, a) - 거리(나, b));
      const g = 고기들[0];
      const 앞 = 상태.고기;
      await 갈래따라(game, 설정, g);
      const 간 = await 걸어가기(game, g[0], g[1], 3, 1.1);
      if (!간.닿음) 못감.set(`고기${g[0].toFixed(0)},${g[1].toFixed(0)}`, Date.now());
      남김(`${머리} 줍기 ${g.map((v) => v.toFixed(1)).join(',')} 고기${앞}→${(await 판상태(game)).고기}${간.닿음 ? '' : ' 못감'}`);
      continue;
    }
    if (거리(나, 설정.서자리) > 1.2) {
      await 갈래따라(game, 설정, 설정.서자리);
      const 간 = await 걸어가기(game, 설정.서자리[0], 설정.서자리[1], 2, 0.8);
      남김(`${머리} 서자리로 ${간.자리.map((v) => v.toFixed(1)).join(',')}`);
      continue;
    }
    남김(`${머리} 쉼`);
    await 쉬기(300);
  }
  await 미리닫기(game);
  const 상태 = await 판상태(game);
  const 결과글 = 상태.끝 ? await 결과읽기(game) : null;
  return { 이김: 결과글 !== null && 결과글.replace(/\s/g, '') === '승리', 결과글, 상태, 기록: 기록.slice(-45) };
}

export async function 별꽃여럿판(game: GameDriver, 맵이름: string, 초: number, 설정: 여럿설정) {
  if ((await 판상태(game)).끝) await 결과읽기(game, 10);
  const 들어감 = await 캐릭터선택으로(game);
  if (들어감.장면 === '판 중') return { 이김: false, 들어감 };
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 이김: false, 판 };
  const 첫심기 = await 걸으며심기(game, 설정.심기길, 설정.최대, 30, 설정.종류 ?? 'Sniper', 0, 설정.심기부터 ?? 0);
  if (설정.섬길) {
    await 갈래따라(game, 설정, 설정.섬길[0]);
    const 살핌 = await 걸으며심기(game, 설정.섬길, 99, 14, 'Sniper', 1000);
    console.log(`섬 살핌 심김 ${JSON.stringify(살핌.본)} 못감 ${JSON.stringify(살핌.못감)}`);
  }
  const 지킴 = await 별꽃여럿지키기(game, 초, 설정);
  return { ...지킴, 시작자리: 판.자리, 첫심기: { 심은: 첫심기.심은, 못감: 첫심기.못감, 초: 첫심기.초 } };
}

export async function 별꽃여럿잇기(game: GameDriver, 초: number, 설정: 여럿설정) {
  return 별꽃여럿지키기(game, 초, 설정);
}

export async function 결과넘겨고르기로(game: GameDriver) {
  const 글 = (await 판상태(game)).끝 ? await 결과읽기(game, 15) : null;
  const 들어감 = await 캐릭터선택으로(game);
  return { 결과글: 글, 들어감 };
}

const 이름글 = async (game: GameDriver) => ((await game.find('//*[@name=nametext]').catch(() => null)) as { text?: string } | null)?.text ?? null;

export async function 고양이만바꾸기(game: GameDriver, 고양이: string) {
  const 앞 = await 결과넘겨고르기로(game);
  for (let i = 0; i < 3 && (await 이름글(game)) === null; i++) {
    await game.key('Tab');
    await 쉬기(700);
  }
  for (let i = 0; i < 4 && (await 이름글(game)) !== 고양이; i++) {
    await game.key('E');
    await 쉬기(800);
  }
  const 고른 = await 이름글(game);
  await game.key('Tab');
  await 쉬기(600);
  return { 앞, 고른, 뒤이름: await 이름글(game) };
}

export async function 거쳐걷기(game: GameDriver, 길: 점[]) {
  const 줄: string[] = [];
  for (const [x, z] of 길) {
    const 간 = await 걸어가기(game, x, z, 4, 0.5);
    줄.push(`${x},${z} → ${간.자리.map((v) => v.toFixed(1)).join(',')} ${간.닿음 ? '닿음' : '못감'}`);
  }
  return { 줄, 상태: await 판상태(game) };
}
