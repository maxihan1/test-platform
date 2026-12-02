// 게임 맵 훑기 — 맵에 들어간 뒤 캐릭터를 세워 둔 채 게임 NavMeshAgent 에 목적지만 넣어 칸마다 갈 수 있나 묻고, 못 심는 곳 오브젝트의 모양을 읽어 자료 폴더에 남긴다 (도메인/게임 §3.10 「맵 파악」)
// 쓰는 법: npx tsx scripts/authoring-game-nav.ts <자료 폴더> <곳 열쇠> <캐릭터 주소> [--막음 '<선택자>']… [--상한 <칸 수>] — 끊기면 같은 명령을 다시 불러 이어 묻는다
// 2026-11-29 사용자 — 손이 곧게 가다 막히고(셋째 맵 이동 0/8) 격자가 대부분 모름(둘째 맵 3038칸 중 2718)이었다. SDK 를 안 고치고 지금 빌드로 된다(11-29 둘째 맵 · 칸 1922개 4분 50초 · 두 번 같은 결과)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { gameLink } from '@platform/kit/game';
import { Game, type Link } from 'control-cli';

import { type 막음모양, type 맵훑기, 훑기읽기, 훑기파일 } from './authoring-game-nav-file.js';
import { 칸크기 } from './authoring-game-path.js';
import { 끊김받기, 느리게, type 느린시간, 차례로묻기 } from './authoring-game-slow.js';
import { 게임환경 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';

/** 이만큼 지나면 묻기를 그만두고 여기까지 남긴다(첫 값 · 셸 한도 10분에 남기고 되돌릴 시간을 남긴다). 끊긴 훑기는 다시 부르면 이어 묻는다 — 칸 수 상한은 없다(2026-11-29 사용자 「상한을 없애는 거지 그렇게 해」 · 16119 다섯째 맵이 2,500칸 상한에서 끊겼다) */
export const 훑기한도ms = 8 * 60_000;
/** 이만큼 물을 때마다 멈춤 · 캐릭터 자리 · 시간 배율을 본다(첫 값) */
export const 멈춤보기칸 = 20;
/**
 * 묻는 동안 둘 시간 배율. 0 이면 엔진이 길 계산을 진행하지 않아 캐릭터 옆 칸만 답이 나온다(11-29 시험 13초에 열린 칸 4 · #16133 열린 칸 3).
 * 1 이면 훑는 5분 동안 게임이 혼자 진행돼 진다(#16133 웨이브 1/6 에서 패배). 길 계산은 배율이 0 만 아니면 프레임마다 진행된다
 * (2026-12-02 Unity 6000.3.10f1 빈 장면 실측 · 배율 1 · 0.05 · 0.01 · 0.001 · 0.0001 은 먼 목적지 25곳이 모두 1프레임 안에 PathComplete, 0 은 120프레임 기다려도 0곳).
 * 0.01 이면 5분 훑기에 게임 시간은 3초만 흐른다. 물리는 안 쓴다
 */
export const 훑기배율 = 0.01;
/** 목적지를 게임이 이보다 멀리 옮기면 그 칸은 걸을 곳이 아니다(칸 반 변) */
const 옮김한도 = 칸크기 / 2;

/**
 * 시작 칸에서 네 이웃으로 번지며 칸마다 묻는다 — 열린 칸만 번지고 막힌 칸은 가장자리로 남는다. 상한 · 한도에 닿으면 끊김.
 * 묻기가 null(모름 · 길 계산이 시간 안에 안 끝났거나 결과를 못 읽음)이면 막힘으로 치지 않고 맨 뒤에 한 번 더 묻는다. 그래도 모르면 끊김이다(authoring-game-slow 차례로묻기).
 * 다 물었으면 열린 칸들은 막힌 칸 띠로 둘러싸여, 그 밖은 캐릭터가 못 가는 곳이다.
 * 앞 — 끊긴 훑기를 잇는다. 번지던 가장자리(줄)와 모름 칸은 남기지 않아도 열린 칸의 이웃 가운데 안 물은 칸이라 다시 구한다
 */
export async function 번져채우기(시작: [number, number], 묻기: (i: number, j: number) => Promise<boolean | null>, 상한 = Infinity, 그만?: () => boolean, 앞?: Pick<맵훑기, '열림' | '막힘'>): Promise<Pick<맵훑기, '열림' | '막힘' | '끊김'> & { 모름: number }> {
  const 열림: Array<[number, number]> = 앞 === undefined ? [] : [...앞.열림];
  const 막힘: Array<[number, number]> = 앞 === undefined ? [] : [...앞.막힘];
  // 상한은 이번 부르기에서 물은 칸만 센다 — 앞 칸까지 세면 이어 부르기가 하나도 안 묻고 끝난다
  const 앞수 = 열림.length + 막힘.length;
  const 본 = new Set<string>([...열림, ...막힘].map(([i, j]) => `${i},${j}`));
  const 줄: Array<[number, number]> = [];
  const 넣기 = (a: number, b: number): void => {
    if (본.has(`${a},${b}`)) return;
    본.add(`${a},${b}`);
    줄.push([a, b]);
  };
  const 이웃 = (i: number, j: number): Array<[number, number]> => [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]];
  if (앞 === undefined) 넣기(시작[0], 시작[1]);
  else for (const [i, j] of 열림) for (const [a, b] of 이웃(i, j)) 넣기(a, b);
  const r = await 차례로묻기(
    줄,
    ([i, j]) => `${i},${j}`,
    async ([i, j]) => {
      const 답 = await 묻기(i, j);
      if (답 === true) {
        열림.push([i, j]);
        for (const [a, b] of 이웃(i, j)) 넣기(a, b);
      } else if (답 === false) 막힘.push([i, j]);
      return 답;
    },
    () => 열림.length + 막힘.length - 앞수 >= 상한 || 그만?.() === true,
  );
  return { 열림, 막힘, 끊김: r.끊김, 모름: r.모름.length };
}

const 벡 = (v: unknown): [number, number, number] | null => (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number') ? (v as [number, number, number]) : null);
const 수 = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** 오브젝트 하나의 바닥 모양 — 상자 충돌체(돌림 · 크기 반영) → 구 충돌체 → 충돌체 테두리 상자 차례. 충돌체가 없으면 null */
export async function 모양읽기(읽기: (prop: string) => Promise<unknown>): Promise<막음모양 | null> {
  const [자리, 각, 배] = [벡(await 읽기('Transform.position')), 벡(await 읽기('Transform.eulerAngles')), 벡(await 읽기('Transform.lossyScale'))];
  const [상중, 상크] = [벡(await 읽기('BoxCollider.center')), 벡(await 읽기('BoxCollider.size'))];
  if (자리 !== null && 각 !== null && 배 !== null && 상중 !== null && 상크 !== null) {
    const r = (각[1] * Math.PI) / 180;
    const [lx, lz] = [상중[0] * 배[0], 상중[2] * 배[2]];
    return { 중심: [자리[0] + lx * Math.cos(r) + lz * Math.sin(r), 자리[2] - lx * Math.sin(r) + lz * Math.cos(r)], 반: [Math.abs(상크[0] * 배[0]) / 2, Math.abs(상크[2] * 배[2]) / 2], 각: 각[1] };
  }
  const [구중, 구반] = [벡(await 읽기('SphereCollider.center')), 수(await 읽기('SphereCollider.radius'))];
  if (자리 !== null && 각 !== null && 배 !== null && 구중 !== null && 구반 !== null) {
    const r = (각[1] * Math.PI) / 180;
    const [lx, lz] = [구중[0] * 배[0], 구중[2] * 배[2]];
    return { 중심: [자리[0] + lx * Math.cos(r) + lz * Math.sin(r), 자리[2] - lx * Math.sin(r) + lz * Math.cos(r)], 반지름: 구반 * Math.max(Math.abs(배[0]), Math.abs(배[2])) };
  }
  const [테중, 테크] = [벡(await 읽기('Collider.bounds.center')), 벡(await 읽기('Collider.bounds.size'))];
  return 테중 === null || 테크 === null ? null : { 중심: [테중[0], 테중[2]], 반: [테크[0] / 2, 테크[2] / 2], 각: 0 };
}

const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/** 막음 선택자마다 찾은 오브젝트의 바닥 모양과 경로 — 경로는 속성 규칙을 막는 물체 묶음마다 세는 데 쓴다(authoring-game-fields 속성빠짐) */
export async function 막음읽기(game: Pick<Game, 'call' | 'findAll'>, 막음들: readonly string[]): Promise<막음모양[]> {
  const 들: 막음모양[] = [];
  for (const 선택자 of 막음들) {
    for (const f of await game.findAll(선택자)) {
      const 모양 = await 모양읽기(async (prop) => ((await game.call({ cmd: 'get', target: f.path, prop }).catch(() => ({ ok: false }))) as { value?: unknown }).value);
      if (모양 !== null) 들.push({ ...모양, 이름: f.path });
    }
  }
  return 들;
}

/** 다 물은 훑기의 못 심는 곳만 다시 읽는다 — 캐릭터가 안 읽히거나(맵 밖) 하나도 못 찾으면 앞 것을 덮지 않고 틀림 */
export async function 막음다시읽기(game: Pick<Game, 'call' | 'findAll'>, 앞: 맵훑기, 캐릭터: string, 막음들: readonly string[]): Promise<맵훑기 | { 틀림: string }> {
  const 자리 = ((await game.call({ cmd: 'get', target: 캐릭터, prop: 'Transform.position' }).catch(() => ({ ok: false }))) as { value?: unknown }).value;
  if (벡(자리) === null) return { 틀림: `${캐릭터} 의 자리를 못 읽었다 — ${앞.곳} 맵에 들어가 캐릭터가 나온 뒤 부른다(앞 못 심는 곳은 그대로 둔다)` };
  const 못심음 = await 막음읽기(game, 막음들);
  if (못심음.length === 0) return { 틀림: `--막음 으로 찾은 오브젝트가 없다 — ${앞.곳} 맵인지 · 선택자가 맞는지 본다(앞 못 심는 곳은 그대로 둔다)` };
  return { ...앞, 못심음 };
}

/**
 * 게임에 맵을 묻는다 — 캐릭터의 NavMeshAgent 를 멈춰 두고 칸 가운데를 목적지로 넣어, 게임이 옮긴 목적지가 칸 안이고 길이 끝까지 나면 열린 칸.
 * 묻는 동안은 시간 배율을 훑기배율로 둔다(authoring-game-slow 느리게). 끝나면 길을 지우고 멈춤 · 시간 배율을 처음 값으로 되돌린다(0 이었으면 0. 멈춤 표시와 어긋나지 않게).
 * 길 계산이 2초 안에 안 끝났거나 그 결과를 못 읽은 칸은 막힘이 아니라 모름이다. 원인이 무엇이든(게임이 스스로 시간을 멈춤 · 장면을 여는 중 · 느린 디바이스) 틀린 지도를 다 물었다로 남기지 않는다.
 * 끊음 신호가 오면(셸이 한도에서 끊을 때) 묻기와 못 심는 곳 읽기를 그만두고 끊김으로 남긴 뒤 되돌린다.
 * 판을 하는 것이 아니라 지도를 보는 것이다 — 그래도 캐릭터가 옮겨지거나 게임이 배율을 바꾸면 풀림에 남긴다
 */
export async function 게임훑기(game: Pick<Game, 'call' | 'findAll' | 'timeScale' | 'setTimeScale' | 'getStatic' | 'setStatic'>, 곳: string, 캐릭터: string, 막음들: readonly string[], 상한 = Infinity, 한도ms = 훑기한도ms, 앞?: 맵훑기, 끊음?: AbortSignal, 자료?: string): Promise<맵훑기 | { 틀림: string }> {
  const 읽기 = async (target: string, prop: string): Promise<unknown> => ((await game.call({ cmd: 'get', target, prop }).catch(() => ({ ok: false }))) as { value?: unknown }).value;
  const 쓰기 = async (prop: string, value: string): Promise<unknown> => ((await game.call({ cmd: 'set', target: 캐릭터, prop, value })) as { value?: unknown }).value;
  const 처음 = 벡(await 읽기(캐릭터, 'Transform.position'));
  const 멈춤 = await 읽기(캐릭터, 'NavMeshAgent.isStopped');
  if (처음 === null || typeof 멈춤 !== 'boolean') return { 틀림: `${캐릭터} 의 자리나 NavMeshAgent 를 못 읽었다 — 맵에 들어가 캐릭터가 나온 뒤 부르고, 캐릭터 주소가 NavMeshAgent 가 붙은 오브젝트인지 본다` };
  const 시작때 = Date.now();
  await 쓰기('NavMeshAgent.isStopped', 'true').catch(() => undefined);
  // 멈추지 않았으면 캐릭터가 목적지마다 걸어가 판을 바꾼다 — 묻지 않는다
  if ((await 읽기(캐릭터, 'NavMeshAgent.isStopped')) !== true) return { 틀림: `${캐릭터} 의 NavMeshAgent.isStopped 를 못 켰다 — 캐릭터가 움직이므로 묻지 않는다` };
  let 느림: 느린시간 | undefined;
  try {
    const 둠 = await 느리게(game, 훑기배율, { 물리: false, 이름: '맵 훑기', 자료 });
    if ('틀림' in 둠) return { 틀림: 둠.틀림 };
    느림 = 둠;
    // 멈춤이 풀리거나 캐릭터가 옮겨지거나 게임이 배율을 바꾸면(히트스톱 · 일시정지) 다시 두고 기록한다 — 11-29 둘째 맵 5분 훑기 두 번에 멈춤은 안 풀렸는데 캐릭터가 15 쯤 옮겨져 있었다(이유 모름 · 두 번의 맵 결과는 칸 하나까지 같았다)
    const 풀림: 맵훑기['풀림'] = [];
    let 물은수 = 0;
    let 낯선값 = false;
    const 살피기 = async (): Promise<void> => {
      const [멈춤지금, 자리] = [await 읽기(캐릭터, 'NavMeshAgent.isStopped'), 벡(await 읽기(캐릭터, 'Transform.position')) ?? 처음];
      const 배율 = await 둠.확인();
      if (멈춤지금 !== true || Math.hypot(자리[0] - 처음[0], 자리[2] - 처음[2]) > 옮김한도 || 배율 !== null) {
        풀림.push({ 물은수, 초: Math.round((Date.now() - 시작때) / 100) / 10, 자리, 멈춤: 멈춤지금 === true, ...(배율 === null ? {} : { 배율 }) });
        if (멈춤지금 !== true) await 쓰기('NavMeshAgent.isStopped', 'true').catch(() => undefined);
      }
    };
    const 묻기 = async (i: number, j: number): Promise<boolean | null> => {
      if ((물은수 += 1) % 멈춤보기칸 === 0) await 살피기();
      const [x, z] = [(i + 0.5) * 칸크기, (j + 0.5) * 칸크기];
      // 목적지를 못 넣었으면 걸을 수 있는지 모른다. 게임이 멀리 옮겼으면 걸을 곳이 아니다
      const 옮긴 = 벡(await 쓰기('NavMeshAgent.destination', `[${x},${처음[1]},${z}]`).catch(() => null));
      if (옮긴 === null) return null;
      if (Math.hypot(옮긴[0] - x, 옮긴[2] - z) > 옮김한도) return false;
      // 길 계산이 아직이면 앞 칸의 결과가 읽힌다. 2초를 넘거나 읽기가 실패해 알 수 없는 값이면 모름이다 — 게임이 시간을 멈췄을 수 있어 배율부터 다시 본다
      let 대기: unknown = true;
      for (let k = 0; k < 40 && (대기 = await 읽기(캐릭터, 'NavMeshAgent.pathPending')) === true; k += 1) await 쉬기(50);
      if (대기 !== false) {
        await 살피기();
        return null;
      }
      // 막힘은 게임이 길이 안 난다고 답했을 때만이다. 못 읽은 값으로 막힘을 남기면 틀린 지도가 다 물었다로 남는다
      const 상태 = await 읽기(캐릭터, 'NavMeshAgent.pathStatus');
      if (상태 === 'PathComplete') return true;
      if (상태 === 'PathPartial' || 상태 === 'PathInvalid') return false;
      // 읽었는데 모르는 값이면(숫자 enum 을 주는 SDK 등) 연결 문제와 헷갈리지 않게 한 번 찍는다
      if (상태 !== undefined && !낯선값) {
        낯선값 = true;
        console.error(`[맵 훑기] pathStatus 를 모르는 값 ${JSON.stringify(상태)} 으로 읽어 모름으로 둔다. PathComplete · PathPartial · PathInvalid 글자로 주는지 SDK 를 본다`);
      }
      await 살피기();
      return null;
    };
    // 캐릭터 칸 가운데가 벽 옆이라 안 열리면 둘레 칸에서 시작한다 — 열린 칸이 하나도 없으면 맵 전체가 막힘이 된다
    const [ci, cj] = [Math.floor(처음[0] / 칸크기), Math.floor(처음[2] / 칸크기)];
    // 끊긴 훑기를 이으면 시작 칸을 다시 안 찾는다 — 앞에 열린 칸들의 가장자리부터 묻는다
    let 시작: [number, number] | undefined = 앞?.열림[0];
    let 둘레모름 = 0;
    if (시작 === undefined) {
      for (const [a, b] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]] as const) {
        const 답 = await 묻기(ci + a, cj + b);
        if (답 === null) 둘레모름 += 1;
        if (답 === true) {
          시작 = [ci + a, cj + b];
          break;
        }
      }
    }
    if (시작 === undefined) return { 틀림: `캐릭터 둘레 칸이 하나도 안 열렸다${둘레모름 > 0 ? `(${둘레모름}칸은 목적지를 못 넣었거나 길 계산이 2초 안에 안 끝났거나 결과를 못 읽어 모름. 게임이 멈췄거나 장면을 여는 중이거나 연결이 불안정할 수 있다)` : ''}. 캐릭터가 맵 위에 섰는지 · 캐릭터 주소가 맞는지 본다` };
    const 채움 = await 번져채우기(시작, 묻기, 상한, () => 끊음?.aborted === true || Date.now() - 시작때 > 한도ms, 앞);
    // 이어 묻기에 --막음 을 안 줬으면 앞 것을 지킨다 — 주면 이번에 읽은 것으로 바꾼다. 끊음 신호가 왔으면 배율을 빨리 되돌리려고 안 읽는다(이어 부를 때 --막음 으로 다시 읽는다)
    const 못심음: 막음모양[] = 끊음?.aborted === true || (앞 !== undefined && 막음들.length === 0) ? [...(앞?.못심음 ?? [])] : await 막음읽기(game, 막음들);
    const 모든풀림 = [...(앞?.풀림 ?? []), ...풀림];
    const 때 = new Date().toISOString();
    return { 곳, 칸크기, ...채움, 못심음, 캐릭터, 때, 처음때: 앞 === undefined ? new Date(시작때).toISOString() : (앞.처음때 ?? 앞.때), ...(모든풀림.length === 0 ? {} : { 풀림: 모든풀림 }) };
  } finally {
    await game.call({ cmd: 'call', target: 캐릭터, method: 'NavMeshAgent.ResetPath' }).catch(() => undefined);
    await 쓰기('NavMeshAgent.isStopped', String(멈춤)).catch(() => undefined);
    await 느림?.복원();
  }
}

const 쓰는법 = "쓰는 법: npx tsx scripts/authoring-game-nav.ts <자료 폴더> <곳 열쇠> <캐릭터 주소> [--막음 '<선택자>']… [--상한 <이번에 물을 칸 수>] — 맵에 들어가 캐릭터가 나온 뒤, 잡은 PC · 폰에서 부른다. 한 번은 8분까지라 「다 못 물었다」면 같은 명령을 다시 불러 이어 묻는다. 이미 다 물은 맵은 다시 안 묻는다(다시 훑으려면 그 파일을 지운다)";

/** 명령 입출력 — 0 남겼다 · 1 게임에 못 물었다 · 2 인자가 틀렸다 */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link): Promise<number> {
  const 막음들: string[] = [];
  let 상한 = Infinity;
  const 남음: string[] = [];
  for (let k = 0; k < 인자.length; k += 1) {
    if (인자[k] === '--막음' && 인자[k + 1] !== undefined) 막음들.push(인자[++k]!);
    else if (인자[k] === '--상한' && Number.isInteger(Number(인자[k + 1])) && Number(인자[k + 1]) > 0) 상한 = Number(인자[++k]);
    else 남음.push(인자[k]!);
  }
  const [자료, 곳, 캐릭터] = 남음;
  if (자료 === undefined || 곳 === undefined || 캐릭터 === undefined || 남음.length > 3) {
    console.error(`[맵 훑기] 인자가 틀렸다\n${쓰는법}`);
    return 2;
  }
  // 이미 다 물은 맵은 다시 안 묻는다 — 큰 맵을 처음부터 다시 물으면 8분에서 끊긴 훑기로 다 물은 것을 덮는다. 다시 훑으려면 파일을 지운다
  const 앞 = 훑기읽기(자료, 곳);
  // 다 물은 맵에 --막음 을 주면 칸은 두고 못 심는 곳만 다시 읽는다 — 막는 물체 묶음마다 속성 규칙 줄을 세려면 이름이 있어야 한다(옛 훑기 · --막음 없이 훑은 맵)
  const 막음만 = 앞 !== null && !앞.끊김 && 앞.칸크기 === 칸크기 && 막음들.length > 0;
  if (앞 !== null && !앞.끊김 && 앞.칸크기 === 칸크기 && !막음만) {
    console.log(`[맵 훑기] ${곳} 은 이미 다 물었다(열린 칸 ${앞.열림.length} · 막힌 칸 ${앞.막힘.length}) — 다시 훑으려면 ${훑기파일(자료, 곳)} 를 지우고 부른다`);
    return 0;
  }
  const 폰 = 잡은폰(트리);
  if (길 === undefined && 폰 === null) {
    console.error('[맵 훑기] 잡은 디바이스가 없다 — `npx tsx scripts/authoring-game-hold.ts`(PC 게임은 `--pc`)으로 잡고 맵에 들어간 뒤 부른다');
    return 2;
  }
  let r: 맵훑기 | { 틀림: string };
  try {
    // 끊긴 훑기면 이어 묻는다
    const 이어 = 앞 !== null && 앞.끊김 && 앞.칸크기 === 칸크기 ? 앞 : undefined;
    const game = new Game(길 ?? (await gameLink({ ...env, ...게임환경(폰!) })));
    // 셸이 한도에서 끊으면 묻기를 그만두고 시간 배율 · 멈춤을 되돌린 뒤 끊김으로 남긴다.
    // ponytail: SIGKILL 로 바로 죽으면 배율이 훑기배율로 남는다. 그런 셸이 나오면 멈춤 표시처럼 파일로 남겨 다음 부르기가 되돌린다
    r = 막음만 && 앞 !== null ? await 막음다시읽기(game, 앞, 캐릭터, 막음들) : await 끊김받기((끊음) => 게임훑기(game, 곳, 캐릭터, 막음들, 상한, 훑기한도ms, 이어, 끊음, 자료));
  } catch (e) {
    r = { 틀림: `게임에 못 물었다 — ${e instanceof Error ? e.message : String(e)}` };
  }
  if ('틀림' in r) {
    console.error(`[맵 훑기] ${r.틀림}`);
    return 1;
  }
  mkdirSync(join(자료, 'game-nav'), { recursive: true });
  writeFileSync(훑기파일(자료, 곳), JSON.stringify(r));
  const 이번풀림 = (r.풀림 ?? []).slice(앞 !== null && 앞.끊김 && 앞.칸크기 === 칸크기 ? (앞.풀림?.length ?? 0) : 0);
  if (이번풀림.length > 0) {
    const 배율바뀜 = 이번풀림.filter((x) => x.배율 !== undefined).length;
    console.log(`[맵 훑기] 묻는 동안 캐릭터가 옮겨졌거나 멈춤이 풀렸거나 게임이 시간 배율을 바꿨다 ${이번풀림.length}번(처음 ${이번풀림[0]!.초}초 · 자리 ${이번풀림[0]!.자리.join(',')} · 멈춤 ${이번풀림[0]!.멈춤 ? '그대로' : '풀림'}${배율바뀜 > 0 ? ` · 배율 바뀜 ${배율바뀜}번은 다시 두었다` : ''}). 맵 지도는 같지만 판이 바뀌었을 수 있다`);
  }
  const 왜끊김 = (r.모름 ?? 0) > 0 ? `모름 ${r.모름}칸은 목적지를 못 넣었거나 길 계산이 2초 안에 안 끝났거나 결과를 못 읽었다. 게임이 멈췄거나 장면을 여는 중이거나 연결이 불안정할 수 있다` : '한도에 닿았다';
  console.log(`[맵 훑기] ${곳} — 열린 칸 ${r.열림.length} · 막힌 칸 ${r.막힘.length}${r.끊김 ? ` · 다 못 물었다(${왜끊김} · 나머지는 모름 · 같은 명령을 다시 부르면 이어 묻는다 · 끊긴 채로는 자리후보가 있는 판이 안 열린다)` : ''} · 못 심는 곳 ${r.못심음.length} → ${훑기파일(자료, 곳)}`);
  return 0;
}

if (process.argv[1] !== undefined && /authoring-game-nav\.[tj]s$/.test(process.argv[1])) process.exit(await 실행(process.argv.slice(2)));
