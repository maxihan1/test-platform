// 돌려 보기 명령의 폰 갈래 — AI 가 잡은 디바이스 팜 폰에서 이번에 바뀐 게임 · 앱 케이스를 1번씩 돌리고, 앱 작성 앞에 폰이 대상 서버에 닿는지 본다 (SPEC 도메인/게임 §3.10 「작성 — 한 바퀴」 6 · 도메인/작성 §3.6 「앱 화면」)
// 웹은 3번 · 느린 망이지만 폰 케이스는 케이스마다 1번이다(게임 결정 4 · 앱은 2026-10-26 PRD-F16-02 — 14678 이 앱 케이스 125건을 한 번도 안 돌리고 올렸다).
// 빈 폰과 폰마다 계정(「일반 회원 N」)이 있으면 여러 폰에 나눠 나란히 돈다 — 나누는 규칙은 authoring-phone-split (2026-11-16 · 작성 §3.6 「폰 여러 대로 나눠 돌린다」)
// 돌려 보기 명령(authoring-run3)이 `게임` · `앱` · `앱서버` 모드를 여기로 넘긴다 — 여기서 그 파일을 import 하지 않는다(그쪽 맨 위 await 와 엮이면 서로 기다린다)

import { PC항목인가 } from '@platform/kit/types';
import { spawn } from 'node:child_process';
import { closeSync, existsSync, openSync, readdirSync, readFileSync, renameSync } from 'node:fs';
import { join, resolve } from 'node:path';

import { 계획파일, 줄시간 } from '../apps/admin/src/catalog/devicePlan.js';
import { 표시본문 } from '../apps/admin/src/execution/farm.js';
import { PC케이스한도, 케이스한도 } from '../apps/admin/src/scenario/procStep.js';
import { type 돌린판, 돌린기록들, 케이스파일읽기, 판들읽기 } from './authoring-gate3.js';
import { 바뀐것 } from './authoring-base-list.js';
import { PC게임환경, 게임자료환경 } from './authoring-check-game.js';
import { type 팜, 고른폰들, 고른폰잡기, 끊겼나, 덤폰놓기, 덤폰잡기, 빈폰질의, 잡기계속늘리기, 폰목록, 폰이름 } from './authoring-phone-farm.js';
import { 두대고르기, 묶음으로, 사건적기, 쌍이름, 통들짜기, 통피할 } from './authoring-phone-plan.js';
import {
  type 묶음, type 일, type 판정, 기록자리, 기록종류, 끈묶음읽기, 끈묶음적기, 다음기록번호, 묶음계정글, 묶음기록이름, 초록유지말, 판정말들, 폰고르기, 표본말, 혼자도나,
} from './authoring-phone-split.js';
import { Fail기록말, 나누기사건줄, 나누기준비, 늦은판, 혼자다시보기 } from './authoring-run3-plan.js';
import { 다름말, 다름읽기, 다름케이스들 } from './authoring-app-differs.js';
import { 살아있는기록 } from './authoring-app-hold.js';
import { 보류남은번호들 } from './authoring-held-apply.js';
import { 같은오류말, 같은첫오류 } from './authoring-same-error.js';
import {
  type 끊긴판, type 케이스판정, type 판정줄, 끊긴프로시저들, 막힌꼬리, 막힘말, 케이스세기, 케이스줄들,
} from './authoring-proc-run.js';
import {
  type 멈춘케이스, 같은빨강판수, 끝남은것들, 끝머리, 멈춘것들, 멈춘이름, 멈춘파일들, 빨강줄읽기, 빨강줄적기, 시작케이스, 이번빨강줄들,
} from './authoring-proc-rerun.js';
import { type 폰갈래, PC환경, 고칠케이스더하기, 고칠케이스환경, 돌발팝업값, 앱줄주소, 윈도우값들, 차례짜기, 패드자리이름, 폰판정들, 폰환경 } from './authoring-run3-env.js';

export type { 폰갈래 } from './authoring-run3-env.js';
export { 앱줄주소, 폰판정들 } from './authoring-run3-env.js';
/** 갈래마다 기록 · 잡은 폰 파일 · CLI 세션 이름이 갈린다 */
const 갈래들 = {
  게임: { 기록: 'gate3-game', 도구: 'control-cli', 세션: 'g' },
  앱: { 기록: 'gate3-app', 도구: 'appium-cli', 세션: 'probe' },
} as const;

/** 폰 돌려 보기 기록 — 웹 3번 판정(`gate3-final` · `gate3-part-`)에 안 섞인다. 이어하기가 넘기는 꼴은 authoring-gate3 `기록남기며비우기` 에 따로 적혀 있다(그쪽이 이 파일을 못 부른다) */
const 기록꼴 = (갈래: 폰갈래) => new RegExp(`^${갈래들[갈래].기록}-.*\\.json$`);
/**
 * Playwright 한 번의 전체 상한 — 정식 실행과 같은 케이스 한도(앱 · 게임 2분 · 윈도우 PC 10분 — admin scenario/procStep)를 케이스 수만큼, 띄우고 닫는 몫을 더한다.
 * 케이스마다 끊는 것은 프로젝트 한도 · kit 이 한다. 이 값은 어디서 굳어도 끝나게 하는 안전판이다(명령은 뒤에서 돈다 — authoring-run3-bg)
 */
export const 돌림상한 = (케이스수: number, pc: boolean): number => 케이스수 * (pc ? PC케이스한도 : 케이스한도) + 5 * 60_000;
/** 팜이 잡지 않은 폰 · PC 의 명령을 거절한 오류 — kit 게임 명령(「디바이스 팜이 게임 명령을 …」) · PC 명령(「<주소> 이 … 답했습니다」) 둘 다. 「아니다」는 control_cli 가짜 팜 문구 */
const 잡기풀림꼴 = /HTTP 409 로 (?:답했|거절했)습니다: 잡은 (?:폰이|기기가) (?:아닙니다|아니다)/;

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
function 파일글(트리: string, 파일: string): string {
  try {
    return readFileSync(join(트리, 'tests', 파일), 'utf8');
  } catch {
    return '';
  }
}

/** 지금 파일의 보류 번호 — 옛 꼴은 보류면 파일 번호 하나가 든다 */
const 보류번호들 = (트리: string, 파일: string): Set<string> => new Set(보류남은번호들(파일글(트리, 파일)).filter((t): t is string => t !== null));

/**
 * 같은 빨강으로 멈춘 케이스와 도중에 다시 안 돌릴 파일 (작성 §3.6 「돌려 보기」 「같은 빨강이 고쳐도 안 줄면」).
 * 앱은 AI 가 "기획서와 다름" 으로 표시한 케이스(spec-differs.txt)도 같은 길로 뺀다 — 앱이 기획서와 달라 Fail 인 케이스는 수정할 일이 없다
 */
function 멈춘것읽기(결과폴더: string, 기록머리: string, 대상: Record<string, number>, 트리: string, 판들: Map<string, 돌린판[]>, 목록: (파일: string) => string[] | null): { 멈춘: 멈춘케이스[]; 다름: 멈춘케이스[]; 멈춤: Set<string> } {
  const 보류 = (f: string) => 보류번호들(트리, f);
  const 멈춘 = 멈춘것들(빨강줄읽기(결과폴더, 기록머리), 대상, 보류);
  const 다름 = 기록머리 === 갈래들.앱.기록 ? 다름케이스들(다름읽기(결과폴더), 대상, 목록, 보류) : [];
  return { 멈춘, 다름, 멈춤: 멈춘파일들([...멈춘, ...다름], 판들, 목록, 보류) };
}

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


/**
 * 에이전트 끝 검사의 폰 줄 — 이번 작성이 닿은 게임 · 앱 케이스 가운데 고친 뒤 폰에서 안 돈 것 · 빨간 것 · 폰마다 결과가 다른 것 · 폰마다 계정으로만 빨간 것. 막지 않는다(작성 요약 머리에 싣는다).
 * 「고친 뒤」는 한 번 초록이던 이번 케이스면 케이스 파일을 고친 뒤다 — 부품만 고친 것은 안 돈 것으로 세지 않고 수만 따로 알린다(`폰고르기` `초록유지`)
 * 자식이 끝난 뒤 root 가 읽는다. 남은 다시 보기는 빨강으로 센다. 예외는 줄 하나로 — 이 검사로 올리기가 죽으면 안 된다
 */
export function 폰끝검사(결과폴더: string, 트리: string, 폴더: string, 바뀐: readonly string[], 갈래: 폰갈래 = '게임'): string[] {
  try {
    const 기록 = 폰기록(결과폴더, 갈래);
    const 판들 = 기록.판들;
    const { 대상, 뺀기존, 초록유지 } = 폰고르기(트리, 폴더, 바뀐, 판들, 결과폴더);
    const 셈 = 케이스세기((f) => 파일글(트리, f));
    const 프로시저인가 = (f: string) => 셈.목록(f) !== null;
    const 못끝냄 = 끊긴프로시저들(대상, 판들, 기록.끊김, 프로시저인가).못끝냄;
    const { 멈춘, 멈춤 } = 멈춘것읽기(결과폴더, 갈래들[갈래].기록, 대상, 트리, 판들, 셈.목록);
    const 끝안돈 = 끝남은것들(대상, 판들, 갈래들[갈래].기록, 프로시저인가, 못끝냄, 멈춤);
    // 케이스로 센다 — 프로시저는 케이스마다 한 줄이고, 앞 케이스에 막힌 케이스는 폰에서 안 돈 쪽에 든다 (작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기」)
    const 판정들 = 케이스줄들(폰판정들(대상, 판들, [], [1], (f) => 윈도우값들(파일글(트리, f)), 셈.목록));
    const 모음 = (...상태들: 케이스판정['상태'][]) => 판정들.filter(([, p]) => 상태들.includes(p.상태));
    // 파일 이름은 10개까지 — #15744 는 407개를 한 줄에 늘어놓아 그 줄이 PR 머리에 묻혔다
    const 목록 = (것들: [string, 케이스판정][], 꼬리: (p: 케이스판정) => string) => [...것들.slice(0, 10).map(([f, p]) => f + 꼬리(p)), ...(것들.length > 10 ? [`외 ${것들.length - 10}개`] : [])].join(' · ');
    const 줄 = (말: string, 것들: [string, 케이스판정][], 꼬리 = (_: 케이스판정) => '') => (것들.length === 0 ? [] : [`⚠️ ${말} ${갈래} 케이스 ${것들.length}개 — ${목록(것들, 꼬리)}`]);
    const 안돈 = 모음('안돎', '막힘');
    const 프로시저수 = [...Object.keys(대상), ...뺀기존].filter((f) => 셈.목록(f) !== null).length;
    return [
      // 폰에서 안 돈 수는 굵게 맨 앞에 — 이 케이스들은 정식 실행에서 처음 돈다 (도메인/작성 §3.6 「앱 화면」 끝 검사)
      ...(안돈.length === 0 ? [] : [`**⚠️ 폰에서 돌려 보지 않은 ${갈래} 케이스 ${안돈.length}개 / 이번에 닿은 ${판정들.length + 셈.수(뺀기존)}개${프로시저수 > 0 ? `(프로시저 ${프로시저수}개)` : ''}** — 정식 실행에서 처음 돈다 · ${목록(안돈, 막힌꼬리)}`]),
      ...줄('앞 케이스에 막혀 폰에서 못 돌려 본', 모음('막힘'), 막힌꼬리),
      ...(끝안돈.length === 0 ? [] : [`⚠️ 끝 한 바퀴(정식 실행 순서로 처음부터)를 안 돈 ${갈래} 프로시저 ${끝안돈.length}개 — 가운데부터 돌며 고친 것이 앞 케이스와 같이 돌아도 맞는지 못 봤다 · ${목록(끝안돈.map((f): [string, 케이스판정] => [f, { 상태: '안돎' }]), () => '')}`]),
      ...(뺀기존.length === 0 ? [] : [표본말(셈.수(뺀기존), 셈.수(Object.keys(대상).filter((f) => !초록유지.includes(f))), 갈래)]),
      ...(초록유지.length === 0 ? [] : [초록유지말(셈.수(초록유지), 갈래)]),
      ...줄('폰에서 빨간', 모음('빨강', '다시')),
      ...(멈춘.length === 0 ? [] : [`⚠️ 같은 빨강이 고쳐 돈 ${같은빨강판수}판 내내 그대로라 더 고치지 않은 ${갈래} 케이스 ${멈춘.length}개 — ${멈춘.slice(0, 10).map(멈춘이름).join(' · ')}${멈춘.length > 10 ? ` · 외 ${멈춘.length - 10}개` : ''}`]),
      ...줄('폰마다 결과가 다른', 모음('폰차이'), (p) => (p.상태 === '폰차이' ? `(${p.빨간폰들.join(' · ')} 에서만 빨강)` : '')),
      ...줄('폰마다 계정(「일반 회원 N」)으로만 빨간', 모음('계정차이'), (p) => (p.상태 === '계정차이' ? `(일반 회원 ${p.계정})` : '')).map((l) => `${l} — 케이스 탓이 아니라 그 계정에 시드가 없을 수 있다(준비 주소를 본다)`),
      // 프로시저 줄은 "파일 케이스번호" 라 파일로 맞춘다. 끝 한 바퀴 줄은 마지막 끝 바퀴와 첫 바퀴의 디바이스가 지금도 같은 파일만이다
      ...나누기사건줄(결과폴더, 갈래, new Set(안돈.map(([f]) => f.split(' ')[0]!)), 판정들.length, (f) => {
        const 끝바퀴 = (끝: boolean) => 늦은판((판들.get(f) ?? []).filter((p) => p.기록.startsWith(`${끝머리(갈래들[갈래].기록)}-`) === 끝));
        const [끝판, 첫판] = [끝바퀴(true), 끝바퀴(false)];
        return 끝판 !== undefined && 첫판 !== undefined && 기록자리(끝판.기록).폰 === 기록자리(첫판.기록).폰;
      }),
    ];
  } catch (e) {
    return [`⚠️ ${갈래} 끝 검사를 못 했다 — ${e instanceof Error ? e.message.split('\n')[0] : String(e)}`];
  }
}

/** 돌려 보기 마지막 모드가 앱 케이스를 뺄 때 찍는 줄 — 게임 작성이면 게임 갈래, 팜이 붙은 앱 작성이면 앱 갈래를 가리킨다 */
export function 앱케이스말(앱: readonly string[], 폴더: string, env: NodeJS.ProcessEnv): string {
  const 갈래 = env[게임자료환경] ? '게임' : env.PLATFORM_APPIUM_URL && env.PLATFORM_APP ? '앱' : null;
  const 까닭 = 갈래 === null ? '폰이 없어 안 돌린다' : `여기서 안 돌린다 — ${갈래} 케이스는 \`npm run -s authoring:run -- ${갈래} ${폴더}\` 로 잡은 폰에서 1번씩 돌린다`;
  return `[돌려 보기] 앱 케이스 ${앱.length}건은 ${까닭} — ${앱.join(' · ')}`;
}

/** 폰에 깔 앱 — 에이전트가 30분마다 갈아 끼우는 링크 파일(AUTHORING_APP_FILE)이 시작 때 받은 PLATFORM_APP(2시간 안에 403)보다 먼저다 (도메인/작성 §3.6 「링크 갈아 끼우기」) */
export function 폰앱링크(env: NodeJS.ProcessEnv): string | undefined {
  const 파일 = env.AUTHORING_APP_FILE;
  const 링크 = 파일 && existsSync(파일) ? readFileSync(파일, 'utf8').trim() : '';
  return 링크 || env.PLATFORM_APP;
}

function 돌리기(트리: string, 결과폴더: string, 이름: string, 파일들: readonly string[], 폰환경값: Record<string, string>, 상한: number, env: NodeJS.ProcessEnv, 프로젝트 = 'android'): Promise<number> {
  const 로그 = openSync(join(결과폴더, `${이름}.log`), 'w');
  const 인자 = ['playwright', 'test', ...파일들.map((f) => `tests/${f}`), `--project=${프로젝트}`, '--workers=1', '--repeat-each=1', `--global-timeout=${Math.round(상한)}`, '--reporter=line,json'];
  const 자식 = spawn('npx', 인자, {
    cwd: 트리,
    env: { ...env, ...폰환경값, PLAYWRIGHT_JSON_OUTPUT_FILE: join(결과폴더, `${이름}.json`), PLATFORM_OUTPUT_ID: 이름 },
    stdio: ['ignore', 로그, 로그],
  });
  return new Promise((풀림) => {
    자식.on('close', (코드) => {
      closeSync(로그);
      풀림(코드 ?? 1);
    });
  });
}

/** `npm run authoring:run -- 게임|앱 <폴더>` — 끝 코드는 웹 돌려 보기와 같다: 0 다 초록 · 1 빨강 · 2 돌릴 수 없음 · 3 남은 것(다시 부른다) */
export async function 폰실행(갈래: 폰갈래, 폴더: string | undefined, 트리: string, env: NodeJS.ProcessEnv, 부르기: typeof fetch = fetch): Promise<number> {
  const 결과폴더 = env.AUTHORING_GATE3_DIR;
  const 머리 = `[${갈래} 돌려 보기]`;
  const { 기록, 도구, 세션 } = 갈래들[갈래];
  if (폴더 === undefined || !/^[A-Za-z0-9._-]+$/.test(폴더) || !결과폴더) {
    console.error(`쓰는 법: npm run authoring:run -- ${갈래} <테스트 폴더> (작성 에이전트가 준 AUTHORING_GATE3_DIR 가 있어야 한다)`);
    return 2;
  }
  // 게임 작성의 android 케이스는 게임 케이스다 — 앱 갈래로 돌리면 kit 이 게임 설정 없이 붙는다
  if (갈래 === '게임' ? !env[게임자료환경] : env[게임자료환경]) {
    console.error(갈래 === '게임' ? `${머리} 게임 작성이 아니다 — 앱 케이스는 \`앱 ${폴더}\` 로 돌린다` : `${머리} 게임 작성이다 — \`게임 ${폴더}\` 로 돌린다`);
    return 2;
  }
  const 목록 = 바뀐것(트리, env.AUTHORING_BASE_LIST);
  if ('까닭' in 목록) {
    console.error(`바뀐 파일을 못 읽었다: ${목록.까닭}`);
    return 2;
  }
  const { 대상, 뺀기존, 초록유지 } = 폰고르기(트리, 폴더, 고칠케이스더하기(목록, env[고칠케이스환경], () => 케이스파일읽기(트리, 폴더)), 폰판들(결과폴더, 갈래), 결과폴더);
  const 셈 = 케이스세기((f) => 파일글(트리, f));
  if (뺀기존.length > 0) console.log(`${머리} ${표본말(셈.수(뺀기존), 셈.수(Object.keys(대상).filter((f) => !초록유지.includes(f))), 갈래).slice(3)}`);
  if (초록유지.length > 0) console.log(`${머리} ${초록유지말(셈.수(초록유지), 갈래).slice(3)}`);
  if (Object.keys(대상).length === 0) {
    console.log(`${머리} 돌릴 ${갈래} 케이스가 없다`);
    return 0;
  }
  if (!env.PLATFORM_APPIUM_URL || !env.PLATFORM_APP) {
    console.error(`${머리} 디바이스 팜이 안 붙어 폰에서 못 돌린다 — 결과 요약 「3번 돌려 보기」 줄에 \`안 돌림(디바이스 팜 없음)\` 을 적는다`);
    return 2;
  }
  const 주소 = 앱줄주소(env, 갈래 === '앱');
  if (주소 === null) {
    console.error(`${머리} 앱 줄을 모른다(어드민 키 · 계정이 없다) — 폰에서 못 돌린다. 결과 요약 「3번 돌려 보기」 줄에 \`안 돌림(앱 줄 모름)\` 을 적는다`);
    return 2;
  }
  // PC 게임은 잡은 PC 한 대에서만 돈다 — 덤 PC 를 잡지 않는다 (도메인/게임 §3.10 「작성 — PC 게임은 PC 에서 읽고 돌려 본다」)
  const pc = 갈래 === '게임' && env[PC게임환경] === 'windows';
  const 폰 = 잡은폰(트리, 갈래);
  if (폰 === null) {
    // 게임은 선택한 디바이스를 차례로 할당해 보는 명령으로 잡는다 (authoring-game-hold · AFX-F10-01 3-2)
    const 잡기명령 = 갈래 === '게임' ? `npx tsx scripts/authoring-game-hold.ts${pc ? ' --pc' : ''}` : `npx ${도구} hold --minutes 30`;
    console.error(`${머리} 잡은 ${pc ? 'PC' : '폰'}이 없다 — \`${잡기명령}\` 으로 잡고, 열어 둔 CLI 세션은 \`npx ${도구} -s=${세션} close\` 로 닫은 뒤 다시 부른다(케이스가 같은 ${pc ? 'PC' : '폰'}에 새로 붙는다)`);
    return 2;
  }
  // kit 은 VISION 게임 목록의 이름으로 켠다 — zip 을 깐 open 이 찍은 이름이다. 이 명령이 다시 깔지 않는다(1GB 까지라 부를 때마다 깔면 그만큼 늦다)
  const PC게임 = env.PLATFORM_PC_GAME;
  if (pc && !PC게임) {
    console.error(`${머리} PC 에 켤 게임 이름을 모른다 — \`npx control-cli open --app <zip>\` 이 찍은 「VISION PC ${폰} · <이름>」의 이름으로 \`PLATFORM_PC_GAME=<이름> npm run -s authoring:run -- 게임 ${폴더}\` 를 부른다`);
    return 2;
  }
  // PC 게임인데 윈도우 값이 없는 케이스는 어느 프로젝트에서도 안 돌아 늘 「남은 것」이 된다 — 같은 명령을 끝없이 다시 부르지 않게 먼저 멈춘다
  const PC값들 = (f: string) => (pc ? 윈도우값들(파일글(트리, f)) : []);
  const 값없음 = pc ? Object.keys(대상).filter((f) => PC값들(f).length === 0) : [];
  if (값없음.length > 0) {
    console.error(`${머리} PC 게임인데 platforms 에 윈도우 값이 없는 케이스 ${값없음.length}건 — ${값없음.join(' · ')}. 빠른 검사대로 platforms 를 고친 뒤 다시 부른다`);
    return 2;
  }
  // 덤 디바이스도 AI 가 hold 로 잡은 디바이스처럼 VISION 에 요청한 사람과 테스트 작성을 보인다 (러너 §5.2 "요청한 사람 · 용도")
  const 팜: 팜 = { 부르기, 주소: env.PLATFORM_APPIUM_URL.replace(/\/wd\/hub\/?$/, ''), 토큰: env.PLATFORM_APPIUM_TOKEN, 표시: 표시본문(env.PLATFORM_APPIUM_REQUESTED_BY, env.PLATFORM_APPIUM_PURPOSE) };
  const 앱 = 폰앱링크(env);
  const CLI폴더 = join(트리, `.${도구}`);
  // 앞 차례에 결과를 하나도 못 낸 덤 폰 · 폰마다 계정은 이 작성에서 다시 안 쓴다 — 같은 묶음을 끝없이 다시 부르지 않게
  const 끈것 = 끈묶음읽기(결과폴더);
  // 계정 · 계획대로 묶음 — AI 가 만든 계정도 쓰고, 계획이 없으면 한 묶음이다 (작성 §3.6 "★ 멀티 디바이스")
  const 나누기 = await 나누기준비({ 트리, 폴더, 대상, env, 주소, pc, 결과폴더, 끈계정들: 끈것.계정들, 글: (f) => 파일글(트리, f) });
  const { 계정글, 계정들, 계정묶임, 파일묶음, 시드, 멀티맵, 못돌림 } = 나누기;
  if (나누기.알림 !== null) console.log(`${머리} ${나누기.알림}`);
  const 팜목록 = await 폰목록(팜);
  // 잡은 폰이 끊겼으면 덤 폰으로만 돈다 — AI 가 놓고 다시 잡을 때까지 기다리지 않는다
  const 주폰 = 끊겼나(팜목록, 폰) ? null : 폰;
  const 혼자맵 = new Map(Object.keys(대상).map((f) => [f, 혼자도나(파일글(트리, f))]));
  const 앞기록 = 폰기록(결과폴더, 갈래);
  const 앞판들 = 앞기록.판들;
  // 앞 부름 끝에 끊긴 프로시저는 이번에 그것만 폰마다 하나씩 혼자 돈다. 혼자 돌고도 끊긴 것은 다시 안 돌린다 (작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기」)
  const 프로시저인가 = (f: string) => 셈.목록(f) !== null;
  const 끊긴 = 끊긴프로시저들(대상, 앞판들, 앞기록.끊김, 프로시저인가);
  // 같은 빨강이 고쳐도 안 줄면 도중에 다시 돌지 않는다 — 끝 한 바퀴만 남는다
  const { 멈춤, 다름 } = 멈춘것읽기(결과폴더, 기록, 대상, 트리, 앞판들, 셈.목록);
  if (다름.length > 0) console.log(`${머리} ${다름말(다름.length, 결과폴더)}`);
  // 도중에 다시 돌 것이 없으면 끝 한 바퀴 — 정식 실행처럼 닿은 프로시저를 처음부터 돈다. 「한 번 초록이면 다시 안 돈다」는 도중에만 산다 (작성 §3.6 「돌려 보기」)
  const 일고르기 = (판들: Map<string, 돌린판[]>, 있는폰들: readonly string[]): { 일들: 일[]; 끝: boolean } => {
    const 성질 = (파일: string) => ({ 혼자: 혼자맵.get(파일)!, 멀티: 멀티맵.get(파일)! });
    const 중간 = 폰판정들(대상, 판들, 있는폰들, 계정들, PC값들, 셈.목록).flatMap(([파일, p]): 일[] =>
      끊긴.못끝냄.has(파일) || 멈춤.has(파일) || 못돌림.has(파일) ? [] : p.상태 === '안돎' ? [{ 파일, 계정: null, 뺄폰: null, ...성질(파일) }] : p.상태 === '다시' ? [{ 파일, 계정: p.계정, 뺄폰: p.뺄폰, ...(p.쓸폰 === undefined ? {} : { 쓸폰: p.쓸폰 }), ...성질(파일) }] : [],
    );
    const 끝 = 중간.length === 0;
    const 일들 = 끝 ? 끝남은것들(대상, 판들, 기록, 프로시저인가, new Set([...끊긴.못끝냄, ...못돌림]), 멈춤).map((파일): 일 => ({ 파일, 계정: null, 뺄폰: null, ...성질(파일) })) : 중간;
    const 먼저 = 일들.filter((j) => 끊긴.먼저.has(j.파일));
    return { 일들: 먼저.length > 0 ? 먼저 : 일들, 끝 };
  };
  // 끊긴 판은 프로시저 것만 진척으로 센다 — 옛 꼴은 끊겨도 「끝난 케이스가 없다」로 멈춘다
  const 판수 = (기록: ReturnType<typeof 폰기록>) =>
    [...기록.판들.values()].flat().reduce((합, p) => 합 + p.상태들.length, 0) + [...기록.끊김].filter(([f]) => 프로시저인가(f)).reduce((합, [, 판]) => 합 + 판.length, 0);
  // 작성에 쓸 디바이스를 골라 둔 작성은 그 가운데서만 더 잡는다. 안 골랐으면 Device VISION 의 아무 빈 디바이스다 (작성 §3.6 "★ 멀티 디바이스" "디바이스 고르기")
  const 고른 = 고른폰들(env.AUTHORING_DEVICES);
  // 어림에만 쓴다 — 잡기는 팜이 고른다(덤폰잡기). 목록이 상태를 안 거른 팜이어도 IDLE 만 센다
  const 빈폰들 = pc ? [] : ((await 폰목록(팜, 빈폰질의(앱))) ?? []).filter((p) => p.state === undefined || p.state === 'IDLE').map((p) => p.serial).filter((p) => p !== 폰 && !끈것.폰들.has(p) && (고른.length === 0 || 고른.includes(p)));
  // PC 는 다른 PC 로 다시 보지 않는다 — 패드마다 갈린 기록(`pc-pc1:ps5`)이 다른 폰으로 읽혀 같은 PC 에서 끝없이 다시 돌지 않게
  const 다시볼폰들 = (폰들: readonly string[]) => (pc ? [] : 폰들);
  // 담기는 지난 시간으로 — 모르는 파일은 아는 파일의 케이스당 평균으로 어림한다 (작성 §3.6 "묶기 · 배정 규칙" 7)
  const 시간표 = 줄시간(Object.keys(대상).map((f) => {
    const 들 = 늦은판(앞판들.get(f) ?? [])?.시간들 ?? [];
    return { id: f, 케이스수: 셈.수([f]), ms: 들.length > 0 ? 들.reduce((a, b) => a + b, 0) : null };
  }));
  const 시간 = (f: string) => 시간표.get(f) ?? 1;
  // 끝 한 바퀴는 묶음마다 첫 바퀴에서 마지막으로 돈 디바이스를 비켜 간다 (작성 §3.6 "검증" 3). 디바이스를 고른 작성만 — 안 고른 작성은 지금처럼 잡은 디바이스로 끝내 바퀴마다 디바이스를 더 잡지 않는다
  const 끝기록머리 = `${끝머리(기록)}-`;
  const 처음폰 = (f: string): string | null => {
    const 판 = 늦은판((앞판들.get(f) ?? []).filter((p) => !p.기록.startsWith(끝기록머리) && p.시작 >= (대상[f] ?? 0)));
    return 판 === undefined ? null : 기록자리(판.기록).폰;
  };
  const 미리일 = 일고르기(앞판들, 다시볼폰들([...(주폰 === null ? [] : [주폰]), ...빈폰들]));
  const 미리 = 통들짜기(미리일.일들, 파일묶음, 시드, 계정들, 계정묶임);
  const 필요 = 미리.단계 === '멀티' ? 2 : 미리.통들.length;
  const 뺌 = 필요 === 1 && 주폰 !== null && 통피할(미리.통들[0]!, 미리일.끝 && 고른.length > 0 ? 처음폰 : () => null, [주폰, ...빈폰들]).has(주폰) ? 1 : 0;
  const 덤수 = 필요 === 0 ? 0 : 주폰 === null ? 필요 : Math.max(필요 - 1, 뺌);
  // 계정이 나란히 도는 수를 막으면 메인 AI 가 계정을 만든다 — 모자란 수를 먼저 알린다 (작성 §3.6 "AI 가 계정을 만들고 등록한다" 언제)
  const 묶음수 = new Set(미리일.일들.filter((j) => !j.혼자 && !j.멀티).map((j) => 파일묶음.get(j.파일))).size;
  const 모자람 = 계정묶임 && !pc ? Math.min(고른.length > 0 ? 고른.length : 1 + 빈폰들.length, 묶음수) - 계정들.length : 0;
  if (모자람 > 0) console.log(`${머리} 계정이 모자라 묶음 ${묶음수}개 가운데 ${계정들.length}개씩만 나란히 돈다 — 일반 회원 계정을 ${모자람}개 더 만들어 자료 폴더 out/accounts-made.json 에 [{"loginId","password"}] 로 적으면 더 나눠 돈다(실서비스 서버 · 메일 인증 · 소셜 로그인만인 애플리케이션은 만들지 않는다)`);
  const 시작 = Date.now();
  let 묶음들: 묶음[] = [];
  let 단계: ReturnType<typeof 통들짜기>['단계'] = '같이';
  const 로그들: string[] = [];
  const 끊긴폰들: string[] = [];
  const 풀린폰들: string[] = [];
  const 빈묶음들: { 폰: string; 계정: number; 로그: string }[] = [];
  // 잡은 뒤로는 무엇이 던져도 놓는다 — 놓기를 놓쳐도 held-<번호> 기록으로 에이전트가 끝에 놓는다
  // 다시 보기가 정한 폰(끝 한 바퀴의 첫 디바이스)을 먼저 잡는다
  const 먼저쓸 = new Set(미리일.일들.flatMap((j) => (j.쓸폰 === undefined ? [] : [j.쓸폰])));
  const 잡을차례 = [...빈폰들].sort((a, b) => Number(먼저쓸.has(b)) - Number(먼저쓸.has(a)));
  const 고른덤 = pc ? [] : 고른.length > 0 ? await 고른폰잡기(팜, 잡을차례, Math.min(덤수, 빈폰들.length), CLI폴더) : await 덤폰잡기(팜, Math.min(덤수, 빈폰들.length), 앱, CLI폴더);
  // 멀티 디바이스 케이스는 고른 디바이스가 모자라도 빈 디바이스를 더 잡는다 — 정식 실행과 같다 (작성 §3.6 "묶기 · 배정 규칙" 4)
  const 모자란수 = 미리.단계 === '멀티' && 필요 > 0 ? 2 - (주폰 === null ? 0 : 1) - 고른덤.length : 0;
  const 잡은덤 = [...고른덤, ...(모자란수 > 0 ? await 덤폰잡기(팜, 모자란수, 앱, CLI폴더) : [])];
  const 덤 = 잡은덤.filter((p) => !끈것.폰들.has(p));
  const 폰들 = [...(주폰 === null ? [] : [주폰]), ...덤];
  let 늘리기끝: (() => Promise<void>) | undefined;
  try {
    // 팜이 고른 폰이 앞 차례에 끈 폰이면 바로 놓는다
    await 덤폰놓기(팜, 잡은덤.filter((p) => 끈것.폰들.has(p)), CLI폴더);
    if (폰들.length === 0) {
      console.error(`${머리} 잡은 ${pc ? 'PC' : '폰'} ${폰} 이 끊겼고${pc ? '' : ' 빈 폰도 없다'} — \`npx ${도구} release\` 뒤 \`hold ${pc ? '--pc ' : ''}--minutes 30\` 으로 다시 잡고 부른다`);
      return 2;
    }
    // 시간으로 나누지 않고 다 돈다 — 한도는 케이스마다 정식 실행과 같다(돌림상한)
    const { 일들: 이번일, 끝 } = 일고르기(앞판들, 다시볼폰들(폰들));
    const 먼저돎 = 이번일.some((j) => 끊긴.먼저.has(j.파일));
    const 이번통 = 통들짜기(이번일, 파일묶음, 시드, 계정들, 계정묶임);
    단계 = 이번통.단계;
    if (단계 === '멀티') {
      // 멀티 디바이스 케이스는 다른 묶음이 다 끝난 뒤 두 대로 돈다. 끝 한 바퀴 · 다시 보기는 두 디바이스의 역할을 바꾼다. 계정은 선언한 두 역할 그대로다
      const 멀티일 = 이번통.통들[0] ?? [];
      const 쌍 = 멀티일.length === 0 ? null : 두대고르기(폰들, 처음폰(멀티일[0]!.파일) ?? 멀티일[0]!.뺄폰, 끝 || 멀티일.some((j) => j.뺄폰 !== null));
      if (쌍 === null) {
        for (const j of 멀티일) 못돌림.add(j.파일);
        사건적기(결과폴더, '멀티못함', 멀티일.map((j) => j.파일));
        if (멀티일.length > 0) console.log(`${머리} ⚠️ 디바이스 두 대를 못 잡아 멀티 디바이스 케이스 ${멀티일.length}개를 안 돌렸다 — ${멀티일.map((j) => j.파일).join(' · ')}`);
      } else 묶음들 = [{ 폰: 쌍이름(...쌍), 계정: 1, 파일들: 멀티일.map((j) => j.파일) }];
    } else {
      const 담은 = 묶음으로(이번통.통들, 폰들, 시간, 끝 && 고른.length > 0 ? 처음폰 : () => null, 먼저돎);
      묶음들 = 담은.묶음들;
      if (끝 && 고른.length > 0) 사건적기(결과폴더, '끝같은폰', 담은.못피함);
    }
    if (먼저돎) console.log(`${머리} 앞 부름 끝에 끊긴 프로시저 ${이번일.length}개를 파일마다 혼자 돌린다`);
    if (끝 && 묶음들.length > 0) console.log(`${머리} 끝 한 바퀴 — 도중에 다시 돌 것이 없어 정식 실행처럼 닿은 프로시저 ${이번일.length}개를 처음부터 돈다`);
    // 고친 프로시저는 처음으로 통과 못 한 케이스부터 — 끊긴 것 · 폰 · 계정 다시 보기 · 끝 바퀴는 통째로 돈다 (작성 §3.6 「돌려 보기」 「다 초록이면 다시 안 돈다」)
    const 시작들 = new Map(
      끝 || 먼저돎 ? [] : 이번일.flatMap((j): [string, string][] => {
        const 케이스들 = 셈.목록(j.파일);
        const 시작 = j.계정 === null && 케이스들 !== null ? 시작케이스(케이스들, new Set([...보류번호들(트리, j.파일), ...다름.filter((m) => m.파일 === j.파일 && m.tcId !== null).map((m) => m.tcId!)]), 앞판들.get(j.파일)) : null;
        return 시작 === null ? [] : [[j.파일, 시작]];
      }),
    );
    if (시작들.size > 0) console.log(`${머리} 가운데부터 다시 도는 프로시저 ${시작들.size}개 — ${[...시작들].map(([f, t]) => `${f}(${t} 부터)`).join(' · ')}`);
    const 기록머리 = 끝 ? 끝머리(기록) : 기록;
    const 번호 = 다음기록번호(readdirSync(결과폴더), 기록머리);
    // 묶음마다 돌릴 차례 — 폰은 android 한 번, PC 는 선언한 윈도우 값마다 한 번(패드는 기록 이름의 PC 번호 꼬리로 가른다).
    // 가운데부터 도는 프로시저는 파일마다 Playwright 를 따로 띄운다 — kit 이 시작 케이스를 부름 하나에 하나만 받는다
    // 한 디바이스 · 한 계정이 묶음 여럿을 차례로 돌거나 혼자 다시 돌면 같은 번호에 회 꼬리(`.1`)를 붙여 이름이 겹치지 않게 한다 — 번호는 부름 하나에 하나다(바퀴 수 · AFX-F4-01 R6).
    // 조 꼬리(`_1`)는 가운데부터 띄운 차례라는 뜻이라 건드리지 않는다
    const 쓴자리 = new Map<string, number>();
    const 다음회 = (폰: string, 계정: number) => {
      const 회 = 쓴자리.get(`${폰}~${계정}`) ?? 0;
      쓴자리.set(`${폰}~${계정}`, 회 + 1);
      return 회;
    };
    const 차례들 = new Map(
      묶음들.map((b) => {
        const 회 = 다음회(b.폰, b.계정);
        const 조들 = [{ 시작: '', 파일들: b.파일들.filter((f) => !시작들.has(f)) }, ...b.파일들.filter((f) => 시작들.has(f)).map((f) => ({ 시작: 시작들.get(f)!, 파일들: [f] }))];
        return [b, 조들.flatMap((g, 조) => (g.파일들.length === 0 ? [] : 차례짜기(pc, g.파일들, (f) => 파일글(트리, f), b.폰, (자리) => 묶음기록이름(기록머리, 번호, 자리, b.계정, { 회, 조 })).map((c) => ({ ...c, 시작: g.시작 }))))];
      }),
    );
    // 케이스 수만큼 도는 동안 30분 잡기가 풀리지 않게 늘린다
    늘리기끝 = 잡기계속늘리기(팜, () => env.PLATFORM_APPIUM_TOKEN, 폰들, new Map(폰들.map((p) => [p, join(CLI폴더, p === 주폰 ? 'held' : `held-${p}`)])));
    const 묶음env = (계정: number) => {
      const 글 = 묶음계정글(계정글, 주소, 계정);
      return { ...env, PLATFORM_BASE_URL: 주소, PLATFORM_APP: 앱, ...(글 === undefined ? {} : { PLATFORM_ACCOUNTS: 글 }) };
    };
    // 시작 케이스는 늘 적는다 — 빈 값이면 kit 이 처음부터 돈다(이 명령을 띄운 셸의 값을 물려받지 않게). 멀티 디바이스는 둘째를 PLATFORM_DEVICE_UDID2 로 넘긴다(러너 §5.2)
    const 차례값들 = (자리: string, 시작케이스: string, 값: string) => {
      const [첫 = 자리, 둘] = 자리.split('+');
      return { ...폰환경(갈래, 첫), ...(둘 === undefined ? {} : { PLATFORM_DEVICE_UDID2: 둘 }), PLATFORM_GAME_POPUPS: 갈래 === '게임' ? 돌발팝업값(env[게임자료환경]) : '', PLATFORM_START_CASE: 시작케이스, ...(pc ? PC환경(값, PC게임!) : {}) };
    };
    // 한 디바이스에 담긴 묶음은 차례로, 디바이스끼리는 나란히 돈다. 한 PC 에서 값마다 차례로 돈다 — 게임 명령 포트가 PC 에 하나다
    const 폰별 = new Map<string, 묶음[]>();
    for (const b of 묶음들) 폰별.set(b.폰, [...(폰별.get(b.폰) ?? []), b]);
    await Promise.all(
      [...폰별.values()].map(async (bs) => {
        for (const b of bs) {
          for (const c of 차례들.get(b)!) {
            로그들.push(join(결과폴더, `${c.이름}.log`));
            await 돌리기(트리, 결과폴더, c.이름, 폰차례(c.파일들, (f) => 데이터남기나(트리, f)), 차례값들(b.폰, c.시작, c.값), 돌림상한(셈.수(c.파일들), pc), 묶음env(b.계정), c.값);
          }
        }
      }),
    );
    // 도중에 끊긴 폰의 기록은 버린다 — 연결 오류로 빨개진 케이스를 「폰 차이」로 읽지 않게. 그 케이스는 다음 차례에 남은 폰으로 다시 돈다
    const 뒤목록 = 묶음들.length > 0 ? await 폰목록(팜) : null;
    const 남은판들 = [...폰판들(결과폴더, 갈래).values()].flat();
    const 남은기록들 = new Set(남은판들.map((p) => p.기록));
    // 게임 잡기 30분이 묶음 도중에 끝나면 팜이 409 로 거절한다 — 끊김으로 안 보이지만 케이스 탓 빨강이 아니다(BRP #15938 · 33건 중 27건).
    // 팜 목록에서 잡은 폰이 IDLE 일 때만 — 잡혀 있는데 409 면(토큰 어긋남 등) 다시 잡아도 같아 빨강으로 원인을 보인다. 앱 · 덤 폰은 에이전트 · 이 명령이 쥐는 잡기라 안 본다
    const 풀린기록들 = new Set(남은판들.filter((p) => 잡기풀림꼴.test(p.오류 ?? '')).map((p) => p.기록));
    for (const b of 묶음들) {
      const 이름들 = 차례들.get(b)!.map((c) => c.이름);
      // 멀티 디바이스 묶음은 두 대를 따로 본다 — 한 대라도 끊기거나 잡은 폰의 잡기가 풀렸으면 그 묶음 기록을 버린다
      const 쌍 = b.폰.split('+');
      const 풀림 = 갈래 === '게임' && 주폰 !== null && 쌍.includes(주폰) && 뒤목록?.find((p) => p.serial === 주폰)?.state === 'IDLE' && 이름들.some((이름) => 풀린기록들.has(`${이름}.json`));
      if (풀림 || 쌍.some((p) => 끊겼나(뒤목록, p))) {
        (풀림 ? 풀린폰들 : 끊긴폰들).push(...쌍);
        for (const 이름 of 이름들) if (existsSync(join(결과폴더, `${이름}.json`))) renameSync(join(결과폴더, `${이름}.json`), join(결과폴더, `${이름}.json.끊김`));
      } else if (!이름들.some((이름) => 남은기록들.has(`${이름}.json`))) {
        빈묶음들.push({ 폰: b.폰, 계정: b.계정, 로그: join(결과폴더, `${이름들[0]}.log`) });
        // 두 대가 결과를 못 낸 멀티 디바이스 케이스는 이번 부름에서 안 돈 것으로 두고 남은 것으로 안 센다 — 같은 쌍으로 곧바로 다시 부르지 않게
        if (쌍.length > 1) {
          for (const f of b.파일들) 못돌림.add(f);
          사건적기(결과폴더, '멀티못함', b.파일들);
        }
      }
    }
    // 결과를 못 낸 묶음 — 잡은 폰 · 원래 계정이 아니면 그 폰(덤)과 그 계정(「일반 회원 N」)을 이 작성에서 끈다. 잡은 폰 · 원래 계정이면 지금처럼 로그를 보라고 한다. 멀티 디바이스는 두 대를 따로 끈다
    for (const b of 빈묶음들) for (const p of b.폰.split('+')) 끈묶음적기(결과폴더, p === 주폰 ? null : p, b.계정 === 1 ? null : b.계정);
    // 같이 돌다 빨간 케이스는 다른 디바이스가 쉬는 동안 혼자 한 번 더 돈다. 혼자 통과하면 계획 틀림이라 그때 다른 디바이스에서 돈 줄과 한 묶음이 되게 계획을 고친다.
    // 그때 다른 디바이스에서 겹쳐 돈 줄이 없으면 순서 확인 판으로 돈다 — 혼자 통과해도 같은 묶음 앞 케이스 탓이라 보통 빨강이다 (작성 §3.6 "검증" 2)
    if (단계 === '같이' && !pc) {
      const { 틀린, 순서 } = await 혼자다시보기({
        배치: 묶음들.flatMap((b) => 차례들.get(b)!.map((c) => ({ 폰: b.폰, 계정: b.계정, 기록: `${c.이름}.json`, 파일들: c.파일들, 시작: c.시작 }))),
        판들: () => 폰판들(결과폴더, 갈래),
        돌리기: async (줄, 파일, 순서확인) => {
          const 이름 = 묶음기록이름(기록머리, 번호, 줄.폰, 줄.계정, { 회: 다음회(줄.폰, 줄.계정), 조: 줄.시작 === '' ? 0 : 1, 순서: 순서확인 });
          로그들.push(join(결과폴더, `${이름}.log`));
          await 돌리기(트리, 결과폴더, 이름, [파일], 차례값들(줄.폰, 줄.시작, 'android'), 돌림상한(셈.수([파일]), false), 묶음env(줄.계정));
          return `${이름}.json`;
        },
        줄번호읽기: 나누기.줄번호읽기, 계획: 나누기.계획, 계획자리: join(트리, 'tests', 폴더), 요청: env.AUTHORING_REQUEST, 결과폴더,
      });
      if (틀린.length > 0) console.log(`${머리} ⚠️ 계획 틀림 ${틀린.length}건(묶음을 합침) — 같이 돌면 빨갛고 혼자는 초록이다. ${계획파일} 에 "같이 돌면 실패" 데이터를 더해 다음부터 한 묶음으로 돈다: ${틀린.join(' · ')}`);
      if (순서.length > 0) console.log(`${머리} ⚠️ 같은 묶음 앞 케이스 탓 ${순서.length}건 — 같은 디바이스에서 혼자는 초록이고 그때 다른 디바이스에서 겹쳐 돈 줄이 없다. 정식 실행도 같은 차례로 돌아 빨갛다. 앞 케이스가 남긴 데이터에 기대지 않게 케이스를 고친다(기댄 데가 안 보이면 가끔 흔들리는 케이스다 — 기다림부터 본다): ${순서.join(' · ')}`);
    }
  } finally {
    await 늘리기끝?.();
    await 덤폰놓기(팜, 덤, CLI폴더);
  }
  const 뒤기록 = 폰기록(결과폴더, 갈래);
  const 뒤판들 = 뒤기록.판들;
  // 이번 부름의 케이스 판정을 남겨 같은 빨강이 고쳐도 안 주는지 센다. 순서 확인 판은 뺀다 — 그 초록이 같은 묶음 앞 케이스 탓 빨강을 초록으로 적으면 같은 빨강 멈춤이 안 걸린다
  const 순서뺀판들 = new Map([...뒤판들].map(([f, 들]) => [f, 들.filter((p) => !기록종류(p.기록).순서)]));
  빨강줄적기(결과폴더, 기록, 이번빨강줄들(묶음들.flatMap((b) => b.파일들), 순서뺀판들, 대상, 시작, 셈.목록));
  const { 멈춘: 멈춘뒤, 다름: 다름뒤, 멈춤: 멈춤뒤 } = 멈춘것읽기(결과폴더, 기록, 대상, 트리, 뒤판들, 셈.목록);
  const 못끝냄 = 끊긴프로시저들(대상, 뒤판들, 뒤기록.끊김, 프로시저인가).못끝냄;
  const 판정들: 판정줄[] = 폰판정들(대상, 뒤판들, 다시볼폰들(폰들.filter((p) => !끊긴폰들.includes(p) && !풀린폰들.includes(p))), 계정들, PC값들, 셈.목록);
  // 고르기는 파일(프로시저)로, 판정 출력은 케이스로 센다
  const 케이스판정들 = 케이스줄들(판정들);
  const 모음 = (...상태들: 판정['상태'][]) => 케이스판정들.filter((줄): 줄 is [string, 판정] => (상태들 as string[]).includes(줄[1].상태));
  const 이번 = 묶음들.reduce((합, b) => 합 + b.파일들.length, 0);
  const 묶음말 = 묶음들.map((b) => `${폰이름(팜목록, b.폰)}(${b.폰}) 계정 ${b.계정} · ${b.파일들.length}건`).join(' / ');
  const 프로시저수 = Object.keys(대상).filter(프로시저인가).length;
  const 대상말 = 프로시저수 === 0 ? `${갈래} 케이스 ${Object.keys(대상).length}건 가운데 이번 ${이번}건` : `${갈래} 파일 ${Object.keys(대상).length}개(프로시저 ${프로시저수}개 · 케이스 ${케이스판정들.length}건) 가운데 이번 ${이번}개`;
  console.log(`${머리} ${대상말}${묶음말 ? ` — ${묶음말}` : ''} · ${Math.round((Date.now() - 시작) / 1000)}초 · 기록 ${결과폴더}`);
  if (단계 === '같이' && !pc && 묶음들.length > 0 && new Set(묶음들.map((b) => b.폰)).size === 1) console.log(`${머리} 디바이스 한 대로 돈다 — ${묶음수 <= 1 ? `이번에 돌 줄이 한 묶음이다(${계획파일} 이 없으면 모두 한 묶음)` : 모자람 > 0 ? '계정이 모자란다' : '빈 디바이스가 없다'}`);
  if (끊긴폰들.length > 0) console.log(`${머리} 도중에 끊긴 폰 ${끊긴폰들.join(' · ')} — 그 폰 기록은 버렸다. 남은 것은 다음 차례에 다른 폰으로 돈다`);
  const 끈말 = 빈묶음들.filter((b) => b.폰 !== 주폰 || b.계정 !== 1);
  if (끈말.length > 0) console.log(`${머리} 결과를 못 낸 묶음 — ${끈말.map((b) => `${b.폰} 계정 ${b.계정}`).join(' · ')}. 그 덤 폰 · 계정은 이 작성에서 다시 안 쓴다 — 로그: ${끈말.map((b) => b.로그).join(' · ')}`);
  if (이번 > 0 && 끊긴폰들.length + 풀린폰들.length === 0 && 끈말.length === 0 && 판수(뒤기록) === 판수(앞기록)) {
    console.log(`돌렸지만 끝난 케이스가 없다 — 로그를 본다: ${로그들.join(' · ')}`);
    return 2;
  }
  const 남은 = 판정들.filter(([f, p]) => (p.상태 === '안돎' || p.상태 === '다시') && !못끝냄.has(f) && !멈춤뒤.has(f) && !못돌림.has(f)).length;
  // 안 잡고 같은 명령을 다시 부르면 또 다 409 다 — 3(바로 다시)이 아니라 2 로 다시 잡으라고 한다. 잡은 폰을 뺀 판정은 찍지 않는다
  if (풀린폰들.length > 0) {
    console.error(`${머리} 잡기가 풀린 ${pc ? 'PC' : '폰'} ${풀린폰들.join(' · ')} — 팜이 409 로 거절해 그 묶음 기록은 버렸다. \`npx ${도구} release\` 뒤 \`hold ${pc ? '--pc ' : ''}--minutes 30\` 으로 다시 잡고 같은 명령을 부른다(남은 것 ${남은}건)`);
    return 2;
  }
  const 빨강 = 모음('빨강');
  const 폰차이 = 모음('폰차이');
  const 계정차이 = 모음('계정차이');
  for (const 말 of 판정말들(빨강, 폰차이, 계정차이, (x) => (pc ? 패드자리이름(x) : 폰이름(팜목록, x)))) console.log(말);
  // 멈춘 · 기획서와 다름 케이스는 이미 가른 빨강이라 센다 해서 서버 고장으로 읽지 않는다
  const 다름이름 = new Set(다름뒤.map(멈춘이름));
  const 가른것 = new Set([...멈춘뒤.map(멈춘이름), ...다름이름]);
  const 같은오류 = 같은첫오류(빨강.filter(([이름]) => !가른것.has(이름) && !멈춤뒤.has(이름.split(' ')[0]!)).map(([이름, p]) => [이름, p.상태 === '빨강' ? p.오류 : null]));
  if (같은오류 !== null) {
    console.log(같은오류말(같은오류, 갈래));
    return 1;
  }
  const 기록말 = Fail기록말(순서뺀판들, Object.keys(대상), 시작, resolve(트리, env.PLATFORM_ARTIFACTS_DIR ?? 'artifacts'));
  if (기록말 !== null) console.log(기록말);
  // 막힌 케이스는 못 돌려 본 것이다 — 남긴 채 끝내지 않는다 (작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기」)
  const 막힘 = 막힘말(케이스판정들);
  if (막힘 !== null) console.log(막힘);
  if (못끝냄.size > 0) console.log(`한 번에 못 끝낸 프로시저 ${못끝냄.size}개 — 혼자 돌아도 케이스 수만큼의 한도 안에 못 끝났다. 케이스를 나눠 프로시저를 둘로 뗀 뒤 다시 부른다: ${[...못끝냄].join(' · ')}`);
  if (멈춘뒤.length > 0) {
    const 머리줄 = `같은 빨강 ${멈춘뒤.length}건 — 고쳐 돈 ${같은빨강판수}판 내내 같은 줄로 빨갰다. 더 고치지 말고 기획서와 다른 값이면 빨간 채 결과 요약 「기획서와 다름:」 줄에 싣고, 못 고친 깨짐이면 보류로 넘긴다. 빨강이 이것뿐인 파일은 도중에 다시 돌리지 않는다`;
    console.log([머리줄, ...멈춘뒤.map((m) => `- ${멈춘이름(m)}: ${m.오류}`)].join('\n'));
  }
  if (남은 > 0) {
    // 고르기는 파일(프로시저) 단위라 남은 수도 그 단위다
    console.log(`남은 것 ${남은}${프로시저수 > 0 ? '개 파일' : '건'}(다시 보기 포함) — 같은 명령을 다시 부른다(도는 동안 잡기는 명령이 늘린다). 폰 연결이 끊긴 것 같으면 로그를 본다: ${로그들.join(' · ') || '이번에 안 돌림'}`);
    return 3;
  }
  // 멈춘 케이스는 그 뒤 고쳐도 다시 안 돌아 판정이 「안 돎」일 수 있다 — 빨강으로 센다
  const 실패 = 빨강.filter(([이름]) => !다름이름.has(이름)).length + 폰차이.length + 못끝냄.size + 멈춘뒤.length > 0 || 막힘 !== null;
  // 빨강이 남았으면 3 으로 바로 다시 부르게 하지 않는다 — 고치기 전에 끝 바퀴부터 돌면 그 바퀴가 버려진다
  const 끝남은 = 끝남은것들(대상, 뒤판들, 기록, 프로시저인가, new Set([...못끝냄, ...못돌림]), 멈춤뒤);
  if (끝남은.length > 0) {
    const 언제 = 실패 ? '빨간 것을 고쳤거나 빨간 채 두기로 했으면 같은 명령을 한 번 더 부른다' : '같은 명령을 다시 부른다';
    console.log(`끝 한 바퀴가 남은 프로시저 ${끝남은.length}개 — ${언제}. 그때 정식 실행처럼 처음부터 돌아 가운데부터 돌며 고친 것이 앞 케이스와 같이 돌아도 맞는지 본다`);
    if (!실패) return 3;
  }
  return 실패 ? 1 : 0;
}
