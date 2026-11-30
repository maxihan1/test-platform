import type { GameDriver } from '@platform/kit';

import { 고양이골라맵 } from './cat.helper.js';
import { 결과읽기, 심기종류, 지키기, 캐릭터선택으로, type 맵모양 } from './play.helper.js';
import { 거리, 걸어가기, 더, 쉬기, 스테이지로, 심기, 악마들, 위치, 판상태 } from './stage.helper.js';

export async function 맵판(game: GameDriver, 맵이름: string, 첫자리: [number, number][], 첫장: number[], 더자리: [number, number][], 더장: number[], 지킬초: number, 맵: 맵모양, 먹일선 = 0.6, 모을고기 = 12, 모을웨이브 = 5, 막기웨이브 = '1') {
  const 들어감 = await 캐릭터선택으로(game);
  const 골라 = 맵.고양이 ? await 고양이골라맵(game, 맵.고양이) : null;
  if (골라 && !골라.됐다) return { 이김: false, 들어감, 골라 };
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 심음 = { 결과: [] as string[] };
  for (let i = 0; i < 첫자리.length; i++) {
    const 간 = await 걸어가기(game, 첫자리[i][0], 첫자리[i][1], 6, 0.4);
    const 심은 = 간.닿음 ? await 심기종류(game, 첫장[i] ?? 0) : null;
    심음.결과.push(`${첫자리[i].join(',')} ${간.닿음 ? (심은?.심음 ? '심음' : '안심김') : '못감'}`);
  }
  const 지킴 = await 지키기(game, 지킬초, 더자리, 10, 먹일선, 막기웨이브, 더장, [0, 0], false, 모을고기, 모을웨이브, false, 맵);
  const 결과글 = 지킴.이김 || (await 판상태(game)).끝 ? await 결과읽기(game) : null;
  return { 이김: 지킴.이김, 결과글, 멈춘것: '보스' in 지킴 ? 지킴.보스 : null, 시작자리: 판.자리, 심음: 심음.결과, 상태: await 판상태(game), 기록: 지킴.기록.slice(-30) };
}

export async function 맵잇기(game: GameDriver, 초: number, 더자리: [number, number][], 더장: number[], 맵: 맵모양, 먹일선 = 0.6, 모을고기 = 12, 모을웨이브 = 5, 막기웨이브 = '1') {
  const 지킴 = await 지키기(game, 초, 더자리, 10, 먹일선, 막기웨이브, 더장, [0, 0], false, 모을고기, 모을웨이브, false, 맵);
  const 결과글 = 지킴.이김 || (await 판상태(game)).끝 ? await 결과읽기(game) : null;
  return { 이김: 지킴.이김, 결과글, 멈춘것: '보스' in 지킴 ? 지킴.보스 : null, 상태: await 판상태(game), 기록: 지킴.기록.slice(-30) };
}

export async function 맵걷기(game: GameDriver, 맵이름: string, 곳들: [number, number][], 한도초 = 4) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 들어감, 판 };
  const 결과: string[] = [`시작 ${판.자리.map((v) => v.toFixed(1)).join(',')}`];
  for (const [x, z] of 곳들) {
    const 간 = await 걸어가기(game, x, z, 한도초, 0.5);
    결과.push(`${x},${z} → ${간.자리.map((v) => v.toFixed(1)).join(',')} ${간.닿음 ? '닿음' : '못감'}`);
  }
  return { 결과 };
}

export async function 맵심어보기(game: GameDriver, 맵이름: string, 곳들: [number, number][]) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 들어감, 판 };
  const 결과: string[] = [`시작 ${판.자리.map((v) => v.toFixed(1)).join(',')}`];
  for (const [x, z] of 곳들) {
    const 간 = await 걸어가기(game, x, z, 4, 0.4);
    const 심은 = 간.닿음 ? await 심기(game, 1) : null;
    결과.push(`${x},${z} ${간.닿음 ? (심은?.심음 ? '심음' : '안심김') : `못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}`} 고기${(await 판상태(game)).고기}`);
  }
  return { 결과 };
}

export async function 여기서걷기(game: GameDriver, 곳들: [number, number][], 한도초 = 4) {
  const 결과: string[] = [`시작 ${(await 위치(game)).map((v) => v.toFixed(1)).join(',')} 고기${(await 판상태(game)).고기}`];
  for (const [x, z] of 곳들) {
    const 간 = await 걸어가기(game, x, z, 한도초, 0.6);
    결과.push(`${x},${z} → ${간.자리.map((v) => v.toFixed(1)).join(',')} ${간.닿음 ? '닿음' : '못감'} 고기${(await 판상태(game)).고기}`);
  }
  return { 결과 };
}

export async function 키차례(game: GameDriver, 키들: string[], 쉼ms = 600) {
  for (const 키 of 키들) {
    await game.key(키);
    await 쉬기(쉼ms);
  }
  const 칸 = ((await 더(game).findAll('//*[@name=PlantInfo]').catch(() => [])) as { text?: string; active?: false }[]).filter((o) => o.active !== false).map((o) => o.text ?? '');
  return { 장면: (await 더(game).scenes()).active, 칸 };
}

export async function 길아래걷기(game: GameDriver, 곳들: [number, number][]) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game);
  if (판.자리 === null) return { 들어감, 판 };
  const 결과: string[] = [];
  for (const [x, z] of 곳들) {
    const 간 = await 걸어가기(game, x, z, 6, 0.4);
    결과.push(`${x},${z} → ${간.자리.map((v) => v.toFixed(1)).join(',')} ${간.닿음 ? '닿음' : '못감'}`);
  }
  return { 결과 };
}

export async function 길따라막기판(game: GameDriver, 맵이름: string, 길점들: [number, number][], 심을자리: [number, number][], 장들: number[], 지킬초: number, 맵: 맵모양, 먹일선 = 0.5) {
  const 들어감 = await 캐릭터선택으로(game);
  const 골라 = 맵.고양이 ? await 고양이골라맵(game, 맵.고양이) : null;
  if (골라 && !골라.됐다) return { 이김: false, 들어감, 골라 };
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 걸음: string[] = [];
  for (const [x, z] of 길점들) {
    const 간 = await 걸어가기(game, x, z, 6, 0.6);
    걸음.push(`${x},${z} ${간.닿음 ? '닿음' : `못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}`}`);
  }
  const 지킴 = await 지키기(game, 지킬초, 심을자리, 10, 먹일선, true, 장들, [0, 0], false, 12, 9, false, 맵);
  const 결과글 = 지킴.이김 || (await 판상태(game)).끝 ? await 결과읽기(game) : null;
  return { 이김: 지킴.이김, 결과글, 시작자리: 판.자리, 걸음, 상태: await 판상태(game), 기록: 지킴.기록.slice(-30) };
}

export async function 길따라가기(game: GameDriver, 맵이름: string, 길점들: [number, number][]) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 들어감, 판 };
  const 걸음: string[] = [];
  for (const [x, z] of 길점들) {
    const 간 = await 걸어가기(game, x, z, 6, 0.6);
    걸음.push(`${x},${z} ${간.닿음 ? '닿음' : `못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}`}`);
  }
  return { 시작자리: 판.자리, 걸음, 상태: await 판상태(game) };
}

export async function 서서막기(game: GameDriver, 초: number, 끝들: [number, number][], 서자리들: [number, number][], 거쳐: [number, number] | null, 반경 = 5, 폭탄수 = 4, 누르기 = false) {
  const 시작 = Date.now();
  const 기록: string[] = [];
  let 친수 = 0;
  let 폭탄 = 0;
  let 지금끝 = 0;
  while (Date.now() - 시작 < 초 * 1000) {
    const 상태 = await 판상태(game);
    if (상태.끝) break;
    const 모두 = await 악마들(game);
    const 수들 = 끝들.map((e) => 모두.filter((m) => 거리([m.x, m.z], e) < 반경).length);
    const 고른 = 수들[지금끝] > 0 ? 지금끝 : 수들.indexOf(Math.max(...수들));
    if (수들[고른] === 0) {
      await 쉬기(300);
      continue;
    }
    if (고른 !== 지금끝 && 거쳐) await 걸어가기(game, 거쳐[0], 거쳐[1], 4, 0.8);
    지금끝 = 고른;
    let 나 = await 위치(game);
    if (거리(나, 서자리들[고른]) > 1) {
      await 걸어가기(game, 서자리들[고른][0], 서자리들[고른][1], 4, 0.5);
      나 = await 위치(game);
    }
    const 곁 = 모두.filter((m) => 거리([m.x, m.z], 끝들[고른]) < 반경).sort((a, b) => 거리(나, [a.x, a.z]) - 거리(나, [b.x, b.z]));
    const [vx, vz] = [곁[0].x - 나[0], 곁[0].z - 나[1]];
    await game.key(Math.abs(vx) > Math.abs(vz) ? (vx > 0 ? 'RightArrow' : 'LeftArrow') : vz > 0 ? 'UpArrow' : 'DownArrow', { duration: 0.06 });
    const 쿨 = Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN));
    if (곁.length >= 폭탄수 && !(쿨 > 0)) {
      await game.key('Q');
      폭탄++;
      await 쉬기(300);
      기록.push(`${((Date.now() - 시작) / 1000).toFixed(1)}s 폭탄 곁${곁.length} 쿨 ${Number(await game.get('/Player(Clone)', 'PlayerStatus.BombCoolTime').catch(() => NaN)).toFixed(1)}`);
    }
    if (누르기) {
      await game.keyDown('Z');
      await 쉬기(1600);
      await game.keyUp('Z');
      친수++;
    } else {
      for (let i = 0; i < 8; i++) {
        await game.key('Z');
        친수++;
        await 쉬기(200);
      }
    }
    기록.push(`${((Date.now() - 시작) / 1000).toFixed(0)}s w${상태.웨이브} 나무${상태.세계수} 처치${상태.처치} 끝${고른} 곁${수들.join('/')}`);
  }
  const 상태 = await 판상태(game);
  const 결과글 = 상태.끝 ? await 결과읽기(game) : null;
  return { 이김: false, 결과글, 친수, 폭탄, 상태, 기록: 기록.slice(-30) };
}

export async function 길따라서서막기(game: GameDriver, 맵이름: string, 고양이: string, 길점들: [number, number][], 심을: [number, number][], 끝들: [number, number][], 서자리들: [number, number][], 거쳐: [number, number] | null, 초: number, 폭탄수 = 4, 누르기 = false) {
  const 들어감 = await 캐릭터선택으로(game);
  const 골라 = 고양이 ? await 고양이골라맵(game, 고양이) : null;
  if (골라 && !골라.됐다) return { 이김: false, 들어감, 골라 };
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 걸음: string[] = [];
  for (const [x, z] of 길점들) {
    const 간 = await 걸어가기(game, x, z, 8, 0.6);
    let 심은 = '';
    const 여기심기 = 심을.find((p) => 거리(p, [x, z]) < 0.1);
    if (간.닿음 && 여기심기) 심은 = (await 심기종류(game, -1)).심음 ? ' 심음' : ' 안심김';
    걸음.push(`${x},${z} ${간.닿음 ? '닿음' : `못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}`}${심은}`);
  }
  const 막음 = await 서서막기(game, 초, 끝들, 서자리들, 거쳐, 5, 폭탄수, 누르기);
  return { ...막음, 고양이: 골라?.고양이 ?? null, 걸음 };
}
