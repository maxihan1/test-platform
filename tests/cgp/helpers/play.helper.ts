import type { GameDriver } from '@platform/kit';

import { 걸어가기, 거리, 더, 바닥고기, 보고먹이기, 쉬기, 스테이지로, 식물체력, 심긴식물, 심기, 악마들, 여러곳심기, 위치, 장면, 판상태, type 식물 } from './stage.helper.js';

export type 맵모양 = { 줍기상자?: [number, number, number, number]; 막기원?: [number, number, number]; 키울?: [number, number][]; 키울레벨?: number; 막기먼저?: [number, number, number, number]; 멈출이름?: [string, number]; 최소식물?: number; 최소식물웨이브?: number; 고양이?: string; 바로심기?: number; 거쳐?: [number, number][]; 폭탄수?: number; 더미먼저?: boolean; 가까이심기?: boolean; 줍기먼저?: number };

export async function 지키기(game: GameDriver, 초 = 120, 심을자리: [number, number][] = [], 최대식물 = 8, 먹일선 = 0.7, 기지막기: boolean | string = false, 장넘김들: number[] = [], 막기x: [number, number] = [13, 27], 길줍기 = false, 모을고기 = 3, 모을웨이브 = 1, 보스멈춤 = false, 맵: 맵모양 = {}) {
  const 시작 = Date.now();
  let 바로심은때 = 0;
  const 기록: string[] = [];
  const 못간고기: [number, number][] = [];
  const 못간때: number[] = [];
  const 못심음 = new Map<number, number>();
  let 막기못감 = 0;
  const 못먹임 = new Map<string, number>();
  const 초지남 = () => ((Date.now() - 시작) / 1000).toFixed(0);
  while (Date.now() - 시작 < 초 * 1000) {
    const 상태 = await 판상태(game);
    if (상태.끝) {
      기록.push(`${초지남()}s 끝 ${JSON.stringify(상태)}`);
      return { 이김: false, 기록 };
    }
    if ((await game.find('//*[@name=CeremonyContinueGuide]').catch(() => null)) !== null) {
      기록.push(`${초지남()}s 끝 연출(IsGameOver false) ${JSON.stringify(상태)}`);
      return { 이김: true, 기록 };
    }
    if (보스멈춤 && 상태.웨이브.startsWith('6')) {
      const 보스 = (await 악마들(game)).find((m) => m.주소.includes('boss'));
      if (보스) {
        기록.push(`${초지남()}s 보스 ${보스.주소} ${보스.x.toFixed(1)},${보스.z.toFixed(1)} ${JSON.stringify(상태)}`);
        return { 이김: false, 기록, 보스 };
      }
    }
    if (맵.멈출이름 && parseInt(상태.웨이브, 10) >= 맵.멈출이름[1]) {
      const 본 = (await 악마들(game)).filter((m) => m.주소.includes(맵.멈출이름 ? 맵.멈출이름[0] : ''));
      if (본.length > 0) {
        기록.push(`${초지남()}s 멈출것 ${본.length} ${본.map((m) => `${m.x.toFixed(1)},${m.z.toFixed(1)}`).join(' ')} ${JSON.stringify(상태)}`);
        return { 이김: false, 기록, 보스: 본[0] };
      }
    }
    const 먼저 = 맵.막기먼저;
    if (먼저 && parseInt(상태.웨이브, 10) >= 먼저[3] && !(상태.고기 >= 10)) {
      const 가까운 = (await 악마들(game)).filter((m) => 거리([m.x, m.z], [먼저[0], 먼저[1]]) < 먼저[2]);
      if (가까운.length > 0) {
        const 간 = await 악마곁으로(game, 가까운[0]);
        if (가까운.length >= (맵.폭탄수 ?? 3)) await game.key('Q');
        for (let i = 0; i < 4; i++) {
          await game.key('Z');
          await 쉬기(250);
        }
        기록.push(`${초지남()}s w${상태.웨이브} 나무${상태.세계수} 먼저막기 ${가까운.length} ${가까운[0].x.toFixed(1)},${가까운[0].z.toFixed(1)}${간.닿음 ? '' : ' 못감'}`);
        continue;
      }
    }
    const 식물들 = await 심긴식물(game);
    const 체력들: [식물, number][] = [];
    for (const p of 식물들) 체력들.push([p, await 식물체력(game, p)]);
    체력들.sort((a, b) => a[1] - b[1]);
    const 머리 = `${초지남()}s w${상태.웨이브} 남${상태.남은} 나무${상태.세계수} 고기${상태.고기} 처치${상태.처치} 식물${식물들.length}`;
    if (맵.바로심기 !== undefined && 상태.고기 >= 맵.바로심기 && 식물들.length < 최대식물 && Date.now() - 바로심은때 > 6000) {
      바로심은때 = Date.now();
      const 심음 = await 여기심기(game, 'RedFlower');
      기록.push(`${머리} 바로심기 ${심음}`);
      if (심음 === '심음') continue;
    }
    const 상자0 = 맵.줍기상자;
    const 줍기먼저 = 맵.줍기먼저 !== undefined && 상자0 !== undefined && 상태.고기 < 10 && (await 바닥고기(game)).filter((g) => g[0] >= 상자0[0] && g[0] <= 상자0[1] && g[1] >= 상자0[2] && g[1] <= 상자0[3]).length >= 맵.줍기먼저 && !(맵.막기원 !== undefined && (await 악마들(game)).some((m) => 맵.막기원 !== undefined && 거리([m.x, m.z], [맵.막기원[0], 맵.막기원[1]]) < 맵.막기원[2]));
    const 약한 = 줍기먼저 ? undefined : 체력들.find(([p, r]) => r < 먹일선 && Date.now() - (못먹임.get(p.주소) ?? 0) > 20_000);
    const 모으기 = parseInt(상태.웨이브, 10) >= 모을웨이브;
    if (약한 && 상태.고기 >= 3 && (!모으기 || 상태.고기 >= 모을고기 || 약한[1] < 0.3)) {
      await 둘레거쳐(game, 맵, 약한[0].x, 약한[0].z);
      let 먹 = await 보고먹이기(game, 약한[0], 1, 2);
      if (!먹.닿음) 먹 = await 오른쪽에서먹이기(game, 약한[0]);
      if (!먹.닿음) 못먹임.set(약한[0].주소, Date.now());
      기록.push(`${머리} 먹이 ${약한[0].종류}${약한[0].레벨}@${약한[0].x.toFixed(1)},${약한[0].z.toFixed(1)} ${(약한[1] * 100).toFixed(0)}%→${((await 식물체력(game, 약한[0])) * 100).toFixed(0)}% 고기${먹.고기앞}→${먹.고기뒤}${먹.닿음 ? '' : ' 못감'}`);
      continue;
    }
    const 모자람 = 식물들.length < (맵.최소식물 ?? 0) && parseInt(상태.웨이브, 10) >= (맵.최소식물웨이브 ?? 0);
    const 키울것 = 상태.고기 >= 5 && !모자람 && !줍기먼저 ? 식물들.find((p) => p.레벨 < (맵.키울레벨 ?? 3) && (맵.키울 ?? []).some((k) => 거리([p.x, p.z], k) < 1.8) && Date.now() - (못먹임.get(p.주소) ?? 0) > 20_000) : undefined;
    if (키울것) {
      await 둘레거쳐(game, 맵, 키울것.x, 키울것.z);
      let 먹 = await 보고먹이기(game, 키울것, 1, 2);
      if (!먹.닿음) 먹 = await 오른쪽에서먹이기(game, 키울것);
      if (!먹.닿음) 못먹임.set(키울것.주소, Date.now());
      기록.push(`${머리} 키우기 ${키울것.종류}${키울것.레벨}@${키울것.x.toFixed(1)},${키울것.z.toFixed(1)} 고기${먹.고기앞}→${먹.고기뒤}${먹.닿음 ? '' : ' 못감'}`);
      continue;
    }
    const 빈들 = 심을자리.map((_자리, i) => i).filter((i) => Date.now() - (못심음.get(i) ?? 0) > 30_000 && !식물들.some((p) => 거리([p.x, p.z], 심을자리[i]) < 1.8));
    if (맵.가까이심기 && 빈들.length > 1) {
      const 나지금 = await 위치(game);
      빈들.sort((a, b) => 거리(나지금, 심을자리[a]) - 거리(나지금, 심을자리[b]));
    }
    const 빈 = 빈들[0] ?? -1;
    if (!줍기먼저 && !(모자람 && 상태.고기 >= 5 && 빈 >= 0) && (기지막기 === true || (typeof 기지막기 === 'string' && 상태.웨이브.startsWith(기지막기))) && Date.now() - 막기못감 > 6000) {
      const 앞악마 = (await 악마들(game)).filter((m) => (맵.막기원 ? 거리([m.x, m.z], [맵.막기원[0], 맵.막기원[1]]) < 맵.막기원[2] : m.z > 37 && m.x > 막기x[0] && m.x < 막기x[1]));
      if (앞악마.length > 0) {
        const 나0 = await 위치(game);
        앞악마.sort((a, b) => 거리(나0, [a.x, a.z]) - 거리(나0, [b.x, b.z]));
        const 간 = await 악마곁으로(game, 앞악마[0]);
        if (!간.닿음) 막기못감 = Date.now();
        let 폭탄 = '';
        if (앞악마.length >= 3) {
          await game.key('Q');
          폭탄 = ' Q';
        }
        for (let i = 0; i < 4; i++) {
          await game.key('Z');
          await 쉬기(250);
        }
        기록.push(`${머리} 막기 앞악마${앞악마.length} ${앞악마[0].주소.includes('boss') ? '보스' : ''}${앞악마[0].x.toFixed(1)},${앞악마[0].z.toFixed(1)} 나${간.자리.map((v) => v.toFixed(1)).join(',')}${간.닿음 ? '' : ' 못감'}${폭탄}`);
        continue;
      }
    }
    if (!줍기먼저 && 상태.고기 >= 5 && 식물들.length < 최대식물 && 빈 >= 0) {
      const [x, z] = 심을자리[빈];
      await 둘레거쳐(game, 맵, x, z);
      const 간 = await 걸어가기(game, x, z, 6, 0.4);
      const 심은 = 간.닿음 ? await 심기종류(game, 장넘김들[빈] ?? 0) : null;
      if (!심은?.심음) 못심음.set(빈, Date.now());
      기록.push(`${머리} 심기 ${x},${z} ${간.닿음 ? (심은?.심음 ? '심음' : '안심김') : '못감'}`);
      continue;
    }
    const 나 = await 위치(game);
    while (못간고기.length > 0 && Date.now() - 못간때[0] > 20_000) {
      못간고기.shift();
      못간때.shift();
    }
    const 상자 = 맵.줍기상자;
    const 바닥 = (await 바닥고기(game)).filter((g) => (상자 ? g[0] >= 상자[0] && g[0] <= 상자[1] && g[1] >= 상자[2] && g[1] <= 상자[3] : g[1] >= 22.8 || (길줍기 && 길x(g) !== null)));
    const 고기들 = 바닥.filter((g) => !못간고기.some((m) => 거리(m, g) < 1));
    if (고기들.length === 0) {
      const 설곳 = 맵.막기먼저;
      if (설곳 && 거리(나, [설곳[0], 설곳[1]]) > 설곳[2]) {
        await 둘레거쳐(game, 맵, 설곳[0], 설곳[1]);
        const 간 = await 걸어가기(game, 설곳[0], 설곳[1], 2, 설곳[2] - 1);
        기록.push(`${머리} 막을자리로 ${간.자리.map((v) => v.toFixed(1)).join(',')}`);
        continue;
      }
      await 쉬기(1000);
      기록.push(`${머리} 기다림`);
      continue;
    }
    const 길거리 = (g: [number, number]) => (g[1] >= 22.8 ? 거리(나, g) : 거리(나, [길x(g) as number, 25]) + 25 - g[1] + 3);
    const 더미수 = (g: [number, number]) => 바닥.filter((h) => 거리(g, h) < 2).length;
    const 더미로 = 모으기 || 맵.더미먼저 === true;
    고기들.sort((a, b) => 길거리(a) - (더미로 ? 더미수(a) : 0) - 길거리(b) + (더미로 ? 더미수(b) : 0));
    if (!상자 && 고기들[0][1] < 22.8) {
      const 길 = await 길고기줍기(game, 고기들[0], 바닥.filter((h) => 거리(고기들[0], h) < 2).length);
      if (!길.닿음) {
        못간고기.push(고기들[0]);
        못간때.push(Date.now());
      }
      기록.push(`${머리} 길줍기 ${고기들[0].map((v) => v.toFixed(1)).join(',')} ${길.글}`);
      continue;
    }
    const 갈곳: [number, number] = 상자 ? 고기들[0] : [고기들[0][0], Math.max(고기들[0][1], 24.4)];
    await 둘레거쳐(game, 맵, 갈곳[0], 갈곳[1]);
    const 간 = await 걸어가기(game, 갈곳[0], 갈곳[1], 5, 0.8);
    if (!간.닿음) {
      못간고기.push(고기들[0]);
      못간때.push(Date.now());
    }
    기록.push(`${머리} 줍기 ${고기들[0].map((v) => v.toFixed(1)).join(',')} 더미${바닥.filter((h) => 거리(고기들[0], h) < 2).length} ${간.닿음 ? '' : '못감'}`);
  }
  return { 이김: false, 기록: 기록.slice(-60) };
}

export async function 캐릭터선택으로(game: GameDriver): Promise<{ 장면: string; 초: number }> {
  const 시작 = Date.now();
  while (Date.now() - 시작 < 40_000) {
    const 지금 = await 장면(game);
    if (지금 === 'CharSelectLocal') {
      await 쉬기(2500);
      return { 장면: 지금, 초: (Date.now() - 시작) / 1000 };
    }
    if (지금 !== 'MainMenu' && (await game.find('/RivalryCeremony(Clone)').catch(() => null)) === null && !(await 판상태(game)).끝) {
      return { 장면: '판 중', 초: (Date.now() - 시작) / 1000 };
    }
    await game.key('Return');
    await 쉬기(1500);
  }
  return { 장면: await 장면(game), 초: 40 };
}

export async function 한판(game: GameDriver, 초 = 330, 첫자리: [number, number][] = [], 더자리: [number, number][] = [], 최대식물 = 8) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game);
  if (판.장면 === 'CharSelectLocal' || 판.자리 === null) return { 이김: false, 기록: [`못 들어감 ${JSON.stringify(들어감)} ${JSON.stringify(판)}`] };
  const 심음 = await 여러곳심기(game, 첫자리);
  const 지킴 = await 지키기(game, 초, 더자리, 최대식물);
  return { 이김: 지킴.이김, 첫심기: 심음.결과, 기록: 지킴.기록 };
}

export async function 모서리판(game: GameDriver, 첫자리: [number, number][], 첫장: number[], 더자리: [number, number][], 더장: number[], 지킬초 = 330, 먹일선 = 0.6, 맵 = '소심한 눈사람') {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵);
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 들어간때 = await 판상태(game);
  const 심음 = await 여러곳심기(game, 첫자리, 0, 첫장);
  const 지킴 = await 지키기(game, 지킬초, 더자리, 10, 먹일선, false, 더장);
  return { 이김: 지킴.이김, 들어간때, 들어간초: 판.초, 심음: 심음.결과, 식물: 심음.상태.식물, 기록: 지킴.기록.slice(-45) };
}

async function 악마곁으로(game: GameDriver, m: { x: number; z: number }) {
  const 둘레: [number, number][] = [[0, -1.5], [1.6, 0], [-1.6, 0], [1.5, -1], [-1.5, -1], [0, 0]];
  let 자리 = await 위치(game);
  for (const [dx, dz] of 둘레) {
    const 간 = await 걸어가기(game, m.x + dx, Math.min(m.z + dz, 40.6), 1.2, 0.9);
    자리 = 간.자리;
    if (!간.닿음) continue;
    const vx = m.x - 자리[0];
    const vz = m.z - 자리[1];
    if (Math.hypot(vx, vz) > 0.3) await game.key(Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 'RightArrow' : 'LeftArrow') : vz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.06 });
    return { 닿음: true, 자리 };
  }
  const [vx, vz] = [m.x - 자리[0], m.z - 자리[1]];
  if (Math.hypot(vx, vz) > 0.3) await game.key(Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 'RightArrow' : 'LeftArrow') : vz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.06 });
  return { 닿음: false, 자리 };
}

async function 오른쪽에서먹이기(game: GameDriver, 대상: 식물) {
  const 곳: [number, number, string][] = [[1.3, 0, 'LeftArrow'], [0, 1.3, 'DownArrow'], [0, -1.3, 'UpArrow']];
  let 선: string | null = null;
  for (const [dx, dz, 키] of 곳) {
    if ((await 걸어가기(game, 대상.x + dx, 대상.z + dz, 3.5, 0.35)).닿음) {
      선 = 키;
      break;
    }
  }
  if (선 === null) return { 닿음: false, 고기앞: NaN, 고기뒤: NaN };
  await game.key(선, { duration: 0.06 });
  const 고기앞 = (await 판상태(game)).고기;
  for (let i = 0; i < 2; i++) await game.key('C', { duration: 1 });
  await 쉬기(400);
  return { 닿음: true, 고기앞, 고기뒤: (await 판상태(game)).고기 };
}

const 종류들: Record<string, string> = { '-1': 'RedFlower', '-2': 'Blaster', '-3': 'Sniper', '-4': 'Mushroom', '-5': 'Poisoner' };
export async function 심기종류(game: GameDriver, 장넘김: number) {
  if (장넘김 >= 0) return 심기(game, 장넘김);
  const 원함 = 종류들[String(장넘김)];
  const 미리보기 = async () => ((await 더(game).findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])) as { path: string }[]).map((o) => o.path).join(' ');
  if ((await 미리보기()) === '') {
    await game.key('X');
    for (let i = 0; i < 8 && (await 미리보기()) === ''; i++) await 쉬기(200);
  }
  for (let i = 0; i < 3 && !(await 미리보기()).includes(원함); i++) {
    await game.key('E');
    await 쉬기(350);
  }
  return 심기(game, 0);
}

async function 둘레거쳐(game: GameDriver, 맵: 맵모양, x: number, z: number) {
  if (!맵.거쳐 || !맵.막기원) return;
  const 나 = await 위치(game);
  const [cx, cz] = [맵.막기원[0], 맵.막기원[1]];
  const [dx, dz] = [x - 나[0], z - 나[1]];
  const 길이2 = dx * dx + dz * dz;
  const t = 길이2 === 0 ? 0 : Math.max(0, Math.min(1, ((cx - 나[0]) * dx + (cz - 나[1]) * dz) / 길이2));
  if (거리([나[0] + t * dx, 나[1] + t * dz], [cx, cz]) > Math.max(3.5, 맵.막기원[2] - 1)) return;
  const 고른 = [...맵.거쳐].sort((a, b) => 거리(나, a) + 거리(a, [x, z]) - 거리(나, b) - 거리(b, [x, z]))[0];
  await 걸어가기(game, 고른[0], 고른[1], 4, 0.8);
}

const 세로길 = [16.5, 24.4];

export async function 결과읽기(game: GameDriver, 한도초 = 20): Promise<string | null> {
  const 끝 = Date.now() + 한도초 * 1000;
  while (Date.now() < 끝) {
    const 글 = await game.text('/BossRoomHudCanvas/EndingUIRoot/EndingUI/Def/Txt').catch(() => null);
    if (글 !== null && 글.trim() !== '') return 글;
    if ((await game.find('/BossRoomHudCanvas/EndingUIRoot/EndingUI/CeremonyContinueGuide').catch(() => null)) !== null) await game.key('Return');
    await 쉬기(1000);
  }
  return null;
}
function 길x(g: [number, number]): number | null {
  if (g[1] < 15 || g[1] >= 22.8) return null;
  return 세로길.find((x) => Math.abs(g[0] - x) < 1.6) ?? null;
}

async function 길고기줍기(game: GameDriver, g: [number, number], 더미: number) {
  const x = 길x(g) as number;
  const 입구 = await 걸어가기(game, x, 25, 5, 0.6);
  if (!입구.닿음) return { 닿음: false, 글: `입구 못감 ${입구.자리.map((v) => v.toFixed(1)).join(',')}` };
  const 앞 = (await 판상태(game)).고기;
  const 간 = await 걸어가기(game, x, Math.max(g[1], 15.3), 5, 0.8);
  const 뒤 = (await 판상태(game)).고기;
  await 걸어가기(game, x, 25, 5, 0.6);
  return { 닿음: 간.닿음, 글: `더미${더미} 고기${앞}→${뒤}${간.닿음 ? '' : ' 못감'}` };
}

export async function 끝막기판(game: GameDriver, 첫자리: [number, number][], 첫장: number[], 더자리: [number, number][], 더장: number[], 지킬초 = 330, 먹일선 = 0.6, 막기웨이브 = '6', 막기x: [number, number] = [3, 38], 길줍기 = false, 모을고기 = 3, 모을웨이브 = 1) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game);
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 심음 = await 여러곳심기(game, 첫자리, 0, 첫장);
  const 지킴 = await 지키기(game, 지킬초, 더자리, 10, 먹일선, 막기웨이브, 더장, 막기x, 길줍기, 모을고기, 모을웨이브);
  const 결과글 = 지킴.이김 || (await 판상태(game)).끝 ? await 결과읽기(game) : null;
  return { 이김: 지킴.이김, 결과글, 심음: 심음.결과, 상태: await 판상태(game), 기록: 지킴.기록.slice(-30) };
}

export async function 끝막기잇기(game: GameDriver, 초: number, 더자리: [number, number][] = [], 더장: number[] = [], 먹일선 = 0.6, 막기웨이브 = '6', 막기x: [number, number] = [3, 38], 길줍기 = false, 모을고기 = 3, 모을웨이브 = 1, 보스멈춤 = false) {
  const 지킴 = await 지키기(game, 초, 더자리, 10, 먹일선, 막기웨이브, 더장, 막기x, 길줍기, 모을고기, 모을웨이브, 보스멈춤);
  const 끝 = 지킴.이김 || (await 판상태(game)).끝 ? await 결과읽기(game) : null;
  return { 이김: 지킴.이김, 결과글: 끝, 보스: '보스' in 지킴 ? 지킴.보스 : null, 상태: await 판상태(game), 기록: 지킴.기록.slice(-30) };
}


async function 여기심기(game: GameDriver, 원함: string): Promise<string> {
  const 미리보기 = async () => ((await 더(game).findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])) as { path: string; active?: false }[]).find((o) => o.active !== false);
  await game.key('X');
  for (let i = 0; i < 6 && (await 미리보기()) === undefined; i++) await 쉬기(150);
  for (let i = 0; i < 3 && !((await 미리보기())?.path.includes(원함) ?? false); i++) {
    await game.key('E');
    await 쉬기(300);
  }
  const 미리 = await 미리보기();
  const 된다 = 미리 ? String(await game.get(미리.path, 'PlantPreview.IsPlantable').catch(() => '?')) : '?';
  if (된다 !== 'true') {
    await game.key('F');
    await 쉬기(200);
    return `안심김 ${미리?.path.split('/').pop() ?? '미리보기없음'} ${된다}`;
  }
  const 앞 = (await 심긴식물(game)).length;
  await game.key('X');
  for (let i = 0; i < 5; i++) {
    await 쉬기(200);
    if ((await 심긴식물(game)).length > 앞) return '심음';
  }
  return '안심김 수그대로';
}
