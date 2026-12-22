// 보류 등록 명령의 근거 판정과 등록 기록 — 보류마다 받는 근거 · 준비 보류의 할 일 문장 · 표에 쓰는 보류 · 출처 글 · held-added.jsonl 적기 · 빠른 검사의 명령 없이 단 보류 (도메인/작성-케이스 "보류는 등록 명령 하나로 단다")
// 2026-12-17 측정에서 확인 문장 Fail 인데 보류로 간 것이 130건, 해 보지 않고 보류한 것이 34건이었다. 근거를 받아야 단다
import { appendFileSync } from 'node:fs';
import { join } from 'node:path';

import { 보류묶음 } from '../apps/admin/src/catalog/heldGroup.js';
import { 기록형태 as 앱기록형태 } from './authoring-app-compare.js';
import { 기록형태 as 게임기록형태, 환경보류 } from './authoring-check-game-held.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 결과 폴더 안 등록 기록 — 이어하기도 남긴다(authoring-gate3 기록남기며비우기) */
export const 등록기록이름 = 'held-added.jsonl';

export type 보류종류 = '앱' | '게임' | '웹';

/** 명령이 결과 폴더 · 자료 폴더에서 읽어 오는 판정 재료. 근거거절은 이것만 본다 */
export interface 판정재료 {
  /** 웹은 API 도 같다 */
  종류: 보류종류;
  /** 가장 늦은 Fail 이 확인 문장 Fail 이다 */
  확인문장Fail: boolean;
  /** 기획서와 다름으로 표시했다(spec-differs*.txt) */
  다름표시: boolean;
  이번기록: ReadonlySet<string>;
  이어받은기록: ReadonlySet<string>;
  /** 어드민 키를 받았다. 받았으면 어드민 키 없음도 해 보고 단다 */
  키있음: boolean;
}

export interface 근거 {
  찾아본?: string;
  해본?: string;
  확인?: string;
}

const 실행명령보류 = /^보류 — (?:실행 못 함\(|서버 오류|끊김)/;
const 남은Fail형태 = /^보류 — (?:남은|\d+번|최종 확인 \d+번째) Fail\(/;
const 판정불가형태 = /^판정 불가 — /;
/** 결함으로 보이는 동작은 보류하지 않는다(2026-12-20 사용자 · 점검 D8). 보류는 Fail 판정이 없어 [결함 판정]에 오지 않아 사람이 결함이 맞다고 답할 수 없었다. 버그로 보임은 그 전 작성이 단 헤더고, 결함으로 보임은 단어 목록을 따라 다르게 쓴 것이다 */
const 결함보류형태 = /^판정 불가 — (?:버그로|결함으로) 보임/;
const 결함보류안내 =
  '결함으로 보이는 동작은 보류하지 않는다. 그 요구사항을 표준 기획서 확인 필요 항목으로 두고 문장은 정상이라면 어때야 하나로 쓰며, 확인 필요 이유는 "결함으로 보임: <본 동작>" 으로 시작한다. 케이스는 그 문장을 기대 결과로 써서 Fail 인 채 두고 기획서와 다름으로 표시한다(spec-differs*.txt). 결함인지는 사람이 [결함 판정]에서 정한다(tpx-cases 2-requirements.md "깨지면 무엇을 겪나")';
/** 앱 · 웹 · API 에서 해 볼 수 없는 보류. 게임은 빠른 검사의 게임 보류 목록이다 */
const 못해보는보류 = /^보류 — (?:폰을 못 잡음|앱 서버에 못 닿음|다른 앱 결제)/;
const 확인값들 = new Set(['맞음', '아님', '모르겠음']);
const 빈글 = (x: string | undefined): boolean => (x ?? '').trim() === '';

function 해볼수없나(held: string, 재료: 판정재료): boolean {
  if (재료.종류 === '게임') {
    const 이유 = held.slice('보류 — '.length);
    return 환경보류.test(이유) || (재료.이번기록.size === 0 && /디바이스를 못 잡음/.test(이유));
  }
  return 못해보는보류.test(held) || (!재료.키있음 && held.startsWith('보류 — 어드민 키 없음'));
}

function 기록댐(해본: string, 재료: 판정재료): boolean {
  return [...해본.matchAll(재료.종류 === '게임' ? 게임기록형태 : 앱기록형태)].some((m) => 재료.이번기록.has(m[0]) || 재료.이어받은기록.has(m[0]));
}

/** 보류를 받지 않는 이유들. 비면 받는다 */
export function 근거거절(held: string, 근거: 근거, 재료: 판정재료): string[] {
  if (/[\r\n]/.test(held) || !/^(?:보류|판정 불가) — \S/.test(held)) return ['held 사유는 "보류 — " 나 "판정 불가 — " 로 시작하는 한 줄이다'];
  if (실행명령보류.test(held)) return [];
  if (결함보류형태.test(held)) return [결함보류안내];
  if (재료.다름표시) return ['기획서와 다름으로 표시한 케이스다(spec-differs*.txt). 보류하지 않고 Fail 인 채 [결함 판정]에 싣는다'];
  const 이유: string[] = [];
  const 남은Fail = 남은Fail형태.test(held);
  const 해볼것 = !남은Fail && !판정불가형태.test(held) && !해볼수없나(held, 재료);
  // 앱 · 게임은 표에 쓰는 보류를 빠른 검사가 해 본 기록으로 본다. 확인 문장 Fail 이어도 기록 없이 받으면 다음 빠른 검사에서 막힌다
  let 해본: '없음' | '글' | '기록' = 재료.종류 !== '웹' && (남은Fail || 해볼것) ? '기록' : '없음';
  if (재료.확인문장Fail) {
    const 값 = (근거.확인 ?? '').split(',').map((v) => v.trim());
    if (값.length !== 4 || !값.every((v) => 확인값들.has(v))) 이유.push('마지막 Fail 이 확인 문장 Fail 이다. --확인 에 네 가지 확인 값 넷을 쉼표로 적는다(맞음 · 아님 · 모르겠음. tpx-author case-review.md §4)');
    else if (!값.includes('아님')) 이유.push('네 가지 확인에 아님이 없다. 기획서와 다름이라 보류하지 않고 기획서와 다름으로 표시한다(tpx-author case-review.md §4)');
  } else {
    if (빈글(근거.찾아본)) 이유.push('--찾아본 에 무엇을 찾아봤나(기획서 · 애플리케이션 가이드 · 지도의 어느 곳)를 적는다');
    if (해볼것 && 재료.종류 === '웹') 해본 = '글';
  }
  if (해본 === '없음') return 이유;
  if (빈글(근거.해본)) 이유.push(`--해본 에 무엇을 해 봤나를 적는다${해본 === '기록' ? '. 이번 케이스 세션에서 해 본 기록 이름(<17자리 시각>-<이름>.json)을 같이 적는다' : ''}`);
  else if (해본 === '기록' && !기록댐(근거.해본!, 재료)) 이유.push('--해본 에 이번 케이스 세션에서 해 본 기록 이름이 없다(앞 작성에서 이어받은 기록도 된다). 해 본 기록 명령으로 해 보고 그 기록 이름을 적는다');
  return 이유;
}

/**
 * 준비가 필요한 보류(화면의 준비가 필요한 케이스 묶음)는 사람이 할 일을 한 문장 받는다. 그 밖의 보류는 받지 않는다. 할 일은 그 묶음의 화면 안내가 적는다.
 * 2026-12-17 점검에서 보류 485건 중 할 일이 적힌 것은 0건이었다(D16 · 작성 하네스 개선 계획 13번)
 */
export function 할일거절(held: string, 할일: string | undefined): string[] {
  const 준비 = 보류묶음(held) === 'PREP';
  if (빈글(할일)) return 준비 ? ['--할일 에 사람이 무엇을 해 주면 되나를 한 문장으로 적는다(예: 설정 › 애플리케이션에 두 번째 테스트 계정을 등록한다)'] : [];
  if (!준비) return ['--할일 은 준비가 필요한 보류에만 적는다. 남은 Fail · 준비 불가 · 실행 명령이 정한 보류 · 판정 불가는 화면이 할 일을 안내한다'];
  return /[\r\n]/.test(할일!) ? ['--할일 은 한 줄로 적는다'] : [];
}

/** held 를 "<사유>. <할 일>" 두 문장으로. 화면의 원인 묶음은 사유의 첫 마디(첫 `: ` · `. ` · ` (` 앞)로 모은다(heldGroup.ts 보류원인) */
export function 할일붙인held(held: string, 할일: string | undefined): string {
  if (빈글(할일)) return held;
  const 끝점뗀 = (x: string): string => x.trim().replace(/\.+$/u, '');
  return `${끝점뗀(held)}. ${끝점뗀(할일!)}`;
}

/** 요구사항 표 출처 칸에 쓰는 보류 — `보류 — ` 로 시작하는 보류(표를 쓸 때 정하는 보류 · 해 보고 다는 보류 · 앱 · 게임의 남은 Fail 보류). 웹 · API 의 남은 Fail 과 실행 명령이 정한 보류 · 판정 불가는 케이스 통째로 보류라 표를 그대로 둔다 */
export const 표에쓰나 = (held: string, 종류: 보류종류): boolean =>
  held.startsWith('보류 — ') && !실행명령보류.test(held) && (종류 !== '웹' || !남은Fail형태.test(held));

/** 출처 칸에 쓰는 글 — held 사유 뒤 괄호에 근거를 한 줄로 */
export function 출처글(held: string, 근거: 근거): string {
  const 한줄 = (x: string): string => x.replace(/\s+/g, ' ').trim();
  const 붙임 = ([['찾아본 것', 근거.찾아본], ['해 본 것', 근거.해본], ['네 가지 확인', 근거.확인]] as const).flatMap(([이름, 값]) => (빈글(값) ? [] : [`${이름}: ${한줄(값!)}`]));
  return 붙임.length === 0 ? held : `${held} (${붙임.join(' · ')})`;
}

export interface 등록줄 extends 근거 {
  tcId: string;
  held: string;
  할일?: string;
}

export function 등록적기(결과폴더: string, 줄: 등록줄): void {
  appendFileSync(join(결과폴더, 등록기록이름), `${JSON.stringify(줄)}\n`, { mode: 0o600 });
}

/**
 * 명령 없이 단 held. 기준(main)과 글이 같은 held(그대로)는 앞 작성의 보류라 보지 않는다. 볼(이번에 바뀐 케이스)을 주면 그 케이스만 본다.
 * 결과 폴더가 없는 사람 세션은 보지 않는다
 */
export function 미등록보류(케이스들: readonly { tcId: string; held?: string }[], 볼: ReadonlySet<string> | undefined, 그대로: ReadonlySet<string>, 결과폴더: string | undefined): string[] {
  if (결과폴더 === undefined) return [];
  const 등록 = new Set(
    (안전히읽기(결과폴더, 등록기록이름, 4_000_000) ?? '').split('\n').flatMap((l) => {
      try {
        const x = JSON.parse(l) as Partial<등록줄>;
        return typeof x.tcId === 'string' && typeof x.held === 'string' ? [`${x.tcId}\n${x.held}`] : [];
      } catch {
        return [];
      }
    }),
  );
  return 케이스들
    .filter((c) => c.held !== undefined && (볼 === undefined || 볼.has(c.tcId)) && !그대로.has(c.tcId) && !등록.has(`${c.tcId}\n${c.held}`))
    .map((c) => `${c.tcId} — held("${c.held!}")를 등록 명령으로 달지 않았다. npx tsx scripts/authoring-held-add.ts ${c.tcId} '<held 사유>' 에 근거를 붙여 다시 단다(tpx-cases 5-writing.md "보류는 등록 명령으로 단다")`);
}
