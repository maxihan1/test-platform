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

import { type 심기답, 심기답들, type 심기지도, 심기지도읽기, 심기지도파일, 심기파일, 자리열쇠, 훑기읽기 } from './authoring-game-nav-file.js';
import { 게임환경 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';

type 점 = readonly [number, number];

/** 옮긴 뒤 이만큼 기다렸다 읽는다 — 게임이 FixedUpdate 마다 겹침을 다시 센다. 게임 시간이 느리면 FixedUpdate 세 번(0.02초 × 3 ÷ 배속)까지 늘린다(0.25 배속이면 240ms · 첫 값) */
export const 기다림ms = 300;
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
 * 중간에 틀리면 그때까지 읽은 답을 같이 돌려준다(라이브 기기에서 다 다시 묻지 않게). 그만이 참이 되면 거기서 멈추고 끊김을 단다
 */
export async function 심기묻기(game: Pick<Game, 'call' | 'findAll'>, 선택자: string, 칸글: string, 자리들: readonly 점[], 쉼: (ms: number) => Promise<void> = 쉬기, 그만?: () => boolean): Promise<{ 답: 심기답[]; 틀림?: string; 끊김?: true }> {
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
  // 게임 시간이 멈췄으면 겹침을 다시 안 세어 앞 자리 답이 읽힌다(맵 훑기의 길 계산과 같다)
  const 배속 = ((await game.call({ cmd: 'timescale-get' }).catch(() => ({}))) as { timeScale?: unknown }).timeScale;
  if (typeof 배속 !== 'number' || 배속 <= 0) return { 답: [], 틀림: `게임 시간이 멈췄거나(배속 ${String(배속)}) 못 읽었다 — 멈춘 채로는 게임이 겹침을 다시 안 세어 앞 자리 답이 읽힌다. 배속을 0 보다 크게 두고 부른다` };
  const 기다림 = Math.max(기다림ms, 60 / 배속);
  const [이름, 때] = [미리.path.split('/').pop() ?? 미리.path, new Date().toISOString()];
  const 답: 심기답[] = [];
  try {
    for (const p of 자리들) {
      if (그만?.() === true) return { 답, 끊김: true };
      const 옮김 = (await game.call({ cmd: 'set', target: 미리.path, prop: 'Transform.position', value: `[${p[0]},${높이},${p[1]}]` }).catch((e: unknown) => ({ ok: false, error: e instanceof Error ? e.message : String(e) }))) as { ok?: boolean; error?: unknown };
      if (옮김.ok === false) return { 답, 틀림: `(${p.join(',')}) 로 미리보기를 못 옮겼다 — ${String(옮김.error ?? 'set 실패')}` };
      await 쉼(기다림);
      const 됨 = await 다됨(미리.path);
      const 지금 = 벡(await 읽기(미리.path, 'Transform.position'));
      if (됨 === null || 지금 === null || Math.hypot(지금[0] - p[0], 지금[2] - p[1]) > 자리한도) return { 답, 틀림: `(${p.join(',')}) 에 둔 미리보기를 게임이 도로 옮겼거나 ${칸글} 을 못 읽었다 — 그 답은 그 자리 것이 아니라 남기지 않는다` };
      답.push({ 자리: p, 됨, 미리보기: 이름, 때 });
    }
  } finally {
    await game.call({ cmd: 'set', target: 미리.path, prop: 'Transform.localPosition', value: `[${처음.join(',')}]` }).catch(() => undefined);
  }
  return { 답 };
}

/** 새 답을 지난 답에 합친다 — 같은 자리 · 같은 미리보기면 새 답으로 바꾼다(다른 종류 미리보기 답은 둔다) */
export const 답합치기 = (앞: readonly 심기답[], 새: readonly 심기답[]): 심기답[] => [...앞.filter((a) => !새.some((b) => 자리열쇠(a.자리) === 자리열쇠(b.자리) && a.미리보기 === b.미리보기)), ...새];

/**
 * 심기 지도에서 물을 칸 — 열린 칸을 간격 × 간격 묶음으로 나눠 묶음마다 묶음 가운데에 가장 가까운 칸 하나(벽 옆 묶음도 둘레 자리를 대신하게). 이미 물은 칸이 든 묶음은 건너뛴다(이어 묻기).
 * 걸을 수 없는 칸에는 심을 일이 없어 맵 훑기의 열린 칸만 묻는다
 */
export function 물을칸고르기(열림: ReadonlyArray<readonly [number, number]>, 간격: number, 이미: ReadonlyArray<readonly [number, number, boolean]> = []): Array<[number, number]> {
  const 묶음 = (i: number, j: number): string => `${Math.floor(i / 간격)},${Math.floor(j / 간격)}`;
  const 가운데까지 = (i: number, j: number): number => Math.hypot(i + 0.5 - (Math.floor(i / 간격) + 0.5) * 간격, j + 0.5 - (Math.floor(j / 간격) + 0.5) * 간격);
  const 이미묶음 = new Set(이미.map(([i, j]) => 묶음(i, j)));
  const 고름 = new Map<string, [number, number]>();
  for (const [i, j] of [...열림].sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const k = 묶음(i, j);
    const 앞 = 고름.get(k);
    if (!이미묶음.has(k) && (앞 === undefined || 가운데까지(i, j) < 가운데까지(앞[0], 앞[1]))) 고름.set(k, [i, j]);
  }
  return [...고름.values()];
}

const 쓰는법 = "쓰는 법: npx tsx scripts/authoring-game-plant-ask.ts <자료 폴더> <계산 입력 파일> <미리보기 선택자> <컴포넌트.칸>[,<컴포넌트.칸>…] — 자리후보마다\n         npx tsx scripts/authoring-game-plant-ask.ts <자료 폴더> --맵 <곳 열쇠> <미리보기 선택자> <컴포넌트.칸>[,…] [--간격 <칸 수>] — 맵 훑기의 열린 칸으로 심기 지도\n         그 맵에서 웨이브 전에 심기 준비로 미리보기를 띄운 뒤, 잡은 PC · 폰에서 부른다";

/**
 * 심기 지도 — 맵 훑기의 열린 칸을 간격마다 하나씩 물어 칸 답을 쌓는다. 끊긴 지도가 같은 칸크기 · 간격 · 미리보기 · 판정 칸이면 안 물은 묶음부터 잇고,
 * 다 만든 지도이거나 조건이 다르면 처음부터 새로 묻는다(빌드 · 맵이 바뀌었을 때 다시 만들 수 있게 · 다른 미리보기 답을 한 지도에 섞지 않게).
 * 한도에 닿거나 중간에 틀려도 그때까지 답은 남기고 끊김으로 둔다(판 여는 검사가 끊긴 지도로는 판을 안 연다)
 */
export async function 지도묻기(game: Pick<Game, 'call' | 'findAll'>, 자료: string, 곳: string, 선택자: string, 칸: string, 간격: number, 한도ms = 지도한도ms, 쉼?: (ms: number) => Promise<void>): Promise<{ 지도: 심기지도 | null; 물음: number; 틀림?: string }> {
  const 훑음 = 훑기읽기(자료, 곳);
  if (훑음 === null) return { 지도: null, 물음: 0, 틀림: `${곳} 의 맵 훑기가 없다 — 먼저 \`npx tsx scripts/authoring-game-nav.ts\` 로 훑는다(걸을 수 있는 칸에만 묻는다)` };
  const 앞 = 심기지도읽기(자료, 곳);
  const 미리 = (await game.findAll(선택자).catch(() => [])).find((o) => o.active !== false);
  const 이름 = 미리?.path.split('/').pop();
  const 이어 = 앞 !== null && 앞.끊김 && 앞.칸크기 === 훑음.칸크기 && 앞.간격 === 간격 && 앞.미리보기 === 이름 && 앞.판정 === 칸 ? 앞 : null;
  const 칸들 = 물을칸고르기(훑음.열림, 간격, 이어?.칸들 ?? []);
  const 시작 = Date.now();
  const r = await 심기묻기(game, 선택자, 칸, 칸들.map(([i, j]) => [(i + 0.5) * 훑음.칸크기, (j + 0.5) * 훑음.칸크기] as const), 쉼, () => Date.now() - 시작 > 한도ms);
  const 새: 심기지도['칸들'] = r.답.map((a, n) => [칸들[n]![0], 칸들[n]![1], a.됨]);
  if (새.length === 0 && 이어 === null) return { 지도: null, 물음: 0, ...(r.틀림 === undefined ? {} : { 틀림: r.틀림 }) };
  const 지도: 심기지도 = {
    곳,
    칸크기: 훑음.칸크기,
    간격,
    미리보기: r.답[0]?.미리보기 ?? 이어!.미리보기,
    판정: 칸,
    칸들: [...(이어?.칸들 ?? []), ...새],
    끊김: 새.length < 칸들.length,
    때: new Date().toISOString(),
  };
  mkdirSync(dirname(심기지도파일(자료, 곳)), { recursive: true });
  writeFileSync(심기지도파일(자료, 곳), JSON.stringify(지도));
  return { 지도, 물음: 새.length, ...(r.틀림 === undefined ? {} : { 틀림: r.틀림 }) };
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
    console.error('[심기 묻기] 잡은 디바이스가 없다 — `npx control-cli hold --minutes 30`(PC 게임은 `--pc`)으로 잡고 맵에 들어간 뒤 부른다');
    return 2;
  }
  let game: Game;
  try {
    game = new Game(길 ?? (await gameLink({ ...env, ...게임환경(폰!) })));
  } catch (e) {
    console.error(`[심기 묻기] 게임에 못 물었다 — ${e instanceof Error ? e.message : String(e)}`);
    return 1;
  }
  if (지도) {
    const r = await 지도묻기(game, 자료, 곳!, 선택자, 칸, 간격, 한도ms).catch((e: unknown) => ({ 지도: null, 물음: 0, 틀림: `게임에 못 물었다 — ${e instanceof Error ? e.message : String(e)}` }));
    const m = r.지도;
    const 요약 = m === null ? '' : ` · 지도 칸 ${m.칸들.length}개 중 못 심음 ${m.칸들.filter((c) => !c[2]).length}개${m.끊김 ? ' · 다 못 물었다(같은 명령을 다시 부르면 이어 묻는다)' : ''} → ${심기지도파일(자료, 곳!)}`;
    if (r.틀림 !== undefined) {
      console.error(`[심기 묻기] ${r.틀림}${r.물음 === 0 ? '' : ` — 이번에 물은 ${r.물음}칸은 남겼다`}${요약}`);
      return 1;
    }
    console.log(`[심기 묻기] ${곳} · ${m?.미리보기} · 간격 ${간격}칸 — 이번에 ${r.물음}칸을 물었다${요약}`);
    return 0;
  }
  let r: { 답: 심기답[]; 틀림?: string };
  try {
    r = await 심기묻기(game, 선택자, 칸, 자리들);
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
  const 못 = r.답.filter((a) => !a.됨);
  console.log(`[심기 묻기] ${곳} · ${r.답[0]?.미리보기} — 자리후보 ${r.답.length}개 중 못 심음 ${못.length}개${못.length === 0 ? '' : `: ${못.map((a) => `(${a.자리.join(',')})`).join(' ')} — 시뮬 계산이 뺀다`} → ${심기파일(자료, 곳!)}`);
  return 0;
}

if (process.argv[1] !== undefined && /authoring-game-plant-ask\.[tj]s$/.test(process.argv[1])) process.exit(await 실행(process.argv.slice(2)));
