// 앱 · 게임 케이스가 Fail 한 이유를 정하고, Fail 줄 밑에 이유 · 사진 · 그 순간의 화면 글을 붙인다 (도메인/작성-에이전트 §3.6 "Fail 기록")
// 표는 앱과 게임이 따로다. 같은 이유라도 수정 없이 다시 실행했을 때의 결과가 달랐다(시작 상태가 다름 — MDA 는 11번 중 1번, BRMO 는 5번 중 3번 Pass)

import { join, relative } from 'node:path';

import { UNREAD } from '@platform/kit/protocol';

import { type Fail재료, type 확인글, 값꼬리 } from './authoring-fail-step.js';
import type { 돌린판 } from './authoring-gate3.js';
import type { 빨강줄 } from './authoring-proc-rerun.js';
import { 빈값인가, 화면글말 } from './authoring-screen-text.js';

type 종류 = '앱' | '게임';

/** Fail 하나 — 프로시저의 케이스 판정(케이스판)이나 옛 형태 파일의 실행 한 번(돌린판) */
export type Fail판 = Pick<돌린판, '오류' | '재료'>;

interface 재료 {
  오류: string;
  확인: 확인글 | undefined;
  명령: RegExp | null;
}

/**
 * 위에서부터 처음 맞는 줄이 이유다. Fail 한 확인 문장이 있으면 그 뒤에 난 예외보다 그것이 이유다(verify 는 Fail 해도 케이스를 이어 간다).
 * `다시` 는 수정 없이 한 번 더 실행해 볼 이유인가다. 참이면 다른 디바이스 · 계정 · 혼자로 한 번만 다시 보고, 거짓이면 다시 보지 않고 바로 원인을 본다.
 * 지난 작성(MDA · BRMO)에서 거짓인 이유의 Fail 은 수정 없이 다시 실행해도 3 ~ 6% 만 Pass 했다 (작성-기획서.md "Fail 한 케이스는 이유에 따라 한 번 다시 본다" · 진행판 AHI-F2-01)
 */
type 규칙 = readonly [이유: string, 다시: boolean, 맞나: (r: 재료) => boolean];

const 못읽음표시 = (r: 재료) => r.오류.startsWith('못 읽음:') || r.오류 === UNREAD;
const 제한시간 = (r: 재료) => /Test timeout of|단계 제한 시간/.test(r.오류);
const 참거짓 = (r: 재료) => typeof r.확인?.actual === 'boolean' || typeof r.확인?.expected === 'boolean';
const 못읽은값 = (r: 재료) => r.확인 !== undefined && 빈값인가(r.확인.actual) && !빈값인가(r.확인.expected);

const 앱규칙: readonly 규칙[] = [
  ['값을 못 읽음', false, 못읽음표시],
  ['제한 시간 초과', true, 제한시간],
  ['시작 상태가 다름', false, (r) => r.확인?.blocker === true],
  ['값을 못 읽음', false, 못읽은값],
  ['참/거짓만 남음', false, 참거짓],
  ['값이 다름', false, (r) => r.확인 !== undefined],
  // session 한 단어로 보면 요소 주소(~sessions-list)도 걸린다. 연결 셋이면 명령이 중단하니 드라이버가 세션을 잃은 문구만 본다
  ['연결이 끊김', true, (r) => /WebDriverError|ECONN|socket hang up|비전에 없는|invalid session id|NoSuchSession|session (?:not created|is either terminated|deleted)/.test(r.오류)],
  ['준비 API Fail', false, (r) => /HTTP \d{3}/.test(r.오류)],
  ['계정 값이 없음', false, (r) => r.오류.includes('계정 칸이 비었다')],
  ['요소를 못 찾음', true, () => true],
];

const 게임규칙: readonly 규칙[] = [
  ['값을 못 읽음', false, 못읽음표시],
  ['시작 상태가 다름', true, (r) => r.확인?.blocker === true || /장면이 .+ 아니다/.test(r.오류)],
  ['값이 아직 안 뜸', true, (r) => typeof r.확인?.actual === 'string' && /^(?:[-—…]|\.{3})$/.test(r.확인.actual.trim())],
  ['값을 못 읽음', false, 못읽은값],
  ['시간을 재는 확인', true, (r) => 참거짓(r) && /\d+(?:\.\d+)?\s*초/.test(String(r.확인!.statement))],
  ['참/거짓만 남음', false, 참거짓],
  ['준비 명령 글을 읽음', false, (r) => typeof r.확인?.actual === 'string' && r.명령?.test(r.확인.actual) === true],
  ['값이 다름', false, (r) => r.확인 !== undefined],
  ['게임이 꺼짐', true, (r) => /HTTP \d{3} 로 거절|답 없이 연결을 닫|포트 \d+ 에 붙지 못|답하지 않았습니다|net::ERR_|ECONN/.test(r.오류)],
  ['준비 명령 답이 없음', false, (r) => r.명령?.test(r.오류) === true],
  ['조작이 안 먹음', false, (r) => /덮고 있습니다|대상으로 안 골라졌|끌어도 .*못 올렸/.test(r.오류)],
  ['오브젝트 주소가 틀림', false, (r) => /맞는 것이 \d+개라|하나로 못 읽었/.test(r.오류)],
  ['오브젝트가 없음', false, (r) => /켜진 오브젝트 중에 .+ 없습니다/.test(r.오류)],
  ['기다렸는데 안 뜸', true, (r) => /초 안에 .*(?:뜨지|사라지지|넘어가지|되지) 않/.test(r.오류)],
  ['미션이 안 나아감', false, (r) => /미션이 .*나아가지/.test(r.오류)],
  ['제한 시간 초과', true, 제한시간],
  ['그 밖', false, () => true],
];

const 규칙들: Record<종류, readonly 규칙[]> = { 앱: 앱규칙, 게임: 게임규칙 };

/** 가이드에 `/gm killall` 처럼 적힌 준비 명령이 화면과 도우미 오류에 남긴 글(`[GM] …` · `/gm …` · `GM …`). 앞말은 게임마다 다르다. 적힌 명령이 없으면 null */
export function 준비명령형태(가이드: string): RegExp | null {
  const 앞말 = [...new Set([...가이드.matchAll(/(?<![\w/])\/([a-z]+) (?=[a-z])/gi)].map((m) => m[1]!.toLowerCase()))].join('|');
  return 앞말 === '' ? null : new RegExp(`\\[(?:${앞말})\\]|/(?:${앞말}) |^(?:${앞말}) `, 'i');
}

/** 가이드(`docs/cases/<접두사>.guide.md`) 이름은 케이스 접두사(tcId 앞부분)다. 테스트 폴더 이름은 설정에서 따로 정할 수 있어 판정 기록에 tcId 가 없을 때만 쓴다 */
export function 가이드접두사(판들: ReadonlyMap<string, readonly Pick<돌린판, '케이스들'>[]>, 폴더: string): string {
  return [...판들.values()].flat().flatMap((p) => p.케이스들 ?? [])[0]?.tcId.split('-')[0] || 폴더.toUpperCase();
}

export const Fail이유 = (종류: 종류, f: Fail판, 명령: RegExp | null = null): string =>
  규칙들[종류].find(([, , 맞나]) => 맞나({ 오류: f.오류 ?? '', 확인: f.재료?.확인, 명령 }))![0];

/** 수정 없이 한 번 더 실행해 볼 이유인가. 표에 없는 이름(이름이 변경된 옛 줄)은 아니다 */
export const 다시볼이유 = (종류: 종류, 이유: string): boolean => 규칙들[종류].some(([이름, 다시]) => 이름 === 이유 && 다시);

/** 케이스 탓이 아닌 이유. 서로 다른 파일(프로시저) 셋이 이 이유로 Fail 이면 케이스를 수정하지 않고 서버 · 디바이스 상태부터 본다(authoring-same-error 같은연결이유) */
export const 연결이유들: ReadonlySet<string> = new Set(['연결이 끊김', '게임이 꺼짐']);

/**
 * 화면 값을 읽지 못한 이유. 기획서 값과 비교할 수 없어 기획서와 다름 표시를 받지 않는다(작성-앱-배우기.md "네 가지 확인" ②).
 * 게임은 null · 빈 글 · "-" · 참/거짓 · 준비 명령 글이다(BRMO FAINT-013 · 014 · 017 · GUILD-008). 앱은 null · 빈 글로 Fail 한 55번이 모두 다름이 아니었고, 참/거짓은 네 가지 확인에 맡긴다
 */
export const 못읽은이유들: Record<종류, ReadonlySet<string>> = {
  앱: new Set(['값을 못 읽음']),
  게임: new Set(['값을 못 읽음', '값이 아직 안 뜸', '시간을 재는 확인', '참/거짓만 남음', '준비 명령 글을 읽음']),
};

/** 판정이 다른 디바이스 · 계정 · 혼자로 다시 볼지 정할 때 쓰는 함수 — 그 Fail 의 이유가 다시 볼 이유인가 */
export const 다시볼판 = (종류: 종류, 명령: RegExp | null): ((f: Fail판) => boolean) => (f) => 다시볼이유(종류, Fail이유(종류, f, 명령));

/** 혼자 다시 실행 전에 그 Fail 이 연결이 끊긴 것인지 보는 함수. 서버 · 디바이스 문제라 혼자 실행해도 알 것이 없다 */
export const 연결판 = (종류: 종류, 명령: RegExp | null): ((f: Fail판) => boolean) => (f) => 연결이유들.has(Fail이유(종류, f, 명령));

/** `부터` 뒤에 그 케이스가 Fail 한 실행 — 찍힌 오류와 같은 것, 없으면 가장 늦은 것이다. 판정을 못 남기고 죽은 케이스는 실행 한 번의 오류를 쓴다. 오류가 null 이면(다시 판정은 오류 글이 없다) 가장 늦은 것이다 */
export function Fail찾기(판들: readonly 돌린판[] | undefined, 부터: number, tcId: string | null, 오류: string | null): Fail판 | undefined {
  const 들 = (판들 ?? [])
    .filter((p) => p.시작 >= 부터)
    .sort((a, b) => b.시작 - a.시작)
    .flatMap((p): Fail판[] => {
      const k = p.케이스들?.find((x) => x.tcId === tcId);
      return k === undefined ? (p.상태들.includes('unexpected') ? [p] : []) : k.상태 === '빨강' ? [k] : [];
    });
  return 들.find((x) => 오류 !== null && x.오류 === 오류) ?? 들[0];
}

/** Fail 줄 밑에 붙이는 말. 오류 줄이 뒤에 난 예외면 먼저 Fail 한 확인 문장도 적는다. 사진은 작업 폴더부터의 경로다 */
export function 이유말(종류: 종류, f: Fail판, tcId: string | null, 트리: string, 명령: RegExp | null = null): string {
  const { 확인, 사진 } = f.재료 ?? {};
  const 앞문장 = 확인 === undefined || /^(?:Error: )?검증 실패:/.test(f.오류 ?? '') ? null : `먼저 Fail 한 확인 문장 "${String(확인.statement)}"${값꼬리(확인)}`;
  const 화면 = 사진 === undefined ? null : 화면글말(종류, 확인, 사진, tcId);
  return `  ${[Fail이유(종류, f, 명령), 앞문장, 사진 === undefined ? null : `사진 ${relative(트리, 사진)}`, 화면].filter((x) => x !== null).join(' · ')}`;
}

/** 웹 · API Fail 줄 밑에 붙이는 말. 이유 표는 앱 · 게임만이라 웹은 단계 사진과 화면 글, API 는 그 단계의 요청과 응답 한 줄이다. 웹도 그 단계가 요청을 보냈으면 요청 줄이 앞에 붙는다. 붙일 것이 없으면 null */
export function 웹API밑줄(재료: Fail재료 | undefined, 트리: string): string | null {
  const { 확인, 사진, 요청 } = 재료 ?? {};
  const 들 = [요청 ?? null, 사진 === undefined ? null : `사진 ${relative(트리, 사진)}`, 사진 === undefined ? null : 화면글말('웹', 확인, 사진, null)].filter((x) => x !== null);
  return 들.length === 0 ? null : `  ${들.join(' · ')}`;
}

/** Fail 시각에 다른 디바이스에서 실행하던 파일. 같은 데이터를 쓰면 케이스 탓이 아닐 수 있다 (작성 §3.6 "검증" 2) */
export const 같이말 = (파일들: readonly string[]): string => `그때 다른 디바이스에서 실행 중 ${[...파일들.slice(0, 5), ...(파일들.length > 5 ? [`외 ${파일들.length - 5}건`] : [])].join(', ')}`;

/**
 * Fail찾기가 고른 Fail 이 든 실행의 Fail 줄에서 그때 다른 디바이스에서 실행하던 파일을 찾는다. 파일 · 케이스 이름만으로 찾으면 이유는 이번 실행, 파일은 앞 실행 것이 붙는다.
 * 고장 내 보기처럼 Fail 줄을 남기지 않은 실행이면 없다. 한 실행이 파일 여럿을 같이 실행하면 기록 이름이 같아 파일 이름도 키에 넣는다
 */
export function 같이찾기(줄들: readonly 빨강줄[]): (파일: string, 판들: readonly 돌린판[] | undefined, f: Fail판, tcId: string | null) => string[] | undefined {
  const 키 = (파일: string, 기록: string | undefined, tcId: string | null | undefined) => `${파일}\0${기록}\0${tcId ?? ''}`;
  const 같이 = new Map(줄들.flatMap((x) => (x.같이 === undefined ? [] : [[키(x.파일, x.기록, x.tcId), x.같이] as const])));
  return (파일, 판들, f, tcId) => {
    const 판 = 판들?.find((p) => p === f || p.케이스들?.some((k) => k === f));
    return 판 === undefined ? undefined : 같이.get(키(파일, 판.기록, tcId));
  };
}

/**
 * 뒤에서 실행하는 동안 지금까지 난 Fail — 프로시저가 완료될 때마다 남긴 Fail 누적 줄 가운데 `부터`(뒤에 띄운 때) 뒤에 시작한 실행만 본다. 케이스마다 마지막 줄이 그 케이스의 판정이다.
 * 기다리는 동안 기록을 먼저 보게 한다. 수정은 차수가 완료된 뒤 모아서 한다(authoring-rounds 차수알림). 없으면 null
 */
export function 지금까지Fail말(줄들: readonly 빨강줄[], 부터: number, 기록자리: string): string | null {
  const 마지막 = new Map(줄들.filter((x) => (x.실행 ?? 0) >= 부터).map((x) => [`${x.파일}\0${x.tcId ?? ''}`, x]));
  const 빨강 = [...마지막.values()].filter((x) => x.오류 !== null);
  if (빨강.length === 0) return null;
  const 이유수 = new Map<string, number>();
  for (const x of 빨강) 이유수.set(x.이유 ?? '이유 모름', (이유수.get(x.이유 ?? '이유 모름') ?? 0) + 1);
  const 머리 = `지금까지 Fail ${빨강.length}건(${[...이유수].map(([이유, 수]) => `${이유} ${수}건`).join(' · ')}). 기다리는 동안 그 기록을 먼저 본다. 수정은 차수가 완료된 뒤 모아서 한다`;
  const 줄 = (x: 빨강줄) => `- ${x.파일}${x.tcId === null ? '' : ` ${x.tcId}`}: ${[x.이유, (x.오류 ?? '').split('\n')[0], x.기록 === undefined ? undefined : join(기록자리, x.기록.replace(/\.json$/, '')), x.같이 === undefined ? undefined : 같이말(x.같이)].filter((y) => y !== undefined).join(' · ')}`;
  return [머리, ...빨강.slice(0, 10).map(줄), ...(빨강.length > 10 ? [`- 외 ${빨강.length - 10}건`] : [])].join('\n');
}
