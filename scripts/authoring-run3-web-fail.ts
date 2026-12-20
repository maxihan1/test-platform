// 웹 · API 돌려 보기의 Fail 누적 3번 제외 · 반복 횟수 · 기획서와 다름 표시 정리 — 실행 명령 호출 한 번이 Fail 1번이다 (SPEC 도메인/작성-에이전트.md "웹 · API 도 Fail 이 누적 3번이면" · ARL-F3-01)
// 집계와 반복 횟수 줄은 앱 · 게임과 같은 함수(authoring-proc-rerun)를 쓴다. 웹 · API 는 파일 하나가 케이스 하나라 tcId 는 null 이다

import { 다름읽기, 다름표시거르기, 또Fail적기 } from './authoring-app-differs.js';
import type { 돌린판 } from './authoring-gate3.js';
import { 보류남음 } from './authoring-held-apply.js';
import { 다름정하는말 } from './authoring-helper-rewrite.js';
import { type 멈춘케이스, type 빨강줄, 도우미다시쓸것들, 멈춘것들, 멈춘오류말, 반복말, 빨강줄읽기, 빨강줄적기, 제외Fail수 } from './authoring-proc-rerun.js';
import { 계정Fail } from './authoring-web-account-diff.js';

/** 판정 줄 파일 머리 — `gate3-web-빨강.jsonl`. 이어하기가 넘겨 집계를 이어 간다(authoring-gate3 기록남기며비우기 · ARL D5) */
export const 웹기록머리 = 'gate3-web';

/**
 * 이번 호출의 파일마다 판정 한 줄. 이번 호출이 쓴 기록(`회수` 의 키 · `gate3-final-3.json`)의 판만 본다. 다른 보조가 같은 때 쓴 기록은 섞지 않는다.
 * PC · 휴대폰 어느 회차든 Fail 이면 Fail 1번이다. 건너뜀(held)은 Fail 이 아니다.
 * 시간 상한에 잘려 그 기록의 회수(`회수` 의 값 · 3번 또는 1번)를 못 채운 판은 세지 않는다. 다음 호출이 수정 없이 다시 실행해 한 번의 실행이 Fail 두 번으로 세진다(code-review)
 * `다시본` 은 마지막 실행이 응답을 안 늦추고 먼저 본 파일이다. 그 줄은 `다시: '안늦춤'` 이라 앞 Fail 과 한 번으로 센다(작성-에이전트.md "웹 1차의 1회도 같다")
 * 일반 회원 N 으로 회차가 다 Fail 한 결과는 세지 않는다. 원래 계정으로 다시 실행한 결과가 그 파일의 판정이다(작성-에이전트.md "일반 회원 N 으로 다 Fail 하면 원래 계정으로 다시 실행한다")
 */
export function 이번웹줄들(파일들: Iterable<string>, 찾기: (파일: string, 기기: string) => readonly 돌린판[] | undefined, 기기들: readonly string[], 회수: ReadonlyMap<string, number>, 대상: Record<string, number>, 시작: number, 다시본: ReadonlySet<string> = new Set()): 빨강줄[] {
  return [...파일들].flatMap((파일) => {
    const 판들 = 기기들.flatMap((기기) => (찾기(파일, 기기) ?? []).filter((p) => !계정Fail(p) && p.상태들.length >= (회수.get(p.기록) ?? Infinity)));
    if (판들.length === 0) return [];
    const 빨간 = 판들.find((p) => p.상태들.includes('unexpected'));
    // 응답을 안 늦추고 다시 본 1번만 돈 파일이다. 같은 호출에 늦춘 기록(다른 기기)이 섞였으면 보통 줄로 센다
    const 다시 = 다시본.has(파일) && 판들.every((p) => !p.느림) ? { 다시: '안늦춤' as const } : {};
    return [{ 파일, tcId: null, 수정: 대상[파일] ?? 0, 오류: 빨간 === undefined ? null : (빨간.오류 ?? '오류 글 없음'), 실행: 시작, ...(빨간?.도우미 === undefined ? {} : { 도우미: 빨간.도우미 }), ...다시 }];
  });
}

/** Fail 이 누적 3번인 파일. 그 뒤 held 를 단 파일은 뺀다. 보류로 넘긴 것이라 다시 실행해 건너뜀이 되어야 한다 */
export const 웹멈춘것들 = (결과폴더: string, 대상: Record<string, number>, 보류파일: ReadonlySet<string>): 멈춘케이스[] =>
  멈춘것들(빨강줄읽기(결과폴더, 웹기록머리), 대상, (f) => new Set(보류파일.has(f) ? [f] : []));

/**
 * 제외한 파일과 그것을 뺀 대상, 도우미 없이 다시 써서 한 번 더 실행할 파일. 실행 명령이 호출 앞뒤로 부른다.
 * 기획서와 다름 표시 케이스의 확인 문장 Fail 은 제외 집계에는 세지만 도우미 다시 쓰기에는 세지 않는다. 앱이 기획서와 달라서 난 Fail 이라 도우미를 빼도 같다(작성-프로시저.md "도우미 안에서 3번째 Fail 이면")
 */
export function 웹제외(결과폴더: string, 대상: Record<string, number>, 케이스들: readonly { 경로: string; 글: string }[]): { 대상: Record<string, number>; 멈춘: 멈춘케이스[]; 다시쓸: (멈춘케이스 & { 도우미: string })[] } {
  const 보류파일 = new Set(케이스들.filter((f) => 보류남음(f.글)).map((f) => f.경로));
  const 멈춘 = 웹멈춘것들(결과폴더, 대상, 보류파일);
  const 다시쓸 = 도우미다시쓸것들(빨강줄읽기(결과폴더, 웹기록머리), 대상, (f) => new Set(보류파일.has(f) ? [f] : []), 다름읽기(결과폴더));
  return { 대상: Object.fromEntries(Object.entries(대상).filter(([f]) => !멈춘.some((m) => m.파일 === f))), 멈춘, 다시쓸 };
}

const 이름들말 = (들: readonly string[]): string => `${들.slice(0, 10).join(' · ')}${들.length > 10 ? ` · 외 ${들.length - 10}건` : ''}`;

/**
 * 웹 · API 의 기획서와 다름 표시를 앱 · 게임 디바이스 실행 명령처럼 다룬다. 기준 밖 표시를 표시 파일에서 빼고, 수정한 뒤 같은 확인 문장이 또 Fail 한 케이스를 적는다(작성-앱-배우기.md "네 가지 확인" · 2026-12-20 AHI-F2-08).
 * 웹 · API 는 표시가 다시 실행할 파일을 정하지 않아 호출을 마친 뒤 둘 다 한다. Fail 이유 표가 없어 화면 값을 못 읽은 Fail 은 빼지 않고 케이스 리뷰 에이전트가 본다
 */
export function 웹다름말(결과폴더: string, 트리: string, 자료: string | undefined): string[] {
  const 뺀 = 다름표시거르기(결과폴더, 트리, 웹기록머리, 자료);
  const 또 = 또Fail적기(결과폴더, 트리, 웹기록머리, 자료);
  return [
    ...(뺀.length === 0 ? [] : [`기획서와 다름 표시 ${뺀.length}건은 기준 밖이라 표시 파일에서 뺐다. Fail 로 센다: ${이름들말(뺀)}`]),
    ...(또.length === 0 ? [] : [`수정한 뒤 같은 확인 문장이 또 Fail 한 ${또.length}건은 명령이 기획서와 다름 표시로 적었다. 더 수정하지 않고 작성이 완료되면 사용자가 [결함 판정]에서 정한다: ${이름들말(또)}`]),
  ];
}

/**
 * 이번 호출의 판정 줄을 더하고 기획서와 다름 표시를 정리한 뒤, 반복 횟수 줄(이번 호출 줄이 없으면 null)과 표시 안내를 돌려준다.
 * 반복 횟수는 표시를 정리한 뒤 센다. 그래야 진행 기록(authoring-monitor-count)과 같은 줄이 된다. 앱 · 게임도 또 Fail 을 적은 뒤 센다.
 * 웹 · API 는 표시 케이스의 확인 문장 Fail 도 누적에 세므로(웹멈춘것들) 반복 횟수 줄에도 따로 빼지 않고 n번째 Fail 로 센다(작성-프로시저.md "Fail 이 누적 3번이면")
 */
export function 웹호출기록(결과폴더: string, 트리: string, 자료: string | undefined, 줄들: readonly 빨강줄[], 시작: number, 차수: string | null = null): { 반복: string | null; 다름말들: string[] } {
  빨강줄적기(결과폴더, 웹기록머리, 줄들);
  const 다름말들 = 웹다름말(결과폴더, 트리, 자료);
  return { 반복: 반복말(빨강줄읽기(결과폴더, 웹기록머리), new Set(), 시작, 차수), 다름말들 };
}

/** 제외 안내. 보조(서브에이전트)는 held 를 달지 않고 돌려준다 — held 는 메인이 정한다(tpx-cases §6 종료 조건 1) */
export function 웹제외말(멈춘: readonly 멈춘케이스[], 모드: string, 다름파일: string): string {
  const 할일 =
    모드 === '보조'
      ? '더 수정하지 말고 held 를 달지 않은 채 그 파일과 오류 줄을 돌려준다(held 는 메인이 정한다)'
      : `더 수정하지 말고 ${다름정하는말} ${다름파일} 에 적고 Fail 인 채 결과 요약 "기획서와 다름:" 줄에 싣고(마지막 Fail 이 확인 문장 Fail 인데 아직 맡기지 않았으면 이때 맡긴다), 그 밖이면 held: '보류 — 남은 Fail(<에러 첫 줄>)' 을 보류 등록 명령(npx tsx scripts/authoring-held-add.ts <tcId> '<held 사유>' 에 근거 인자는 지침대로)으로 단다(오류 자리가 "전제 확인 Fail: <전제 칸>" 이면 그 글자 그대로). 역방향의 바뀐 화면처럼 기존 케이스면 held 없이 지침대로 둔다`;
  return [`${제외Fail수}번 Fail 로 제외 ${멈춘.length}건. Fail 이 누적 ${제외Fail수}번이라(연속이 아니어도 · 오류 줄 · 수정 여부와 상관없이) 다시 실행하지 않는다. ${할일}`, ...멈춘.map((m) => `- ${m.파일}: ${멈춘오류말(m)}`)].join('\n');
}
