// 앱 · 게임 디바이스 실행을 왜 또 했는지 나눠 센다 — 종류마다 횟수와 시간, 이유마다 다시 실행한 결과. result.trials.reruns 로 싣는다 (도메인/작성-통로-에이전트 §7 · 진행판 AHI)
// 재료는 실행 명령이 부를 때마다 적는 판정 줄(gate3-<종류>-빨강.jsonl)이다. 기록 이름과 시간이 없는 옛 줄(2026-12-18 전)은 세지 않는다

import { 다시볼이유 } from './authoring-fail-why.js';
import { type 빨강줄, 끝머리, 빨강줄읽기 } from './authoring-proc-rerun.js';

/** first 첫 실행 · ownEdit 그 파일만 수정한 뒤 · sharedEdit 여러 파일이 쓰는 도우미나 화면 파일을 수정한 뒤 · noEdit 수정 없이 다시 · final 최종 확인 */
export type 실행종류 = 'first' | 'ownEdit' | 'sharedEdit' | 'noEdit' | 'final';

export interface 다시실행결과 {
  kinds: Record<실행종류, { runs: number; minutes: number }>;
  /** 수정 없이 다시 실행한 것 가운데 이유 표대로였으면 하지 않았을 것과, 그때 Pass 로 변한 케이스 수 */
  skippable: { runs: number; minutes: number; pass: number };
  /** 그 전까지 Fail 이 아니었는데 최종 확인에서 Fail 한 케이스 수 */
  finalFail: number;
  /** 이유마다 Fail 한 수 · 바로 수정 없이 다시 실행한 수 · 그때 Pass 로 변한 수 */
  reasons: Record<string, { fail: number; rerun: number; pass: number }>;
}

/**
 * 실행 하나는 (파일, 기록)이다. 줄은 부른 순서로 쌓이고 한 부름 안에서는 시작한 순서라 그대로 앞뒤가 된다.
 * 수정 시각은 그 파일이 쓰는 파일까지 본 값이라, 같은 값을 다른 파일도 가지면 같이 쓰는 파일을 수정한 것이다.
 * ponytail: 한 파일만 쓰는 도우미를 수정한 것은 자기 파일 수정으로 센다. 줄에는 무엇을 수정했는지가 없다
 */
export function 다시실행세기(줄들: readonly 빨강줄[], 앱게임: '앱' | '게임', 최종인가: (기록: string) => boolean): 다시실행결과 | null {
  const 실행들 = new Map<string, 빨강줄[]>();
  const 쓰는파일 = new Map<number, Set<string>>();
  for (const x of 줄들) {
    if (x.기록 === undefined) continue;
    const 키 = `${x.파일}\0${x.기록}`;
    실행들.set(키, [...(실행들.get(키) ?? []), x]);
    쓰는파일.set(x.수정, (쓰는파일.get(x.수정) ?? new Set()).add(x.파일));
  }
  if (실행들.size === 0) return null;
  const 결과: 다시실행결과 = {
    kinds: { first: { runs: 0, minutes: 0 }, ownEdit: { runs: 0, minutes: 0 }, sharedEdit: { runs: 0, minutes: 0 }, noEdit: { runs: 0, minutes: 0 }, final: { runs: 0, minutes: 0 } },
    skippable: { runs: 0, minutes: 0, pass: 0 }, finalFail: 0, reasons: {},
  };
  const 이유칸 = (이유: string) => (결과.reasons[이유] ??= { fail: 0, rerun: 0, pass: 0 });
  // 파일마다 바로 앞 실행의 수정 시각 · 수정 없이 이어서 실행한 수 · 케이스마다 마지막 판정
  const 앞 = new Map<string, { 수정: number; 이어서: number; 판정: Map<string, 빨강줄> }>();
  for (const 줄 of 실행들.values()) {
    const { 파일, 수정, 기록, ms = 0 } = 줄[0]!;
    const 지난 = 앞.get(파일);
    const 최종 = 최종인가(기록!);
    const 그대로 = 지난?.수정 === 수정;
    const 종류: 실행종류 = 최종 ? 'final' : 지난 === undefined ? 'first' : 그대로 ? 'noEdit' : 쓰는파일.get(수정)!.size > 1 ? 'sharedEdit' : 'ownEdit';
    const 더하기 = (칸: { runs: number; minutes: number }) => Object.assign(칸, { runs: 칸.runs + 1, minutes: 칸.minutes + ms / 60_000 });
    더하기(결과.kinds[종류]);
    const 이번 = new Map(줄.map((x) => [x.tcId ?? '', x]));
    const 앞Fail = [...(지난?.판정 ?? [])].filter(([, x]) => x.오류 !== null);
    if (종류 === 'noEdit') {
      const 변한 = 앞Fail.filter(([tcId]) => 이번.get(tcId)?.오류 === null).length;
      if (앞Fail.length > 0 && (지난!.이어서 > 0 || !앞Fail.some(([, x]) => 다시볼이유(앱게임, x.이유 ?? '')))) {
        더하기(결과.skippable);
        결과.skippable.pass += 변한;
      }
      for (const [tcId, x] of 앞Fail) {
        if (!이번.has(tcId)) continue;
        이유칸(x.이유 ?? '').rerun += 1;
        if (이번.get(tcId)!.오류 === null) 이유칸(x.이유 ?? '').pass += 1;
      }
    }
    for (const [tcId, x] of 이번) {
      if (x.오류 === null) continue;
      이유칸(x.이유 ?? '').fail += 1;
      if (최종 && (지난?.판정.get(tcId)?.오류 ?? null) === null) 결과.finalFail += 1;
    }
    앞.set(파일, { 수정, 이어서: 종류 === 'noEdit' ? 지난!.이어서 + 1 : 0, 판정: new Map([...(지난?.판정 ?? []), ...이번]) });
  }
  for (const 칸 of [...Object.values(결과.kinds), 결과.skippable]) 칸.minutes = Math.round(칸.minutes * 10) / 10;
  return 결과;
}

/** 결과 폴더의 판정 줄을 읽어 센다. 작성 하나는 종류가 하나라 줄이 있는 쪽이다. 셀 줄이 없으면(웹 · API · 옛 줄) null */
export function 다시실행읽기(결과폴더: string): 다시실행결과 | null {
  for (const [앱게임, 머리] of [['앱', 'gate3-app'], ['게임', 'gate3-game']] as const) {
    const 셈 = 다시실행세기(빨강줄읽기(결과폴더, 머리), 앱게임, (기록) => 기록.startsWith(`${끝머리(머리)}-`));
    if (셈 !== null) return 셈;
  }
  return null;
}
