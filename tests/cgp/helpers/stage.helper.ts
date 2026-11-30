import type { GameDriver } from '@platform/kit';

type 찾은것 = { path: string; text?: string; active?: false };
type 더있는드라이버 = GameDriver & {
  findAll(주소: string, o?: { inactive?: boolean }): Promise<찾은것[]>;
  scenes(): Promise<{ active: string }>;
};

export const 주소 = {
  고양이: '/Player(Clone)',
  세계수: '/Lumikantle',
  고기: '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/MeatPill/Num',
  처치: '/BossRoomHudCanvas/QuadrantHudRoot/QuadrantHud(Clone)/Block/KillPill/Num',
  웨이브: '//*[@name=WaveText]',
  남은악마: '//*[@name=LeftMonsterText]',
  남은시간: '//*[@name=LeftTimeText]',
};

export function 쉬기(ms: number): Promise<void> {
  return new Promise((r) => setTimeout(r, ms));
}
export const 더 = (game: GameDriver) => game as 더있는드라이버;

function 좌표(값: unknown): [number, number] {
  if (Array.isArray(값)) return [Number(값[0]), Number(값[2])];
  if (typeof 값 === 'string') {
    const 수 = 값.match(/-?\d+(\.\d+)?/g)?.map(Number) ?? [];
    return [수[0], 수[2]];
  }
  if (값 && typeof 값 === 'object') {
    const o = 값 as Record<string, number>;
    return [Number(o.x), Number(o.z)];
  }
  throw new Error(`위치 꼴을 모름: ${JSON.stringify(값)}`);
}

export async function 위치(game: GameDriver, 누구 = 주소.고양이): Promise<[number, number]> {
  return 좌표(await game.get(누구, 'Transform.position'));
}

const 숫자 = (글: string) => Number((글.replace(/<[^>]*>/g, '').match(/-?\d+(\.\d+)?/) ?? ['NaN'])[0]);

export async function 판상태(game: GameDriver) {
  const 읽기 = async <T>(f: () => Promise<T>, 없음: T): Promise<T> => {
    try {
      return await f();
    } catch {
      return 없음;
    }
  };
  return {
    고기: await 읽기(async () => 숫자(await game.text(주소.고기)), NaN),
    처치: await 읽기(async () => 숫자(await game.text(주소.처치)), NaN),
    웨이브: await 읽기(async () => (await game.text(주소.웨이브)).replace(/<[^>]*>/g, ''), '?'),
    남은: await 읽기(async () => (await game.text(주소.남은악마)).replace(/<[^>]*>/g, ''), '?'),
    시간: await 읽기(async () => (await game.text(주소.남은시간)).replace(/<[^>]*>/g, ''), '?'),
    세계수: await 읽기(async () => Number(await game.get(주소.세계수, 'Lumikantle.LumikantleHP.Value')), NaN),
    끝: await 읽기(async () => String(await game.get(주소.세계수, 'Lumikantle.IsGameOver')) === 'true', false),
  };
}

export async function 걸어가기(game: GameDriver, x: number, z: number, 한도초 = 8, 가까이 = 0.5): Promise<{ 닿음: boolean; 자리: [number, number] }> {
  const 끝 = Date.now() + 한도초 * 1000;
  let 눌린: string[] = [];
  const 바꾸기 = async (새: string[]) => {
    for (const k of 눌린) if (!새.includes(k)) await game.keyUp(k);
    for (const k of 새) if (!눌린.includes(k)) await game.keyDown(k);
    눌린 = 새;
  };
  let 자리 = await 위치(game);
  let 마지막움직임 = Date.now();
  let 앞자리 = 자리;
  let 비키기 = 0;
  try {
    while (Date.now() < 끝) {
      자리 = await 위치(game);
      const dx = x - 자리[0];
      const dz = z - 자리[1];
      if (Math.hypot(dx, dz) <= 가까이) return { 닿음: true, 자리 };
      if (Math.hypot(자리[0] - 앞자리[0], 자리[1] - 앞자리[1]) > 0.05) {
        마지막움직임 = Date.now();
        앞자리 = 자리;
      }
      if (Date.now() - 마지막움직임 > 800 && 비키기 < 3) {
        비키기++;
        const 축 = 비키기 % 2 === 1 ? [dx > 0 ? 'RightArrow' : 'LeftArrow'] : [dz > 0 ? 'UpArrow' : 'DownArrow'];
        await 바꾸기(축);
        await 쉬기(600);
        마지막움직임 = Date.now();
        continue;
      }
      const 키: string[] = [];
      if (Math.abs(dx) > 가까이 * 0.6) 키.push(dx > 0 ? 'RightArrow' : 'LeftArrow');
      if (Math.abs(dz) > 가까이 * 0.6) 키.push(dz > 0 ? 'UpArrow' : 'DownArrow');
      await 바꾸기(키);
    }
    return { 닿음: false, 자리 };
  } finally {
    await 바꾸기([]);
  }
}

export type 식물 = { 주소: string; 종류: string; 레벨: number; x: number; z: number };

export async function 심긴식물(game: GameDriver): Promise<식물[]> {
  const 모두 = await 더(game).findAll("//*[contains(@name,'_Level')]");
  const 목록: 식물[] = [];
  for (const o of 모두) {
    const m = o.path.match(/\/PooledObjectsRoot\/(\w+)_Level(\d)\/\1_Level\2\(Clone\)(\[\d+\])?$/);
    if (!m) continue;
    try {
      const [x, z] = await 위치(game, o.path);
      목록.push({ 주소: o.path, 종류: m[1], 레벨: Number(m[2]), x, z });
    } catch {
    }
  }
  return 목록;
}

export async function 심기(game: GameDriver, 장넘김 = 0, 최대X = 3): Promise<{ 심음: boolean; 앞: number; 뒤: number; X: number }> {
  const 앞 = (await 심긴식물(game)).length;
  const 미리보기있나 = async () => (await game.findAll("//*[contains(@name,'_Preview(Clone)')]").catch(() => [])).length > 0;
  let 넘김 = false;
  for (let n = 1; n <= 최대X; n++) {
    if (!(await 미리보기있나())) {
      await game.key('X');
      for (let i = 0; i < 8 && !(await 미리보기있나()); i++) await 쉬기(200);
    }
    if (!넘김) {
      넘김 = true;
      for (let i = 0; i < 장넘김; i++) {
        await 쉬기(200);
        await game.key('E');
      }
      await 쉬기(300);
    }
    await game.key('X');
    for (let i = 0; i < 4; i++) {
      await 쉬기(200);
      const 뒤 = (await 심긴식물(game)).length;
      if (뒤 > 앞) return { 심음: true, 앞, 뒤, X: n };
    }
  }
  return { 심음: false, 앞, 뒤: (await 심긴식물(game)).length, X: 최대X };
}

export async function 방향(game: GameDriver): Promise<number> {
  const 값 = (await game.get(주소.고양이, 'Transform.eulerAngles')) as number[];
  return Number(값[1]);
}

export async function 오른쪽보기(game: GameDriver, 한도ms = 700): Promise<number> {
  const 끝 = Date.now() + 한도ms;
  await game.keyDown('RightArrow');
  try {
    for (;;) {
      const y = await 방향(game).catch(() => NaN);
      if ((y >= 70 && y <= 110) || Date.now() >= 끝) return y;
    }
  } finally {
    await game.keyUp('RightArrow');
  }
}

export async function 보고먹이기(game: GameDriver, 대상: 식물, 누름초 = 1, 번 = 2): Promise<{ 닿음: boolean; 고기앞: number; 고기뒤: number }> {
  let 간 = await 걸어가기(game, 대상.x - 1.3, 대상.z, 6, 0.35);
  if (!간.닿음 && 대상.x > 26) {
    await 걸어가기(game, 24.3, 27.4, 4, 0.6);
    간 = await 걸어가기(game, 대상.x - 1.3, 대상.z, 6, 0.35);
  }
  if (!간.닿음) return { 닿음: false, 고기앞: NaN, 고기뒤: NaN };
  await 오른쪽보기(game);
  const 고기앞 = (await 판상태(game)).고기;
  for (let i = 0; i < 번; i++) await game.key('C', { duration: 누름초 });
  await 쉬기(400);
  return { 닿음: true, 고기앞, 고기뒤: (await 판상태(game)).고기 };
}

export async function 장면(game: GameDriver): Promise<string> {
  return (await 더(game).scenes()).active;
}

async function 맵제목(game: GameDriver): Promise<string | null> {
  const 모두 = (await 더(game).findAll('//*[@name=MapTitleText]').catch(() => [])).filter((o) => o.active !== false);
  return 모두[0]?.text ?? null;
}

export async function 스테이지로(game: GameDriver, 맵 = '소심한 눈사람'): Promise<{ 장면: string; 자리: [number, number] | null; 초: number; 맵?: string | null }> {
  const 시작 = Date.now();
  let 고른맵: string | null = null;
  if ((await 장면(game)) === 'CharSelectLocal') {
    for (const 키들 of [['Return'], ['DownArrow', 'Return']]) {
      if ((await 맵제목(game)) !== null) break;
      for (const 키 of 키들) {
        await game.key(키);
        await 쉬기(400);
      }
      for (let i = 0; i < 8 && (await 맵제목(game)) === null; i++) await 쉬기(500);
    }
    for (let i = 0; i < 11 && (고른맵 = await 맵제목(game)) !== 맵; i++) {
      await game.key('E');
      await 쉬기(900);
    }
    if (고른맵 !== 맵) return { 장면: 'CharSelectLocal', 자리: null, 초: (Date.now() - 시작) / 1000, 맵: 고른맵 };
    await game.key('Return');
  }
  while (Date.now() - 시작 < 40_000) {
    await 쉬기(500);
    if ((await 장면(game)) === 'CharSelectLocal') continue;
    try {
      const 자리 = await 위치(game);
      if (Number.isNaN((await 판상태(game)).고기)) continue;
      return { 장면: await 장면(game), 자리, 초: (Date.now() - 시작) / 1000, 맵: 고른맵 };
    } catch {
      continue;
    }
  }
  return { 장면: await 장면(game), 자리: null, 초: (Date.now() - 시작) / 1000, 맵: 고른맵 };
}

export async function 상태보기(game: GameDriver) {
  return { ...(await 판상태(game)), 자리: await 위치(game).catch(() => null), 식물: (await 심긴식물(game)).map((p) => `${p.종류}${p.레벨}@${p.x.toFixed(1)},${p.z.toFixed(1)}`) };
}

export async function 여러곳심기(game: GameDriver, 자리들: [number, number][], 장넘김 = 0, 장넘김들: number[] = []) {
  const 결과: string[] = [];
  for (const [x, z] of 자리들) {
    const 간 = await 걸어가기(game, x, z, 6, 0.4);
    if (!간.닿음) {
      결과.push(`${x},${z} 못감 ${간.자리.map((v) => v.toFixed(1)).join(',')}`);
      continue;
    }
    let 심은 = await 심기(game, 장넘김들[결과.length] ?? 장넘김);
    let 비킨 = '';
    for (const dz of [0, 0.6, 1.2]) {
      if (심은.심음) break;
      if (dz > 0) {
        await 걸어가기(game, x, z + dz, 3, 0.3);
        비킨 = ` z+${dz}`;
      } else await 쉬기(1000);
      심은 = await 심기(game, 0);
    }
    결과.push(`${x},${z} ${심은.심음 ? '심음' : '안심김'}${비킨} ${심은.앞}→${심은.뒤}`);
  }
  return { 결과, 상태: await 상태보기(game) };
}

export async function 식물체력(game: GameDriver, p: 식물): Promise<number> {
  const 지금 = Number(await game.get(p.주소, 'PlantStatus.CurHP.Value').catch(() => NaN));
  const 최대 = Number(await game.get(p.주소, 'PlantStatus.MaxHP').catch(() => NaN));
  return 지금 / 최대;
}

export async function 바닥고기(game: GameDriver): Promise<[number, number][]> {
  const 모두 = await 더(game).findAll("//*[contains(@name,'MeatDrop(Clone)')]");
  const 자리들: [number, number][] = [];
  for (const o of 모두) {
    const 자리 = await 위치(game, o.path).catch(() => null);
    if (자리) 자리들.push(자리);
  }
  return 자리들;
}

export const 거리 = (a: [number, number], b: [number, number]) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export async function 악마들(game: GameDriver): Promise<{ 주소: string; x: number; z: number }[]> {
  const 모두 = [...(await 더(game).findAll("//*[contains(@name,'Monster')]")), ...(await 더(game).findAll("//*[contains(@name,'Boss')]").catch(() => []))];
  const 목록: { 주소: string; x: number; z: number }[] = [];
  for (const o of 모두) {
    if (!/(Monster\w*|_Boss\w*|MiddleBoss\w*)\(Clone\)(\[\d+\])?$/.test(o.path) || /Effect/.test(o.path)) continue;
    const 자리 = await 위치(game, o.path).catch(() => null);
    if (자리) 목록.push({ 주소: o.path, x: 자리[0], z: 자리[1] });
  }
  return 목록;
}
