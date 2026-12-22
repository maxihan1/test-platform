// 게임 규칙 보류 확인 — 케이스 목록의 「보류 — …」 줄이 이번 케이스 세션에 디바이스에서 해 본 판 기록을 대는지 본다 (도메인/게임 §3.10 「오브젝트 펼치기」 · tpx-author game.md §6)
// 지침만으로는 케이스 AI 가 PC 를 잡기 전에 보류 23줄을 적었다(2026-11-25 실측 · 2026-11-26 사용자 「지침이 새지 않도록 강제화」)
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import { 넘긴근거들, 이어받은기록 } from './authoring-held-carried.js';
import { 백틱벗기기, 표읽기 } from './authoring-md-table.js';

/** 환경 때문인 보류와 판정 종류 — 해 본 기록 없이도 된다(game.md §6 · §7 5). 이유 머리로만 본다 — 「계정 레벨이 오르는 조건」 같은 게임 규칙이 빠지지 않게. 지원 패드가 없으면 패드 조작은 해 볼 수 없다(authoring-prompt 패드 안내 · 보류 등록 명령도 이 목록을 쓴다) */
export const 환경보류 = /^(?:창을 못 엶|계정 미등록|계정이 없|어드민 API|게임 글과 잰 값이 다름|잠깐 떠서 못 찍음|지원 패드가 없다)/;
export const 기록형태 = /\d{17}-[^\s)·,]+?\.json/g;
/** 보류 전에 해 볼 네 경로(tpx-cases game.md §4). 2026-12-03 16145 는 기대 결과가 든 칸 하나만 보고 보류한 7건이 모두 다른 경로로 읽혔다 */
const 네경로 = ['다른 칸', '행동 뒤 결과', '같은 순간 계산', '다른 장면'] as const;

/**
 * 네 경로 이름이 빠진 게임 규칙 보류 줄. 막지 않고 경고만 한다. 이름 뒤에 무엇이든 적었는지만 보고 그 경로를 정말 해 봤나는 케이스 리뷰가 본다.
 * 이번 케이스 세션의 판 기록을 댄 줄만 본다. 케이스 파일은 그대로 두고 목록 줄만 다시 쓴 보류도 잡고, 앞 작성의 옛 보류는 건드리지 않는다.
 * 기록을 안 댄 줄은 안해본보류가 짚는다
 */
export function 경로빠진보류(표글: string, 자료: string): string[] {
  const 이번 = 이번기록들(자료);
  return 표읽기(표글, '요구사항').flatMap((줄) => {
    const 이유 = /보류 — (.+)$/.exec(줄['출처'] ?? '')?.[1];
    if (이유 === undefined || 환경보류.test(이유) || /디바이스를 못 잡음/.test(이유) || !/해 본 것:/.test(이유)) return [];
    if (![...이유.matchAll(기록형태)].some((m) => 이번.has(m[0]))) return [];
    const 빠진 = 네경로.filter((경로) => !new RegExp(`\`?${경로}\`?\\s*[:：]\\s*[^·\\s)]`).test(이유));
    return 빠진.length === 0 ? [] : [`요구 ${줄['요구'] ?? '?'}(${백틱벗기기(줄['tcId'] ?? '')}) — 보류 사유에 없는 경로: ${빠진.join(' · ')}. 그 경로로 해 보고 적거나, 맞지 않으면 "<경로>: 해당 없음(<이유>)"으로 적는다(tpx-cases game.md §4)`];
  });
}

/**
 * 이번 케이스 세션의 조작 기록 — 학습이 끝나며(건너뛰었어도) 적은 케이스 시작 표시 뒤에 남은 것. 가만히 지켜본 기록(`-지켜보기.json`)은 해 본 것이 아니다 —
 * 함수를 돌리며 지켜본 기록(`-지켜보기-<함수>.json`)은 판을 한 것이라 받는다(학습 시험의 「첫 판」 기록과 같은 기준). 표시가 없으면 자료 폴더의 기록을 다 받는다
 */
export function 이번기록들(자료: string): Set<string> {
  const 표시 = lstatSync(join(자료, 게임자리.케이스시작), { throwIfNoEntry: false });
  const 뒤 = 표시?.isFile() === true ? 표시.mtimeMs : 0;
  const 폴더 = join(자료, 게임자리.조작기록);
  // 앞 작성에서 이어받은 기록은 표시가 없어도 이번 기록이 아니다. 같은 요구사항 줄에서만 따로 받는다(authoring-held-carry)
  const 넘긴 = 넘긴근거들(자료);
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더);
  } catch {
    return new Set();
  }
  return new Set(
    이름들.filter((x) => /^\d{17}-.+\.json$/.test(x) && !/-지켜보기\.json$/.test(x)).filter((x) => {
      const 정보 = lstatSync(join(폴더, x), { throwIfNoEntry: false });
      return 정보?.isFile() === true && 정보.mtimeMs >= 뒤 && !넘긴.has(x);
    }),
  );
}

/**
 * 해 본 기록을 안 댄 게임 규칙 보류 줄. 볼(이번에 바뀐 케이스의 tcId)을 주면 그 밖의 줄은 「해 본 것」을 이미 적은 줄만 넘어간다 —
 * 케이스 파일은 그대로 두고 목록 줄만 보류로 바꾼 것 · 이 검사 전에 적힌 보류도 본다.
 * 앞 작성에서 이어받은 기록(held-carried.json)은 같은 요구사항의 보류 줄에서만 받는다. 빌드와 기획서 문장이 같을 때만 에이전트가 받아 온다(authoring-held-carry)
 */
export function 안해본보류(표글: string, 자료: string, 볼?: ReadonlySet<string>): string[] {
  const 이번 = 이번기록들(자료);
  const 넘긴 = 넘긴근거들(자료);
  return 표읽기(표글, '요구사항').flatMap((줄) => {
    const tcId = 백틱벗기기(줄['tcId'] ?? '');
    const 이유 = /보류 — (.+)$/.exec(줄['출처'] ?? '')?.[1];
    if (이유 === undefined || 환경보류.test(이유) || (볼 !== undefined && !볼.has(tcId) && /해 본 것:/.test(이유))) return [];
    // 디바이스를 한 번도 못 잡았으면(이번 기록 0) 그 이유는 환경이다
    if (이번.size === 0 && /디바이스를 못 잡음/.test(이유)) return [];
    const 받는 = 이어받은기록(넘긴, 줄['출처'] ?? '');
    if (/해 본 것:/.test(이유) && [...이유.matchAll(기록형태)].some((m) => 이번.has(m[0]) || 받는.has(m[0]))) return [];
    return [`요구 ${줄['요구'] ?? '?'}(${tcId}) — "${이유}" 보류에 이번 케이스 세션의 판 기록이 없다. 디바이스에서 펼치고 해 본 뒤 보류 등록 명령을 --해본 '<game-play 기록 이름>.json · 무엇을 몇 번' 으로 다시 부르거나 보류를 풀고 케이스를 쓴다(tpx-author game.md §6)`];
  });
}
