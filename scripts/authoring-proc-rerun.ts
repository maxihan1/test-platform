// 폰 돌려 보기의 가운데부터 다시 돌기 몫 — 시작 케이스 고르기 · 끝 한 바퀴 · 같은 빨강 세 판 멈춤 (SPEC 도메인/작성 §3.6 「★ 테스트 프로시저 작성」 「돌려 보기」 · AIM-F5-01)
// 판정 첨부 읽기 · 케이스마다 견주기는 authoring-proc-run 이 맡는다

import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import type { 돌린판 } from './authoring-gate3.js';
import type { 케이스판 } from './authoring-proc-run.js';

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

/** 끝 한 바퀴 기록의 머리 — `gate3-game-끝-3~폰~1.json`. 바퀴 번호는 도중 기록과 따로 센다 */
export const 끝머리 = (기록머리: string): string => `${기록머리}-끝`;

/**
 * 끝 한 바퀴가 남은 프로시저 — 정식 실행처럼 처음부터 돈 끝 바퀴 기록이 고친 뒤에 없는 것. 같은 빨강으로 멈춘 것은 끝 바퀴를 한 번이라도 돌았으면 끝이다(고칠 때마다 다시 돌면 멈춘 뜻이 없다).
 * 혼자 돌고도 못 끝낸 것(`빼기`)과 옛 꼴 파일은 뺀다 — 옛 꼴은 가운데부터 도는 일이 없다
 */
export function 끝남은것들(대상: Record<string, number>, 판들: Map<string, 돌린판[]>, 기록머리: string, 프로시저인가: (파일: string) => boolean, 빼기: ReadonlySet<string>, 멈춤: ReadonlySet<string>): string[] {
  const 머리 = `${끝머리(기록머리)}-`;
  return Object.entries(대상)
    .filter(([f, 수정]) => 프로시저인가(f) && !빼기.has(f) && !(판들.get(f) ?? []).some((p) => p.기록.startsWith(머리) && (멈춤.has(f) || p.시작 >= 수정)))
    .map(([f]) => f)
    .sort();
}

/** 같은 빨강으로 멈추는 판 수 — 처음 빨강 + 고쳐 본 두 번. MTA 는 같은 빨강을 다섯 바퀴(316분) 돌았다 (작성 계획 4단계 보탬) */
export const 같은빨강판수 = 3;

/** 오류 줄이 달라도 멈추는 판 수. 첫 실행 + 수정 3번이다. CAT #16150 TP-005 는 Fail 자리가 매번 달라 같은 빨강에 안 걸리고 아홉 번 넘게 수정했다 (2026-12-04 사용자 · LEFT-F1-58) */
export const 수정상한판수 = 4;

/** 부를 때마다 케이스 판정 한 줄 — 고친 때(`수정`)가 같은 줄은 한 판이다(같은 판을 다른 폰 · 계정으로 다시 본 것). 오류 null 은 초록 */
export interface 빨강줄 {
  파일: string;
  /** 옛 꼴 파일은 null */
  tcId: string | null;
  수정: number;
  오류: string | null;
}

/** 기록 자리의 판정 줄 파일 — `.json` 이 아니라 돌린 기록으로 안 읽힌다. 이어하기는 안 넘겨서 이어 작성에서는 처음부터 센다 */
const 빨강파일 = (결과폴더: string, 기록머리: string) => join(결과폴더, `${기록머리}-빨강.jsonl`);

export function 빨강줄읽기(결과폴더: string, 기록머리: string): 빨강줄[] {
  const 파일 = 빨강파일(결과폴더, 기록머리);
  if (!existsSync(파일)) return [];
  return readFileSync(파일, 'utf8')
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
 * 이번 부름(`시작` 뒤에 시작한 판)의 케이스 판정 줄 — 막힘 · 건너뜀은 판정이 아니라 뺀다.
 * 실패한 판에서 판정을 못 남긴 첫 케이스는 빨강으로 적는다 — kit 이 그 케이스 도중에 죽었다. 같은 자리에서 되풀이 죽는 것도 같은 빨강으로 세려는 것이다
 */
export function 이번빨강줄들(파일들: readonly string[], 판들: Map<string, 돌린판[]>, 대상: Record<string, number>, 시작: number, 목록: (파일: string) => string[] | null): 빨강줄[] {
  return 파일들.flatMap((파일) => {
    const 수정 = 대상[파일] ?? 0;
    const 케이스들 = 목록(파일);
    return (판들.get(파일) ?? [])
      .filter((p) => p.시작 >= 시작)
      .flatMap((p): 빨강줄[] => {
        const 오류 = p.상태들.includes('unexpected') ? (p.오류 ?? '오류 글 없음') : null;
        if (케이스들 === null) return [{ 파일, tcId: null, 수정, 오류 }];
        const 판정들 = p.케이스들 ?? [];
        const 죽은 = 오류 === null ? undefined : 케이스들.find((t) => !판정들.some((k) => k.tcId === t));
        return [
          ...판정들.filter((k) => k.상태 === '초록' || k.상태 === '빨강').map((k) => ({ 파일, tcId: k.tcId, 수정, 오류: k.상태 === '빨강' ? (k.오류 ?? '오류 글 없음') : null })),
          ...(죽은 === undefined ? [] : [{ 파일, tcId: 죽은, 수정, 오류 }]),
        ];
      });
  });
}

/** 같은 빨강으로 멈춘 케이스 하나 */
export interface 멈춘케이스 {
  파일: string;
  tcId: string | null;
  오류: string;
  /** 오류 줄은 달라도 `수정상한판수` 판 내내 Fail 이라 멈췄다. 없으면 같은 빨강이다 */
  상한?: true;
}

export const 멈춘이름 = (m: 멈춘케이스): string => (m.tcId === null ? m.파일 : `${m.파일} ${m.tcId}`);

/**
 * 고쳐도 안 줄어든 케이스 — 고친 때마다 마지막 판정을 보고 가장 늦은 `같은빨강판수` 판이 다 같은 오류 줄로 빨갰거나(같은 빨강),
 * 가장 늦은 `수정상한판수` 판이 오류 줄과 상관없이 다 Fail 이다(상한).
 * ponytail: 고친 때는 파일 단위라 프로시저의 다른 케이스를 수정해도 한 번으로 센다. Fail 난 케이스부터 다시 도는 구조라 대부분 그 케이스 수정이다. 케이스 본문 비교는 기록 형식이 더 필요하다. 도우미 · Page Object 만 수정한 실행은 같은 판이라 안 센다
 */
export function 같은빨강들(줄들: readonly 빨강줄[]): 멈춘케이스[] {
  const 판마다 = new Map<string, { 파일: string; tcId: string | null; 판: Map<number, string | null> }>();
  for (const x of 줄들) {
    const 열쇠 = `${x.파일}\0${x.tcId ?? ''}`;
    const 칸 = 판마다.get(열쇠) ?? { 파일: x.파일, tcId: x.tcId, 판: new Map<number, string | null>() };
    칸.판.delete(x.수정);
    칸.판.set(x.수정, x.오류);
    판마다.set(열쇠, 칸);
  }
  return [...판마다.values()].flatMap(({ 파일, tcId, 판 }) => {
    const 판정들 = [...판.values()];
    const 끝 = 판정들.slice(-같은빨강판수);
    const 첫 = 끝[0];
    if (끝.length === 같은빨강판수 && typeof 첫 === 'string' && 끝.every((o) => o === 첫)) return [{ 파일, tcId, 오류: 첫 }];
    const 상한 = 판정들.slice(-수정상한판수);
    const 마지막 = 상한.at(-1);
    return 상한.length === 수정상한판수 && typeof 마지막 === 'string' && 상한.every((o) => o !== null) ? [{ 파일, tcId, 오류: 마지막, 상한: true as const }] : [];
  });
}

/**
 * 이번에 닿은 파일의 멈춘 케이스. 그 뒤 보류로 돌린 케이스는 뺀다 — 멈추라는 말대로 보류로 넘긴 것이라 다시 돌아 초록(보류 건너뜀)이 되어야 한다.
 * `보류` 는 지금 파일의 보류 번호(옛 꼴은 보류면 파일 번호 하나)
 */
export function 멈춘것들(줄들: readonly 빨강줄[], 대상: Record<string, number>, 보류: (파일: string) => ReadonlySet<string>): 멈춘케이스[] {
  return 같은빨강들(줄들).filter((m) => m.파일 in 대상 && (m.tcId === null ? 보류(m.파일).size === 0 : !보류(m.파일).has(m.tcId)));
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
