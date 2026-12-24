// 조작 도우미 부를 준비 — 도우미 파일 자리 찾기 · 인자 읽기 · 함수 가져오기 (authoring-game-play · -watch · -wins 가 같이 쓴다)
import { lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';

import { 환경비밀번호들 } from './authoring-accounts.js';
import { 게임자료환경 } from './authoring-check-game.js';
import { 비밀가리기 } from './authoring-reverse.js';
import { 게임환경, 돌발팝업값 } from './authoring-run3-env.js';
import { 잡은폰 } from './authoring-run3-game.js';
import type { 볼값 } from './authoring-learn-check.js';
import type { 해볼것 } from './authoring-learn-retro.js';
import type { 기록묶음 } from './authoring-funqa-real.js';
import { 녹화번호 } from '../apps/admin/src/authoring/funQaSim.js';

/** 셸 명령의 기본 한도(2분)에 게임에 붙는 시간과 거두는 시간을 남긴다 */
const 기본초 = 90;
/** 셸 명령의 최대 한도(10분)에 붙는 시간(켜지는 중이면 2분)과 거두는 시간을 남긴다 */
const 최대초 = 420;
/** 도우미 파일 자리 — 일반 파일이고 실제 자리가 트리의 tests 안일 때만(상태 도우미 부르기와 같은 검사) */
export function 조작도우미자리(트리: string, 폴더: string, 이름: string): string | null {
  // 도우미 이름은 올릴 때 받는 형태(공통/2 「파일 자리」)와 같다 — 돌려 볼 때만 되는 이름을 막는다
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(폴더) || !/^[a-z][a-z0-9-]{0,40}$/.test(이름)) return null;
  const 자리 = join(트리, 'tests', 폴더, 'helpers', `${이름}.helper.ts`);
  if (lstatSync(자리, { throwIfNoEntry: false })?.isFile() !== true) return null;
  return realpathSync(자리) === join(realpathSync(join(트리, 'tests')), 폴더, 'helpers', `${이름}.helper.ts`) ? 자리 : null;
}

const 이유 = (e: unknown): string => (e instanceof Error ? e.message : String(e));

/** 조작 도우미가 함수를 돌릴 때 곁들이는 것(authoring-game-play 돌린다) */
export interface 덧 {
  /** 도중 화면 간격(ms) — 안 주거나 0 이면 한 장도 안 찍고 명령도 더 안 보낸다 */
  도중화면ms?: number;
  /** 함수가 끝나면 게임을 멈추고 다음에 부를 때 푼다 */
  멈춤?: boolean;
  /** 멈춤 표시를 두는 자료 폴더 — 표시가 있으면 멈춤을 안 줘도 부르기 직전에 푼다 */
  자료?: string;
  /** 계획으로 해 본다 — 볼값을 2초마다 읽는다 */
  볼?: 해볼것;
  /** 함수를 부르기 직전에 이 값(나아감)을 한 번 읽는다 — 10판 확인이 판마다 같은 출발점인지 본다 */
  출발?: 볼값;
  /** 조작 도우미만 준다. 학습 세션에서 계획 없이 끝난 함수도 시작부터 끝까지 같은 플레이 장면이었으면 멈춘다(지켜보기 · 10판 확인은 안 준다) */
  판장면멈춤?: boolean;
  /** 이 부름의 글(`함수(인자)`) — 판 도중 펼친 값 파일의 만든길 끝에 붙는다 */
  부름?: string;
}

export interface 부를것 {
  폴더: string;
  파일: string;
  이름: string;
  자리: string;
  넘길: unknown[];
  초: number;
  함수: (game: unknown) => unknown;
  환경: Record<string, string | undefined>;
  비밀들: string[];
  자료: string | undefined;
  /** 도중 화면 간격(초) — 안 주면 undefined(명령마다 기본을 정한다), 0 은 끔 */
  화면초?: number;
  멈춤: boolean;
  /** `--plan <계획 줄 열쇠>` — 학습 세션에서 계획으로 해 본다 */
  계획?: string;
  /** `--max` 를 줬나 — 안 줬으면 학습 세션의 계획 없는 부르기는 60초로 줄인다 */
  초준: boolean;
  /** `--funqa <맵 키>` — fun QA 실제 플레이에서 시뮬 최선 작전으로 그 맵을 플레이한다(authoring-funqa-real.ts) */
  펀QA?: string;
  /** `--funqa-check <맵 키>` 로 줬나 — 시뮬 전 규칙 확인 측정(결정 48 · 폴더만 다르다) */
  펀QA확인?: boolean;
  /** `--map <맵 키>`. 탐색적 테스트의 맵 점검에서 그 맵의 칸을 걷는다(authoring-game-play-map.ts) */
  맵?: string;
}

/** 도중 화면 기본 간격(초) — 조작 도우미 · 지켜보기가 같이 쓴다 */
export const 기본화면초 = 5;
const 최대화면초 = 300;

export interface 깃발들 {
  /** 깃발을 뗀 나머지 — 폴더 · 도우미 파일 · 함수 · 인자 */
  남음: string[];
  초: number;
  화면초?: number;
  멈춤: boolean;
  계획?: string;
  초준: boolean;
  펀QA?: string;
  펀QA확인?: boolean;
  맵?: string;
}

/** `--max <초>` · `--shots <초>` · `--freeze` · `--plan <열쇠>` · `--funqa <맵 키>` · `--funqa-check <맵 키>` · `--map <맵 키>` 를 뗀다 — 값이 틀리면 null. 같은 이름을 두 번 주면 마지막 값이다 */
export function 깃발읽기(인자: readonly string[], 상한 = 최대초): 깃발들 | null {
  const r: 깃발들 = { 남음: [], 초: 기본초, 멈춤: false, 초준: false };
  for (let i = 0; i < 인자.length; i += 1) {
    const x = 인자[i]!;
    if (x === '--freeze') r.멈춤 = true;
    else if (x === '--plan' || x === '--funqa' || x === '--funqa-check' || x === '--map') {
      const 값 = 인자[i + 1];
      i += 1;
      if (값 === undefined || 값.trim() === '') return null;
      if (x === '--plan') r.계획 = 값;
      else if (x === '--map') r.맵 = 값;
      else {
        r.펀QA = 값;
        r.펀QA확인 = x === '--funqa-check';
      }
    }
    else if (x === '--max' || x === '--shots') {
      const 값 = 인자[i + 1];
      i += 1;
      // 도중 화면 파일 이름이 초 단위 정수라 소수 간격은 받지 않는다
      if (x === '--max') (r.초 = Number(값)), (r.초준 = true);
      else if (값 !== undefined && /^\d+$/.test(값) && Number(값) <= 최대화면초) r.화면초 = Number(값);
      else return null;
    } else r.남음.push(x);
  }
  // 맵 걷기는 몇 번을 이어 부르는 일이라, 안 주면 한 번에 가장 길게 걷는다
  if (r.맵 !== undefined && !r.초준) r.초 = 최대초;
  return r.초 > 0 && r.초 <= 상한 ? r : null;
}

/** 인자를 보고 함수를 찾는다 — 부를 수 없으면 이유를 찍고 null. 상한은 판 하나 한도(초) — 10판 확인은 셸과 떨어진 일꾼이 돌아 더 받는다 */
export async function 부를준비(명령: string, 머리: string, 인자: string[], 트리: string, env: NodeJS.ProcessEnv, 상한 = 최대초): Promise<부를것 | null> {
  const 깃발 = 깃발읽기(인자, 상한);
  const [폴더, 파일, 이름, 인자글, ...남음] = 깃발?.남음 ?? [];
  if (깃발 === null || 폴더 === undefined || 파일 === undefined || 이름 === undefined || 남음.length > 0 || !/^[\p{L}\p{N}_$]+$/u.test(이름)) {
    console.error(`쓰는 법: npx tsx scripts/${명령}.ts <테스트 폴더> <도우미 파일 이름> <함수> ['<인자 JSON 배열>'] [--max <초 — ${상한}까지>] [--shots <초 — ${최대화면초}까지 · 0 은 끔>] [--freeze — 학습 세션은 안 줘도 시간 한도로 끝나거나 --plan 으로 부른 판, 시작부터 끝까지 같은 플레이 장면이던 판이면 멈춘 채 돌려준다] [--plan <계획 줄 열쇠>] [--funqa <맵 키> — fun QA 실제 플레이] [--map <맵 키>. 맵 점검에서 칸 걷기]`);
    return null;
  }
  const { 초 } = 깃발;
  const 폰 = 잡은폰(트리);
  if (폰 === null) {
    console.error(`${머리} 잡은 디바이스가 없다 — \`npx tsx scripts/authoring-game-hold.ts\`(PC 게임은 \`--pc\`)으로 잡고 게임을 켠 뒤 다시 부른다`);
    return null;
  }
  let 넘길: unknown[];
  let 비밀들: string[];
  try {
    const 값 = JSON.parse(인자글 ?? '[]') as unknown;
    if (!Array.isArray(값)) throw new Error('인자는 JSON 배열로 준다');
    넘길 = 값;
    비밀들 = 환경비밀번호들(env);
  } catch (e) {
    console.error(`${머리} ${이유(e)}`);
    return null;
  }
  const 자리 = 조작도우미자리(트리, 폴더, 파일);
  if (자리 === null) {
    console.error(`${머리} tests/${폴더}/helpers/${파일}.helper.ts 가 없다 — 먼저 쓴다(이름은 영문 소문자 · 숫자 · -)`);
    return null;
  }
  let 모듈: Record<string, unknown>;
  try {
    모듈 = (await import(pathToFileURL(자리).href)) as Record<string, unknown>;
  } catch (e) {
    console.error(`${머리} 도우미 파일을 못 읽었다 — ${비밀가리기(이유(e), 비밀들)}`);
    return null;
  }
  const 함수 = 모듈[이름];
  if (typeof 함수 !== 'function') {
    console.error(`${머리} 「${이름}」 은 도우미 파일이 내보낸 함수가 아니다 — 있는 것: ${Object.keys(모듈).filter((k) => typeof 모듈[k] === 'function').join(' · ') || '없음'}`);
    return null;
  }
  const 자료 = env[게임자료환경];
  const 환경 = { ...env, ...게임환경(폰), PLATFORM_PAD: '', PLATFORM_GAME_POPUPS: 돌발팝업값(자료) };
  return { 폴더, 파일, 이름, 자리, 넘길, 초, 함수: (game) => (함수 as (...a: unknown[]) => unknown)(game, ...넘길), 환경, 비밀들, 자료, ...(깃발.화면초 === undefined ? {} : { 화면초: 깃발.화면초 }), 멈춤: 깃발.멈춤, 초준: 깃발.초준, ...(깃발.계획 === undefined ? {} : { 계획: 깃발.계획 }), ...(깃발.펀QA === undefined ? {} : { 펀QA: 깃발.펀QA, 펀QA확인: 깃발.펀QA확인 === true }), ...(깃발.맵 === undefined ? {} : { 맵: 깃발.맵 }) };
}

/**
 * fun QA 실제 플레이 칸의 영상 위치 — control-cli 가 PC 를 잡을 때 쓰는 녹화 번호 파일과 그 수정 시각(= 잡은 시각 · 녹화 시작).
 * 이미 잡힌 PC 를 다시 잡으면 VISION 이 409 로 거절해 파일이 그대로라, 수정 시각은 새로 잡았을 때만 바뀐다. 폰 · PC 를 안 잡았으면 없다
 */
export function 녹화읽기(트리: string): 기록묶음['녹화'] {
  const 파일 = join(트리, '.control-cli', 'held-session');
  try {
    const 세션 = readFileSync(파일, 'utf8').trim();
    return 녹화번호.test(세션) ? { 세션, 잡은때: statSync(파일).mtimeMs } : undefined;
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') console.error(`[조작 도우미] PC 녹화 번호를 못 읽어 이 칸 영상 위치를 남기지 않는다 — ${이유(e)}`);
    return undefined;
  }
}
