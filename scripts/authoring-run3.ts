// 돌려 보기 명령 — 다시 돌릴 케이스를 고르고, 10분 안쪽으로 나눠 차례로 돌린 뒤 Fail 한 것만 요약한다 (SPEC 도메인/작성 §3.6 「돌려 보기 명령」)
// 자식이 grep 으로 케이스를 모으고 덩어리를 손으로 나누고 기록 번호를 붙이던 일이다. #303 마지막 돌려 보기는 명령 11번 · 기록 읽기 11번이었다
// 실행: npm run authoring:run -- 보조 <묶음> <케이스 파일…> [--mobile]  |  마지막 <폴더> [--mobile]  |  한번 <묶음> <케이스 파일…> [--mobile-only] [--trace] (기기 하나 — 기본 PC)  |  게임|앱 <폴더> (잡은 팜 폰에서 1번씩 — 뒤에서 돈다 · authoring-run3-bg)  |  앱서버 (잡은 폰이 대상 서버에 닿나) — authoring-run3-game
// Playwright 를 띄우기 전에 컨테이너 전체가 같이 세는 브라우저 자리를 받는다(authoring-slot) — 기다린 시간도 한 번 부를 때의 예산 안이다

import { spawn } from 'node:child_process';
import { closeSync, openSync, readdirSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

import { type 돌린판, 돌린기록들, 앱케이스나누기, 케이스파일읽기, 살필케이스, 파일상태보기, 판들읽기 } from './authoring-gate3.js';
import { 바뀐것 } from './authoring-base-list.js';
import { 앱서버확인 } from './authoring-app-server.js';
import { 뒤돌기 } from './authoring-run3-bg.js';
import { 실행전준비 } from './authoring-run3-prep-hold.js';
import { 앱케이스말, 폰실행 } from './authoring-run3-game.js';
import { Fail기록말 } from './authoring-run3-plan.js';
import { 자리기다리기, 자리놓기, 트리지문 } from './authoring-slot.js';
import { 남은예산줄, 자리실행표시 } from './authoring-test-fix-budget.js';
import { 웹기록머리, 웹제외, 웹제외말, 웹호출기록, 이번웹줄들 } from './authoring-run3-web-fail.js';
import { 도우미다시쓰기말 } from './authoring-helper-rewrite.js';
import { 다름읽기, 다름파일 } from './authoring-app-differs.js';
import { 웹자료환경 } from './authoring-check-web-prep.js';
import { API자료환경 } from './authoring-check-api-prep.js';
import { 남은Fail안내, 빨강줄읽기, 준비붙이기, 준비실패말 } from './authoring-proc-rerun.js';
import { 웹API밑줄, 지금까지Fail말 } from './authoring-fail-why.js';
import { 종류들 } from './authoring-run3-phone-base.js';
import { 전제칸들 } from './authoring-check-match.js';
import { 차수상한, 차수알림, 차수읽기, 차수적기, 차수정하기, 차수표시, 회귀들, 회귀말 } from './authoring-rounds.js';
import { 교대알림찍기 } from './authoring-main-handoff.js';
import { 테스트수정환경 } from './authoring-check-test-fix.js';
import { 사본과실행, 사본남기기 } from './authoring-fix-snapshot.js';
import { 내용때그대로 } from './authoring-file-times.js';
import { 서비스종류읽기 } from './authoring-check-quality.js';
import { 같이도나, 두곳나누기, 둘째곳계정, 웹묶음계정, 케이스가쓴계정번호들 } from './authoring-web-accounts.js';
import { 계정Fail, 계정Fail있음, 계정차이말, 판계정 } from './authoring-web-account-diff.js';

/** 웹 돌려 보기를 한 번 부를 때 돌릴 시간 — Bash 도구 상한이 10분이라 나눠 돈다. 웹 케이스는 30초 한도라 잘리지 않고, 나눠야 브라우저 자리가 돌아간다(폰 · PC 는 뒤에서 케이스 한도까지 돈다 — authoring-run3-bg) */
export const 차례예산 = 7.5 * 60_000;
/** 준비 차례를 기다리는 상한 — 넘으면 줄을 빼고 3(같은 명령을 다시 부른다)이다. 나머지 예산은 케이스 실행에 쓴다 */
const 준비기다림 = 3 * 60_000;
/** 앞 기록이 하나도 없을 때 한 회차 어림 — 응답 늦추기로 MKT 417건 × 3번을 65분에 돌았다(#303 · 회차당 약 3초) */
export const 기본회차 = 4_000;
/** 브라우저 자리를 받은 뒤 남길 예산 — 덜 남으면 기다리지 말고 「남은 것」으로 끝낸다 */
const 기다림여유 = 2 * 60_000;

type 모드 = '보조' | '마지막' | '한번';
type 판찾기 = (파일: string) => readonly 돌린판[] | undefined;

/** 한 파일을 몇 번 — 보조는 한 판(1번), 흔들림 거르기 3번은 마지막에 한 번만 돈다 (작성 §3.6 「관문 분담」 · 2026-10-26 PRD-F15-01) */
export const 회수 = (모드: 모드): number => (모드 === '마지막' ? 3 : 1);

/** 웹 마지막 실행이 그 차수에 파일마다 채울 느린 망 회차. 1차는 1번, 2차부터 마지막 수정 뒤 합쳐 3번이다 (작성-에이전트.md "웹은 1차에 한 번씩" · AHI-F2-05) */
export const 웹목표 = (번: number): number => (번 <= 1 ? 1 : 3);

/**
 * 한 기기에서 이번에 돌릴 파일. 고친 뒤(수정 시각 뒤) 기록만 본다 — 판정은 에이전트와 같은 `파일상태보기`.
 * - 보조: 응답 늦추기로 돌린 기록이 없으면 1번. Fail 이어도 돌렸으면 끝이다(고치면 수정 시각이 바뀌어 다시 고른다)
 * - 마지막: 마지막 기록으로 3번 돌린 것이 없으면 3번 — 보조 기록은 3번 다 Pass 여도 안 센다. Fail 이어도 3번 돌렸으면 끝이다 —
 *   기획서와 화면이 달라 늘 Fail 한 케이스를 끝없이 다시 돌리지 않게. 보조 한 판과 마지막 1번이 같은 확인 문장으로 Fail 해도 끝이다(`먼저한번차례`)
 * - 테스트 수정 묶음의 마지막(`한번만`): 고친 뒤 마지막 기록이 없으면 1번. Fail 이어도 한 번 돌았으면 끝이다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
 * - 웹 마지막(`목표` 는 그 차수 회수 · `웹목표`): 고친 뒤 응답 늦추기 마지막 회차를 합쳐 목표에 못 미치면 고른다. Fail 이 하나라도 있으면 고치기 전에는 다시 고르지 않는다.
 *   더 돌려도 합쳐 3번 Pass 가 될 수 없다. 1차 1번이 확인 문장으로 Fail 하면 응답을 안 늦춘 1번을 위해 한 번 고른다(`끝먼저한번` · 작성-에이전트.md "웹은 1차에 한 번씩")
 */
export function 할일고르기(대상: Record<string, number>, 판들: 판찾기, 모드: 모드, 한번만 = false, 목표?: number): string[] {
  return Object.entries(대상)
    .filter(([파일, 수정]) => {
      const 상태 = 파일상태보기(판들(파일), 수정);
      if (모드 === '보조') return !상태.느린판;
      if (한번만) return 상태.끝판 === null;
      if (목표 === undefined) return !(상태.끝세번돌림 || 상태.같은빨강끝);
      return 상태.끝먼저한번 || (!상태.같은빨강끝 && !상태.끝느린빨강 && 상태.끝느린회차 < 목표);
    })
    .map(([파일]) => 파일)
    .sort();
}

/**
 * 마지막 전체 돌려 보기의 이번 차례 — 보조 한 판(웹은 1차 1번도)에서 확인 문장으로 Fail 했던 파일이 남아 있으면 그것들만 응답을 안 늦추고 1번 먼저 돈다.
 * 1번이 같은 문장으로 또 Fail 하면 할 일에서 빠진다. 없으면 API(`목표` 없음)는 나머지를 3번, 웹은 모자란 회수(목표 − 고친 뒤 응답 늦추기 마지막 회차)가
 * 가장 많은 파일끼리 그 회수만큼 돈다. Playwright 반복 회수는 실행 하나에 하나라 부를 때마다 한 무리씩 돈다 (작성 §3.6 「돌려 보기 명령」 · 작성-에이전트.md "웹은 1차에 한 번씩")
 */
export function 먼저한번차례(할일: readonly string[], 대상: Record<string, number>, 판들: 판찾기, 목표?: number): { 파일들: string[]; 번: number; 느림: boolean } {
  const 상태 = (파일: string) => 파일상태보기(판들(파일), 대상[파일] ?? 0);
  const 먼저 = 할일.filter((파일) => 상태(파일).먼저한번 || (목표 !== undefined && 상태(파일).끝먼저한번));
  if (먼저.length > 0) return { 파일들: 먼저, 번: 1, 느림: false };
  if (목표 === undefined) return { 파일들: [...할일], 번: 3, 느림: true };
  const 모자람 = (파일: string) => 목표 - 상태(파일).끝느린회차;
  const 번 = Math.max(1, ...할일.map(모자람));
  return { 파일들: 할일.filter((파일) => 모자람(파일) === 번), 번, 느림: true };
}

/** 앞에서부터 예산 안에 드는 만큼. 하나도 안 들면 첫 파일 하나는 돌린다 */
export function 차례나누기(파일들: readonly string[], 회수: number, 어림: (파일: string) => number, 예산: number): string[] {
  const 고른: string[] = [];
  let 합 = 0;
  for (const 파일 of 파일들) {
    const 걸림 = 어림(파일) * 회수;
    if (고른.length > 0 && 합 + 걸림 > 예산) break;
    고른.push(파일);
    합 += 걸림;
  }
  return 고른;
}

/** 그 파일 앞 기록의 회차 평균, 없으면 모든 기록의 평균, 그것도 없으면 기본값 — 처음 차례가 어림보다 길어 잘려도 다음 차례는 배운 값으로 줄인다 */
export function 회차어림(그파일: readonly 돌린판[] | undefined, 전체: readonly 돌린판[]): number {
  const 평균 = (판들: readonly 돌린판[]) => {
    const 시간들 = 판들.flatMap((p) => p.시간들);
    return 시간들.length === 0 ? null : 시간들.reduce((a, b) => a + b, 0) / 시간들.length;
  };
  return 평균(그파일 ?? []) ?? 평균(전체) ?? 기본회차;
}

/** 같은 머리 기록 가운데 다음 번호 — 휴대폰 기록(`-mobile`) · 일반 회원 N 기록(`~계정<N>`)은 PC · 원래 계정과 번호를 같이 쓴다 */
export function 다음번호(이름들: readonly string[], 머리: string): number {
  const 형태 = new RegExp(`^${머리}-(\\d+)(?:-mobile)?(?:~계정\\d+)?\\.json$`);
  return Math.max(0, ...이름들.map((n) => Number(형태.exec(n)?.[1] ?? 0))) + 1;
}

/**
 * Fail 한 파일마다 한 줄 — 기기 · Fail 한 회차 수 · 첫 오류 줄. 고친 뒤 기록 가운데 가장 늦은 것으로 본다.
 * 그 밑에 들여쓴 줄로 웹은 단계 사진과 화면 글(요청을 보낸 단계면 요청 줄도), API 는 그 단계의 요청과 응답을 붙인다(웹API밑줄). 한 원소라 Fail 줄 수는 Fail 수 그대로다.
 * 가장 늦은 것이 응답을 안 늦춘 마지막 1번이고 Pass 면 그 앞 응답 늦추기 마지막 기록의 Fail 을 싣는다. 기다림이 모자란 케이스다.
 * 웹 마지막은 고치기 전에는 다시 돌지 않아 여기서 빠지면 아무도 모른다. 보조 한 판의 Fail 은 다시 돌므로 싣지 않는다 (작성-에이전트.md "웹 1차의 1회도 같다")
 * 일반 회원 N 으로 회차가 다 Fail 한 결과는 싣지 않는다(계정차이말이 따로 알린다). 일반 회원 N 으로 일부만 Fail 한 줄에는 그 계정을 적는다
 */
export function 빨강줄들(대상: Record<string, number>, 판들: (파일: string, 기기: string) => readonly 돌린판[] | undefined, 기기들: readonly string[], 트리: string): string[] {
  const 말 = { desktop: 'PC', mobile: '휴대폰' } as Record<string, string>;
  const 늦은것 = (들: readonly 돌린판[]) => 들.reduce((a, b) => (b.시작 > a.시작 ? b : a));
  const 빨강수 = (p: 돌린판) => p.상태들.filter((s) => s === 'unexpected').length;
  return Object.entries(대상).flatMap(([파일, 수정]) =>
    기기들.flatMap((기기) => {
      const 새것 = (판들(파일, 기기) ?? []).filter((p) => p.시작 >= 수정 && !계정Fail(p));
      if (새것.length === 0) return [];
      const 늦은 = 늦은것(새것);
      const 앞빨강 = 늦은.끝 && !늦은.느림 && 빨강수(늦은) === 0 ? 새것.filter((p) => p.끝 && p.느림 && 빨강수(p) > 0) : [];
      const 판 = 앞빨강.length > 0 ? 늦은것(앞빨강) : 늦은;
      const 꼬리 = 판 === 늦은 ? '' : ' · 응답을 늦추지 않은 1번은 Pass(기다림 부족 의심)';
      const 밑 = 웹API밑줄(판.재료, 트리);
      const 계정 = 판계정(판) > 1 ? ` · 일반 회원 ${판계정(판)} ·` : '';
      return 빨강수(판) === 0 ? [] : [`- ${파일} (${말[기기] ?? 기기}${계정} ${빨강수(판)}/${판.상태들.length}): ${판.오류 ?? '오류 글 없음'}${꼬리}${밑 === null ? '' : `\n${밑}`}`];
    }),
  );
}

/** 맡은 파일 인자를 testDir 기준 경로로 — `tests/…` · `./tests/…` · 절대 경로를 다 받고, tests 밖이면 null */
export function 케이스경로(트리: string, 인자: string): string | null {
  const 상대 = relative(join(트리, 'tests'), resolve(트리, 인자));
  return 상대 === '' || 상대.startsWith('..') ? null : 상대.split('\\').join('/');
}

/** Playwright 자식 환경. 계정은 묶음 계정 글이 있으면 그것을 넣는다(authoring-web-accounts) */
export const 자식환경 = (기본: NodeJS.ProcessEnv, 결과폴더: string, 이름: string, 덧: { 느림: boolean; 계정?: string }): NodeJS.ProcessEnv => ({
  ...기본,
  ...(덧.느림 ? { PLATFORM_SLOW_API: '1' } : {}),
  ...(덧.계정 === undefined ? {} : { PLATFORM_ACCOUNTS: 덧.계정 }),
  PLAYWRIGHT_JSON_OUTPUT_FILE: join(결과폴더, `${이름}.json`),
  PLATFORM_OUTPUT_ID: 이름,
});

function 돌리기(트리: string, 결과폴더: string, 이름: string, 파일들: readonly string[], 회수: number, 기기: string, 상한: number, 덧: { 느림: boolean; 추적: boolean; 계정?: string } = { 느림: true, 추적: false }): Promise<number> {
  const 로그 = openSync(join(결과폴더, `${이름}.log`), 'w');
  // 전체 시간 상한 — 어림보다 길어져도 Bash 10분 상한 전에 Playwright 가 스스로 멈추고 끝낸 회차까지 기록을 쓴다(2026-10-19 실측)
  const 인자 = ['playwright', 'test', ...파일들.map((f) => `tests/${f}`), `--project=${기기}`, '--workers=1', `--repeat-each=${회수}`, `--global-timeout=${Math.round(상한)}`, '--reporter=line,json', ...(덧.추적 ? ['--trace=on'] : [])];
  const 자식 = spawn('npx', 인자, {
    cwd: 트리,
    // 산출물 폴더를 기록마다 가른다 — Playwright 는 시작할 때 출력 폴더를 비워 나란히 도는 PC · 휴대폰이 서로 지운다
    // 1번 돌려 보기는 응답을 안 늦춘다 — 부른 쪽이 앞에 붙인 PLATFORM_SLOW_API · PLATFORM_PARAMS 는 그대로 간다
    env: 자식환경(process.env, 결과폴더, 이름, 덧),
    stdio: ['ignore', 로그, 로그],
  });
  return new Promise((풀림) => {
    자식.on('close', (코드) => {
      closeSync(로그);
      풀림(코드 ?? 1);
    });
  });
}

/**
 * 같은 머리의 다음 기록 이름 — 휴대폰은 `-mobile`, 일반 회원 N 으로 실행한 기록(웹 보조 · 한번 묶음 · 마지막 두 번째 브라우저)은 `~계정<N>` 을 붙인다. 번호는 부름 하나에 하나다(작성 §3.6 "부름 하나는 기록 번호 하나다").
 * 브라우저 자리를 먼저 받은 기기가 번호를 정하고 다른 기기는 그 번호를 쓴다. 자리가 하나면 PC 기록이 생긴 뒤 휴대폰이 번호를 다시 정해 한 부름이 두 회차로 세졌다
 */
export const 부름기록이름 = (결과폴더: string, 머리: string) => {
  let 번호: number | undefined;
  return (기기: string, 계정 = 1): string => {
    const 꼬리 = `${기기 === 'mobile' ? '-mobile' : ''}${계정 > 1 ? `~계정${계정}` : ''}`;
    // 로그는 돌리자마자 생기고 JSON 은 끝에 생긴다 — 로그도 쓴 번호로 본다. 그 사이 다른 부름이 이 번호의 같은 기기 기록을 먼저 썼으면 덮지 않게 새 번호를 받는다(code-review)
    const 쓴것 = readdirSync(결과폴더).map((n) => n.replace(/\.log$/, '.json'));
    if (번호 === undefined || 쓴것.includes(`${머리}-${번호}${꼬리}.json`)) 번호 = 다음번호(쓴것, 머리);
    return `${머리}-${번호}${꼬리}`;
  };
};

/**
 * 줄 열쇠 — 같으면 「남은 것」으로 돌아온 뒤 다시 부를 때 앞 차례를 잇는다(PRD-F14-08). 모드 · 묶음 · 기기마다 하나이고(같은 명령을 다시 부를 때만 잇는다),
 * 동시에 도는 다른 작성 요청의 같은 묶음 이름과 섞이지 않게 작업 트리 지문을 앞에 붙인다
 */
export const 줄열쇠 = (트리: string, 이름: string, 기기: string): string => `${트리지문(트리)}-${이름}-${기기}`;

/**
 * 브라우저 자리를 받아 `일` 을 돌리고 놓는다. 기다린 시간(ms)을, 자리가 안 났으면 null.
 * 받은 뒤 적어도 `기다림여유` 는 남게 마감을 당긴다 — 막 받고 30초만 남으면 아무 회차도 못 끝내 「케이스 문법 오류」(2)로 읽힌다(code-review)
 * 쥐고 실행하는 동안 기록 자리에 표시를 둔다 — 그동안 같은 트리의 다른 줄 표(휴대폰 등)가 기다려도 테스트 수정 예산이 대기로 세지 않게
 */
async function 자리받아(시작: number, 열쇠: string, 결과폴더: string, 일: () => Promise<void>): Promise<number | null> {
  const 자리 = await 자리기다리기(시작 + 차례예산 - 기다림여유, undefined, undefined, undefined, 열쇠);
  if (자리 === null) return null;
  const 기다림 = Date.now() - 시작;
  const 표시끄기 = 자리실행표시(결과폴더);
  try {
    await 일();
  } finally {
    표시끄기();
    자리놓기(자리);
  }
  return 기다림;
}

/**
 * 맡은 파일을 1번 — 자식이 쓰는 도중 · 공용 부품 표본 · 입력값 두 번 · trace 로 이유 가르기에 쓴다(보조는 쓰는 동안 안 돌린다 — 2026-10-26). 응답은 안 늦추고 부른 쪽이 붙인 환경 변수는 그대로 간다.
 * 기록은 `once-<묶음>-<번호>` 라 3회 판정에 안 섞인다. 일반 회원 N 으로 회차가 다 Fail 한 파일은 같은 호출 안에서 원래 계정으로 1번 더 실행해 계정 차이를 가르고, 그 뒤 호출은 처음부터 원래 계정으로 실행한다.
 * 14644 보조는 이 명령이 없어 Playwright 를 손으로 120번 돌렸고 97번은 산출물 폴더를 안 갈라 넷이 서로 지울 수 있었다(PRD-F14-02)
 */
async function 한번(트리: string, 결과폴더: string, 이름: string, 파일들: string[], 기기들: readonly string[], 추적: boolean, 산출물: string, 계정: string | undefined, 계정번호: number, 시작: number): Promise<number> {
  const 머리 = `once-${이름}`;
  const 돈: { 기기: string; 이름: string }[] = [];
  const 기록이름 = 부름기록이름(결과폴더, 머리);
  const 읽기 = (이름들?: ReadonlySet<string>) => 판들읽기(돌린기록들(결과폴더, /^once-/).filter((r) => 이름들?.has(r.이름) ?? true), true)?.판들 ?? new Map<string, 돌린판[]>();
  // 앞 한번 기록에서 일반 회원 N 으로 회차가 다 Fail 한 적이 있는 파일은 처음부터 원래 계정으로 실행한다. 남은 시간이 모자라 원래 계정으로 못 실행하고 3 으로 끝난 뒤 다시 불러도 같은 실행만 되풀이하지 않는다 (작성-에이전트.md "일반 회원 N 으로 다 Fail 하면 원래 계정으로 다시 실행한다" 3 · code-review)
  const 앞 = 계정번호 > 1 ? 읽기() : new Map<string, 돌린판[]>();
  const 기다림들 = await Promise.all(
    기기들.map((기기) =>
      자리받아(시작, 줄열쇠(트리, `한번-${이름}`, 기기), 결과폴더, async () => {
        const 원래로 = async (목록: string[]) => {
          const 기록 = 기록이름(기기);
          돈.push({ 기기, 이름: 기록 });
          await 돌리기(트리, 결과폴더, 기록, 목록, 1, 기기, 차례예산 - (Date.now() - 시작), { 느림: false, 추적 });
        };
        const 원래만 = 파일들.filter((f) => 계정Fail있음(앞.get(`${f}\0${기기}`)));
        if (원래만.length > 0) await 원래로(원래만);
        const 계정으로 = 파일들.filter((f) => !원래만.includes(f));
        if (계정으로.length === 0) return;
        const 기록 = 기록이름(기기, 계정번호);
        돈.push({ 기기, 이름: 기록 });
        await 돌리기(트리, 결과폴더, 기록, 계정으로, 1, 기기, 차례예산 - (Date.now() - 시작), { 느림: false, 추적, ...(계정 === undefined ? {} : { 계정 }) });
        // 이번에 계정 Fail 한 파일은 같은 호출 안에서 원래 계정으로 1번 더 실행한다. 남은 시간이 자리를 받을 때의 여유보다 적으면 확인 전으로 남기고 다음 호출이 위 원래만으로 실행한다
        const 판들 = 읽기(new Set([`${기록}.json`]));
        const 다시 = 계정으로.filter((f) => 계정Fail있음(판들.get(`${f}\0${기기}`)));
        if (다시.length === 0 || 차례예산 - (Date.now() - 시작) < 기다림여유) return;
        await 원래로(다시);
      }),
    ),
  );
  const 판들 = 읽기(new Set(돈.map((d) => `${d.이름}.json`)));
  const 찾기 = (f: string, 기기: string) => 판들.get(`${f}\0${기기}`);
  // 끝까지 못 돈 것(Playwright 가 죽었거나 시간 상한에 잘렸다)을 Pass 로 세지 않는다. 원래 계정으로 다시 실행한 기기도 한 줄만 적는다
  const 못돈 = [...new Set(돈.map((d) => d.기기))].flatMap((기기) => 파일들.filter((f) => 찾기(f, 기기) === undefined).map((f) => `- ${f} (${기기 === 'mobile' ? '휴대폰' : 'PC'}): 끝까지 못 돌았다`));
  const 볼 = Object.fromEntries(파일들.map((f) => [f, 0]));
  const 빨강 = [...빨강줄들(볼, 찾기, 기기들, 트리), ...못돈];
  // 계정 차이는 앞 한번 기록까지 본다. 처음부터 원래 계정으로 실행한 파일의 계정 Fail 결과는 앞 호출 기록에 있다
  const 계정판들 = 계정번호 > 1 ? 읽기() : 판들;
  const 계정차이 = 계정차이말(볼, (f, 기기) => 계정판들.get(`${f}\0${기기}`), 기기들);
  const 기록 = 돈.map((d) => join(결과폴더, `${d.이름}.log`)).join(' · ');
  if (돈.length > 0) {
    if (판들.size === 0) {
      console.log(`[1번 돌려 보기] 돌렸지만 끝난 케이스가 없다 — 로그를 본다: ${기록}`);
      return 2;
    }
    const trace = 추적 ? ` · trace ${돈.map((d) => join(산출물, 'playwright', d.이름)).join(' · ')}` : '';
    console.log(`[1번 돌려 보기] 케이스 ${파일들.length}건 · ${Math.round((Date.now() - 시작) / 1000)}초 · 로그 ${기록}${trace}`);
    if (빨강.length > 0) console.log([`Fail ${빨강.length}줄`, ...빨강].join('\n'));
    for (const 계정말 of 계정차이.말들) console.log(계정말);
    const 기록말 = Fail기록말(판들, [...판들.keys()], 시작, resolve(트리, 산출물));
    if (기록말 !== null) console.log(기록말);
  }
  if (기다림들.includes(null)) {
    console.log('브라우저 자리가 안 나 못 돌린 기기가 있다 — 같은 명령을 다시 부른다');
    return 3;
  }
  return 빨강.length > 0 ? 1 : 계정차이.확인전 > 0 ? 3 : 0;
}

/**
 * 돌릴 기기 — `--mobile` 이면 휴대폰도 나란히. 단 쓰는 중 1번은 기기 하나만 돈다(기본 PC · `--mobile-only` 면 휴대폰):
 * 보조 하나가 PC · 휴대폰으로 자리 둘을 원해 넷이 자리 둘을 두고 줄 섰다(14670 · PRD-F14-09). 휴대폰만 Fail 한 케이스를 trace 로 가를 길은 남긴다
 */
export const 돌릴기기 = (모드: string, 휴대폰: boolean, 휴대폰만 = false): string[] =>
  모드 === '한번' ? [휴대폰만 ? 'mobile' : 'desktop'] : 휴대폰 ? ['desktop', 'mobile'] : ['desktop'];

export async function 실행(인자: string[], 트리 = process.cwd(), env: NodeJS.ProcessEnv = process.env): Promise<number> {
  const 휴대폰 = 인자.includes('--mobile');
  const 휴대폰만 = 인자.includes('--mobile-only');
  const 추적 = 인자.includes('--trace');
  const 바로 = 인자.includes('--바로');
  const 고장 = 인자.includes('--고장');
  const [모드, 이름, ...나머지] = 인자.filter((a) => a !== '--mobile' && a !== '--mobile-only' && a !== '--trace' && a !== '--바로' && a !== '--고장');
  // 테스트 수정 묶음만 받는 것 — 파일 지정(앱 · 게임 · 마지막)과 일부러 고장 내 보기 표시(`--고장` · 앱 · 게임 · 한번) (도메인/BTS §3.12 "테스트 수정 묶음" 4)
  const 묶음 = env[테스트수정환경] === '1';
  const 폰 = 모드 === '게임' || 모드 === '앱';
  if ((고장 && (!묶음 || !(폰 || 모드 === '한번') || 나머지.length === 0 || !env.AUTHORING_GATE3_DIR)) || (!묶음 && 나머지.length > 0 && (폰 || 모드 === '마지막'))) {
    console.error('파일 지정(앱 · 게임 · 마지막)과 --고장(파일을 지정한 앱 · 게임 · 한번)은 테스트 수정 묶음에서만 쓴다');
    return 2;
  }
  // 메인 AI 컨텍스트 55% 알림 — 보조 AI 의 한 판 · 뒤에서 도는 몸에는 안 찍는다 (작성 §7 「메인 AI 교대」)
  if (모드 !== '보조' && !바로) 교대알림찍기(env);
  // 디바이스 팜 폰에서 1번씩 (도메인/게임 §3.10 「작성 — 한 바퀴」 6 · 작성 §3.6 「앱 화면」). 뒤에 띄우고 기다린다 — 뒤에서 도는 몸(--바로)과 잘못 부른 것은 바로 돈다
  // 테스트 수정 묶음은 케이스 파일을 지정해 그 파일만 실행할 수 있다(authoring-run3-phone-prep 폰확인)
  if (모드 === '게임' || 모드 === '앱') {
    const 지정 = 나머지.map((f) => 케이스경로(트리, f));
    if (지정.includes(null)) {
      console.error(`tests 밖 케이스 파일: ${나머지.filter((_, i) => 지정[i] === null).join(' · ')}`);
      return 2;
    }
    const 기록자리 = env.AUTHORING_GATE3_DIR;
    const 폰몸 = () => 폰실행(모드, 이름, 트리, env, fetch, 지정 as string[], 고장);
    const 몸 = () => (고장 && 기록자리 ? 내용때그대로(기록자리, 폰몸) : 폰몸());
    // 묶음의 고장 내 보기는 실제로 실행하는 쪽(뒤에서 도는 몸)이 복원한다. 부른 쪽이 끊겨도 복원한다. 사본은 묶음돌리기가 케이스를 실행하기 직전에 남긴다
    if (바로 || !기록자리 || 이름 === undefined) return 묶음 && 기록자리 && 지정.length > 0 ? 사본과실행(기록자리, 트리, 지정 as string[], 고장, 몸) : 몸();
    // 키에 지정한 파일 · 고장 표시도 넣는다 — 다르게 부르면 앞 부름의 결과를 이번 결과로 돌려주지 않는다
    const 덧 = [...나머지, ...(고장 ? ['--고장'] : [])];
    // 기다리는 동안 지금까지 난 Fail 을 알린다 — 프로시저가 완료될 때마다 남긴 Fail 누적 줄로 센다(authoring-run3-phone-batch)
    const 진행말 = (부터: number) => 지금까지Fail말(빨강줄읽기(기록자리, 종류들[모드].기록), 부터, join(resolve(트리, env.PLATFORM_ARTIFACTS_DIR ?? 'artifacts'), 'playwright'));
    return 뒤돌기(기록자리, 모드, [이름, ...덧].join(' '), [process.execPath, ...process.execArgv, process.argv[1] ?? '', 모드, 이름, ...덧, '--바로'], `[${모드} 돌려 보기]`, { env, cwd: 트리 }, undefined, 진행말);
  }
  if (모드 === '앱서버') return 앱서버확인(트리, env);
  const 결과폴더 = env.AUTHORING_GATE3_DIR;
  // 묶음 slug 는 기록 이름에 들어가 좁게, 폴더는 명세의 테스트 폴더 규칙(도메인/작성 §3.6 「테스트 폴더」)대로
  const 이름형태 = 모드 === '마지막' ? /^[A-Za-z0-9._-]+$/ : /^[a-z0-9-]+$/;
  if ((모드 !== '보조' && 모드 !== '마지막' && 모드 !== '한번') || 이름 === undefined || !이름형태.test(이름) || (모드 !== '마지막' && 나머지.length === 0) || ((추적 || 휴대폰만) && 모드 !== '한번')) {
    console.error('쓰는 법: npm run authoring:run -- 보조 <묶음(영문 소문자 · 숫자 · -)> <케이스 파일…> [--mobile] | 마지막 <테스트 폴더> [케이스 파일…] [--mobile] | 한번 <묶음> <케이스 파일…> [--mobile-only] [--trace] [--고장] (1번은 기기 하나 — 기본 PC) | 게임|앱 <테스트 폴더> [케이스 파일…] [--고장] (잡은 팜 폰에서 1번씩 · 파일 지정과 --고장 은 테스트 수정 묶음만) | 앱서버 (잡은 폰이 대상 서버에 닿나)');
    return 2;
  }
  if (결과폴더 === undefined || 결과폴더 === '') {
    console.error('AUTHORING_GATE3_DIR 가 없다 — 작성 에이전트가 주는 기록 자리다');
    return 2;
  }
  const 기기들 = 돌릴기기(모드, 휴대폰, 휴대폰만);
  const 맡은 = 나머지.map((f) => 케이스경로(트리, f));
  const 폴더 = 모드 === '마지막' ? 이름 : (맡은[0]?.split('/')[0] ?? '');
  // 고장 내 보기 실행은 내용때 표를 남기지 않는다 — 복원한 파일이 앞 확인 실행의 때를 그대로 쓰게(authoring-file-times 내용때그대로)
  const 케이스들 = 케이스파일읽기(트리, 폴더, 고장 ? undefined : 결과폴더);
  const 모름 = 나머지.filter((_, i) => 맡은[i] === null || !케이스들.some((f) => f.경로 === 맡은[i]));
  if (모름.length > 0) {
    console.error(`모르는 케이스 파일(tests/${폴더} 아래가 아니거나 없다): ${모름.join(' · ')}`);
    return 2;
  }
  // 테스트 수정 묶음의 마지막은 파일마다 1번 · 차수 없음이고, 파일을 지정하면 그 파일만 본다 — 일부러 고장 내 보기 뒤 복원한 파일을 또 실행하지 않게 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
  const 한번만 = 모드 === '마지막' && 묶음;
  let 바뀐: Set<string>;
  if (모드 === '마지막' && !(한번만 && 나머지.length > 0)) {
    const 목록 = 바뀐것(트리, env.AUTHORING_BASE_LIST);
    if ('이유' in 목록) {
      console.error(`바뀐 파일을 못 읽었다: ${목록.이유}`);
      return 2;
    }
    바뀐 = new Set(목록.filter((p) => p.startsWith('tests/')).map((p) => p.slice('tests/'.length)));
  } else 바뀐 = new Set(맡은 as string[]);
  // 맡은 파일 · 이번에 바뀐 파일에 닿는 케이스와, 그 케이스 · 부품 가운데 가장 늦은 수정 시각
  // 앱 케이스는 PC 프로젝트에서 건너뛰기만 해 3번 다 Pass 로 찍힌다 — 고르지 않고 안 돌린다고 알린다 (작성 §3.6 「앱 화면」)
  const { 앱, 나머지: 웹케이스 } = 앱케이스나누기(케이스들, 살필케이스(케이스들, 바뀐));
  if (앱.length > 0) console.log(앱케이스말(앱, 폴더, env));
  const 대상 = Object.fromEntries(Object.entries(웹케이스).filter(([f]) => 모드 === '마지막' || 바뀐.has(f)));
  if (Object.keys(대상).length === 0) {
    console.log('[돌려 보기] 돌릴 케이스가 없다');
    return 0;
  }
  // 대상 서버를 하나로 저절로 고르지 않는다 — 정방향 · 반영의 서버 목록에 운영 서버가 섞일 수 있다. 빠뜨리면 회차마다 `Invalid URL` 로 Fail 한다(14644 — 314회차 · PR #390 검토).
  // 돌릴 것이 없는 부름(묶음 숫자만 다시 찍기)은 막지 않는다
  const 주소없음 = () => {
    if (!env.PLATFORM_BASE_URL) console.error('PLATFORM_BASE_URL 이 없다 — 프롬프트의 대상 서버 목록에서 운영 아닌 주소를 골라 `PLATFORM_BASE_URL=<주소> npm run -s authoring:run -- …` 로 다시 부른다');
    return !env.PLATFORM_BASE_URL;
  };
  // 보조 · 한번은 묶음마다 일반 회원 N 계정으로 실행한다. 케이스가 계정 칸에 직접 적은 일반 회원 N 은 묶음에 주지 않는다
  const 묶음계정 = 모드 === '마지막' || !env.PLATFORM_BASE_URL ? null : 웹묶음계정(결과폴더, 이름, env.PLATFORM_ACCOUNTS, env.PLATFORM_BASE_URL, 케이스가쓴계정번호들(케이스들.map((f) => f.글)));
  if (묶음계정 !== null) console.log(묶음계정.말);
  const 계정 = 묶음계정?.글;
  const 계정번호 = 묶음계정?.번호 ?? 1;
  if (모드 === '한번') {
    if (주소없음()) return 2;
    if (휴대폰 && !휴대폰만) console.log('[1번 돌려 보기] 휴대폰은 안 돈다 — 1번은 기기 하나만 돈다. 휴대폰만 보려면 --mobile-only, 둘 다는 보조 한 판과 마지막 전체 돌려 보기에서 돈다');
    // 케이스 실행 직전마다 준비 주소 한 번 · 같은 준비 주소끼리 하나씩 (작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)
    // 준비를 기다린 시간도 이번 호출의 예산에서 빠진다
    const 몸 = async () => {
      const 시작 = Date.now();
      const 쥠 = await 실행전준비(env, 결과폴더, env.PLATFORM_BASE_URL, 준비기다림);
      if ('코드' in 쥠) return 쥠.코드;
      // 묶음의 보통 실행은 준비가 완료돼 실제로 실행할 때 사본을 남긴다. 고장 내 보기가 완료되면 이 내용으로 복원한다
      if (묶음 && !고장) 사본남기기(결과폴더, 트리, 맡은 as string[]);
      try {
        return await 한번(트리, 결과폴더, 이름, Object.keys(대상).sort(), 기기들, 추적, env.PLATFORM_ARTIFACTS_DIR ?? 'artifacts', 계정, 계정번호, 시작);
      } finally {
        await 쥠.풀기();
      }
    };
    return 묶음 ? 사본과실행(결과폴더, 트리, 맡은 as string[], 고장, 몸) : 몸();
  }

  const 읽기 = () => {
    const 판들 = 판들읽기(돌린기록들(결과폴더), true)?.판들 ?? new Map<string, 돌린판[]>();
    return { 판들, 찾기: (파일: string, 기기: string) => 판들.get(`${파일}\0${기기}`), 전체: [...판들.values()].flat() };
  };
  // Fail 이 누적 3번인 파일은 다시 실행하지 않는다. 호출 한 번이 Fail 1번이고 `한번` 은 세지 않는다 (작성-에이전트.md "웹 · API 도 Fail 이 누적 3번이면" · ARL D9)
  const 앞 = 읽기();
  const 앞대상 = 웹제외(결과폴더, 대상, 케이스들).대상;
  // 웹 마지막은 차수마다 채울 회수가 다르다(1차 1번 · 2차부터 합쳐 3번). API 는 3번을 이어 돈다 (작성-에이전트.md "웹은 1차에 한 번씩" · AHI-F2-05)
  const 목표 = (번: number) => (모드 === '마지막' && !한번만 && 서비스종류읽기(env) === '웹' ? 웹목표(번) : undefined);
  const 할일만들기 = (번: number) => new Map(기기들.map((기기) => [기기, 할일고르기(앞대상, (파일) => 앞.찾기(파일, 기기), 모드, 한번만, 목표(번))]));
  // 마지막 실행은 전체 3차까지다. 차수 실행 중에 수정한 파일은 다음 차수로 미룬다. 보조 한 판은 세지 않는다 (작성-프로시저.md "실행은 3차까지다" · 2026-12-09 사용자 E1)
  const 차수들 = 모드 === '마지막' && !한번만 ? 차수읽기(결과폴더, 웹기록머리) : [];
  const 차수 = 모드 === '마지막' && !한번만 ? 차수정하기(차수들, 대상, (미룰, 번) => [...할일만들기(번).values()].some((h) => h.some((f) => !미룰.has(f)))) : null;
  const 지금번 = 차수?.번 ?? 1;
  const 처음할일 = 할일만들기(지금번);
  const 차수거르기 = (할일: string[]) => (차수 === null || 차수.상태 === '새' ? 할일 : 차수.상태 === '끝' ? [] : 할일.filter((f) => !차수.미룸.includes(f)));
  const 할일들 = new Map([...처음할일].map(([기기, 할일]) => [기기, 차수거르기(할일)]));
  const 차수말 = 차수 === null ? null : 차수알림('[돌려 보기]', 차수, false);
  if (차수말 !== null && 차수?.상태 !== '새') console.log(차수말);
  if ([...할일들.values()].some((h) => h.length > 0) && 주소없음()) return 2;
  const 머리 = 모드 === '마지막' ? 'gate3-final' : `gate3-part-${이름}`;
  const 시작 = Date.now();
  const 기록이름 = 부름기록이름(결과폴더, 머리);
  const 돈기록 = new Map<string, number>();
  // 웹 마지막은 일반 회원 N 이 있으면 일반 회원만 쓰는 파일을 두 번째 브라우저에 나눈다. 기기가 하나면 PC 다(--mobile-only 는 한번만 받는다). 휴대폰까지 실행하면 이미 두 자리를 쓴다 (작성-에이전트.md "웹 마지막 실행은 일반 회원 계정이 둘이면" · AHI-F2-05)
  const 둘째 = 모드 === '마지막' && !한번만 && 기기들.length === 1 && 서비스종류읽기(env) === '웹' && env.PLATFORM_BASE_URL ? 둘째곳계정(env.PLATFORM_ACCOUNTS, env.PLATFORM_BASE_URL, 케이스가쓴계정번호들(케이스들.map((f) => f.글))) : null;
  const 같이 = (파일: string) => 같이도나(케이스들.find((c) => c.경로 === 파일)?.글 ?? '');
  // 기기마다 따로 고르고 나란히 돈다 — PC 는 다 돌았고 휴대폰만 남았으면 휴대폰만 돈다
  // 실행할 것이 있을 때만 준비한다. 기다린 시간은 이번 호출의 예산에서 빠진다
  const 쥠 = [...할일들.values()].some((h) => h.length > 0) ? await 실행전준비(env, 결과폴더, env.PLATFORM_BASE_URL, 준비기다림) : null;
  if (쥠 !== null && '코드' in 쥠) return 쥠.코드;
  // 새 차수는 주소 확인 · 준비가 된 뒤 실제로 실행할 때만 센다. 이번 판정 줄 때(시작)와 같은 때로 적는다
  if (차수?.상태 === '새') {
    차수적기(결과폴더, 웹기록머리, { 번: 차수.번, 시작, 대상 });
    if (차수말 !== null) console.log(차수말);
  }
  const 차례들 = await Promise.all(
    기기들.map(async (기기) => {
      const 할일 = 할일들.get(기기)!;
      // 마지막만 — 보조 한 판(웹은 1차 1번도)에서 확인 문장으로 Fail 했던 파일을 1번 먼저 본다. 기기마다 따로 고른다
      const 차례 = 모드 === '마지막' && !한번만 ? 먼저한번차례(할일, 대상, (파일) => 앞.찾기(파일, 기기), 목표(지금번)) : { 파일들: 할일, 번: 한번만 ? 1 : 회수(모드), 느림: !한번만 };
      const 고른 = { 기기, 파일들: [] as string[], 로그: [] as string[], 기다림: 0, 자리없음: false, 번: 차례.번, 느림: 차례.느림, 둘째: null as { 이름: string; 수: number } | null, 원래: false };
      if (할일.length === 0) return 고른;
      const 기다림 = await 자리받아(시작, 줄열쇠(트리, `${모드}-${이름}`, 기기), 결과폴더, async () => {
        // 덩어리는 자리를 받은 뒤 남은 예산으로 자른다 — 기다린 만큼 덜 돈다
        const 남은예산 = 차례예산 - (Date.now() - 시작);
        const 어림 = (파일: string) => 회차어림(앞.찾기(파일, 기기), 앞.전체);
        // 일반 회원 N 으로 회차가 다 Fail 한 적이 있는 파일은 원래 계정으로만 실행한다. 보조는 이번 부름에서 그 파일만 원래 계정으로 실행하고 나머지는 다음 부름으로 넘긴다(기록 하나는 계정 하나. 기기마다 따로 정한다).
        // 마지막은 그 파일을 첫 곳에만 넣는다 (작성-에이전트.md "일반 회원 N 으로 다 Fail 하면 원래 계정으로 다시 실행한다")
        const 원래만 = (파일: string) => 계정Fail있음(앞.찾기(파일, 기기));
        const 원래로 = 계정번호 > 1 ? 차례.파일들.filter(원래만) : [];
        const 이번 = 원래로.length > 0 ? 원래로 : 차례.파일들;
        고른.원래 = 원래로.length > 0;
        // 두 번째 자리는 기다리지 않고 한 번만 잡아 본다. 줄 선 다른 실행이 있으면 양보한다. 받으면 이번 부름은 같이 실행할 파일만 두 곳에 나누고 나머지는 다음 부름에 한 곳에서 실행한다
        const 나눌 = 둘째 === null ? [] : 이번.filter(같이);
        const 둘째자리 = 나눌.length >= 2 && !나눌.every(원래만) ? await 자리기다리기(Date.now()) : null;
        try {
          const [첫곳, 둘째곳] = 둘째자리 === null ? [이번, []] : 두곳나누기(나눌, 어림, 원래만);
          고른.파일들 = 차례나누기(첫곳, 차례.번, 어림, 남은예산);
          const 둘째파일 = 둘째곳.length === 0 ? [] : 차례나누기(둘째곳, 차례.번, 어림, 남은예산);
          // 묶음은 파일을 지정했든 안 했든 이번에 실행하는 파일의 사본을 실행 직전에 남긴다. 그래야 작성이 완료될 때 실행한 수정이 앞 사본으로 복원되지 않는다
          if (묶음) 사본남기기(결과폴더, 트리, 고른.파일들);
          const 기록 = 기록이름(기기, 고른.원래 ? 1 : 계정번호);
          고른.로그.push(join(결과폴더, `${기록}.log`));
          돈기록.set(`${기록}.json`, 차례.번);
          // 먼저 돌리는 1번은 응답을 안 늦춘다 — 안 늦춰도 빨가야 타이밍과 상관없이 틀린 것이다(기다림이 빠진 케이스는 여기서 Pass 가 된다). 테스트 수정 묶음도 안 늦춘다
          const 돌기 = [돌리기(트리, 결과폴더, 기록, 고른.파일들, 차례.번, 기기, 남은예산, { 느림: 차례.느림, 추적: false, ...(계정 === undefined || 고른.원래 ? {} : { 계정 }) })];
          if (둘째 !== null && 둘째파일.length > 0) {
            const 둘째기록 = 기록이름(기기, 둘째.번호);
            고른.로그.push(join(결과폴더, `${둘째기록}.log`));
            돈기록.set(`${둘째기록}.json`, 차례.번);
            돌기.push(돌리기(트리, 결과폴더, 둘째기록, 둘째파일, 차례.번, 기기, 남은예산, { 느림: 차례.느림, 추적: false, ...(둘째.글 === undefined ? {} : { 계정: 둘째.글 }) }));
            고른.둘째 = { 이름: 둘째.이름, 수: 둘째파일.length };
          }
          await Promise.all(돌기);
          고른.파일들 = [...고른.파일들, ...둘째파일];
        } finally {
          if (둘째자리 !== null) 자리놓기(둘째자리);
        }
      });
      return 기다림 === null ? { ...고른, 자리없음: true } : { ...고른, 기다림 };
    }),
  ).finally(() => 쥠?.풀기());

  const 뒤 = 읽기();
  const 이번파일 = new Set(차례들.flatMap((c) => c.파일들));
  // 마지막의 응답을 안 늦춘 1번은 앞 Fail 을 다시 본 것이다. Fail 누적에 따로 넣지 않고(앞 실행 하나당 한 번) 그 차수 판정으로도 보지 않는다(작성-에이전트.md "웹 1차의 1회도 같다" · code-review)
  const 다시본 = new Set(차례들.filter((c) => 모드 === '마지막' && !한번만 && !c.느림).flatMap((c) => c.파일들));
  // 전제 칸 확인이 Fail 한 줄은 전제 확인 Fail 로 표시한다(앱 · 게임과 같다)
  const 이번줄들 = 준비붙이기(이번웹줄들(이번파일, 뒤.찾기, 기기들, 돈기록, 대상, 시작, 다시본), (f, t) => 전제칸들(케이스들.find((c) => c.경로 === f)?.글 ?? '', t));
  // 기획서와 다름 표시를 앱 · 게임처럼 거르고 또 Fail 을 적는다. 웹 · API 는 표시가 실행할 파일을 정하지 않아 호출을 마친 뒤 한다 (작성-앱-배우기.md "네 가지 확인")
  const { 반복, 다름말들 } = 웹호출기록(결과폴더, 트리, env[웹자료환경] || env[API자료환경] || undefined, 이번줄들, 시작, 차수 === null ? null : 차수표시(차수읽기(결과폴더, 웹기록머리), false));
  const { 대상: 뒤대상, 멈춘: 멈춘뒤, 다시쓸 } = 웹제외(결과폴더, 대상, 케이스들);
  const 남은들 = 기기들.map((기기) => 차수거르기(할일고르기(뒤대상, (파일) => 뒤.찾기(파일, 기기), 모드, 한번만, 목표(지금번))));
  const 남은수 = new Set(남은들.flat()).size;
  // 끝까지 돈 회차가 하나라도 늘었나 — 시간 상한에 잘려 3번을 못 채웠어도 회차가 늘었으면 다음 차례가 배운 시간으로 줄여 이어 간다
  const 회차수 = (판들: readonly 돌린판[]) => 판들.reduce((합, p) => 합 + p.상태들.length, 0);
  const 진척 = 회차수(뒤.전체) > 회차수(앞.전체);
  const 말 = (c: (typeof 차례들)[number]) =>
    `${c.기기 === 'mobile' ? '휴대폰' : 'PC'} ${c.자리없음 ? '브라우저 자리가 안 나 못 돎' : `${c.번}번 ${c.파일들.length - (c.둘째?.수 ?? 0)}건${c.원래 ? '(원래 계정)' : ''}`}${c.기다림 >= 1_000 ? ` (자리 기다림 ${Math.round(c.기다림 / 1000)}초)` : ''}${c.둘째 === null ? '' : ` · 두 번째 브라우저(${c.둘째.이름}) ${c.번}번 ${c.둘째.수}건`}`;
  console.log(`[돌려 보기] ${모드} · 케이스 ${Object.keys(대상).length}건 가운데 이번 ${차례들.map(말).join(' · ')} · ${Math.round((Date.now() - 시작) / 1000)}초 · 기록 ${결과폴더}`);
  // 반복 횟수는 부를 때마다 찍는다. 작성 상세 진행 기록 줄도 같은 줄이다(authoring-monitor-count · 작성-프로시저.md "반복 횟수를 실행할 때마다 보인다" · ARL D8)
  if (반복 !== null) console.log(`[돌려 보기] ${반복}`);
  const 준비말 = 준비실패말(이번줄들, 시작);
  if (준비말 !== null) console.log(`[돌려 보기] ${준비말}`);
  for (const 다름말 of 다름말들) console.log(`[돌려 보기] ${다름말}`);
  // 돌렸는데 한 건도 끝나지 않았으면 같은 명령을 다시 불러도 같다 — 케이스 문법 오류 · 브라우저 없음 같은 것이다
  if (이번파일.size > 0 && !진척) {
    console.log(`돌렸지만 끝난 케이스가 없다 — 로그를 본다: ${차례들.flatMap((c) => c.로그).join(' · ')}`);
    return 2;
  }
  // 제외한 파일은 아래 제외 안내에만 싣는다. Fail 줄에도 실으면 이번에 실행한 것처럼 보인다
  const 볼파일들 = 남은수 === 0 ? Object.keys(뒤대상) : [...이번파일];
  const 볼대상 = Object.fromEntries(볼파일들.map((f) => [f, 대상[f]!]));
  const 빨강 = 빨강줄들(볼대상, 뒤.찾기, 기기들, 트리);
  if (빨강.length > 0) console.log([`Fail ${빨강.length}줄${남은수 === 0 ? ' (전체)' : ' (이번 차례)'}`, ...빨강].join('\n'));
  // 일반 회원 N 으로만 회차가 다 Fail 한 파일. 원래 계정으로 Pass 면 계정 차이, 아직이면 남은 것으로 다음 부름이 원래 계정으로 실행한다
  for (const 계정말 of 계정차이말(볼대상, 뒤.찾기, 기기들).말들) console.log(계정말);
  const 기록말 = Fail기록말(뒤.판들, 볼파일들.flatMap((f) => 기기들.map((기기) => `${f}\0${기기}`)), 시작, resolve(트리, env.PLATFORM_ARTIFACTS_DIR ?? 'artifacts'));
  if (기록말 !== null) console.log(기록말);
  // 도우미 다시 쓰기 안내 케이스는 제외 안내에 싣지 않는다. 두 안내가 서로 다른 일을 시킨다
  const 제외만 = 멈춘뒤.filter((m) => !다시쓸.some((d) => d.파일 === m.파일));
  if (제외만.length > 0) console.log(웹제외말(제외만, 모드, 다름파일(결과폴더)));
  const 다시쓸말 = 도우미다시쓰기말(다시쓸, 다름파일(결과폴더));
  if (다시쓸말 !== null) console.log(다시쓸말);
  // 2차부터 — 앞 차수 Pass 가 이번에 Fail 이면 그 사이 수정(공용 부품 등)을 복원하게 한다. 그 사이 케이스나 쓰는 파일이 변경된 것만이다(웹 2차는 변경 없는 1차 Pass 도 실행한다)
  const 지금차수 = 차수 === null ? undefined : 차수읽기(결과폴더, 웹기록머리).at(-1);
  const 회귀 = 지금차수 !== undefined && 지금차수.번 >= 2 && 이번파일.size > 0 ? 회귀말(회귀들(빨강줄읽기(결과폴더, 웹기록머리), 지금차수.시작, 시작, 다름읽기(결과폴더), true)) : null;
  if (회귀 !== null) console.log(회귀);
  if (남은수 > 0) {
    console.log(`남은 것 ${남은수}건 — 같은 명령을 다시 부른다`);
    return 3;
  }
  // 웹 1 · 2차는 이 차수를 다 돌아도 다음 차수에 남은 회수를 채울 파일이 있으면 다 돈 것이 아니다. 다 돌았다를 찍으면 AI 가 더 부르지 않아 1차 Pass 가 1번에 그친다(code-review)
  const 다음목표 = 지금번 < 차수상한 ? 목표(지금번 + 1) : undefined;
  const 다음남은수 = 다음목표 === undefined ? 0 : new Set(기기들.flatMap((기기) => 할일고르기(뒤대상, (파일) => 뒤.찾기(파일, 기기), 모드, 한번만, 다음목표))).size;
  if (다음남은수 > 0) {
    const Fail있음 = 빨강.length > 0 || 멈춘뒤.length > 0;
    console.log(`${지금번}/${차수상한}차 실행 완료. 다음 차수에 남은 회수를 채울 파일 ${다음남은수}건. ${Fail있음 ? 'Fail 을 수정한 뒤 같은 명령을 다시 부른다. 수정할 것이 없어도 다시 부른다' : '같은 명령을 다시 부른다'}`);
    return Fail있음 ? 1 : 3;
  }
  console.log('다 돌았다');
  // 3차를 다 했으면 남은 Fail 은 수정하지 않고 나눈다 (2026-12-09 사용자 E2)
  // 3차를 다 한 뒤에만 마감한다. 1 · 2차 뒤에 고치지 않고 다시 부른 것은 아직 고칠 수 있다
  const 마감 = 차수?.상태 === '끝' && 차수.번 >= 차수상한;
  // 3차 뒤에 수정해 실행하지 않은 파일 — 기록이 수정보다 앞이라 Fail 로 안 잡혀 Pass 처럼 보이므로 따로 알리고 Fail 로 끝낸다
  const 안돌림 = 마감 ? [...new Set([...처음할일.values()].flat())] : [];
  if (안돌림.length > 0) console.log(`[돌려 보기] 3차 뒤에 수정한 파일 ${안돌림.length}개는 실행하지 않는다. 3차 뒤에는 보류 등록 명령으로 held 만 단다 — 이 수정은 실행해 확인하지 못했다: ${안돌림.slice(0, 10).join(' · ')}${안돌림.length > 10 ? ` · 외 ${안돌림.length - 10}개` : ''}`);
  if (마감 && (빨강.length > 0 || 멈춘뒤.length > 0 || 안돌림.length > 0)) console.log(`실행을 마쳤다(${차수.번}/${차수상한}차). 남은 Fail 은 더 수정하지 않는다. ${남은Fail안내(다름파일(결과폴더))}`);
  // 제외한 파일은 그 뒤 수정해도 다시 안 돌아 고친 뒤 기록이 없을 수 있다 — Fail 로 센다
  return 빨강.length > 0 || 멈춘뒤.length > 0 || 안돌림.length > 0 ? 1 : 0;
}

if (process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href) {
  process.exitCode = await 실행(process.argv.slice(2)).catch((e: unknown) => {
    console.error(`[돌려 보기] 실패 — ${e instanceof Error ? e.message : String(e)}`);
    return 2;
  });
  // 묶음은 끝에 남은 예산을 알린다. 자식이 2차 수정을 할지 정한다. 뒤에서 도는 몸의 출력은 앞 명령이 옮겨 찍어 몸은 찍지 않는다 (도메인/BTS §3.12 "테스트 수정 묶음" 4)
  const 남은 = process.env[테스트수정환경] === '1' && !process.argv.includes('--바로') ? 남은예산줄(process.env.AUTHORING_GATE3_DIR) : undefined;
  if (남은 !== undefined) console.log(남은);
}
