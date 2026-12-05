// 웨이브 넘기기(정보 모으기) 명령 — 게임 배우기에서 맵마다 한 번, 처음부터 끝 웨이브 · 보스까지 웨이브를 넘겨 가며 처음 나온 종류를 값 파일로 남긴다 (도메인/게임 §3.10 「게임 배우기」 「게임 정보 먼저 쌓기」 ③)
// 쓰는 법: npx tsx scripts/authoring-game-info.ts <자료 폴더> <곳 열쇠> --wave '<주소>|<컴포넌트.칸>' --call '<주소>|<컴포넌트.메서드>[|<인자1>,<인자2>]' [--call …] [--watch '<이름>=<주소>|<컴포넌트.칸>' …] [--steps <n>] [--wait <초>] — --watch 값이 0 이하가 되면 진 판으로 보고 그친다(지킬 것 체력처럼 0 이면 지는 값만 준다)
// 함수 이름은 게임마다 다르다 — 게임을 배우는 AI 가 출현기를 펼쳐 찾아 넘긴다. 진행만 넘기는 함수(남은 적 치우기 · 웨이브 넘기기)만 준다. 값을 바꾸는 치트는 지침이 막는다
// 잡은 디바이스에서 그 맵에 들어가 둔 채 부른다. 값 파일에는 진행만 표시가 붙어 정적 데이터 칸이 근거가 되고, 판 기록에는 치트 표시가 붙어 승패 · 판 수 근거가 아니다
import { pathToFileURL } from 'node:url';

import { gameLink } from '@platform/kit/game';
import { Game, type Link } from 'control-cli';

import { 환경비밀번호들 } from './authoring-accounts.js';
import { type 부름, type 자리, 부름글, 깃발읽기, 최대단계, 최대대기초 } from './authoring-game-info-args.js';
import { 종류 } from './authoring-game-bundles.js';
import { 치트표시쓰기 } from './authoring-game-cheat-mark.js';
import { 정리알림, 지금지도 } from './authoring-game-find.js';
import { 멈춘채읽기 } from './authoring-game-info-frozen.js';
import { 기다릴안본, 다시넘김기다리기, 다시넘김단계상한초, 자료안본프리팹, 자료출현프리팹, 자료웨이브데이터있나 } from './authoring-game-info-unseen.js';
import { 기록남기기 } from './authoring-game-play-log.js';
import { 상태읽기 } from './authoring-learn-io.js';
import { 곳셈, 곳줄들, 놀이치트막음 } from './authoring-learn-play.js';
import { 끝에멈추기, 풀기 } from './authoring-game-play-freeze.js';
import { type 조작결과 } from './authoring-game-play.js';
import { 나온것줄, 세기시작, 지도글 } from './authoring-game-play-spawns.js';
import { 판기록들, type 판기록, 수로 } from './authoring-learn-check.js';
import { 비밀가리기 } from './authoring-reverse.js';
import { 게임환경, 돌발팝업값 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';

/** 셸 명령의 최대 한도(10분)에 붙는 시간과 거두는 시간을 남긴다 — 넘기다 닿으면 그친다. 다시 부르면 같은 판에서 이어 넘긴다 */
const 최대초 = 480;
/** 명령이 거듭 안 먹히면 그친다 — 틀린 함수 이름으로 한도까지 도는 것을 막는다 */
const 이어실패한도 = 2;
/** 나온 종류를 세는 간격 — 단계마다 몇 초 기다리는 동안 몇 번 세도 되게 */
const 세는간격ms = 1_000;

const 까닭 = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const 쉼 = (ms: number): Promise<void> => new Promise((깨운다) => setTimeout(깨운다, ms));
/** 끝에멈추기가 멈췄으면 다음 도구가 푼다고 알린다 */
const 멈춤줄 = (m: { 멈춘뒤배율?: number | null; 알림말: string[] } | null): string[] =>
  m === null ? [] : [...(m.멈춘뒤배율 === 0 ? ['배우는 중이라 게임을 멈춰 뒀다(시간 배율 0). 다음 도구가 부를 때 푼다'] : []), ...m.알림말];

/** 펼치기만 — 끝까지 봤지만 그 장면의 출현기 값 파일에 웨이브 데이터가 없다. 넘기지 않고 멈춘 채 펼치기만 한다 */
/** 안본 — 끝까지 봤지만 출현기가 부르는 프리팹 가운데 값 파일이 없는 것이 있어 처음부터 다시 넘긴다 */
export type 열림 = { 열림: true; 끝웨이브: number; 펼치기만?: true; 장면?: string; 안본?: string[] } | { 열림: false; 까닭: string };

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 모은것 = (r: 판기록): Record<string, unknown> => 객체(객체(r.값).정보모으기);

/** 그 곳에서 웨이브 넘기기가 끝 웨이브까지 간 기록이 있나 */
export const 끝까지간 = (기록들: readonly 판기록[], 곳: string): boolean => 기록들.some((r) => 모은것(r).곳 === 곳 && 모은것(r).끝까지 === true);

/**
 * 열림 조건 — 맵(STAGE)마다 끝 웨이브까지 한 번. 판 수는 안 본다(2026-11-29 사용자 — 열 판 못 깬 뒤에만 열어서는 뒤 웨이브 데이터를 게임 배우기에서 못 펼친다).
 * 판이 져서 끝에 못 닿았으면 다시 연다. 이미 깼거나 · 끝 웨이브까지 넘겼거나 · 못 넘기는 이유를 적었으면 안 연다.
 * 다만 끝까지 봤어도 그 장면의 출현기 값 파일(<종류>@<장면>)에 웨이브 데이터가 없으면 넘기지 않고 펼치기만 연다 — 16123 은 옛 SDK 에서 넘긴 맵이라 웨이브 데이터를 다시 펼칠 길이 없었다
 * 웨이브 데이터가 있어도 출현기가 부르는 프리팹 가운데 값 파일이 없는 것이 남았으면 처음부터 다시 넘긴다. 다시 넘겨 끝까지 간 기록(다시넘김)이 있으면 남아도 닫는다.
 * 다만 마지막 다시 넘기기에서 하나라도 펼쳤으면 한 번 더 연다. 16135 겨울 맵은 웨이브마다 3초만 기다려 늦게 나오는 적을 못 보고 11건 중 5건만 펼친 채 닫혔다(2026-12-02 감시 세션).
 * 16133 은 풀 세기 결함(#1160 전)으로 끝까지 넘기고도 풀에서 나온 적 · 보스를 못 셌다(2026-12-02 감시 세션 이슈 5)
 */
export function 열림조건(줄들: Parameters<typeof 곳셈>[0], 기록들: readonly 판기록[], 곳: string, 장면값파일있나?: (장면: string) => boolean, 안본프리팹?: (장면: string) => string[]): 열림 {
  const 줄 = 곳줄들(줄들).find((x) => x.key === 곳);
  if (줄 === undefined) return { 열림: false, 까닭: `${곳} 는 갈 곳(STAGE) 줄이 아니다` };
  const d = 객체(줄.learned!.data);
  if (typeof d.정보못모음 === 'string' && d.정보못모음.trim() !== '') return { 열림: false, 까닭: `${곳} 는 웨이브를 못 넘기는 이유를 적었다(data.정보못모음)` };
  const 끝 = 객체(d.끝웨이브).수;
  if (typeof 끝 !== 'number' || !Number.isInteger(끝) || 끝 < 1) return { 열림: false, 까닭: `${곳} STAGE 줄에 data.끝웨이브 { 수, 출처 } 가 없다 — 어디까지 넘길지 알게 끝 웨이브 수를 먼저 적는다` };
  const 다봄 = (곳셈(줄들, 기록들).find((x) => x.열쇠 === 곳)?.깸 ?? 0) > 0 ? `${곳} 는 이미 깼다 — 판에서 끝 웨이브까지 봤다` : 끝까지간(기록들, 곳) ? `${곳} 는 이미 끝 웨이브(${끝})까지 넘겼다 — 맵마다 한 번이다. 다음 맵을 넘긴다` : null;
  if (다봄 === null) return { 열림: true, 끝웨이브: 끝 };
  if (typeof d.장면 !== 'string' || d.장면 === '') return { 열림: false, 까닭: 다봄 };
  if (장면값파일있나 !== undefined && !장면값파일있나(d.장면)) return { 열림: true, 끝웨이브: 끝, 펼치기만: true, 장면: d.장면 };
  const 안본 = 안본프리팹?.(d.장면) ?? [];
  if (안본.length === 0) return { 열림: false, 까닭: 다봄 };
  const 앞목록 = 기록들.filter((r) => 모은것(r).곳 === 곳 && 모은것(r).끝까지 === true && Array.isArray(모은것(r).다시넘김)).map((r) => 모은것(r).다시넘김 as unknown[]).at(-1);
  // 마지막 다시 넘기기 목록과 지금 안본이 다르면(펼쳐 빠졌거나 · 새 값 파일 참조로 처음 나온 것) 한 번 더 연다. 같으면 닫혀 끝난다
  if (앞목록 === undefined || 앞목록.some((p) => typeof p === 'string' && !안본.includes(p)) || 안본.some((p) => !앞목록.includes(p))) return { 열림: true, 끝웨이브: 끝, 장면: d.장면, 안본 };
  return { 열림: false, 까닭: `${다봄} · 다시 넘겼는데도 안 본 프리팹 ${안본.length}건(${안본.join(' · ')}) — 아무 줄 data.안펼침 { "GameObject/<프리팹>": "<못 본 이유>" } 에 프리팹마다 옮긴다` };
}

/** 다시 넘길 맵 — 클리어했거나 끝까지 넘겼는데 출현기가 부르는 프리팹 가운데 안 본 것이 남아 열림조건이 다시 여는 곳. 안펼침 이유로는 안 닫힌다 */
export function 다시넘길곳들(자료: string, 줄들: Parameters<typeof 곳셈>[0], 기록들: readonly 판기록[], 출현기: (곳: string) => string[]): { 곳: string; 안본: string[] }[] {
  // 출현기 묶음이 같은 맵끼리 빌드 데이터를 한 번만 읽는다(수백 MB 일 수 있다)
  const 읽개 = new Map<string, (장면: string) => string[]>();
  return 곳줄들(줄들).flatMap((x) => {
    const 들 = 출현기(x.key);
    if (들.length === 0) return [];
    const 열쇠 = [...들].sort().join('\u0000');
    if (!읽개.has(열쇠)) 읽개.set(열쇠, 자료안본프리팹(자료, 들));
    const r = 열림조건(줄들, 기록들, x.key, 자료웨이브데이터있나(자료, 들), 읽개.get(열쇠));
    return r.열림 && r.안본 !== undefined ? [{ 곳: x.key, 안본: r.안본 }] : [];
  });
}

/** 값 파일 · 기록에 붙는 치트 표시 */
export const 치트표시 = (부름들: readonly 부름[]): { 치트: true; call: string[] } => ({ 치트: true, call: 부름들.map(부름글) });

const 읽기 = async (game: Game, x: 자리): Promise<number | null> => game.get(x.주소, x.칸).then(수로, () => null);

/** 길어야 ms 까지만 기다린다 — 일이 끝났으면 참. 시계를 남기지 않는다 */
async function 길어야(일: Promise<unknown>, ms: number): Promise<boolean> {
  let 시계: NodeJS.Timeout | undefined;
  const 됨 = await Promise.race([일.then(() => true), new Promise<boolean>((다음) => (시계 = setTimeout(() => 다음(false), Math.max(0, ms))))]);
  clearTimeout(시계);
  return 됨;
}

export interface 단계때 { 단계: number; 초: number; 웨이브: number | null; 값: Record<string, number | null> }

/** 웨이브를 이만큼 연달아 못 읽으면 맵 밖으로 본다 — 한 번 못 읽은 것(통신 흔들림 · 넘기는 순간)으로 판을 버리지 않게 */
const 맵밖연속 = 2;

/** 판이 끝났나 — 웨이브를 연달아 못 읽으면 맵 밖이고, 지킬 값(--watch)이 0 이하면 이미 졌다. 16120 은 세계수 -4 · 맵 밖에서 일곱 번을 더 넘겼다(2026-11-30 감시 세션) */
export function 판끝까닭(못읽음연속: number, 값: Readonly<Record<string, number | null>>): string | null {
  if (못읽음연속 >= 맵밖연속) return `웨이브를 ${못읽음연속}번 연달아 못 읽음 — 맵 밖`;
  const 진 = Object.entries(값).find(([, v]) => v !== null && v <= 0);
  return 진 === undefined ? null : `${진[0]} ${진[1]}`;
}

/** 0 넘겼다 · 1 call 이 거듭 안 먹혔다 · 2 열 수 없거나 붙을 수 없다 · 3 판이 끝났다(맵 밖이거나 이미 짐 — 그 맵에 다시 들어가 이어 간다) */
export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env, 길?: Link): Promise<number> {
  const 깃발 = 깃발읽기(인자);
  if (typeof 깃발 === 'string') {
    console.error(`[정보 모으기] ${깃발}\n쓰는 법: npx tsx scripts/authoring-game-info.ts <자료 폴더> <곳 열쇠> --wave '<주소>|<컴포넌트.칸>' --call '<주소>|<컴포넌트.메서드>[|<인자1>,<인자2>]' [--call …] [--watch '<이름>=<주소>|<컴포넌트.칸>' …] [--steps <1~${최대단계}>] [--wait <초 1~${최대대기초}>]`);
    return 2;
  }
  const { 자료, 곳, 부름들, 웨이브, 볼것, 단계, 대기초 } = 깃발;
  const 지도 = 지금지도(자료);
  if (지도 === null) {
    console.error('[정보 모으기] 게임 지도를 못 읽었다 — 자료 폴더가 맞는지 본다');
    return 2;
  }
  // 출현기 = 넘기기가 부르는 오브젝트들. 그 장면 값 파일에 웨이브 데이터가 없으면 펼치기만 하고, 있으면 빌드 데이터 참조를 따라 프리팹을 모은다
  // 놀이 시작 앞 기록도 본다 — 게임 배우기에서 끝까지 넘긴 맵을 다시 열지 않게
  const 출현기 = [...new Set([웨이브.주소, ...부름들.map((x) => x.주소)].map(종류))];
  const 출현기파일있나 = 자료웨이브데이터있나(자료, 출현기);
  const 프리팹 = 자료출현프리팹(자료, 출현기);
  const 열림 = 열림조건(지도.줄들, 판기록들(자료), 곳, 출현기파일있나, (장면) => 프리팹(장면).안본);
  if (!열림.열림) {
    console.error(`[정보 모으기] 안 연다 — ${열림.까닭}`);
    return 2;
  }
  // 멈춘 채 펼치기만 하는 것은 읽기라 fun QA 에서도 된다 — 넘기기만 막는다
  const 치트막음 = 열림.펼치기만 === true ? null : 놀이치트막음(상태읽기(자료).단계, '웨이브 넘기기');
  if (치트막음 !== null) {
    console.error(`[정보 모으기] 안 연다 — ${치트막음}`);
    return 2;
  }
  const 폰 = 잡은폰(트리);
  if (폰 === null) {
    console.error('[정보 모으기] 잡은 디바이스가 없다 — `npx tsx scripts/authoring-game-hold.ts`(PC 게임은 `--pc`)으로 잡고 게임을 켠 뒤 다시 부른다');
    return 2;
  }
  let 비밀들: string[];
  let game: Game;
  try {
    비밀들 = 환경비밀번호들(env);
    game = new Game(길 ?? (await gameLink({ ...env, ...게임환경(폰), PLATFORM_PAD: '', PLATFORM_GAME_POPUPS: 돌발팝업값(자료) })));
  } catch (e) {
    console.error(`[정보 모으기] 게임에 못 붙었다 — ${까닭(e)}`);
    return 2;
  }
  const 못한것: string[] = [];
  const 해본다 = async <T,>(무엇: string, 일: () => Promise<T>): Promise<T | null> => {
    try {
      return await 일();
    } catch (e) {
      못한것.push(`${무엇}: ${까닭(e)}`);
      return null;
    }
  };
  const 지금값 = async (): Promise<{ 웨이브수: number | null; 값: Record<string, number | null> }> => {
    const 웨이브수 = await 읽기(game, 웨이브);
    const 값: Record<string, number | null> = {};
    for (const x of 볼것) 값[x.이름] = await 읽기(game, x);
    return { 웨이브수, 값 };
  };
  // 판 밖이거나 이미 진 판에 넘기기를 부르지 않는다
  const 처음 = await 지금값();
  // 시작할 때 못 읽으면 맵 밖인지 --wave 자리가 틀렸는지 모른다 — 「다시 들어가라」(3)로 헛돌지 않게 2 로 알린다
  if (처음.웨이브수 === null) {
    console.error('[정보 모으기] 웨이브 수를 못 읽었다 — 맵 밖이면 맵에 들어가 판이 시작된 뒤 부르고, 맵 안이면 --wave 자리(숫자 칸)를 고친다');
    return 2;
  }
  const 처음끝 = 판끝까닭(0, 처음.값);
  if (처음끝 !== null) {
    console.error(`[정보 모으기] 판이 끝났다(${처음끝}) — 맵에 다시 들어가 판이 시작된 뒤 같은 명령을 부른다`);
    return 3;
  }
  if (열림.펼치기만 === true) {
    const 지금장면 = await 해본다('장면 읽기', () => game.scenes());
    if (지금장면?.active !== 열림.장면) {
      console.error(`[정보 모으기] ${곳} 는 장면 ${열림.장면!} 인데 지금은 ${String(지금장면?.active ?? '못 읽음')} 이다 — 그 맵에 들어가 부른다`);
      return 2;
    }
  }
  if (열림.안본 !== undefined) console.log(`[정보 모으기] ${곳} 는 끝까지 봤지만 출현기가 부르는 프리팹 가운데 안 본 ${열림.안본.length}건(${열림.안본.slice(0, 8).join(' · ')}) 때문에 처음부터 다시 넘긴다 · 웨이브마다 출현기 프리팹이 그치거나 안 본 것을 다 볼 때까지 최대 ${다시넘김단계상한초}초 기다린다`);
  const 시작 = Date.now();
  const 마감 = 시작 + 최대초 * 1000;
  const 표시 = 치트표시(부름들);
  // 시간을 멈춘 채 출현기와 풀에 꺼진 채 있는 종류부터 펼친다 — 풀에 없어 출현해야 생기는 종류만 아래에서 시간을 풀어 넘기며 펼친다
  const 멈춘채 = await 멈춘채읽기(game, { 자료, 주소들: [웨이브.주소, ...부름들.map((x) => x.주소)], 덧: { 진행만: true, call: 표시.call }, 마감, 해본다 });
  못한것.push(...멈춘채.못한것);
  if (멈춘채.펼침.length > 0) console.log(`[정보 모으기] 넘기기 전 펼침 ${멈춘채.펼침.length}종류(출현기 · 풀에 꺼진 채 있던 것): ${멈춘채.펼침.join(' · ')}`);
  // 멈춰 둔 게임이면 푼다 — 멈춘 채 웨이브를 넘겨 봐야 아무것도 안 나온다
  const 풀림 = await 풀기(game, 자료, await 해본다('시간 배율 읽기', () => game.timeScale()), 해본다);
  if (풀림.멈춘채) {
    console.error(`[정보 모으기] ${풀림.알림말.join(' · ')}`);
    return 2;
  }
  if (열림.펼치기만 === true) {
    const 끝멈춤 = await 끝에멈추기(game, 자료, 풀림.배율, false, 해본다, { 판중: true });
    const 됨 = 출현기파일있나(열림.장면!);
    console.log(비밀가리기([
      `[정보 모으기] ${곳} 는 이미 끝까지 봤다 — 넘기지 않고 멈춘 채 펼치기만 했다(${멈춘채.펼침.length}종류)`,
      됨 ? `출현기 값 파일(…@${열림.장면!})을 남겼다 — 맵마다 웨이브 · 스폰 값 줄을 적는다` : `출현기 값 파일(…@${열림.장면!})을 못 남겼다 — --wave · --call 자리가 출현기인지, 맵 안인지 본다`,
      ...멈춤줄(끝멈춤),
      ...(못한것.length === 0 ? [] : [`못 한 것: ${못한것.slice(0, 8).join(' · ')}`]),
    ].join('\n'), 비밀들));
    return 됨 ? 0 : 2;
  }
  const 세기 = 세기시작(game, 세는간격ms, 시작, 지도글(자료), 자료, { 진행만: true, call: 표시.call }, `정보모으기(${JSON.stringify(인자.slice(1)).slice(1, -1).slice(0, 160)})`);
  await 세기.준비;
  let 이어실패 = 0;
  let 돈단계 = 0;
  // 먹힌 단계만 센다 — 함수 이름이 틀려 다 안 먹혔는데 정보 모으기를 한 것으로 치면 다음 맵이 열린다
  let 먹힌단계 = 0;
  const 때: 단계때[] = [];
  let 끝까지 = false;
  let 멈춤: string | null = null;
  let 판끝 = false;
  let 본웨이브 = 처음.웨이브수;
  let 못읽음연속 = 0;
  const 한도글 = `${최대초}초 한도에 닿았다 — 같은 명령을 다시 부르면 이 판에서 이어 넘긴다`;
  // 다시 넘길 때는 웨이브 안에서 늦게 나오는 적까지 기다린다. 기다리며 부르는 것은 마지막(웨이브 넘기기)을 뺀 앞 call(남은 적 치우기)이고, 하나뿐이면 안 부른다. 판이 끝났으면(장면이 바뀜 · 지킬 값 0 이하) 그만 기다린다
  const 지킴 = 부름들.slice(0, -1);
  const 다시 = 열림.안본 === undefined ? null : { 전부: 프리팹(열림.장면!).전부, 안본: 기다릴안본(열림.안본, 멈춘채.펼침), 시작, 마감, 나온: 세기.지금, 간격ms: 세는간격ms, 치우기간격ms: 대기초 * 1000, 한바퀴: () => 길어야(세기.한바퀴(), 마감 - Date.now()),
    판중: async () => (세기.지금()?.장면바뀜.length ?? 0) === 0 && 판끝까닭(0, (await 지금값()).값) === null,
    치우기: 지킴.length === 0 ? null : async () => { for (const 부 of 지킴) await 해본다(`기다리며 ${부름글(부)}`, () => game.callMethod(부.주소, 부.메서드, 부.인자 ?? [])); } };
  for (let n = 1; n <= 단계 && 이어실패 < 이어실패한도; n += 1) {
    if (Date.now() > 마감) { 멈춤 = 한도글; break; }
    const 단계때ms = Date.now();
    let 먹힘 = 0;
    for (const 부 of 부름들) {
      try {
        await game.callMethod(부.주소, 부.메서드, 부.인자 ?? []);
        먹힘 += 1;
      } catch (e) {
        못한것.push(`${n}단계 ${부름글(부)}: ${까닭(e)}`);
      }
    }
    돈단계 = n;
    if (먹힘 > 0) 먹힌단계 += 1;
    이어실패 = 먹힘 === 0 ? 이어실패 + 1 : 0;
    await 쉼(대기초 * 1000);
    if (다시 !== null && 먹힘 > 0) await 다시넘김기다리기({ ...다시, 단계시작: 단계때ms });
    // 돌던 펼치기가 끝나고 한 번 더 센 뒤에 다음 단계로 간다 — 다음 단계의 치우기가 펼치는 중인 적을 없애지 않게
    const 다셈 = await 길어야(세기.한바퀴(), 마감 - Date.now());
    const { 웨이브수, 값 } = await 지금값();
    때.push({ 단계: n, 초: Math.round((Date.now() - 시작) / 1000), 웨이브: 웨이브수, 값 });
    console.log(`[정보 모으기] ${n}단계 · 웨이브 ${웨이브수 ?? '못 읽음'}/${열림.끝웨이브}${볼것.map((x) => ` · ${x.이름} ${값[x.이름] ?? '못 읽음'}`).join('')}`);
    if (웨이브수 !== null) 본웨이브 = Math.max(본웨이브, 웨이브수);
    못읽음연속 = 웨이브수 === null ? 못읽음연속 + 1 : 0;
    const 끝까닭 = 판끝까닭(못읽음연속, 값);
    if (끝까닭 !== null) {
      // 이 판은 끝까지 간 근거가 아니다 — 끝까지를 안 달고 다시 열리게 둔다
      [멈춤, 판끝] = [`판이 끝났다(${끝까닭}) — 맵에 다시 들어가 ${본웨이브}웨이브까지 넘겨 같은 명령으로 이어 간다`, true];
      break;
    }
    if ((세기.지금()?.장면바뀜.length ?? 0) > 0) { [멈춤, 판끝] = ['장면이 바뀌었다(판이 끝났다) — 그 맵에 다시 들어가 같은 명령을 부르면 진 웨이브까지 넘겨 이어 간다', true]; break; }
    if (웨이브수 !== null && 웨이브수 >= 열림.끝웨이브) {
      // 끝 웨이브는 한 번 더 기다린다 — 늦게 나오는 보스까지 펼친다. 한도에 끊겨 다 못 펼쳤으면 끝까지를 안 단다(다시 열려 이어 간다)
      await 쉼(대기초 * 1000);
      끝까지 = 다셈 && (await 길어야(세기.한바퀴(), 마감 - Date.now()));
      if (!끝까지) 멈춤 = 한도글;
      break;
    }
  }
  // 넘기기가 끝난 바로 뒤에 멈춘다. 학습 세션이면 AI 가 결과를 읽는 동안 판이 흐르지 않게 한다(끝에멈추기). 판이 끝났으면(장면이 바뀜 · 짐) 메뉴 · 로딩이 게임 시간으로 기다리니 안 멈춘다
  const 끝멈춤 = await 끝에멈추기(game, 자료, 풀림.배율, false, 해본다, { 판중: !판끝 });
  const 셈 = await 세기.끝난다();
  if (셈.못함 !== null) 못한것.push(셈.못함);
  await 해본다('입력 놓기', () => game.resetInput());
  // 이 판은 웨이브를 넘긴 판이다 — 이어서 부른 조작 도우미 기록에 치트 표시를 달게 장면과 때를 남긴다
  if (돈단계 > 0) {
    const 지금장면 = await 해본다('장면 읽기', () => game.scenes());
    const 표시못씀 = 치트표시쓰기(자료, typeof 지금장면?.active === 'string' ? 지금장면.active : null, 표시.call);
    if (표시못씀 !== null) 못한것.push(`치트 표시 파일 쓰기: ${표시못씀}`);
  }
  const r: 조작결과 & { 치트: true; call: string[]; 곳: string } = {
    값: { 정보모으기: { 곳, 단계: 먹힌단계, 돈단계, 끝웨이브: 열림.끝웨이브, 때, 멈춘채펼침: 멈춘채.펼침, ...(열림.안본 === undefined ? {} : { 다시넘김: 열림.안본 }), ...(끝까지 ? { 끝까지: true } : {}), ...(멈춤 === null ? {} : { 멈춤 }) } }, 걸린ms: Date.now() - 시작, 로그: [], 게임오류: [], 알림: [], 못한것, 배율: 풀림.배율, 배율바꿈: false, 통신오류: null, 입력못놓음: false,
    도중화면: [], 도중간격ms: 0, 알림말: [...멈춘채.알림말, ...풀림.알림말, ...(끝멈춤?.알림말 ?? [])], 멈춘채: false, ...(끝멈춤?.멈춘뒤배율 === undefined ? {} : { 멈춘뒤배율: 끝멈춤.멈춘뒤배율 }), ...(셈.나온 === null ? {} : { 나온것: 셈.나온 }), ...표시, 곳,
  };
  const 기록 = 기록남기기(자료, '정보모으기', 인자, r, 비밀들);
  const 새 = (셈.나온?.펼침.filter((x) => x.글 !== undefined).length ?? 0) + 멈춘채.펼침.length;
  console.log(비밀가리기([
    `[정보 모으기] ${곳} ${돈단계}단계 · ${((Date.now() - 시작) / 1000).toFixed(0)}초 · 웨이브 넘기기 — 값 파일 ${새}종류${기록 === null ? '' : ` · 기록 ${기록}.json`}`,
    끝까지 ? `끝 웨이브(${열림.끝웨이브})까지 넘겼다 — 이 맵은 끝났다. 다음 맵을 넘긴다` : `아직 끝 웨이브(${열림.끝웨이브})에 못 닿았다 — ${멈춤 ?? '--steps 를 늘려 다시 부른다'}${때.some((x) => x.웨이브 === 열림.끝웨이브 - 1) && 멈춤 === null ? ` · 웨이브가 ${열림.끝웨이브 - 1} 에서 멈췄으면 --wave 칸이 0 부터 센다 — 끝 웨이브에서 ${열림.끝웨이브} 가 되는 칸을 고른다` : ''}`,
    '값 파일에는 진행만 표시가 붙었다 — 데이터 참조 칸과 그 아래 칸(정적 데이터)은 대봄 · PRD 근거가 되고, 이 판은 승패 · 판 수 근거가 아니다. 이 판에서 이어 부르는 조작 도우미 기록도 치트로 적히고 판 수에 안 센다(장면을 떠나면 풀린다)',
    ...(셈.나온 === null ? [] : 나온것줄(셈.나온, null, 기록 === null ? null : `${기록}-새것.txt`)),
    ...멈춤줄(끝멈춤),
    ...(못한것.length === 0 ? [] : [`못 한 것: ${못한것.slice(0, 8).join(' · ')}`]),
  ].join('\n'), 비밀들));
  for (const 줄 of 정리알림(자료)) console.log(줄);
  return 판끝 ? 3 : 이어실패 >= 이어실패한도 ? 1 : 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exit(await 실행(process.argv.slice(2)));
}
