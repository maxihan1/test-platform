import type { GameDriver } from '@platform/kit';

import { 캐릭터선택으로, 지키기 } from './play.helper.js';
import { 걸어가기, 거리, 오른쪽보기, 쉬기, 스테이지로, 심긴식물, 심기, 악마들, 여러곳심기, 위치, 장면, 판상태 } from './stage.helper.js';

export const 카드주소 = '/WorldUIRoot/PersonalWorldHud(Clone)/CardBarRoot/FocusCardScaler';

export async function 카드크기(game: GameDriver): Promise<string> {
  const 값 = await game.get(카드주소, 'Transform.localScale').catch((e: Error) => e.message);
  return JSON.stringify(값);
}

export async function 카드닫기시험(game: GameDriver) {
  const 앞 = await 카드크기(game);
  await game.key('X');
  await 쉬기(700);
  const 뒤 = await 카드크기(game);
  return { 앞, 뒤, 상태: await 판상태(game) };
}

export async function 회수재기(game: GameDriver, x: number, z: number, 기다림ms = 1500) {
  const 간 = await 걸어가기(game, x, z, 6, 0.4);
  if (!간.닿음) return `${x},${z} 못감`;
  const 고기0 = (await 판상태(game)).고기;
  const 심은 = await 심기(game);
  if (!심은.심음) return `${x},${z} 안심김 고기${고기0}`;
  const 심은때 = Date.now();
  await 쉬기(기다림ms);
  const 고기1 = (await 판상태(game)).고기;
  const 식물들 = await 심긴식물(game);
  const 나 = await 위치(game);
  식물들.sort((a, b) => 거리(나, [a.x, a.z]) - 거리(나, [b.x, b.z]));
  const 그것 = 식물들[0];
  const 지난초 = ((Date.now() - 심은때) / 1000).toFixed(1);
  const 회수앞체력 = Number(await game.get(그것.주소, 'PlantStatus.CurHP.Value').catch(() => NaN)).toFixed(2);
  await game.key('F');
  await 쉬기(1500);
  const 고기2 = (await 판상태(game)).고기;
  const 남은 = (await 심긴식물(game)).length;
  return `${x},${z} 심기 ${고기0}→${고기1} · ${지난초}초 뒤 체력${회수앞체력} F ${그것.종류}${그것.레벨} 거리${거리(나, [그것.x, 그것.z]).toFixed(1)} ${고기1}→${고기2} 식물${식물들.length}→${남은}`;
}

export async function 카운트다운재기(game: GameDriver, 한도초 = 40) {
  const 시작 = Date.now();
  const 줄: string[] = [];
  let 앞 = '';
  while (Date.now() - 시작 < 한도초 * 1000) {
    const s = await 판상태(game);
    const 지금 = `${s.웨이브} ${s.시간}`;
    if (지금 !== 앞) 줄.push(`${((Date.now() - 시작) / 1000).toFixed(1)}s ${지금}`);
    앞 = 지금;
    if (s.웨이브.startsWith('1/')) break;
    await 쉬기(200);
  }
  return 줄;
}

export async function 새맵첫걸음(game: GameDriver, 맵: string, 회수자리: [number, number][] = []) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵);
  if (판.자리 === null) return { 들어감, 판 };
  const 처음 = { ...(await 판상태(game)), 장면: await 장면(game), 자리: 판.자리 };
  const 회수: string[] = [];
  for (const [x, z] of 회수자리) 회수.push(await 회수재기(game, x, z));
  const 카운트 = await 카운트다운재기(game, 40);
  return { 판, 처음, 회수, 카운트 };
}

export async function 웨이브사이재기(game: GameDriver, 맵: string, 첫자리: [number, number][], 첫장: number[], 한도초 = 150) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵);
  if (판.자리 === null) return { 들어감, 판 };
  const 시작 = Date.now();
  const 카운트 = await 카운트다운재기(game, 40);
  const 심음 = (await 여러곳심기(game, 첫자리, 0, 첫장)).결과;
  const 줄: string[] = [];
  let 앞 = '';
  while (Date.now() - 시작 < 한도초 * 1000) {
    const s = await 판상태(game);
    if (s.끝) {
      줄.push(`${((Date.now() - 시작) / 1000).toFixed(1)}s 끝`);
      break;
    }
    const 지금 = `${s.웨이브} 남${s.남은} ${s.시간}`;
    if (지금 !== 앞) 줄.push(`${((Date.now() - 시작) / 1000).toFixed(1)}s ${지금}`);
    앞 = 지금;
    if (s.웨이브.startsWith('2/') && s.남은 !== '0' && s.남은 !== '00') break;
    await 쉬기(250);
  }
  return { 카운트, 심음, 줄: 줄.slice(-40) };
}

export async function 한대씩(game: GameDriver, 번 = 6, 한도초 = 40) {
  const 시작 = Date.now();
  const 줄: string[] = [];
  while (줄.length < 번 && Date.now() - 시작 < 한도초 * 1000) {
    const 나 = await 위치(game);
    const 목록 = await 악마들(game);
    if (목록.length === 0) {
      await 쉬기(500);
      continue;
    }
    목록.sort((a, b) => 거리(나, [a.x, a.z]) - 거리(나, [b.x, b.z]));
    const 그 = 목록[0];
    if (거리(나, [그.x, 그.z]) > 1.5) {
      await 걸어가기(game, 그.x, 그.z, 1.2, 1.2);
      continue;
    }
    const 앞 = Number(await game.get(그.주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
    await game.key('Z');
    await 쉬기(450);
    const 뒤 = Number(await game.get(그.주소, 'MonsterNetworkHP.HP.Value').catch(() => NaN));
    const 최대 = Number(await game.get(그.주소, 'MonsterNetworkHP.MaxHP').catch(() => NaN));
    줄.push(`${그.주소.split('/').pop()} 거리${거리(나, [그.x, 그.z]).toFixed(1)} 최대${최대} ${앞}→${뒤}`);
  }
  return { 줄, 상태: await 판상태(game), 장면: await 장면(game) };
}

export async function 측정판(game: GameDriver, 회수자리: [number, number][], 첫자리: [number, number][], 더자리: [number, number][], 지킬초 = 200) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 처음 = await 판상태(game);
  const 회수: string[] = [];
  for (const [x, z] of 회수자리) 회수.push(await 회수재기(game, x, z));
  const 심음 = await 여러곳심기(game, 첫자리);
  const 때림 = await 한대씩(game, 8, 45);
  const 지킴 = await 지키기(game, 지킬초, 더자리, 8);
  return { 이김: 지킴.이김, 처음, 회수, 심음: 심음.결과, 때림: 때림.줄, 기록: 지킴.기록.slice(-25) };
}

export async function 막기판(game: GameDriver, 회수: [number, number, number][], 첫자리: [number, number][], 첫장: number[], 더자리: [number, number][], 더장: number[], 지킬초 = 300) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 처음 = await 판상태(game);
  const 회수줄: string[] = [];
  for (const [x, z, ms] of 회수) 회수줄.push(await 회수재기(game, x, z, ms));
  const 심음 = await 여러곳심기(game, 첫자리, 0, 첫장);
  const 지킴 = await 지키기(game, 지킬초, 더자리, 8, 0.6, true, 더장);
  return { 이김: 지킴.이김, 처음, 회수: 회수줄, 심음: 심음.결과, 식물: 심음.상태.식물, 기록: 지킴.기록.slice(-40) };
}

export async function 둘러보기(game: GameDriver, 맵: string, 초 = 1.2) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵);
  if (판.자리 === null) return { 들어감, 판 };
  const 줄: string[] = [];
  const 처음 = await 위치(game);
  for (const 키 of ['UpArrow', 'DownArrow', 'LeftArrow', 'RightArrow']) {
    await 걸어가기(game, 처음[0], 처음[1], 3, 0.4);
    await game.key(키, { duration: 초 });
    await 쉬기(200);
    const 끝 = await 위치(game);
    줄.push(`${키} ${초}초 → ${끝.map((v) => v.toFixed(1)).join(',')}`);
  }
  await 걸어가기(game, 처음[0], 처음[1], 3, 0.4);
  return { 처음, 줄 };
}

export async function 회수판(game: GameDriver, 자리들: [number, number, number][]) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 들어감, 판 };
  const 줄: string[] = [];
  for (const [x, z, ms] of 자리들) 줄.push(await 회수재기(game, x, z, ms));
  return { 줄, 상태: await 판상태(game) };
}

export async function 오라재기(game: GameDriver, x: number, z: number, 멀리: [number, number]) {
  await 걸어가기(game, x, z, 6, 0.4);
  const 심은 = await 심기(game);
  const 식물들 = await 심긴식물(game);
  const 나 = await 위치(game);
  식물들.sort((a, b) => 거리(나, [a.x, a.z]) - 거리(나, [b.x, b.z]));
  const p = 식물들[0];
  const 읽기 = async () => `${거리(await 위치(game), [p.x, p.z]).toFixed(1)}칸 보너스${String(await game.get(p.주소, 'PlantStatus.m_AuraDamageBonus.Value').catch(() => '?'))}`;
  const 가까이 = await 읽기();
  const 간 = await 걸어가기(game, 멀리[0], 멀리[1], 6, 0.5);
  await 쉬기(500);
  const 멀리값 = await 읽기();
  return { 심음: 심은.심음, 식물: p.주소, 가까이, 멀리: 멀리값, 닿음: 간.닿음 };
}

export async function 미리보기읽기(game: GameDriver) {
  const 값: Record<string, string> = {};
  const 목록 = await game.findAll("//*[contains(@name,'_Preview')]").catch(() => []);
  for (const o of 목록) {
    for (const 칸 of ['IsPlantable', 'IsPositionFree', 'HasEnoughMeat', 'IsArroundLumikantle']) {
      값[`${o.path.split('/').pop()}.${칸}`] = String(await game.get(o.path, `PlantPreview.${칸}`).catch(() => '?'));
    }
  }
  return 값;
}

export async function 모서리보기(game: GameDriver, x: number, z: number, 장넘김 = 1) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 들어감, 판 };
  const 간 = await 걸어가기(game, x, z, 6, 0.4);
  await game.key('X');
  for (let i = 0; i < 장넘김; i++) {
    await 쉬기(200);
    await game.key('E');
  }
  await 쉬기(500);
  return { 시작: 판.자리, 간, 미리보기: await 미리보기읽기(game), 상태: await 판상태(game) };
}

export async function 엑스한번(game: GameDriver) {
  const 앞 = { 식물: (await 심긴식물(game)).length, 고기: (await 판상태(game)).고기, 미리보기: await 미리보기읽기(game) };
  await game.key('X');
  await 쉬기(800);
  return { 앞, 뒤: { 식물: (await 심긴식물(game)).length, 고기: (await 판상태(game)).고기, 미리보기: await 미리보기읽기(game), 자리: await 위치(game) } };
}

export async function 먹이기시험(game: GameDriver, 번 = 6, 누름초 = 0.3) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 들어감, 판 };
  await 걸어가기(game, 24.9, 27.1, 6, 0.4);
  const 심은 = await 심기(game, 1);
  const 대상 = (await 심긴식물(game))[0];
  const 줄: string[] = [];
  for (let i = 0; i < 번 && 대상; i++) {
    await 걸어가기(game, 대상.x - (i % 2 === 0 ? 3 : 1.3), 대상.z + (i % 2 === 0 ? 1.5 : 0), 4, 0.5);
    const 간 = await 걸어가기(game, 대상.x - 1.3, 대상.z, 6, 0.35);
    await game.key('RightArrow', { duration: 0.08 });
    const 방향 = JSON.stringify(await game.get('/Player(Clone)', 'Transform.eulerAngles').catch((e: Error) => e.message));
    const 나 = await 위치(game);
    const 앞 = (await 판상태(game)).고기;
    await game.key('C', { duration: 누름초 });
    await 쉬기(400);
    const 뒤 = (await 판상태(game)).고기;
    줄.push(`${i} ${간.닿음 ? '' : '못감 '}자리 ${나.map((v) => v.toFixed(2)).join(',')} 방향 ${방향} 고기 ${앞}→${뒤} ${(await 판상태(game)).웨이브}`);
  }
  return { 심은, 대상, 줄 };
}

export async function 헛손잡기(game: GameDriver, 한도초 = 70, 첫자리: [number, number][] = [[24.9, 27.1], [34, 34.6], [17.5, 27.1], [7.8, 31.5]]) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, '소심한 눈사람');
  if (판.자리 === null) return { 들어감, 판 };
  const 심음 = (await 여러곳심기(game, 첫자리, 0, [1, 1, 1, 1])).결과;
  const 시작 = Date.now();
  const 줄: string[] = [];
  let 차례 = 0;
  while (Date.now() - 시작 < 한도초 * 1000) {
    const s = await 판상태(game);
    if (s.끝 || !s.웨이브.startsWith('1/') || s.고기 < 1) {
      if (s.끝) break;
      await 쉬기(500);
      continue;
    }
    const 식물들 = await 심긴식물(game);
    if (식물들.length === 0) break;
    const 대상 = 식물들[차례++ % 식물들.length];
    const 간 = await 걸어가기(game, 대상.x - 1.3, 대상.z, 5, 0.35);
    if (!간.닿음) continue;
    const y = await 오른쪽보기(game);
    const 앞 = (await 판상태(game)).고기;
    await game.key('C', { duration: 0.3 });
    await 쉬기(400);
    const 뒤 = (await 판상태(game)).고기;
    const 나 = await 위치(game);
    const 가까운 = (await 악마들(game)).map((m) => 거리(나, [m.x, m.z])).sort((a, b) => a - b).slice(0, 3).map((d) => d.toFixed(1));
    줄.push(`${((Date.now() - 시작) / 1000).toFixed(0)}s ${대상.종류}@${대상.x.toFixed(1)},${대상.z.toFixed(1)} y${y.toFixed(0)} 고기 ${앞}→${뒤} 악마거리 ${가까운.join(' ')}`);
  }
  return { 심음, 헛손: 줄.filter((l) => / 고기 (\d+)→\1 /.test(l)).length, 번: 줄.length, 줄 };
}
