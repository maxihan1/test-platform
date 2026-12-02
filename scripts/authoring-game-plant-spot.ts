// 심을 자리 도우미. 심기 지도에서 좌표에 가장 가까운 심을 수 있는 칸과, 미리보기가 그 칸에 오도록 설 자리 · 바라볼 방향을 찍는다 (도메인/게임 §3.10 "맵 파악")
// 쓰는 법: npx tsx scripts/authoring-game-plant-spot.ts <자료 폴더> <곳 열쇠> <가로,세로> [--수 <칸 수>] (3D 는 x,z) · 설 자리까지 맵 훑기 격자로 거쳐 갈 점도 찍는다
//          npx tsx scripts/authoring-game-plant-spot.ts <자료 폴더> <곳 열쇠> --지금 [<미리보기 선택자>] · 도착해 미리보기를 띄운 뒤 그 자리가 심을 수 있는 칸인지 본다
// 2026-12-02 16136 은 심기 지도가 있는데도 앞 기록 자리 · 맵에 들어간 자리에 그대로 심다 세 번 졌다. 미리보기가 캐릭터 앞에 떠 서는 자리와 심기는 자리가 다른 것도 몰랐다
import { pathToFileURL } from 'node:url';

import { gameLink } from '@platform/kit/game';
import { 거쳐갈점 } from '@platform/kit/gameplay';
import { Game, type Link } from 'control-cli';

import { type 맵훑기, type 심기지도, 심기지도답, 심기지도읽기, 지도명령, 훑기읽기 } from './authoring-game-nav-file.js';
import { 곧게펴기, 곳격자, 길내기 } from './authoring-game-path.js';
import { 게임환경 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';

type 점 = readonly [number, number];
export interface 심을자리 { 칸: 점; 거리: number; 설자리?: 점; 방향?: 점 }

const 반올림 = (x: number): number => Math.round(x * 100) / 100;
const s = Math.SQRT1_2;
const 방향들: 점[] = [[1, 0], [-1, 0], [0, 1], [0, -1], [s, s], [s, -s], [-s, s], [-s, -s]];

/**
 * 좌표에서 가까운 심을 수 있는 칸(심기 지도에서 물은 칸 가운데)을 거리 순으로 수만큼 낸다. 미리보기 거리(앞거리)를 알면 칸마다 설 자리와 방향을 붙인다.
 * 좌표에서 칸으로 다가가는 방향부터 여덟 방향을 보고, 맵 훑기가 있으면 설 자리가 열린 칸인 첫 방향을 쓴다. 여덟 방향 모두 설 자리가 막힌 칸은 뺀다(물가 칸에 그대로 서게 하지 않는다)
 */
export function 가까운심을칸(지도: 심기지도, 훑음: 맵훑기 | null, p: 점, 수 = 3): 심을자리[] {
  const 크기 = 지도.칸크기;
  const 열림 = 훑음 === null ? null : new Set(훑음.열림.map(([i, j]) => `${i},${j}`));
  const 열렸나 = (q: 점): boolean => 열림 === null || 열림.has(`${Math.floor(q[0] / 크기)},${Math.floor(q[1] / 크기)}`);
  const 앞 = 지도.앞거리;
  const 붙이기 = ({ 칸, 거리 }: { 칸: 점; 거리: number }): 심을자리 | null => {
    const 기본 = { 칸, 거리: 반올림(거리) };
    if (앞 === undefined) return 기본;
    const [dx, dz] = 거리 === 0 ? [0, 0] : [(칸[0] - p[0]) / 거리, (칸[1] - p[1]) / 거리];
    const 차례 = [...방향들].sort((a, b) => b[0] * dx + b[1] * dz - (a[0] * dx + a[1] * dz));
    const 고른 = 차례.map((d) => ({ d, 섬: [칸[0] - 앞 * d[0], 칸[1] - 앞 * d[1]] as 점 })).find((x) => 열렸나(x.섬));
    return 고른 === undefined ? null : { ...기본, 설자리: [반올림(고른.섬[0]), 반올림(고른.섬[1])], 방향: [반올림(고른.d[0]), 반올림(고른.d[1])] };
  };
  return 지도.칸들
    .filter(([, , 됨]) => 됨)
    .map(([i, j]): 점 => [(i + 0.5) * 크기, (j + 0.5) * 크기])
    .map((칸) => ({ 칸, 거리: Math.hypot(칸[0] - p[0], 칸[1] - p[1]) }))
    .sort((a, b) => a.거리 - b.거리)
    .map(붙이기)
    .filter((x): x is 심을자리 => x !== null)
    .slice(0, 수);
}

/**
 * 출발에서 설 자리까지 거쳐 갈 점. 시뮬 · 조작 도우미와 같은 격자 길찾기(맵 훑기 열린 칸)다. 격자는 판 기록을 다 읽어 지으니 여러 번 부르면 지은 것을 넘긴다. 마지막 점은 설 자리 그대로다. 길을 못 내면 이유 글.
 * 16136 은 설 자리로 곧게 가다 사이의 못 심는 곳 상자 앞에 멈춰 심기가 안 됐다
 */
export function 설자리길(자료: string, 곳: string, 출발: 점, 설자리: 점, g: ReturnType<typeof 곳격자> = 곳격자(자료, 곳, [출발, 설자리])): 점[] | string {
  if (typeof g === 'string') return g;
  const r = 길내기(g, 출발, 설자리);
  return '틀림' in r ? r.틀림 : 거쳐갈점(() => 곧게펴기(g, r.점들), 출발, 설자리);
}

/**
 * 도착 뒤 확인. 켜진 미리보기의 실제 자리를 읽어 심기 지도 답을 본다. 미리보기는 캐릭터와 떨어져 뜨고 그 거리 · 방향이 게임마다 달라 짐작하지 않는다.
 * 0 심을 수 있다 · 1 심을 수 없거나 모른다(가장 가까운 심을 수 있는 칸까지 옮길 만큼을 찍는다) · 2 부를 수 없다
 */
async function 지금보기(자료: string, 곳: string, 준선택자: string | undefined, 트리: string, env: NodeJS.ProcessEnv, 길?: Link): Promise<number> {
  const 지도 = 심기지도읽기(자료, 곳);
  const 선택자 = 준선택자 ?? 지도?.선택자;
  if (지도 === null || 선택자 === undefined) {
    console.error(`[심을 자리] ${지도 === null ? `${곳} 의 심기 지도가 없다. ${지도명령(자료, 곳)}` : '심기 지도에 미리보기 선택자가 없다(옛 지도). --지금 뒤에 선택자를 준다'}`);
    return 2;
  }
  const 폰 = 잡은폰(트리);
  if (길 === undefined && 폰 === null) {
    console.error('[심을 자리] 잡은 디바이스가 없다. `npx tsx scripts/authoring-game-hold.ts`(PC 게임은 `--pc`)으로 잡고 부른다');
    return 2;
  }
  let 미리자리: unknown;
  try {
    const game = new Game(길 ?? (await gameLink({ ...env, ...게임환경(폰!) })));
    const 미리 = (await game.findAll(선택자)).find((o) => o.active !== false);
    if (미리 === undefined) {
      console.error(`[심을 자리] ${선택자} 로 켜진 미리보기를 못 찾았다. 심기 준비로 미리보기를 띄운 뒤 부른다`);
      return 2;
    }
    미리자리 = ((await game.call({ cmd: 'get', target: 미리.path, prop: 'Transform.position' })) as { value?: unknown }).value;
  } catch (e) {
    console.error(`[심을 자리] 게임에 못 물었다. ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
  if (!Array.isArray(미리자리) || 미리자리.length !== 3 || !미리자리.every((x) => typeof x === 'number')) {
    console.error('[심을 자리] 미리보기 자리(Transform.position)를 못 읽었다');
    return 2;
  }
  // 판단은 읽은 값 그대로 하고 반올림은 찍을 때만 한다(칸 경계에서 이웃 칸 답을 받지 않게). 3D(x,z) 게임만이다
  const p: 점 = [미리자리[0] as number, 미리자리[2] as number];
  const 보임 = 점글([반올림(p[0]), 반올림(p[1])]);
  const 답 = 심기지도답(지도, p);
  if (답 === true) {
    console.log(`[심을 자리] 미리보기가 ${보임} 에 있다. 심기 지도로 심을 수 있다. 지금 심는다`);
    return 0;
  }
  // 설 자리가 막힌 칸은 옮겨 갈 수 없어 같은 필터로 고른다
  const 가까운 = 가까운심을칸(지도, 훑기읽기(자료, 곳), p, 1)[0];
  const 옮김 = 가까운 === undefined ? '' : `가장 가까운 심을 수 있는 칸 ${점글(가까운.칸)} 까지 지금 방향 그대로 ${점글([반올림(가까운.칸[0] - p[0]), 반올림(가까운.칸[1] - p[1])])} 만큼 캐릭터를 옮기거나${가까운.설자리 === undefined ? '' : ` 설 자리 ${점글(가까운.설자리)} 에서 방향 ${점글(가까운.방향!)} 을 본 뒤`} 다시 본다`;
  console.log(`[심을 자리] 미리보기가 ${보임} 에 있다. 심기 지도로 ${답 === false ? '심을 수 없다' : '모른다(가까이 물은 칸이 없다)'}. ${가까운 === undefined ? '심을 수 있다고 답한 칸이 없다' : 옮김}`);
  return 1;
}

const 쓰는법 = '쓰는 법: npx tsx scripts/authoring-game-plant-spot.ts <자료 폴더> <곳 열쇠> <가로,세로> [--출발 <가로,세로>] [--수 <칸 수>] (3D 는 x,z · 출발은 지금 캐릭터 자리, 안 주면 좌표에서) · 또는 <자료 폴더> <곳 열쇠> --지금 [<미리보기 선택자>](3D x,z 게임만). 그 곳의 심기 지도(authoring-game-plant-ask.ts --맵)에서 찾는다';
const 점글 = (q: 점): string => `(${q.join(',')})`;
// 빈 값은 Number('') 가 0 이라 원점으로 읽힌다. 비었으면 틀린 것으로 본다
const 점읽기 = (글: string | undefined): 점 | null => {
  const 조각 = 글?.split(',');
  if (조각?.length !== 2 || 조각.some((x) => x.trim() === '')) return null;
  const [a, b] = 조각.map(Number);
  return Number.isFinite(a) && Number.isFinite(b) ? [a!, b!] : null;
};
const 길글 = (길: 점[] | string): string => (typeof 길 === 'string' ? `길을 못 냈다(${길})` : `거쳐 갈 점 ${JSON.stringify(길)}`);

/** 0 찍음(--지금 은 심을 수 있다) · 1 --지금 에서 심을 수 없다 · 2 부를 수 없다(인자 · 심기 지도 없음) */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link): Promise<number> {
  if (인자[2] === '--지금' && 인자[0] !== undefined && 인자[1] !== undefined && 인자.length <= 4) return 지금보기(인자[0], 인자[1], 인자[3], 트리, env, 길);
  // 깃발은 값과 함께 떼고, 남은 것은 정확히 자료 · 곳 · 좌표 셋이어야 한다(좌표 뒤에 붙인 --지금 을 조용히 넘기지 않게)
  const 깃발 = (이름: string): string | undefined => { const k = 인자.indexOf(이름); return k < 0 ? undefined : 인자[k + 1] ?? ''; };
  const 뺄 = new Set(['--수', '--출발'].flatMap((이름) => { const k = 인자.indexOf(이름); return k < 0 ? [] : [k, k + 1]; }));
  const 남은 = 인자.filter((_, i) => !뺄.has(i));
  const 수 = 깃발('--수') === undefined ? 3 : Number(깃발('--수'));
  const [자료, 곳, 자리글] = 남은;
  const p = 점읽기(자리글);
  const 출발글 = 깃발('--출발');
  const 출발 = 출발글 === undefined ? p : 점읽기(출발글);
  if (자료 === undefined || 곳 === undefined || 남은.length !== 3 || p === null || 출발 === null || !Number.isInteger(수) || 수 < 1) {
    console.error(`[심을 자리] ${쓰는법}`);
    return 2;
  }
  const 지도 = 심기지도읽기(자료, 곳);
  if (지도 === null) {
    console.error(`[심을 자리] ${곳} 의 심기 지도가 없다. ${지도명령(자료, 곳)}`);
    return 2;
  }
  const 칸들 = 가까운심을칸(지도, 훑기읽기(자료, 곳), p, 수);
  const 설자리들 = 칸들.flatMap((x) => (x.설자리 === undefined ? [] : [x.설자리]));
  const 격자 = 설자리들.length === 0 ? null : 곳격자(자료, 곳, [출발, ...설자리들]);
  console.log([
    `[심을 자리] ${곳} 에서 ${점글(p)} 가까운 심을 수 있는 칸${지도.끊김 ? '(심기 지도가 끊겨 안 물은 칸이 있다)' : ''}. ${지도.앞거리 === undefined ? `미리보기 거리를 모른다. 지도를 만들 때와 같은 미리보기를 띄운 채 같은 심기 지도 명령을 다시 부르면 다시 묻지 않고 거리만 잰다: ${지도명령(자료, 곳)}` : `미리보기는 캐릭터 앞 ${지도.앞거리} 에 뜬다. 서는 자리와 심기는 자리가 다르니 설 자리에 선 뒤 방향 쪽으로 짧게 걸어 바라보게 한다`}`,
    ...(칸들.length === 0 ? ['심을 수 있다고 답한 칸이 없다'] : 칸들.map((x, i) => `${i + 1}. 칸 ${점글(x.칸)} · 거리 ${x.거리}${x.설자리 === undefined ? '' : ` · 설 자리 ${점글(x.설자리)} 에서 방향 ${점글(x.방향!)} 을 본다 · ${길글(설자리길(자료, 곳, 출발, x.설자리, 격자!))}`}`)),
    `설 자리까지는 곧게 가지 않고 거쳐 갈 점을 차례로 걷는다(${출발글 === undefined ? '좌표에서 낸 길이다. 캐릭터가 다른 데 있으면 --출발 로 지금 자리를 준다' : `${점글(출발)} 에서 낸 길이다`}). 도착해 미리보기를 띄운 뒤 \`npx tsx scripts/authoring-game-plant-spot.ts ${자료} "${곳}" --지금\` 으로 그 자리가 심을 수 있는 칸인지 보고 누른다`,
  ].join('\n'));
  return 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) process.exit(await 실행(process.argv.slice(2)));
