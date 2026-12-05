// 앱 배운 줄 「확인」의 대봄 — 동작 줄은 조건이 다른 해 본 기록 둘 · 기획서를 본 세션은 확인 못 줌 · 올라간 버그 후보는 지우거나 바꾸지 못함 (도메인/작성 §3.6 「지도 확인 기준」 2 · 3 · 4 · 5)
// 게임 scripts/authoring-learn-confirm.ts 와 같은 손이다. 단 앱의 근거는 판 기록이 아니라 해 본 기록(app-try/)이다
import { existsSync, lstatSync } from 'node:fs';
import { join } from 'node:path';

import { 앱확인횟수 } from '../apps/admin/src/prd/gameKinds.js';
import { 앱맞대기자리 } from './authoring-app-compare.js';
import { type 앱배운줄, type 적은앱줄, 앱배움자리 } from './authoring-app-learned.js';
import { 해보는줄인가 } from './authoring-app-try.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** 정적 줄은 SCREEN 뿐이다 — 한 번 봐도 확인이다. 나머지 요구 종류는 「이러면 이렇게 된다」를 말하는 동작 줄이다 */
export const 동작종류: ReadonlySet<string> = new Set(['RULE', 'INPUT', 'STATE', 'FLOW', 'ROLE', 'SIGNAL']);
const 기록이름꼴 = /^\d{17}-[\p{L}\p{N}_-]{1,60}\.json$/u;
/** 확인 근거를 대는 칸 — 이 칸이 달라져도 같은 사실에 번호만 단 다시 적기다 */
const 덧단칸 = new Set(['요구', '안옮김', '해본것', '어디서']);

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 한칸 = (글: unknown): string => (typeof 글 === 'string' ? 글.replace(/\s+/g, ' ').trim() : '');

/**
 * 기획서를 본 세션인가 — 기획서 맞대기 시작 표시(app-compare.start)가 있으면 그 뒤다.
 * 케이스 세션도 PRD 를 봐서 같다. 표시가 없으면(배우기 세션) 아니다
 */
export const 기획서본세션인가 = (자료: string): boolean => lstatSync(join(자료, 앱맞대기자리.시작), { throwIfNoEntry: false })?.isFile() === true;

/** 해 본 기록 하나가 가리키는 조건 — 누르기 · 적기 · 밀기 · 딥링크 · 도우미 부르기 줄만 이어 붙인 것. 같은 줄 묶음을 다시 돌린 기록은 같은 조건이다 */
export function 기록조건(자료: string, 이름: string): string | null {
  if (!기록이름꼴.test(이름) || !existsSync(join(자료, 앱배움자리.기록, 이름))) return null;
  try {
    const 몸 = JSON.parse(안전히읽기(join(자료, 앱배움자리.기록), 이름, 1024 * 1024) ?? 'null') as { 해봄?: unknown; 명령?: unknown } | null;
    if (몸?.해봄 !== true || !Array.isArray(몸.명령)) return null;
    return (몸.명령 as { 줄?: unknown }[]).map((x) =>한칸(x.줄)).filter((줄) => 줄 !== '' && 해보는줄인가(줄)).join('\n');
  } catch {
    return null;
  }
}

const 그대로인가 = (앞: 앱배운줄, 새: 적은앱줄['learned'] & object): boolean => {
  const 뺀 = (d: unknown): string => JSON.stringify(Object.entries(객체(d)).filter(([k]) => !덧단칸.has(k)).sort(([a], [b]) => (a < b ? -1 : 1)));
  return 앞.learned.belief === 'CONFIRMED' && 앞.learned.build === 새.build && 한칸(앞.learned.text) === 한칸(새.text) && 뺀(앞.learned.data) === 뺀(새.data);
};

/**
 * 새로 적는 확인 줄을 대 본다 — 틀리면 까닭 글, 맞으면 null.
 * 이미 확인으로 있는 줄에 요구 번호 같은 것만 덧단 다시 적기는 그대로 받는다(기획서 맞대기가 이렇게 적는다)
 */
export function 확인대보기(새줄들: readonly 적은앱줄[], 지금: readonly 앱배운줄[], 자료: string): string | null {
  const 앞줄 = new Map(지금.map((x) => [x.key, x]));
  for (const x of 새줄들) {
    const l = x.learned;
    if (l === null || l.belief !== 'CONFIRMED') continue;
    const 앞 = 앞줄.get(x.key);
    if (앞 !== undefined && 그대로인가(앞, l)) continue;
    if (기획서본세션인가(자료)) return `${x.key} — 기획서를 본 세션은 확인을 못 준다. 덜 봄(SEEN)으로 적는다(작성-앱-배우기.md §3.6 「지도 확인 기준」 4)`;
    if (!동작종류.has(x.kind)) continue;
    const 이름들 = Array.isArray(객체(l.data).해본것) ? (객체(l.data).해본것 as unknown[]) : [];
    const 조건들 = new Map<string, string>();
    for (const 이름 of 이름들) {
      const 조건 = typeof 이름 === 'string' ? 기록조건(자료, 이름) : null;
      if (조건 === null || 조건 === '') return `${x.key} — data.해본것 의 ${String(이름)} 은 해 본 기록이 아니다(${앱배움자리.기록}/ 에 있는 누르기 · 적기 · 밀기 · 딥링크가 든 기록 이름 — 화면 읽기 · 도우미 줄만 든 기록은 안 센다)`;
      if (!조건들.has(조건)) 조건들.set(조건, 이름 as string);
    }
    if (조건들.size < 앱확인횟수) {
      return `${x.key} — 동작 줄의 확인은 조건이 다른 해 본 기록 ${String(앱확인횟수)}개를 data.해본것 에 대야 한다(지금 ${String(조건들.size)}개 — 같은 명령을 다시 돌린 기록은 한 번으로 센다). 조건을 바꿔 한 번 더 해 보거나 덜 봄(SEEN)으로 적는다`;
    }
  }
  return null;
}

const 같은글 = (a: unknown, b: unknown): boolean => 한칸(a) !== '' && 한칸(a) === 한칸(b);

/**
 * 올라간 버그 후보(ODD)를 지우거나 다른 종류로 바꾸는 것을 막는다 — 뒤집은 것과 같다(§3.6 「지도 확인 기준」 5). 같은 글을 다른 ODD 열쇠로 옮기는 것만 된다.
 * 서버가 받은 줄만 본다 — 아직 안 올린 줄은 마음대로 고친다. 뒤집음(OVERTURNED)으로 올리는 것은 이미 뒤집혀 저장된 줄 말고는 막는다(서버도 400)
 */
export function 버그후보막기(서버줄들: readonly 앱배운줄[], 새줄들: readonly 적은앱줄[]): string | null {
  const 서버 = new Map(서버줄들.map((x) => [x.key, x]));
  for (const x of 새줄들) {
    const 옛 = 서버.get(x.key);
    const 올라간ODD = 옛?.kind === 'ODD' && 옛.learned.belief !== 'OVERTURNED';
    if (올라간ODD) {
      const 옮김 = 새줄들.some((y) => y.key !== x.key && y.kind === 'ODD' && y.learned !== null && 같은글(y.learned.text, 옛.learned.text));
      if ((x.learned === null && !옮김) || x.kind !== 'ODD') return `${x.key} — 버그 후보(ODD)는 AI 가 지우거나 다른 종류로 바꾸지 못한다. 사람이 결정 목록에서 고른다`;
    }
    if (x.kind === 'ODD' && x.learned?.belief === 'OVERTURNED' && !(옛?.kind === 'ODD' && 옛.learned.belief === 'OVERTURNED')) {
      return `${x.key} — 버그 후보(ODD)는 AI 가 뒤집지 못한다. 덜 봄 · 확인으로 두면 사람이 결정 목록에서 고른다`;
    }
  }
  return null;
}
