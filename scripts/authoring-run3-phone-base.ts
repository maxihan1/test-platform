// 폰 돌려 보기 공용 부품 — 갈래별 기록 이름 · 잡은 폰 파일 · 폰 기록 읽기 · 케이스 차례 · Playwright 한 번 띄우기 (authoring-run3-game 의 폰실행 단계들이 같이 쓴다)
// authoring-run3-game.ts 가 300줄을 넘어 나눴다(LEFT-F1-03 07). 바깥에서 쓰는 이름은 authoring-run3-game 이 다시 내보낸다

import { PC항목인가 } from '@platform/kit/types';
import { spawn } from 'node:child_process';
import { closeSync, existsSync, openSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { PC케이스한도, 케이스한도 } from '../apps/admin/src/scenario/procStep.js';
import { type 돌린판, 돌린기록들, 판들읽기 } from './authoring-gate3.js';
import { 살아있는기록 } from './authoring-app-hold.js';
import { 보류남은번호들 } from './authoring-held-apply.js';
import { 멈춘읽기 } from './authoring-run3-stop.js';
import { type 끊긴판 } from './authoring-proc-run.js';
import { type 폰갈래 } from './authoring-run3-env.js';
/** 갈래마다 기록 · 잡은 폰 파일 · CLI 세션 이름이 갈린다 */
export const 갈래들 = {
  게임: { 기록: 'gate3-game', 도구: 'control-cli', 세션: 'g' },
  앱: { 기록: 'gate3-app', 도구: 'appium-cli', 세션: 'probe' },
} as const;

/** 폰 돌려 보기 기록 — 웹 3번 판정(`gate3-final` · `gate3-part-`)에 안 섞인다. 이어하기가 넘기는 꼴은 authoring-gate3 `기록남기며비우기` 에 따로 적혀 있다(그쪽이 이 파일을 못 부른다) */
export const 기록꼴 = (갈래: 폰갈래) => new RegExp(`^${갈래들[갈래].기록}-.*\\.json$`);
/**
 * Playwright 한 번의 전체 상한 — 정식 실행과 같은 케이스 한도(앱 · 게임 2분 · 윈도우 PC 10분 — admin scenario/procStep)를 케이스 수만큼, 띄우고 닫는 몫을 더한다.
 * 케이스마다 끊는 것은 프로젝트 한도 · kit 이 한다. 이 값은 어디서 굳어도 끝나게 하는 안전판이다(명령은 뒤에서 돈다 — authoring-run3-bg)
 */
export const 돌림상한 = (케이스수: number, pc: boolean): number => 케이스수 * (pc ? PC케이스한도 : 케이스한도) + 5 * 60_000;
/** 팜이 잡지 않은 폰 · PC 의 명령을 거절한 오류 — kit 게임 명령(「디바이스 팜이 게임 명령을 …」) · PC 명령(「<주소> 이 … 답했습니다」) 둘 다. 「아니다」는 control_cli 가짜 팜 문구 */
export const 잡기풀림꼴 = /HTTP 409 로 (?:답했|거절했)습니다: 잡은 (?:폰이|기기가) (?:아닙니다|아니다)/;

/**
 * 돌릴 차례 — 앱 데이터를 남기는 케이스(`keepAppData: true`)를 앞에 모은다. 지우고 시작하는 케이스가 사이에 끼면 그다음 케이스가 다시 로그인한다
 * (도메인/러너 §5.2 「데이터 남기고 시작」). 거르지 않고 줄만 세운다 — 기록을 못 남기는 케이스 하나가 나머지를 막지 않게.
 * 두 묶음이 만나는 한 번은 섞여 돈다(Playwright 가 파일 이름 차례로 돈다)
 */
export function 폰차례(할일: readonly string[], 남기나: (파일: string) => boolean): string[] {
  return [...할일.filter(남기나), ...할일.filter((f) => !남기나(f))];
}

/**
 * 케이스 파일이 데이터 남기기를 골랐나 — 본문(`test(`) 앞의 선언만 글자로 본다(kit 을 불러 돌리면 케이스마다 수 초가 든다).
 * 틀려도 차례만 달라진다 — 연결 설정은 kit 이 선언을 읽어 정한다. 못 읽으면 지우는 쪽으로 본다
 */
export function 데이터남기나(트리: string, 파일: string): boolean {
  try {
    const 글 = 파일글(트리, 파일);
    const 본문 = 글.search(/^(?:export\s+default\s+)?test\(/m);
    return /\bkeepAppData:\s*true\b/.test(본문 === -1 ? 글 : 글.slice(0, 본문));
  } catch {
    return false;
  }
}

/** 케이스 파일 글 — 못 읽으면 빈 글(차례 · 혼자 도나만 본다) */
export function 파일글(트리: string, 파일: string): string {
  try {
    return readFileSync(join(트리, 'tests', 파일), 'utf8');
  } catch {
    return '';
  }
}

/** 지금 파일의 보류 번호 — 옛 꼴은 보류면 파일 번호 하나가 든다 */
export const 보류번호들 = (트리: string, 파일: string): Set<string> => new Set(보류남은번호들(파일글(트리, 파일)).filter((t): t is string => t !== null));

/** 같은 빨강 · 3번 수정 상한으로 멈춘 케이스 · 기획서와 다름 표시 케이스와 도중에 다시 안 돌릴 파일 (몸통은 authoring-run3-stop) */
export const 멈춘것읽기 = (결과폴더: string, 기록머리: string, 대상: Record<string, number>, 트리: string, 판들: Map<string, 돌린판[]>, 목록: (파일: string) => string[] | null) => 멈춘읽기(결과폴더, 기록머리, 기록머리 === 갈래들.앱.기록, 대상, 판들, 목록, (f) => 보류번호들(트리, f));

/**
 * AI 가 `npx control-cli hold`(게임) · `npx appium-cli hold`(앱)로 잡은 폰 번호 — 작업 폴더 `.<도구>/held`. 없거나 꼴이 아니면 null.
 * 자식이 쓴 파일이지만 이 명령도 자식이 돌린다 — 링크만 따라가지 않는다(에이전트의 잡은폰놓기와 같은 검사).
 * 30분 넘은 기록은 지우고 null — VISION 이 이미 푼 할당을 늘리거나 AI 의 release 가 반납하지 않게 한다(AFX-F10-01 3-1)
 */
export const 잡은폰 = (트리: string, 갈래: 폰갈래 = '게임'): string | null => 살아있는기록(join(트리, `.${갈래들[갈래].도구}`, 'held'));

/**
 * 폰 기록을 파일마다 — 깨진 기록은 빼고 본다(그 파일을 다시 돌리면 된다).
 * PC 게임의 윈도우 값(패드마다 프로젝트 하나)은 한 파일로 모은다 — 패드는 기록 이름의 PC 번호 꼬리(`pc-pc1:ps5`)로 갈려 판정에서 섞이지 않는다
 */
export function 폰판들(결과폴더: string, 갈래: 폰갈래 = '게임'): Map<string, 돌린판[]> {
  return 폰기록(결과폴더, 갈래).판들;
}

/** 폰 기록의 판과 끊긴 판(전체 상한에 걸리거나 도중에 꺼져 끝까지 못 돈 것)을 파일마다 */
export function 폰기록(결과폴더: string, 갈래: 폰갈래 = '게임'): { 판들: Map<string, 돌린판[]>; 끊김: Map<string, 끊긴판[]> } {
  const 읽음 = 판들읽기(돌린기록들(결과폴더, 기록꼴(갈래)), true);
  const 파일로 = <T>(판들: Map<string, T[]> | undefined): Map<string, T[]> => {
    const 모음 = new Map<string, T[]>();
    for (const [열쇠, 판] of 판들 ?? []) {
      const [파일 = '', 기기 = ''] = 열쇠.split('\0');
      if (기기 === 'android' || PC항목인가(기기)) 모음.set(파일, [...(모음.get(파일) ?? []), ...판]);
    }
    return 모음;
  };
  return { 판들: 파일로(읽음?.판들), 끊김: 파일로(읽음?.끊긴) };
}

/** 폰에 깔 앱 — 에이전트가 30분마다 갈아 끼우는 링크 파일(AUTHORING_APP_FILE)이 시작 때 받은 PLATFORM_APP(2시간 안에 403)보다 먼저다 (도메인/작성 §3.6 「링크 갈아 끼우기」) */
export function 폰앱링크(env: NodeJS.ProcessEnv): string | undefined {
  const 파일 = env.AUTHORING_APP_FILE;
  const 링크 = 파일 && existsSync(파일) ? readFileSync(파일, 'utf8').trim() : '';
  return 링크 || env.PLATFORM_APP;
}

const 링크preload = new URL('./authoring-app-link-preload.mjs', import.meta.url).href;

export function 돌리기(트리: string, 결과폴더: string, 이름: string, 파일들: readonly string[], 폰환경값: Record<string, string>, 상한: number, env: NodeJS.ProcessEnv, 프로젝트 = 'android'): Promise<number> {
  const 로그 = openSync(join(결과폴더, `${이름}.log`), 'w');
  const 인자 = ['playwright', 'test', ...파일들.map((f) => `tests/${f}`), `--project=${프로젝트}`, '--workers=1', '--repeat-each=1', `--global-timeout=${Math.round(상한)}`, '--reporter=line,json'];
  const 자식 = spawn('npx', 인자, {
    cwd: 트리,
    // 링크 파일을 받은 작성이면 세션마다 갱신된 링크를 읽게 preload 를 싣는다. 넘긴 PLATFORM_APP 은 파일을 못 읽을 때만 쓰인다
    env: {
      ...env, ...폰환경값, PLAYWRIGHT_JSON_OUTPUT_FILE: join(결과폴더, `${이름}.json`), PLATFORM_OUTPUT_ID: 이름,
      ...(env.AUTHORING_APP_FILE ? { NODE_OPTIONS: `${env.NODE_OPTIONS ?? ''} --import=${링크preload}`.trim() } : {}),
    },
    stdio: ['ignore', 로그, 로그],
  });
  return new Promise((풀림) => {
    자식.on('close', (코드) => {
      closeSync(로그);
      풀림(코드 ?? 1);
    });
  });
}
