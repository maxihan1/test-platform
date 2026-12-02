// 게임에 심기 묻기 — 심기 준비로 뜬 미리보기를 계산 입력의 자리후보(또는 맵 훑기의 열린 칸)로 하나씩 옮겨 놓고 게임이 셈한 칸을 읽어 자료 폴더에 남긴다. 시뮬 계산 · 판 여는 검사가 못 심는 후보를 뺀다 (도메인/게임 §3.10 「맵 파악」)
// 쓰는 법: npx tsx scripts/authoring-game-plant-ask.ts <자료 폴더> <계산 입력 파일> <미리보기 선택자> <컴포넌트.칸>[,<컴포넌트.칸>…]
//          npx tsx scripts/authoring-game-plant-ask.ts <자료 폴더> --맵 <곳 열쇠> <미리보기 선택자> <컴포넌트.칸>[,…] [--간격 <칸 수>] — 심기 지도
// 2026-11-29 사용자 「빌드 데이터가 아니라 cli 로 확인한 데이터!!」 — 빌드 장면 충돌체로 만들던 못 심는 곳(#1064)을 게임 판정으로 바꿨다. 층 · 여유를 사람이 맞추지 않아도 게임이 셈한 그대로다
// 2026-11-29 사용자 「왜 거기에 심으려 했는지 근본 원인」 — Cats Go 는 심을 자리에 반지름 ColRange 기둥을 세워 층 일곱의 충돌체가 걸치면 못 심는다(Crawler.Gameplay.dll PlantPreview.RefreshOverlap).
// 맵 훑기는 이름 붙은 상자(PlantBlocking · PathBlock)만 모아 다리 · 물 자리를 못 거르고, 16114 일곱째 · 열째 맵 판이 매번 그 자리에 놓다 졌다. 짐작을 늘리지 않고 게임의 판정을 그대로 읽는다
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { gameLink } from '@platform/kit/game';
import { Game, type Link } from 'control-cli';

import { 물을칸고르기, 지도낡음, type 심기답, 심기답들, type 심기지도, 심기지도읽기, 심기지도파일, 심기파일, 자리열쇠, 훑기읽기 } from './authoring-game-nav-file.js';
import { 끊김받기, 느리게, 차례로묻기 } from './authoring-game-slow.js';
import { 게임환경 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';

type 점 = readonly [number, number];
type 묻는게임 = Pick<Game, 'call' | 'findAll' | 'timeScale' | 'setTimeScale' | 'getStatic' | 'setStatic'>;

/** 옮긴 뒤 이만큼 기다렸다 읽는다. 게임이 FixedUpdate 마다 겹침을 다시 센다. 묻는 동안 물리 고정 간격도 배율만큼 줄여 FixedUpdate 가 부를 때처럼 0.02초마다 돌아 세 번에 여유를 둔 값이다(첫 값) */
export const 기다림ms = 300;
/**
 * 묻는 동안 둘 시간 배율. 물리 고정 간격을 같이 줄이니 FixedUpdate 횟수는 그대로고 게임 시간만 거의 안 흐른다(칸당 0.3초면 게임 시간 0.003초).
 * 배율만 낮추면 FixedUpdate 가 배율만큼 드물어 칸마다 6초가 걸린다. 1 로 두면 심기 지도 3~4분 동안 웨이브 전 판이 혼자 흐른다(LEFT-F1-18)
 */
export const 심기배율 = 0.01;
/** 옮긴 뒤 물리가 이만큼 돌았으면 게임이 겹침을 다시 셌다고 본다 */
const 물리횟수 = 3;
/** 심기 지도에서 물을 칸 간격(첫 값) — 간격 × 간격 칸 묶음마다 열린 칸 하나를 묻는다. 칸당 0.5초 안팎이라 둘째 맵 열린 칸 1683 이 약 420칸 · 3~4분이다 */
export const 기본간격 = 2;
/** 심기 지도는 이만큼 지나면 묻기를 그만두고 여기까지 남긴다(맵 훑기와 같은 첫 값 · 셸 한도 10분) */
export const 지도한도ms = 8 * 60_000;
/** 읽은 뒤 미리보기가 이보다 멀리 있으면 게임이 도로 옮긴 것이다 — 그 답은 옮긴 자리 것이 아닐 수 있다 */
const 자리한도 = 0.05;

const 벡 = (v: unknown): [number, number, number] | null => (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number') ? (v as [number, number, number]) : null);
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

const 읽기를 = (game: Pick<Game, 'call'>) => async (target: string, prop: string): Promise<unknown> => ((await game.call({ cmd: 'get', target, prop }).catch(() => ({ ok: false }))) as { value?: unknown }).value;

/**
 * 켜진 미리보기를 자리마다 옮겨 놓고 칸을 읽는다 — 높이는 미리보기 지금 높이 그대로(x · z 평면 게임만). 끝나면 미리보기를 캐릭터에 붙은 처음 자리로 되돌린다.
 * 칸은 쉼표로 여럿 줄 수 있고 다 참일 때만 심을 수 있다고 본다(게임마다 판정이 칸 여럿으로 나뉜다).
 * 묻는 동안 시간 배율 · 물리 고정 간격을 줄여 두고 마치면 되돌린다(authoring-game-slow 느리게). 옮긴 뒤 물리가 세 번 돌지 않았으면(게임이 시간을 멈춤) 앞 자리 답이 읽혔을 수 있어
 * 답을 남기지 않고 맨 뒤에 한 번 더 묻고, 그래도 안 돌면 모름이다. 바뀜은 게임이 배율을 바꿔 다시 둔 횟수다.
 * 중간에 틀리면 그때까지 읽은 답을 같이 돌려준다(라이브 기기에서 다 다시 묻지 않게). 그만이 참이 되거나 모름이 남으면 끊김을 단다
 */
export async function 심기묻기(game: 묻는게임, 선택자: string, 칸글: string, 자리들: readonly 점[], 쉼: (ms: number) => Promise<void> = 쉬기, 그만?: () => boolean, 자료?: string): Promise<{ 답: 심기답[]; 모름?: 점[]; 바뀜?: number; 틀림?: string; 끊김?: true }> {
  const 읽기 = 읽기를(game);
  const 칸들 = 칸글.split(',').map((x) => x.trim()).filter((x) => x !== '');
  const 다됨 = async (target: string): Promise<boolean | null> => {
    const 값들 = await Promise.all(칸들.map((c) => 읽기(target, c)));
    return 값들.every((v) => typeof v === 'boolean') ? 값들.every((v) => v === true) : null;
  };
  const 미리 = (await game.findAll(선택자).catch(() => [])).find((o) => o.active !== false);
  if (미리 === undefined) return { 답: [], 틀림: `${선택자} 로 켜진 미리보기를 못 찾았다 — 그 맵에서 웨이브 전에 심기 준비(Cats Go 는 X)로 미리보기를 띄운 뒤 부른다` };
  const [처음, 높이] = [벡(await 읽기(미리.path, 'Transform.localPosition')), 벡(await 읽기(미리.path, 'Transform.position'))?.[1]];
  if (처음 === null || 높이 === undefined || 칸들.length === 0 || (await 다됨(미리.path)) === null) return { 답: [], 틀림: `${미리.path} 의 자리나 ${칸글} 을 못 읽었다 — 칸은 참거짓이어야 한다(Cats Go 는 PlantPreview.IsPositionFree)` };
  const 느림 = await 느리게(game, 심기배율, { 물리: true, 이름: '심기 묻기', 자료 });
  if ('틀림' in 느림) return { 답: [], 틀림: 느림.틀림 };
  // 물리 고정 간격이 없는 엔진이면 FixedUpdate 세 번(0.02초 × 3 ÷ 배율)까지 기다린다.
  // ponytail: Godot 은 물리 tick 이 실제 시간 기준이라 기다림ms 로 넉넉한데 엔진을 가리지 않아 칸마다 6초를 기다린다. Godot 게임에 심기 묻기를 쓰면 ping 의 engine 으로 가린다
  const 기다림 = 느림.물리간격 === null ? Math.max(기다림ms, 60 / 심기배율) : 기다림ms;
  const 돌았나 = async (앞때: number | null): Promise<boolean> => {
    const 뒤 = await 느림.물리때();
    return 앞때 === null || 뒤 === null || 느림.물리간격 === null || 뒤 - 앞때 >= 물리횟수 * 느림.물리간격 * 0.999;
  };
  const [이름, 때] = [미리.path.split('/').pop() ?? 미리.path, new Date().toISOString()];
  const 답: 심기답[] = [];
  let 바뀜 = 0;
  let 틀림: string | undefined;
  let r: { 모름: 점[]; 끊김: boolean };
  try {
    // 같은 자리를 두 번 주면 다시 묻기가 한 번만 돌아 둘째가 바로 모름이 된다. 한 번만 묻는다
    r = await 차례로묻기(
      [...new Map(자리들.map((p) => [자리열쇠(p), p])).values()],
      자리열쇠,
      async (p) => {
        if ((await 느림.확인()) !== null) 바뀜 += 1;
        const 앞때 = await 느림.물리때();
        const 옮김 = (await game.call({ cmd: 'set', target: 미리.path, prop: 'Transform.position', value: `[${p[0]},${높이},${p[1]}]` }).catch((e: unknown) => ({ ok: false, error: e instanceof Error ? e.message : String(e) }))) as { ok?: boolean; error?: unknown };
        if (옮김.ok === false) {
          틀림 = `(${p.join(',')}) 로 미리보기를 못 옮겼다 — ${String(옮김.error ?? 'set 실패')}`;
          return false;
        }
        await 쉼(기다림);
        // 게임이 그사이 시간을 멈췄으면(히트스톱 · 일시정지) 물리가 안 돌아 앞 자리 답이 읽힌다. 배율을 다시 두고 조금 더 기다린다
        let 돌음 = await 돌았나(앞때);
        for (let k = 0; k < 3 && !돌음; k += 1) {
          if ((await 느림.확인()) !== null) 바뀜 += 1;
          await 쉼(기다림);
          돌음 = await 돌았나(앞때);
        }
        const 됨 = await 다됨(미리.path);
        const 지금 = 벡(await 읽기(미리.path, 'Transform.position'));
        if (됨 === null || 지금 === null || Math.hypot(지금[0] - p[0], 지금[2] - p[1]) > 자리한도) {
          틀림 = `(${p.join(',')}) 에 둔 미리보기를 게임이 도로 옮겼거나 ${칸글} 을 못 읽었다 — 그 답은 그 자리 것이 아니라 남기지 않는다`;
          return false;
        }
        if (!돌음) return null;
        답.push({ 자리: p, 됨, 미리보기: 이름, 때 });
        return 됨;
      },
      () => 틀림 !== undefined || 그만?.() === true,
    );
  } finally {
    await game.call({ cmd: 'set', target: 미리.path, prop: 'Transform.localPosition', value: `[${처음.join(',')}]` }).catch(() => undefined);
    await 느림.복원();
  }
  if (틀림 !== undefined) return { 답, 틀림 };
  return { 답, 모름: r.모름, 바뀜, ...(r.끊김 ? { 끊김: true as const } : {}) };
}

/** 새 답을 지난 답에 합친다 — 같은 자리 · 같은 미리보기면 새 답으로 바꾼다(다른 종류 미리보기 답은 둔다) */
export const 답합치기 = (앞: readonly 심기답[], 새: readonly 심기답[]): 심기답[] => [...앞.filter((a) => !새.some((b) => 자리열쇠(a.자리) === 자리열쇠(b.자리) && a.미리보기 === b.미리보기)), ...새];

const 쓰는법 = "쓰는 법: npx tsx scripts/authoring-game-plant-ask.ts <자료 폴더> <계산 입력 파일> <미리보기 선택자> <컴포넌트.칸>[,<컴포넌트.칸>…] — 자리후보마다\n         npx tsx scripts/authoring-game-plant-ask.ts <자료 폴더> --맵 <곳 열쇠> <미리보기 선택자> <컴포넌트.칸>[,…] [--간격 <칸 수>] — 맵 훑기의 열린 칸으로 심기 지도\n         그 맵에서 웨이브 전에 심기 준비로 미리보기를 띄운 뒤, 잡은 PC · 폰에서 부른다";

/**
 * 심기 지도 — 맵 훑기의 열린 칸을 간격마다 하나씩 물어 칸 답을 쌓는다. 끊긴 지도가 같은 칸크기 · 간격 · 미리보기 · 판정 칸이면 안 물은 묶음부터 잇고,
 * 다 만든 지도이거나 조건이 다르면 처음부터 새로 묻는다(빌드 · 맵이 바뀌었을 때 다시 만들 수 있게 · 다른 미리보기 답을 한 지도에 섞지 않게).
 * 앞거리(미리보기와 캐릭터의 바닥 거리)를 재기 전에 다 만든 지도는 같은 조건이면 다시 묻지 않고 거리만 더한다.
 * 한도에 닿거나 중간에 틀리거나 모름 칸이 남아도 그때까지 답은 남기고 끊김으로 둔다(판 여는 검사가 끊긴 지도로는 판을 안 연다). 모름 칸은 지도에 안 넣어 다시 부르면 그 묶음부터 묻는다
 */
export async function 지도묻기(game: 묻는게임, 자료: string, 곳: string, 선택자: string, 칸: string, 간격: number, 한도ms = 지도한도ms, 쉼?: (ms: number) => Promise<void>, 끊음?: AbortSignal): Promise<{ 지도: 심기지도 | null; 물음: number; 모름?: number; 바뀜?: number; 틀림?: string }> {
  const 훑음 = 훑기읽기(자료, 곳);
  if (훑음 === null) return { 지도: null, 물음: 0, 틀림: `${곳} 의 맵 훑기가 없다 — 먼저 \`npx tsx scripts/authoring-game-nav.ts\` 로 훑는다(걸을 수 있는 칸에만 묻는다)` };
  const 앞 = 심기지도읽기(자료, 곳);
  const 미리 = (await game.findAll(선택자).catch(() => [])).find((o) => o.active !== false);
  const 이름 = 미리?.path.split('/').pop();
  // 끊겼거나 맵 훑기가 늘어 안 물은 묶음이 남았으면 잇는다 — 다 물은 지도는 처음부터 새로 묻는다(빌드 · 맵이 바뀌었을 때 다시 만들 수 있게)
  const 같은조건 = 앞 !== null && 앞.칸크기 === 훑음.칸크기 && !지도낡음(앞, 훑음) && 앞.간격 === 간격 && 앞.미리보기 === 이름 && 앞.판정 === 칸;
  const 이어 = 같은조건 && (앞.끊김 || 물을칸고르기(훑음.열림, 간격, 앞.칸들).length > 0) ? 앞 : null;
  // 미리보기는 캐릭터 앞에 붙어 뜬다. 옮기기 전에 둘 사이 바닥 거리를 재 둔다(서는 자리와 심기는 자리가 다르다 · authoring-game-plant-spot 이 쓴다)
  const 읽기 = 읽기를(game);
  const [미리자리, 캐릭터자리] = 미리 === undefined ? [null, null] : [벡(await 읽기(미리.path, 'Transform.position')), 벡(await 읽기(훑음.캐릭터, 'Transform.position'))];
  const 잰거리 = 미리자리 === null || 캐릭터자리 === null ? undefined : Math.round(Math.hypot(미리자리[0] - 캐릭터자리[0], 미리자리[2] - 캐릭터자리[2]) * 100) / 100;
  // ponytail: 앞 묻기가 끊겨 미리보기가 옮겨진 채 남았으면 거리가 크게 나온다. 다섯 칸을 넘으면 안 믿는다. 미리보기를 멀리 띄우는 게임이 나오면 이 상한을 올린다
  const 앞거리 = 잰거리 !== undefined && 잰거리 <= 5 * 훑음.칸크기 ? 잰거리 : undefined;
  // 앞거리를 재기 전에 다 만든 지도는 다시 묻지 않고 거리만 더한다(맵 하나에 4~12분). 거리를 못 재도 처음부터 다시 묻지 않고 이유를 돌려준다
  if (같은조건 && 이어 === null && 앞.앞거리 === undefined) {
    if (앞거리 === undefined) return { 지도: 앞, 물음: 0, 틀림: `미리보기와 캐릭터(${훑음.캐릭터})의 거리를 못 쟀다(${잰거리 === undefined ? '자리를 못 읽음' : `${잰거리} 로 너무 멀다`}). 미리보기를 띄우고 캐릭터가 맵에 나온 뒤 다시 부른다. 지도는 그대로 둔다` };
    const 더함: 심기지도 = { ...앞, 선택자, 앞거리 };
    writeFileSync(심기지도파일(자료, 곳), JSON.stringify(더함));
    return { 지도: 더함, 물음: 0 };
  }
  const 칸들 = 물을칸고르기(훑음.열림, 간격, 이어?.칸들 ?? []);
  const 시작 = Date.now();
  const r = await 심기묻기(game, 선택자, 칸, 칸들.map(([i, j]) => [(i + 0.5) * 훑음.칸크기, (j + 0.5) * 훑음.칸크기] as const), 쉼, () => 끊음?.aborted === true || Date.now() - 시작 > 한도ms, 자료);
  // 모름은 다시 묻느라 답 차례가 칸 차례와 다르다. 답 자리(칸 가운데)로 칸을 찾는다
  const 새: 심기지도['칸들'] = r.답.map((a) => [Math.floor(a.자리[0] / 훑음.칸크기), Math.floor(a.자리[1] / 훑음.칸크기), a.됨]);
  const 덧 = { ...(r.모름 === undefined ? {} : { 모름: r.모름.length }), ...(r.바뀜 === undefined ? {} : { 바뀜: r.바뀜 }), ...(r.틀림 === undefined ? {} : { 틀림: r.틀림 }) };
  if (새.length === 0 && 이어 === null) return { 지도: null, 물음: 0, ...덧 };
  const 지도: 심기지도 = {
    곳,
    칸크기: 훑음.칸크기,
    간격,
    미리보기: r.답[0]?.미리보기 ?? 이어!.미리보기,
    판정: 칸,
    선택자,
    ...((앞거리 ?? 이어?.앞거리) === undefined ? {} : { 앞거리: (앞거리 ?? 이어?.앞거리)! }),
    칸들: [...(이어?.칸들 ?? []), ...새],
    끊김: 새.length < 칸들.length,
    때: new Date().toISOString(),
  };
  mkdirSync(dirname(심기지도파일(자료, 곳)), { recursive: true });
  writeFileSync(심기지도파일(자료, 곳), JSON.stringify(지도));
  return { 지도, 물음: 새.length, ...덧 };
}

/** 명령 입출력 — 0 남겼다 · 1 게임에 못 물었다(끊긴 지도는 남겼을 수 있다) · 2 인자가 틀렸다 */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link, 한도ms = 지도한도ms): Promise<number> {
  const 남음: string[] = [];
  let 간격 = 기본간격;
  let 곳: string | undefined;
  let 지도 = false;
  for (let k = 0; k < 인자.length; k += 1) {
    if (인자[k] === '--맵' && 인자[k + 1] !== undefined) [지도, 곳] = [true, 인자[++k]!];
    else if (인자[k] === '--간격') {
      const n = Number(인자[++k]);
      if (!Number.isInteger(n) || n <= 0) {
        console.error(`[심기 묻기] --간격 은 1 이상 정수다(받은 값 ${String(인자[k])})`);
        return 2;
      }
      간격 = n;
    }
    else 남음.push(인자[k]!);
  }
  const [자료, 파일, 선택자, 칸] = 지도 ? [남음[0], undefined, 남음[1], 남음[2]] : 남음;
  if (자료 === undefined || 선택자 === undefined || 칸 === undefined || 남음.length !== (지도 ? 3 : 4) || (!지도 && 파일 === undefined) || (!지도 && 인자.includes('--간격'))) {
    console.error(`[심기 묻기] 인자가 틀렸다\n${쓰는법}`);
    return 2;
  }
  let 자리들: 점[] = [];
  if (!지도) {
    let 입력: { 곳?: unknown; 자리후보?: unknown };
    try {
      입력 = JSON.parse(readFileSync(파일!, 'utf8')) as typeof 입력;
    } catch (e) {
      console.error(`[심기 묻기] 계산 입력을 못 읽었다 — ${e instanceof Error ? e.message : String(e)}`);
      return 2;
    }
    자리들 = Array.isArray(입력.자리후보) ? 입력.자리후보.filter((p): p is 점 => Array.isArray(p) && p.length === 2 && p.every((x) => typeof x === 'number')) : [];
    if (typeof 입력.곳 !== 'string' || 자리들.length === 0) {
      console.error(`[심기 묻기] 계산 입력에 곳 · 자리후보가 없다\n${쓰는법}`);
      return 2;
    }
    곳 = 입력.곳;
  }
  const 폰 = 잡은폰(트리);
  if (길 === undefined && 폰 === null) {
    console.error('[심기 묻기] 잡은 디바이스가 없다 — `npx tsx scripts/authoring-game-hold.ts`(PC 게임은 `--pc`)으로 잡고 맵에 들어간 뒤 부른다');
    return 2;
  }
  let game: Game;
  try {
    game = new Game(길 ?? (await gameLink({ ...env, ...게임환경(폰!) })));
  } catch (e) {
    console.error(`[심기 묻기] 게임에 못 물었다 — ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
  // 셸이 한도에서 끊으면 묻기를 그만두고 미리보기 · 시간 배율 · 물리 간격을 되돌린 뒤 여기까지 남긴다
  if (지도) {
    const r: Awaited<ReturnType<typeof 지도묻기>> = await 끊김받기((끊음) => 지도묻기(game, 자료, 곳!, 선택자, 칸, 간격, 한도ms, undefined, 끊음)).catch((e: unknown) => ({ 지도: null, 물음: 0, 틀림: `게임에 못 물었다 — ${e instanceof Error ? e.message : String(e)}` }));
    const m = r.지도;
    const 모름말 = (r.모름 ?? 0) > 0 ? ` · 모름 ${r.모름}칸(옮긴 뒤 물리가 안 돌아 답을 못 믿는다. 게임이 멈췄거나 장면을 여는 중일 수 있다)` : '';
    const 바뀜말 = (r.바뀜 ?? 0) > 0 ? ` · 묻는 동안 게임이 시간 배율을 ${r.바뀜}번 바꿔 다시 두었다` : '';
    const 요약 = m === null ? '' : ` · 지도 칸 ${m.칸들.length}개 중 못 심음 ${m.칸들.filter((c) => !c[2]).length}개${모름말}${바뀜말}${m.끊김 ? ' · 다 못 물었다(같은 명령을 다시 부르면 이어 묻는다)' : ''} → ${심기지도파일(자료, 곳!)}`;
    if (r.틀림 !== undefined) {
      console.error(`[심기 묻기] ${r.틀림}${r.물음 === 0 ? '' : ` — 이번에 물은 ${r.물음}칸은 남겼다`}${요약}`);
      return 1;
    }
    console.log(`[심기 묻기] ${곳} · ${m?.미리보기} · 간격 ${간격}칸 — 이번에 ${r.물음}칸을 물었다${요약}`);
    return 0;
  }
  let r: Awaited<ReturnType<typeof 심기묻기>>;
  try {
    r = await 끊김받기((끊음) => 심기묻기(game, 선택자, 칸, 자리들, undefined, () => 끊음.aborted, 자료));
  } catch (e) {
    r = { 답: [], 틀림: `게임에 못 물었다 — ${e instanceof Error ? e.message : String(e)}` };
  }
  if (r.답.length > 0) {
    mkdirSync(dirname(심기파일(자료, 곳!)), { recursive: true });
    writeFileSync(심기파일(자료, 곳!), JSON.stringify({ 곳, 답: 답합치기(심기답들(자료, 곳!), r.답) }));
  }
  if (r.틀림 !== undefined) {
    console.error(`[심기 묻기] ${r.틀림}${r.답.length === 0 ? '' : ` — 앞 ${r.답.length}개 답은 남겼다`}`);
    return 1;
  }
  if (r.끊김 === true) {
    const 모름 = r.모름 ?? [];
    console.error(`[심기 묻기] 다 못 물었다(${모름.length > 0 ? `모름 ${모름.length}개: ${모름.map((p) => `(${p.join(',')})`).join(' ')}. 옮긴 뒤 물리가 안 돌아 답을 못 믿는다. 게임이 멈췄거나 장면을 여는 중일 수 있다` : '셸이 끊었다'}) — 앞 ${r.답.length}개 답은 남겼다. 같은 명령을 다시 부른다`);
    return 1;
  }
  const 못 = r.답.filter((a) => !a.됨);
  console.log(`[심기 묻기] ${곳} · ${r.답[0]?.미리보기} — 자리후보 ${r.답.length}개 중 못 심음 ${못.length}개${못.length === 0 ? '' : `: ${못.map((a) => `(${a.자리.join(',')})`).join(' ')} — 시뮬 계산이 뺀다`}${(r.바뀜 ?? 0) > 0 ? ` · 묻는 동안 게임이 시간 배율을 ${r.바뀜}번 바꿔 다시 두었다` : ''} → ${심기파일(자료, 곳!)}`);
  return 0;
}

if (process.argv[1] !== undefined && /authoring-game-plant-ask\.[tj]s$/.test(process.argv[1])) process.exit(await 실행(process.argv.slice(2)));
