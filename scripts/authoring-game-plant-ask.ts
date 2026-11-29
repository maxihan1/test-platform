// 게임에 심기 묻기 — 심기 준비로 뜬 미리보기를 계산 입력의 자리후보로 하나씩 옮겨 놓고 게임이 셈한 칸을 읽어 자료 폴더에 남긴다. 시뮬 계산 · 판 여는 검사가 못 심는 후보를 뺀다 (도메인/게임 §3.10 「맵 파악」)
// 쓰는 법: npx tsx scripts/authoring-game-plant-ask.ts <자료 폴더> <계산 입력 파일> <미리보기 선택자> <컴포넌트.칸>
// 2026-11-29 사용자 「왜 거기에 심으려 했는지 근본 원인」 — Cats Go 는 심을 자리에 반지름 ColRange 기둥을 세워 층 일곱의 충돌체가 걸치면 못 심는다(Crawler.Gameplay.dll PlantPreview.RefreshOverlap).
// 맵 훑기는 이름 붙은 상자(PlantBlocking · PathBlock)만 모아 다리 · 물 자리를 못 거르고, 16114 일곱째 · 열째 맵 판이 매번 그 자리에 놓다 졌다. 짐작을 늘리지 않고 게임의 판정을 그대로 읽는다
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

import { gameLink } from '@platform/kit/game';
import { Game, type Link } from 'control-cli';

import { type 심기답, 심기답들, 심기파일, 자리열쇠 } from './authoring-game-nav-file.js';
import { 게임환경 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';

type 점 = readonly [number, number];

/** 옮긴 뒤 이만큼 기다렸다 읽는다 — 게임이 FixedUpdate 마다 겹침을 다시 센다. 게임 시간이 느리면 FixedUpdate 세 번(0.02초 × 3 ÷ 배속)까지 늘린다(0.25 배속이면 240ms · 첫 값) */
export const 기다림ms = 300;
/** 읽은 뒤 미리보기가 이보다 멀리 있으면 게임이 도로 옮긴 것이다 — 그 답은 옮긴 자리 것이 아닐 수 있다 */
const 자리한도 = 0.05;

const 벡 = (v: unknown): [number, number, number] | null => (Array.isArray(v) && v.length === 3 && v.every((x) => typeof x === 'number') ? (v as [number, number, number]) : null);
const 쉬기 = (ms: number): Promise<void> => new Promise((r) => setTimeout(r, ms));

/**
 * 켜진 미리보기를 자리마다 옮겨 놓고 칸을 읽는다 — 높이는 미리보기 지금 높이 그대로(x · z 평면 게임만). 끝나면 미리보기를 캐릭터에 붙은 처음 자리로 되돌린다.
 * 중간에 틀리면 그때까지 읽은 답을 같이 돌려준다(라이브 기기에서 다 다시 묻지 않게)
 */
export async function 심기묻기(game: Pick<Game, 'call' | 'findAll'>, 선택자: string, 칸: string, 자리들: readonly 점[], 쉼: (ms: number) => Promise<void> = 쉬기): Promise<{ 답: 심기답[]; 틀림?: string }> {
  const 읽기 = async (target: string, prop: string): Promise<unknown> => ((await game.call({ cmd: 'get', target, prop }).catch(() => ({ ok: false }))) as { value?: unknown }).value;
  const 미리 = (await game.findAll(선택자).catch(() => [])).find((o) => o.active !== false);
  if (미리 === undefined) return { 답: [], 틀림: `${선택자} 로 켜진 미리보기를 못 찾았다 — 그 맵에서 웨이브 전에 심기 준비(Cats Go 는 X)로 미리보기를 띄운 뒤 부른다` };
  const [처음, 높이] = [벡(await 읽기(미리.path, 'Transform.localPosition')), 벡(await 읽기(미리.path, 'Transform.position'))?.[1]];
  if (처음 === null || 높이 === undefined || typeof (await 읽기(미리.path, 칸)) !== 'boolean') return { 답: [], 틀림: `${미리.path} 의 자리나 ${칸} 을 못 읽었다 — 칸은 참거짓이어야 한다(Cats Go 는 PlantPreview.IsPositionFree)` };
  // 게임 시간이 멈췄으면 겹침을 다시 안 세어 앞 자리 답이 읽힌다(맵 훑기의 길 계산과 같다)
  const 배속 = ((await game.call({ cmd: 'timescale-get' }).catch(() => ({}))) as { timeScale?: unknown }).timeScale;
  if (typeof 배속 !== 'number' || 배속 <= 0) return { 답: [], 틀림: `게임 시간이 멈췄거나(배속 ${String(배속)}) 못 읽었다 — 멈춘 채로는 게임이 겹침을 다시 안 세어 앞 자리 답이 읽힌다. 배속을 0 보다 크게 두고 부른다` };
  const 기다림 = Math.max(기다림ms, 60 / 배속);
  const [이름, 때] = [미리.path.split('/').pop() ?? 미리.path, new Date().toISOString()];
  const 답: 심기답[] = [];
  try {
    for (const p of 자리들) {
      const 옮김 = (await game.call({ cmd: 'set', target: 미리.path, prop: 'Transform.position', value: `[${p[0]},${높이},${p[1]}]` }).catch((e: unknown) => ({ ok: false, error: e instanceof Error ? e.message : String(e) }))) as { ok?: boolean; error?: unknown };
      if (옮김.ok === false) return { 답, 틀림: `(${p.join(',')}) 로 미리보기를 못 옮겼다 — ${String(옮김.error ?? 'set 실패')}` };
      await 쉼(기다림);
      const 됨 = await 읽기(미리.path, 칸);
      const 지금 = 벡(await 읽기(미리.path, 'Transform.position'));
      if (typeof 됨 !== 'boolean' || 지금 === null || Math.hypot(지금[0] - p[0], 지금[2] - p[1]) > 자리한도) return { 답, 틀림: `(${p.join(',')}) 에 둔 미리보기를 게임이 도로 옮겼거나 ${칸} 을 못 읽었다 — 그 답은 그 자리 것이 아니라 남기지 않는다` };
      답.push({ 자리: p, 됨, 미리보기: 이름, 때 });
    }
  } finally {
    await game.call({ cmd: 'set', target: 미리.path, prop: 'Transform.localPosition', value: `[${처음.join(',')}]` }).catch(() => undefined);
  }
  return { 답 };
}

/** 새 답을 지난 답에 합친다 — 같은 자리 · 같은 미리보기면 새 답으로 바꾼다(다른 종류 미리보기 답은 둔다) */
export const 답합치기 = (앞: readonly 심기답[], 새: readonly 심기답[]): 심기답[] => [...앞.filter((a) => !새.some((b) => 자리열쇠(a.자리) === 자리열쇠(b.자리) && a.미리보기 === b.미리보기)), ...새];

const 쓰는법 = "쓰는 법: npx tsx scripts/authoring-game-plant-ask.ts <자료 폴더> <계산 입력 파일> <미리보기 선택자> <컴포넌트.칸> — 그 맵에서 웨이브 전에 심기 준비로 미리보기를 띄운 뒤, 잡은 PC · 폰에서 부른다";

/** 명령 입출력 — 0 남겼다 · 1 게임에 못 물었다 · 2 인자가 틀렸다 */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link): Promise<number> {
  const [자료, 파일, 선택자, 칸] = 인자;
  if (자료 === undefined || 파일 === undefined || 선택자 === undefined || 칸 === undefined || 인자.length > 4) {
    console.error(`[심기 묻기] 인자가 틀렸다\n${쓰는법}`);
    return 2;
  }
  let 입력: { 곳?: unknown; 자리후보?: unknown };
  try {
    입력 = JSON.parse(readFileSync(파일, 'utf8')) as typeof 입력;
  } catch (e) {
    console.error(`[심기 묻기] 계산 입력을 못 읽었다 — ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  }
  const 자리들 = Array.isArray(입력.자리후보) ? 입력.자리후보.filter((p): p is 점 => Array.isArray(p) && p.length === 2 && p.every((x) => typeof x === 'number')) : [];
  if (typeof 입력.곳 !== 'string' || 자리들.length === 0) {
    console.error(`[심기 묻기] 계산 입력에 곳 · 자리후보가 없다\n${쓰는법}`);
    return 2;
  }
  const 폰 = 잡은폰(트리);
  if (길 === undefined && 폰 === null) {
    console.error('[심기 묻기] 잡은 디바이스가 없다 — `npx control-cli hold --minutes 30`(PC 게임은 `--pc`)으로 잡고 맵에 들어간 뒤 부른다');
    return 2;
  }
  let r: { 답: 심기답[]; 틀림?: string };
  try {
    r = await 심기묻기(new Game(길 ?? (await gameLink({ ...env, ...게임환경(폰!) }))), 선택자, 칸, 자리들);
  } catch (e) {
    r = { 답: [], 틀림: `게임에 못 물었다 — ${e instanceof Error ? e.message : String(e)}` };
  }
  if (r.답.length > 0) {
    mkdirSync(dirname(심기파일(자료, 입력.곳)), { recursive: true });
    writeFileSync(심기파일(자료, 입력.곳), JSON.stringify({ 곳: 입력.곳, 답: 답합치기(심기답들(자료, 입력.곳), r.답) }));
  }
  if (r.틀림 !== undefined) {
    console.error(`[심기 묻기] ${r.틀림}${r.답.length === 0 ? '' : ` — 앞 ${r.답.length}개 답은 남겼다`}`);
    return 1;
  }
  const 못 = r.답.filter((a) => !a.됨);
  console.log(`[심기 묻기] ${입력.곳} · ${r.답[0]?.미리보기} — 자리후보 ${r.답.length}개 중 못 심음 ${못.length}개${못.length === 0 ? '' : `: ${못.map((a) => `(${a.자리.join(',')})`).join(' ')} — 시뮬 계산이 뺀다`} → ${심기파일(자료, 입력.곳)}`);
  return 0;
}

if (process.argv[1] !== undefined && /authoring-game-plant-ask\.[tj]s$/.test(process.argv[1])) process.exit(await 실행(process.argv.slice(2)));
