// 폰 돌려 보기의 가운데부터 다시 돌기 몫 — 시작 케이스 고르기 · 최종 확인 · Fail 누적 3번 제외 · 반복 횟수 (SPEC 도메인/작성-프로시저.md "돌려 보기" · AIM-F5-01 · ARL-F2-01)
// 판정 첨부 읽기 · 케이스마다 견주기는 authoring-proc-run 이 맡는다

import { appendFileSync } from 'node:fs';
import { join } from 'node:path';

import type { 돌린판 } from './authoring-gate3.js';
import { 다름정하는말, 서버오류 } from './authoring-helper-rewrite.js';
import type { 케이스판 } from './authoring-proc-run.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/**
 * 판 하나에서 그 케이스의 판정. 건너뜀은 판정이 아니라 undefined 다.
 * 첨부가 없는데 판이 실패면 빨강이다 — kit 이 그 케이스 도중에 죽어 판정을 못 남겼다. 옛 초록이 되살아나지 않게(프로시저판정이 첨부 없는 판을 읽는 법과 같다)
 */
function 판의판정(p: 돌린판, tcId: string): 케이스판 | undefined {
  const k = p.케이스들?.find((x) => x.tcId === tcId);
  if (k !== undefined) return k.상태 === '건너뜀' ? undefined : k;
  return p.상태들.includes('unexpected') ? { tcId, 상태: '빨강', 오류: p.오류 ?? '오류 글 없음' } : undefined;
}

const 늦은순 = (판들: readonly 돌린판[]): 돌린판[] => [...판들].filter((p) => Number.isFinite(p.시작)).sort((a, b) => b.시작 - a.시작);

/** 기록 전체에서 그 케이스의 가장 늦은 판정(초록 · 빨강 · 막힘) */
export function 늦은판정(판들: readonly 돌린판[], tcId: string): 케이스판 | undefined {
  for (const p of 늦은순(판들)) {
    const k = 판의판정(p, tcId);
    if (k !== undefined) return k;
  }
  return undefined;
}

/** 보류 아닌 케이스 가운데 가장 늦은 판정이 초록이 아닌 것 — 차례대로 */
export function 남은케이스들(케이스들: readonly string[], 보류들: ReadonlySet<string>, 판들: readonly 돌린판[] | undefined): string[] {
  return 케이스들.filter((t) => !보류들.has(t) && 늦은판정(판들 ?? [], t)?.상태 !== '초록');
}

/**
 * 고친 프로시저를 어느 케이스부터 다시 도나 — 보류 아닌 케이스 가운데 가장 늦은 판정이 처음으로 초록이 아닌 것이다.
 * 그 케이스가 맨 앞이거나 다 초록이거나 가장 늦은 판이 케이스 판정을 하나도 못 남겼으면(공통 준비 구간에서 죽음) null — 처음부터 돈다.
 * 보류 번호를 주면 kit 이 던진다(공통/2 §4 「테스트 프로시저」) — 지금 파일의 보류 번호를 받아 건넌다
 */
export function 시작케이스(케이스들: readonly string[], 보류들: ReadonlySet<string>, 판들: readonly 돌린판[] | undefined): string | null {
  const 늦은 = 늦은순(판들 ?? [])[0];
  if (늦은 === undefined || 늦은.케이스들 === undefined) return null;
  const 첫 = 케이스들.find((t) => !보류들.has(t));
  const 남은 = 남은케이스들(케이스들, 보류들, 판들)[0];
  return 남은 === undefined || 남은 === 첫 ? null : 남은;
}

/** 최종 확인 기록의 머리 — `gate3-game-끝-3~폰~1.json`. 바퀴 번호는 도중 기록과 따로 센다 */
export const 끝머리 = (기록머리: string): string => `${기록머리}-끝`;

/**
 * 최종 확인은 프로시저마다 이 횟수까지다. 공용 도우미를 수정하면 그 도우미를 쓰는 프로시저가 한꺼번에 다시 대상이 돼, MDA #16271 은 최종 확인 세 번 뒤 네 번째를 기다리다 중단됐다(2026-12-09 사용자). 도우미 수정으로 다시 대상이 된 것도 같은 횟수에 센다.
 * 이전 버전은 2번이었다. 도중 실행을 3차까지로 정하면서 최종 확인은 3차 뒤 한 번만 하고 거기서 난 Fail 은 수정하지 않는다(2026-12-09 사용자 E1 · 작성-프로시저.md "실행은 3차까지다")
 */
export const 최종확인상한 = 1;

/** 더 수정하지 않기로 한 Fail 을 나누는 안내 — 네 가지 확인에서 기획서와 다름으로 정한 것은 Fail 인 채, 그 밖은 남은 Fail 보류 (2026-12-09 사용자 E2). 표시 파일(다름파일)은 그 파일을 쓰는 앱 · 게임만 넘긴다 */
export const 남은Fail안내 = (다름파일?: string): string =>
  `더 수정하지 말고 ${다름정하는말} ${다름파일 === undefined ? '' : `${다름파일} 에 적고 `}Fail 인 채 결과 요약 "기획서와 다름:" 줄에 싣고(마지막 Fail 이 확인 문장 Fail 인데 아직 맡기지 않았으면 이때 맡긴다), 그 밖이면 held: '보류 — 남은 Fail(<마지막 오류 줄>)' 을 보류 등록 명령(npx tsx scripts/authoring-held-add.ts <tcId> '<held 사유>' 에 근거 인자는 지침대로)으로 단다. 오류 자리가 "전제 확인 Fail: <전제 칸>" 이면 held: '보류 — 남은 Fail(전제 확인 Fail: <전제 칸>)' 이다. 정식 실행 뒤 테스트 수정이면 기존 케이스라 held 를 달지 않고 지침(apply.md §7 · apply-game.md)대로 끝낸다`;

/** 그 파일의 최종 확인 기록을 회차 번호마다. 같은 부름에서 Playwright 를 다시 띄운 차례(`끝-1.1`)는 같은 회차다 */
function 끝회차들(판들: readonly 돌린판[], 기록머리: string): Map<number, 돌린판[]> {
  const 꼴 = new RegExp(`^${끝머리(기록머리)}-(\\d+)`);
  const 모음 = new Map<number, 돌린판[]>();
  for (const p of 판들) {
    const n = 꼴.exec(p.기록)?.[1];
    if (n !== undefined) 모음.set(Number(n), [...(모음.get(Number(n)) ?? []), p]);
  }
  return 모음;
}

/** 고친 뒤 최종 확인 기록이 없는 프로시저(상한 전). 3번 Fail 로 제외한 것 · 기획서와 다름 표시만 남은 것(`멈춤`)은 최종 확인을 한 번이라도 실행했으면 끝이다(고칠 때마다 다시 돌면 제외한 뜻이 없다) */
function 끝안한것들(대상: Record<string, number>, 판들: Map<string, 돌린판[]>, 기록머리: string, 프로시저인가: (파일: string) => boolean, 빼기: ReadonlySet<string>, 멈춤: ReadonlySet<string>): string[] {
  const 머리 = `${끝머리(기록머리)}-`;
  return Object.entries(대상)
    .filter(([f, 수정]) => 프로시저인가(f) && !빼기.has(f) && !(판들.get(f) ?? []).some((p) => p.기록.startsWith(머리) && (멈춤.has(f) || p.시작 >= 수정)))
    .map(([f]) => f)
    .sort();
}

const 상한닿음 = (판들: Map<string, 돌린판[]>, 기록머리: string, f: string) => 끝회차들(판들.get(f) ?? [], 기록머리).size >= 최종확인상한;

/**
 * 최종 확인이 남은 프로시저 — 정식 실행처럼 처음부터 돈 최종 확인 기록이 고친 뒤에 없는 것. 최종 확인을 `최종확인상한` 번 한 프로시저는 뺀다.
 * 혼자 돌고도 못 끝낸 것(`빼기`)과 옛 꼴 파일은 뺀다 — 옛 꼴은 가운데부터 도는 일이 없다
 */
export function 끝남은것들(대상: Record<string, number>, 판들: Map<string, 돌린판[]>, 기록머리: string, 프로시저인가: (파일: string) => boolean, 빼기: ReadonlySet<string>, 멈춤: ReadonlySet<string>): string[] {
  return 끝안한것들(대상, 판들, 기록머리, 프로시저인가, 빼기, 멈춤).filter((f) => !상한닿음(판들, 기록머리, f));
}

/** 최종 확인을 상한까지 한 뒤에 다시 수정해 처음부터 확인하지 않은 프로시저 — 끝 검사가 경고로 남긴다 */
export function 상한뒤수정것들(대상: Record<string, number>, 판들: Map<string, 돌린판[]>, 기록머리: string, 프로시저인가: (파일: string) => boolean, 빼기: ReadonlySet<string>, 멈춤: ReadonlySet<string>): string[] {
  return 끝안한것들(대상, 판들, 기록머리, 프로시저인가, 빼기, 멈춤).filter((f) => 상한닿음(판들, 기록머리, f));
}

/**
 * 최종 확인을 `최종확인상한` 번 한 프로시저에서 마지막 최종 확인도 Fail 인 케이스(후보). 3번 Fail 제외처럼 더 수정하지 않는다.
 * 판정 첨부 없이 죽은 판은 판정을 못 남긴 첫 케이스만 Fail 이다(`이번빨강줄들` 과 같다). 그 뒤 Pass 한 케이스 · 보류로 변경한 케이스는 뺀다. 옛 꼴 파일은 최종 확인을 하지 않아 없다
 */
export function 최종상한멈춘것들(대상: Record<string, number>, 판들: Map<string, 돌린판[]>, 기록머리: string, 목록: (파일: string) => string[] | null, 보류: (파일: string) => ReadonlySet<string>): 멈춘케이스[] {
  return Object.keys(대상).flatMap((파일) => {
    const 케이스들 = 목록(파일);
    const 회차 = 끝회차들(판들.get(파일) ?? [], 기록머리);
    if (케이스들 === null || 회차.size < 최종확인상한) return [];
    const 이번판정 = new Map<string, string | null>();
    for (const p of 회차.get(Math.max(...회차.keys()))!.sort((a, b) => a.시작 - b.시작)) {
      for (const k of p.케이스들 ?? []) if (k.상태 === '초록' || k.상태 === '빨강') 이번판정.set(k.tcId, k.상태 === '빨강' ? (k.오류 ?? '오류 글 없음') : null);
      const 죽은 = p.상태들.includes('unexpected') ? 케이스들.find((t) => !(p.케이스들 ?? []).some((k) => k.tcId === t)) : undefined;
      if (죽은 !== undefined) 이번판정.set(죽은, p.오류 ?? '오류 글 없음');
    }
    return [...이번판정].flatMap(([tcId, 오류]) => (오류 !== null && !보류(파일).has(tcId) && 늦은판정(판들.get(파일)!, tcId)?.상태 !== '초록' ? [{ 파일, tcId, 오류 }] : []));
  });
}

/** Fail 이 누적 이 횟수면 도중에 다시 실행하지 않는다. 연속이 아니어도 되고 오류 줄 · 수정 여부는 보지 않는다 (2026-12-07 사용자 · ARL D2 · D4). MDA #16198 은 Fail 과 Pass 를 오가는 케이스를 5시간 반 동안 943번 실행했다 */
export const 제외Fail수 = 3;

/** 부를 때마다 케이스 판정 한 줄. 오류 null 은 Pass */
export interface 빨강줄 {
  파일: string;
  /** 옛 꼴 파일은 null */
  tcId: string | null;
  수정: number;
  오류: string | null;
  /** 실행 명령을 부른 때. 한 번 부른 것이 Fail 1번이다. 2026-12-07 ARL 전 줄에는 없어 그 줄은 수정한 때로 묶는다 */
  실행?: number;
  /**
   * 다른 디바이스 · 계정으로 다시 본 실행이다. 앞 실행과 같은 실행이라 앞 실행 하나당 한 번(`다시상한`)은 Fail 로 세지 않는다.
   * `'안늦춤'` 은 웹 · API 마지막 실행이 응답을 안 늦추고 먼저 본 1번이다. 세는 법은 같고 진행 줄에 따로 붙인다(작성-에이전트.md "웹 1차의 1회도 같다")
   */
  다시?: true | '안늦춤';
  /** Fail 한 확인 문장이 그 케이스 전제 칸 글자와 같다(전제 확인 Fail). 그 칸이다. Fail 누적에는 그대로 든다 */
  준비?: string;
  /** Fail 의 오류가 난 자리가 도우미 파일이면 그 경로(authoring-helper-rewrite) */
  도우미?: string;
  /** Fail 한 이유(authoring-fail-why 이유 표). 앱 · 게임만 적는다 */
  이유?: string;
  /** 그 실행의 기록 이름과 실행 시간(ms) — 같은 파일을 왜 또 실행했는지 나중에 나눈다(authoring-rerun-count) */
  기록?: string;
  ms?: number;
  /** 그 Fail 시각에 다른 디바이스에서 실행하던 파일. 같이 실행하다 난 Fail 인지 혼자 다시 실행하기 전에 가늠한다(authoring-run3-plan 같이붙이기) */
  같이?: string[];
}

/**
 * 전제 확인 Fail 표시 — 오류가 "검증 실패: <문장>" 이고 그 문장이 케이스 전제 칸(프로시저 칸 포함) 글자와 같으면 그 칸을 단다.
 * 남은 Fail 보류 사유가 "앱이 틀림" 과 "준비 못 함" 으로 나뉜다 (작성-프로시저 "프로시저 짜기" 전제 확인 짝 · MDA #16272)
 */
export function 준비붙이기<T extends { 파일: string; tcId: string | null; 오류: string | null }>(줄들: readonly T[], 전제: (파일: string, tcId: string | null) => readonly string[]): (T & { 준비?: string })[] {
  return 줄들.map((x) => {
    const 문장 = /^(?:Error: )?검증 실패: (.+)$/.exec((x.오류 ?? '').replace(/ \(기대 .* · 화면 .*\)$/, ''))?.[1];
    return 문장 !== undefined && 전제(x.파일, x.tcId).includes(문장) ? { ...x, 준비: 문장 } : x;
  });
}

/**
 * 이번 실행의 전제 확인 Fail 안내 — 없으면 null. 첫 번부터 알려 같은 전제 확인 Fail 을 세 번 되풀이하지 않게 한다.
 * 이번에 3번 Fail 로 제외된 케이스는 뺀다. 그 케이스는 제외 안내대로 '보류 — 남은 Fail(전제 확인 Fail: …)' 이라 '준비 불가' 를 같이 안내하면 엇갈린다
 */
export function 준비실패말(줄들: readonly 빨강줄[], 실행: number): string | null {
  const 셈 = Fail집계(줄들, new Set());
  const 들 = [...new Map(줄들.filter((x) => x.실행 === 실행).map((x) => [케이스열쇠(x), x])).values()].filter((x) => x.준비 !== undefined && (셈.get(케이스열쇠(x))?.수 ?? 0) < 제외Fail수);
  if (들.length === 0) return null;
  return `전제 확인 Fail ${String(들.length)}건 — 전제 칸 상태를 못 만들었다(앱이 틀린 것이 아니다). 준비 도우미를 수정하거나, 가이드 · 맵 · API 정의서 · 기획서 확정 항목에 만들 경로가 없으면 케이스를 빼고 "제외" \`준비 경로 없음\` 으로, 앱 · 환경이 못 만들면 held: '보류 — 준비 불가(앱에 없음|환경 한계): <전제 칸>' 을 보류 등록 명령으로 단다: ${들.map((x) => `${x.파일}${x.tcId === null ? '' : ` ${x.tcId}`} "${x.준비!}"`).join(' · ')}`;
}

/** 기록 자리의 판정 줄 파일. `.json` 이 아니라 돌린 기록으로 안 읽힌다. 이어하기가 넘겨 집계를 이어 간다(2026-12-07 ARL D5 · authoring-gate3 기록남기며비우기) */
const 빨강이름 = (기록머리: string) => `${기록머리}-빨강.jsonl`;
const 빨강파일 = (결과폴더: string, 기록머리: string) => join(결과폴더, 빨강이름(기록머리));
const 빨강상한 = 256 * 1024 * 1024;

/** 에이전트(root)도 끝낼 때 읽는다(authoring-spec-differs · authoring-diff-carry). 자식이 링크 · FIFO 로 바꿔 둔 파일은 따라가지 않는다 */
export function 빨강줄읽기(결과폴더: string, 기록머리: string): 빨강줄[] {
  return (안전히읽기(결과폴더, 빨강이름(기록머리), 빨강상한) ?? '')
    .split('\n')
    .flatMap((l) => {
      try {
        const x = JSON.parse(l) as 빨강줄;
        return typeof x.파일 === 'string' && typeof x.수정 === 'number' ? [x] : [];
      } catch {
        return [];
      }
    });
}

export function 빨강줄적기(결과폴더: string, 기록머리: string, 줄들: readonly 빨강줄[]): void {
  if (줄들.length > 0) appendFileSync(빨강파일(결과폴더, 기록머리), 줄들.map((x) => `${JSON.stringify(x)}\n`).join(''));
}

/**
 * 이번 부름(`시작` 뒤에 시작한 판)의 케이스 판정 줄. 막힘 · 건너뜀은 판정이 아니라 뺀다. 늦게 시작한 판이 뒤에 온다(같은 부름 안에서는 마지막 줄이 그 부름의 판정이다).
 * 실패한 판에서 판정을 못 남긴 첫 케이스는 Fail 로 적는다. kit 이 그 케이스 도중에 죽었다. 같은 자리에서 되풀이 죽는 것도 Fail 로 세려는 것이다.
 * `다시본` 은 이번에 다른 디바이스 · 계정으로 다시 본 파일이다. `이유` 는 Fail 한 이유를 정하는 함수다(authoring-fail-why Fail이유)
 */
export function 이번빨강줄들(
  파일들: readonly string[], 판들: Map<string, 돌린판[]>, 대상: Record<string, number>, 시작: number, 목록: (파일: string) => string[] | null, 다시본: ReadonlySet<string> = new Set(),
  이유: (f: Pick<돌린판, '오류' | '재료'>) => string | undefined = () => undefined,
): 빨강줄[] {
  return 파일들.flatMap((파일) => {
    const 수정 = 대상[파일] ?? 0;
    const 덧 = { 실행: 시작, ...(다시본.has(파일) ? { 다시: true as const } : {}) };
    const 케이스들 = 목록(파일);
    return (판들.get(파일) ?? [])
      .filter((p) => p.시작 >= 시작)
      .sort((a, b) => a.시작 - b.시작)
      .flatMap((p): 빨강줄[] => {
        const 오류 = p.상태들.includes('unexpected') ? (p.오류 ?? '오류 글 없음') : null;
        const 옛도우미 = 오류 !== null ? { ...(p.도우미 === undefined ? {} : { 도우미: p.도우미 }), 이유: 이유(p) } : {};
        const 잰 = { 기록: p.기록, ms: p.시간들.reduce((a, b) => a + b, 0) };
        if (케이스들 === null) return [{ 파일, tcId: null, 수정, 오류, ...덧, ...잰, ...옛도우미 }];
        const 판정들 = p.케이스들 ?? [];
        const 죽은 = 오류 === null ? undefined : 케이스들.find((t) => !판정들.some((k) => k.tcId === t));
        return [
          ...판정들.filter((k) => k.상태 === '초록' || k.상태 === '빨강').map((k) => ({ 파일, tcId: k.tcId, 수정, 오류: k.상태 === '빨강' ? (k.오류 ?? '오류 글 없음') : null, ...덧, ...잰, ...(k.도우미 === undefined ? {} : { 도우미: k.도우미 }), ...(k.상태 === '빨강' ? { 이유: 이유(k) } : {}) })),
          ...(죽은 === undefined ? [] : [{ 파일, tcId: 죽은, 수정, 오류, ...덧, ...잰, ...옛도우미 }]),
        ];
      });
  });
}

/** Fail 누적 3번으로 제외한 케이스 하나(기획서와 다름 표시 케이스도 같은 형태다). 오류는 마지막 Fail 의 오류 줄 */
export interface 멈춘케이스 {
  파일: string;
  tcId: string | null;
  오류: string;
  /** 마지막 Fail 이 전제 확인 Fail 이면 그 전제 칸 */
  준비?: string;
}

export const 멈춘이름 = (m: 멈춘케이스): string => (m.tcId === null ? m.파일 : `${m.파일} ${m.tcId}`);
/** 제외 목록의 오류 자리 — 전제 확인 Fail 이면 보류 사유에 그대로 옮길 "전제 확인 Fail: <전제 칸>" 이다 */
export const 멈춘오류말 = (m: 멈춘케이스): string => (m.준비 === undefined ? m.오류 : `전제 확인 Fail: ${m.준비}`);

const 케이스열쇠 = (x: 빨강줄) => `${x.파일}\0${x.tcId ?? ''}`;
const 줄번호 = (x: 빨강줄) => x.tcId ?? x.파일.split('/').pop()!.replace(/\.spec\.ts$/, '');
/** 기획서와 다름 표시 케이스의 확인 문장 Fail 은 세지 않는다. 시간 초과 · 앱 종료는 센다 (작성-앱-배우기.md "앱 작성 개선" 4) */
/** 전제 확인 Fail 은 표시 케이스라도 센다 — 앱이 틀린 것이 아니라 준비를 못 한 것이다 */
export const 다름Fail = (x: 빨강줄, 다름: ReadonlySet<string>) => x.오류 !== null && x.준비 === undefined && /^(?:Error: )?검증 실패:/.test(x.오류) && 다름.has(줄번호(x));

// ARL 전 줄은 실행을 몰라 수정한 때로 묶는다(이전 규칙과 같은 단위)
const 실행열쇠 = (x: 빨강줄) => (x.실행 === undefined ? `수${String(x.수정)}` : `실${String(x.실행)}`);
/** 다시 본 실행은 앞 실행 하나당 이 횟수(작성-기획서.md "빨간 케이스는 이유에 따라 한 번 다시 본다")까지만 세지 않는다. #1338 전에는 다시 본 실행이 앞 케이스에 막히면 다시 줄을 끝없이 적어, 넘는 줄을 Fail 로 세야 옛 줄도 제외된다(#16251) */
const 다시상한 = 1;

/**
 * 케이스마다 Fail 로 센 실행 수와 마지막 Fail 오류 줄. 한 실행 안에서는 마지막 줄이 판정이다. `센` 은 센 실행 열쇠다.
 * `다시쓸` 은 3번째 Fail 이 도우미 안에서 났을 때 그 도우미와 그때 파일의 수정 시각이다. 전제 확인 Fail · 서버 오류는 도우미를 빼도 같아 안 단다(authoring-helper-rewrite)
 */
export function Fail집계(줄들: readonly 빨강줄[], 다름: ReadonlySet<string>): Map<string, { 파일: string; tcId: string | null; 수: number; 오류: string; 준비?: string; 센: Set<string>; 다시쓸?: { 도우미: string; 수정: number } }> {
  // 다시 본 차례는 파일의 실행으로 센다. 앞 케이스에 막히거나 가운데부터 돌아 그 케이스 줄이 없는 실행 · 기획서와 다름 줄만 남은 실행도 앞 실행이다
  const 다시차례 = new Map<string, number>();
  const 이어진다시 = new Map<string, number>();
  for (const x of 줄들) {
    const k = `${x.파일}\0${실행열쇠(x)}`;
    if (다시차례.has(k)) continue;
    const n = x.다시 ? (이어진다시.get(x.파일) ?? 0) + 1 : 0;
    이어진다시.set(x.파일, n);
    다시차례.set(k, n);
  }
  const 실행마다 = new Map<string, Map<string, 빨강줄>>();
  for (const x of 줄들) {
    if (다름Fail(x, 다름)) continue;
    const 칸 = 실행마다.get(케이스열쇠(x)) ?? new Map<string, 빨강줄>();
    칸.set(실행열쇠(x), x);
    실행마다.set(케이스열쇠(x), 칸);
  }
  const 셈 = new Map<string, { 파일: string; tcId: string | null; 수: number; 오류: string; 준비?: string; 센: Set<string>; 다시쓸?: { 도우미: string; 수정: number } }>();
  for (const [열쇠, 칸] of 실행마다) {
    const 들 = [...칸.values()].filter((x) => x.오류 !== null && (!x.다시 || (다시차례.get(`${x.파일}\0${실행열쇠(x)}`) ?? 0) > 다시상한));
    const 끝 = 들.at(-1);
    const 셋째 = 들[제외Fail수 - 1];
    const 다시쓸 = 셋째?.도우미 !== undefined && 셋째.준비 === undefined && !서버오류(셋째.오류!) ? { 도우미: 셋째.도우미, 수정: 셋째.수정 } : undefined;
    if (끝 !== undefined) 셈.set(열쇠, { 파일: 끝.파일, tcId: 끝.tcId, 수: 들.length, 오류: 끝.오류!, ...(끝.준비 === undefined ? {} : { 준비: 끝.준비 }), 센: new Set(들.map(실행열쇠)), ...(다시쓸 === undefined ? {} : { 다시쓸 }) });
  }
  return 셈;
}

const 안보류 = (m: { 파일: string; tcId: string | null }, 대상: Record<string, number>, 보류: (파일: string) => ReadonlySet<string>) => m.파일 in 대상 && (m.tcId === null ? 보류(m.파일).size === 0 : !보류(m.파일).has(m.tcId));

/**
 * 이번에 닿은 파일에서 Fail 이 누적 `제외Fail수` 번인 케이스. 그 뒤 보류로 돌린 케이스는 뺀다. 제외하라는 말대로 보류로 넘긴 것이라 다시 실행해 Pass(보류 건너뜀)가 되어야 한다.
 * 3번째 Fail 이 도우미 안이고 그 뒤 파일을 수정했으면 한 번 더 실행하고 그다음 Fail 에 제외한다. 수정하지 않았으면 3번에 제외한 것과 같다 —
 *   실행 명령은 수정하지 않은 파일을 다시 실행하지 않아 4번째 Fail 이 생기지 않는다(code-review). 안내는 `도우미다시쓸것들` 이 따로 한다
 * `보류` 는 지금 파일의 보류 번호(옛 꼴은 보류면 파일 번호 하나)
 */
export function 멈춘것들(줄들: readonly 빨강줄[], 대상: Record<string, number>, 보류: (파일: string) => ReadonlySet<string>, 다름: ReadonlySet<string> = new Set()): 멈춘케이스[] {
  return [...Fail집계(줄들, 다름).values()]
    .filter((m) => m.수 >= 제외Fail수 && !(m.수 === 제외Fail수 && m.다시쓸 !== undefined && 대상[m.파일] !== m.다시쓸.수정) && 안보류(m, 대상, 보류))
    .map(({ 파일, tcId, 오류, 준비 }) => ({ 파일, tcId, 오류, ...(준비 === undefined ? {} : { 준비 }) }));
}

/** 3번째 Fail 이 도우미 안에서 났고 아직 파일을 수정하지 않아 도우미 없이 다시 쓰라고 안내할 케이스 (2026-12-13 사용자 · authoring-helper-rewrite). `멈춘것들` 에도 든다 */
export function 도우미다시쓸것들(줄들: readonly 빨강줄[], 대상: Record<string, number>, 보류: (파일: string) => ReadonlySet<string>, 다름: ReadonlySet<string> = new Set()): (멈춘케이스 & { 도우미: string })[] {
  return [...Fail집계(줄들, 다름).values()].flatMap(({ 파일, tcId, 수, 오류, 다시쓸 }) => (수 === 제외Fail수 && 다시쓸 !== undefined && 대상[파일] === 다시쓸.수정 && 안보류({ 파일, tcId }, 대상, 보류) ? [{ 파일, tcId, 오류, 도우미: 다시쓸.도우미 }] : []));
}

/** `실행`(없으면 가장 늦은 실행)의 케이스 판정. 케이스마다 그 실행의 마지막 줄이다. 그 실행 줄이 없으면 null */
function 실행판정(줄들: readonly 빨강줄[], 실행?: number): { 때들: number[]; 판정: 빨강줄[] } | null {
  const 때들 = 줄들.flatMap((x) => (x.실행 === undefined ? [] : [x.실행]));
  // 펼쳐 넘기지 않는다. 판정 줄 파일은 이어하기를 넘어 쌓여 십만 줄을 넘으면 Math.max(...) 가 RangeError 를 던진다
  const 이번 = 실행 ?? (때들.length === 0 ? undefined : 때들.reduce((a, b) => Math.max(a, b)));
  const 판정 = [...new Map(줄들.filter((x) => 이번 !== undefined && x.실행 === 이번).map((x) => [케이스열쇠(x), x])).values()];
  return 판정.length === 0 ? null : { 때들, 판정 };
}

/**
 * 그 실행에서 Fail 인 케이스를 누적 횟수로 나눈 꼬리. 예: " · 1번째 Fail 1건 · 2번째 Fail 9건 · 3번 Fail 로 제외 2건".
 * 기획서와 다름 표시의 확인 문장 Fail 과 상한 안에서 다른 디바이스 · 계정으로 다시 본 Fail · 응답을 안 늦추고 다시 본 1번은 누적에 안 들어가 따로 센다. n번째에 넣으면 새 Fail 이 쌓인 것처럼 보인다
 */
function Fail나눔말(줄들: readonly 빨강줄[], 다름: ReadonlySet<string>, 실행?: number): string {
  const Fail들 = (실행판정(줄들, 실행)?.판정 ?? []).filter((x) => x.오류 !== null);
  const 셈 = Fail집계(줄들, 다름);
  const 센것 = (x: 빨강줄) => 셈.get(케이스열쇠(x))?.센.has(실행열쇠(x)) === true;
  const 다시쓸것 = (x: 빨강줄) => 셈.get(케이스열쇠(x))?.수 === 제외Fail수 && 셈.get(케이스열쇠(x))?.다시쓸 !== undefined;
  const 칸 = (n: number) => Fail들.filter((x) => 센것(x) && !다시쓸것(x) && Math.min(Math.max(셈.get(케이스열쇠(x))?.수 ?? 1, 1), 제외Fail수) === n).length;
  return [
    ...Array.from({ length: 제외Fail수 - 1 }, (_, i) => [칸(i + 1), `${String(i + 1)}번째 Fail`] as const),
    [칸(제외Fail수), `${String(제외Fail수)}번 Fail 로 제외`] as const,
    [Fail들.filter((x) => 센것(x) && 다시쓸것(x)).length, '도우미 없이 다시 쓰기'] as const,
    [Fail들.filter((x) => !x.다시 && 다름Fail(x, 다름)).length, '기획서와 다름'] as const,
    [Fail들.filter((x) => x.다시 === true && !센것(x)).length, '다른 디바이스로 다시 본 Fail'] as const,
    [Fail들.filter((x) => x.다시 === '안늦춤' && !센것(x)).length, '응답을 늦추지 않고 다시 본 Fail'] as const,
  ]
    .flatMap(([수, 말]) => (수 === 0 ? [] : [` · ${말} ${String(수)}건`]))
    .join('');
}

/**
 * 반복 횟수 한 줄 (작성-프로시저.md "반복 횟수를 실행할 때마다 보인다" · ARL D8). 회차는 판정 줄 파일에 쌓인 실행 수라 이어하기를 넘어 이어 센다.
 * Pass · Fail 은 `실행`(없으면 가장 늦은 실행)의 케이스 판정이다. `차수`("2/3차" · "최종 확인")가 있으면 맨 앞에 붙인다. 그 실행 줄이 없으면 null. 작성 상세 진행 기록 줄도 이 줄을 싣는다(authoring-monitor-count).
 * ponytail: ARL 전 줄은 실행 때가 없어 회차에 안 센다. 배포 뒤 이어서 작성한 첫 실행은 회차가 1 부터다(Fail 집계는 이어 간다)
 */
export function 반복말(줄들: readonly 빨강줄[], 다름: ReadonlySet<string>, 실행?: number, 차수: string | null = null): string | null {
  const r = 실행판정(줄들, 실행);
  if (r === null) return null;
  const fail = r.판정.filter((x) => x.오류 !== null).length;
  // 전제 확인 Fail 은 Fail 안에서 따로 보인다. 누적 · 제외는 다른 Fail 과 같다
  const 준비 = r.판정.filter((x) => x.오류 !== null && x.준비 !== undefined).length;
  return `${차수 === null ? '' : `${차수} · `}${String(new Set(r.때들).size)}회차 실행 완료 · Pass ${String(r.판정.length - fail)} · Fail ${String(fail)}${준비 === 0 ? '' : `(전제 확인 Fail ${String(준비)}건)`}${Fail나눔말(줄들, 다름, 실행)}`;
}

/**
 * 도중에 다시 돌리지 않는 파일 — 초록이 아닌 케이스가 다 멈춘 케이스이거나 멈춘 케이스에 막힌 것인 파일이다. 다른 빨강 · 안 돈 케이스가 남았으면 계속 돈다(그 고침을 폰에서 봐야 한다).
 * 멈춘 케이스에 막힌 케이스는 그 케이스가 바뀌기 전에는 다시 돌아도 막힌다. 옛 꼴 파일은 멈추면 파일째 멈춘다
 */
export function 멈춘파일들(멈춘: readonly 멈춘케이스[], 판들: Map<string, 돌린판[]>, 목록: (파일: string) => string[] | null, 보류: (파일: string) => ReadonlySet<string>): Set<string> {
  const 파일들 = new Set(멈춘.map((m) => m.파일));
  return new Set(
    [...파일들].filter((f) => {
      const 케이스들 = 목록(f);
      if (케이스들 === null) return true;
      const 멈춘번호 = new Set(멈춘.filter((m) => m.파일 === f).map((m) => m.tcId));
      const 판목록 = 판들.get(f) ?? [];
      return 남은케이스들(케이스들, 보류(f), 판목록).every((t) => {
        const k = 늦은판정(판목록, t);
        return 멈춘번호.has(t) || (k?.상태 === '막힘' && 멈춘번호.has(k.막은 ?? ''));
      });
    }),
  );
}
