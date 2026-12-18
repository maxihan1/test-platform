// 시뮬 입력의 규칙 커버 · 작전표 검산 — 지도의 게임 규칙(RULE 줄)을 시뮬에 넣었는지 적게 하고, AI 가 숫자로 짠 작전표를 시뮬이 찾은 순서의 결과와 비교한다
// 계산기가 이것으로 계산을 거절하지는 않는다. 결과의 학습검사에 실어 플레이 게이트가 fun QA 학습 중일 때 본다. 게임 이름은 모르고 입력 칸 이름만 본다
import type { 모델, 시뮬결과 } from '@platform/kit/gameplay';

import type { 지도줄 } from './authoring-game-find.js';
import { type 값연결결과, 연결안한칸, 연결줄글 } from './authoring-game-sim-link.js';

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 수인가 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const 처음 = (들: readonly string[]): string => `${들.slice(0, 10).join(' · ')}${들.length > 10 ? ` 외 ${들.length - 10}개` : ''}`;

export interface 학습검사 { 연결안함: string[]; 연결다름: string[]; 규칙빠짐: string[]; 작전표어긋남: string[] | null }

/** 입력 `규칙커버 { "<RULE 줄 키>": "<시뮬 어디에 넣었나, 또는 왜 작전에 필요 없나>" }` 에 없거나 빈 글인 RULE 줄 키 — 뒤집힌 줄 · 다른 곳 줄은 대상이 아니다. fun QA 설계 검사는 규칙성 종류를 더 넘긴다 */
export function 규칙빠짐(입력: Record<string, unknown>, 줄들: readonly Pick<지도줄, 'kind' | 'key' | 'learned'>[], 종류들: ReadonlySet<string> = new Set(['RULE'])): string[] {
  const 커버 = 객체(입력.규칙커버);
  return 줄들
    .filter((x) => {
      if (!종류들.has(x.kind) || x.learned === null || x.learned.belief === 'OVERTURNED') return false;
      const 곳 = 객체(x.learned.data).곳;
      return 곳 === undefined || 곳 === 입력.곳;
    })
    .map((x) => x.key)
    .filter((k) => !글인가(커버[k]));
}

type 웨이브끝 = 시뮬결과['웨이브'][number];

/**
 * 입력 `작전표 [{ 웨이브, 지킬것, 처치, 재화, 근거 }]` 와 시뮬이 찾은 순서의 웨이브 결과를 웨이브 이름으로 맞춰 비교한다.
 * 시뮬이 간 웨이브까지만 본다. 허용 차이는 지킬것 max(1, 처음 체력 × 0.2) · 처치 max(2, 시뮬 × 0.25) · 재화 max(5, 시뮬 × 0.25). 작전표가 없으면 null, 맞으면 빈 배열
 */
export function 작전표어긋남(입력: Record<string, unknown>, m: Pick<모델, '웨이브' | '지킬것'>, 웨이브들: readonly 웨이브끝[]): string[] | null {
  if (!Array.isArray(입력.작전표)) return null;
  const 표 = 입력.작전표.map(객체);
  // 시뮬이 간 웨이브까지만 본다 — 시뮬이 진 뒤 웨이브는 어떤 작전표로도 맞출 수 없다. 진 웨이브는 그 웨이브의 지킬것 비교가 짚는다
  return m.웨이브.filter((w) => 웨이브들.some((x) => x.이름 === w.이름)).flatMap((w) => {
    const 줄 = 표.find((x) => x.웨이브 === w.이름);
    if (줄 === undefined) return [`${w.이름} 작전표 없음`];
    const 어긋 = 글인가(줄.근거) ? [] : [`${w.이름} 근거 없음`];
    const 시뮬 = 웨이브들.find((x) => x.이름 === w.이름)!;
    const 비교: [string, unknown, number, number][] = [
      ['지킬것', 줄.지킬것, 시뮬.끝지킬것, Math.max(1, m.지킬것.체력 * 0.2)],
      ['처치', 줄.처치, 시뮬.처치, Math.max(2, 시뮬.처치 * 0.25)],
      ['재화', 줄.재화, 시뮬.끝재화, Math.max(5, 시뮬.끝재화 * 0.25)],
    ];
    return [...어긋, ...비교.flatMap(([이름, 표값, 시뮬값, 허용]) => (!수인가(표값) ? [`${w.이름} ${이름} 작전표 값이 숫자가 아니다`] : Math.abs(표값 - 시뮬값) > 허용 ? [`${w.이름} ${이름} 작전표 ${표값} · 시뮬 ${시뮬값}`] : []))];
  });
}

/** 작전표가 있으면 웨이브마다 작전표 vs 시뮬 한 줄 */
const 표줄글 = (입력: Record<string, unknown>, 웨이브들: readonly 웨이브끝[]): string[] => {
  const 표 = Array.isArray(입력.작전표) ? 입력.작전표.map(객체) : [];
  return 웨이브들.flatMap((s) => {
    const 줄 = 표.find((x) => x.웨이브 === s.이름);
    return 줄 === undefined ? [] : [`  작전표 vs 시뮬 ${s.이름} · 지킬것 ${String(줄.지킬것)} vs ${s.끝지킬것} · 처치 ${String(줄.처치)} vs ${s.처치} · 재화 ${String(줄.재화)} vs ${s.끝재화}`];
  });
};

/** 시뮬 결과에 실을 학습검사와 줄글 — 자료 폴더 밖 입력이면 지도를 못 봐 연결안함 · 규칙빠짐은 빈 배열 */
export function 학습검사하기(입력: Record<string, unknown>, m: 모델, 줄들: readonly Pick<지도줄, 'kind' | 'key' | 'learned'>[] | undefined, 연결: Pick<값연결결과, '채움' | '다름'>, 웨이브들: readonly 웨이브끝[]): { 검사: 학습검사; 줄글: string[] } {
  const 빠짐 = 줄들 === undefined ? [] : 규칙빠짐(입력, 줄들);
  const 어긋 = 작전표어긋남(입력, m, 웨이브들);
  return {
    검사: { 연결안함: 줄들 === undefined ? [] : 연결안한칸(m, 입력, 연결.채움), 연결다름: 연결.다름, 규칙빠짐: 빠짐, 작전표어긋남: 어긋 },
    줄글: [...연결줄글(연결), ...표줄글(입력, 웨이브들), ...(줄들 === undefined ? [] : [`규칙 빠짐 ${빠짐.length}건${빠짐.length === 0 ? '' : `(${처음(빠짐)}) — 입력 규칙커버 에 시뮬 어디에 넣었나, 작전에 왜 필요 없나 한 줄을 적는다`}`]), ...(어긋 === null || 어긋.length === 0 ? [] : [`작전표가 시뮬과 어긋난다 ${어긋.length}건(${처음(어긋)})`])],
  };
}
