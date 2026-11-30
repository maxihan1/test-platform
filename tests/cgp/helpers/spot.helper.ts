import type { GameDriver } from '@platform/kit';

import { 고양이골라맵 } from './cat.helper.js';
import { 길따라가기, 서서막기 } from './field.helper.js';
import { 심기점검 } from './plant.helper.js';
import { 결과읽기, 심기종류, 지키기, 캐릭터선택으로, type 맵모양 } from './play.helper.js';
import { 거리, 걸어가기, 스테이지로, 심긴식물, 판상태 } from './stage.helper.js';

export async function 들어가심기점검(game: GameDriver, 맵이름: string, 자리들: [number, number][]) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 점검 = await 심기점검(game, 자리들);
  return { 이김: false, 시작자리: 판.자리, 맵: 판.맵, ...점검 };
}

export async function 가서종류심기(game: GameDriver, 자리들: [number, number][], 장들: number[]) {
  const 줄: string[] = [];
  for (let i = 0; i < 자리들.length; i++) {
    const 간 = await 걸어가기(game, 자리들[i][0], 자리들[i][1], 6, 0.4);
    const 심은 = 간.닿음 ? await 심기종류(game, 장들[i] ?? 0) : null;
    줄.push(`${자리들[i].join(',')} 도착 ${간.자리.map((v) => v.toFixed(1)).join(',')} ${간.닿음 ? (심은?.심음 ? '심음' : `안심김 X${String(심은?.X)}`) : '못감'}`);
  }
  return { 이김: false, 줄, 식물: (await 심긴식물(game)).map((p) => `${p.종류}${String(p.레벨)}@${p.x.toFixed(1)},${p.z.toFixed(1)}`), 상태: await 판상태(game) };
}

export async function 길따라심기점검(game: GameDriver, 맵이름: string, 길점들: [number, number][], 자리들: [number, number][]) {
  const 가 = await 길따라가기(game, 맵이름, 길점들);
  const 점검 = await 심기점검(game, 자리들);
  return { 이김: false, 걸음: 가.걸음, ...점검 };
}

export async function 섬지키기판(game: GameDriver, 맵이름: string, 길점들: [number, number][], 심을: [number, number][], 초: number, 맵: 맵모양) {
  const 들어감 = await 캐릭터선택으로(game);
  const 골라 = 맵.고양이 ? await 고양이골라맵(game, 맵.고양이) : null;
  if (골라 && !골라.됐다) return { 이김: false, 들어감, 골라 };
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 걸음: string[] = [];
  for (const [x, z] of 길점들) {
    const 간 = await 걸어가기(game, x, z, 8, 0.6);
    const 여기 = 심을.some((p) => 거리(p, [x, z]) < 0.1);
    const 심은 = 간.닿음 && 여기 ? ((await 심기종류(game, -1)).심음 ? ' 심음' : ' 안심김') : '';
    걸음.push(`${x},${z} ${간.닿음 ? '닿음' : `못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}`}${심은}`);
  }
  const 지킴 = await 지키기(game, 초, [], 10, 0.5, '1', [], [0, 0], false, 3, 99, false, 맵);
  const 결과글 = 지킴.이김 || (await 판상태(game)).끝 ? await 결과읽기(game) : null;
  return { 이김: 지킴.이김, 결과글, 걸음, 상태: await 판상태(game), 기록: 지킴.기록.slice(-30) };
}

export async function 심고서서막기(game: GameDriver, 맵이름: string, 심을: [number, number][], 장: number, 오름길: [number, number][], 끝들: [number, number][], 서자리들: [number, number][], 초: number, 폭탄수 = 3) {
  const 들어감 = await 캐릭터선택으로(game);
  const 판 = await 스테이지로(game, 맵이름);
  if (판.자리 === null) return { 이김: false, 들어감, 판 };
  const 심음: string[] = [];
  for (const [x, z] of 심을) {
    const 간 = await 걸어가기(game, x, z, 6, 0.5);
    const 심은 = 간.닿음 ? (await 심기종류(game, 장)).심음 : false;
    심음.push(`${x},${z} ${간.닿음 ? (심은 ? '심음' : '안심김') : '못감'}`);
  }
  for (const [x, z] of 오름길) await 걸어가기(game, x, z, 6, 0.6);
  const 막음 = await 서서막기(game, 초, 끝들, 서자리들, null, 5, 폭탄수, false);
  return { ...막음, 심음 };
}
