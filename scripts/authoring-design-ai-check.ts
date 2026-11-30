// AI 구조화 설계 검사 — 값 단위 검사 · 최소 기준(정규식 바닥) · 기준(main)에 얼린 설계와의 대조 (도메인/작성 §3.6 「AI 구조화 설계」)

import type { 설계 as 정규설계 } from './authoring-design.js';
import { 정리, 읽기, 요구번호순서 } from './authoring-design-ai.js';
import type { 얼린설계, 얼린요구, 요구설계 } from './authoring-design-ai-types.js';
import { 지문내기 } from './authoring-ledger.js';

/** 검사가 원장 항목에서 읽는 칸 — 원장항목 의 부분집합이라 그대로 넘겨도 된다 */
export interface 검사원장항목 {
  번호: string;
  지문?: string;
  문장?: string;
  글?: string;
  /** 정규식 판정(설계하기) 결과 — 최소 기준이 이것을 바닥으로 본다 */
  설계?: 정규설계;
}

export interface 설계검사결과 {
  /** 줄마다 한 문장 — 비어 있어야 얼린다 */
  형식오류: string[];
  /** `REQ-… 경계` — 정규식은 잡았는데 AI 설계에 그 축 항목도 거절도 없는 칸 */
  빠짐: string[];
  /** 오류가 없을 때만 의미가 있다 — 기준에서 물려받은 요구와 새로 받은 요구를 합친 것 */
  얼림: 얼린설계;
}

/** 지문은 원장항목.지문이고, 없으면(표준 기획서 원장) 요구 문장에서 같은 식으로 계산한다 */
export const 지문얻기 = (h: 검사원장항목): string => h.지문 ?? 지문내기(h.문장 ?? h.글 ?? '');

const 한도열쇠 = (h: { 한도대상?: string; 한도방향?: string; 한도수?: string }) => `${h.한도대상 ?? ''} ${h.한도방향 ?? ''} ${(h.한도수 ?? '').replace(/,/g, '')}`;

/**
 * 값 단위 검사 ②③④ — ⑤ ⑥ ⑦ 은 읽기가 본다. 요구들은 앞서야 할 차례로 넘긴다(같은 한도는 앞 요구가 갖는다).
 * 정리를 거친 요구만 받는다 — 어긴 조건이 합쳐진 뒤여야 ③ 이 정확하다
 */
export function 값단위검사(요구들: readonly 요구설계[]): string[] {
  const 오류: string[] = [];
  const 한도주인 = new Map<string, string>();
  const 알림 = new Set<string>();
  for (const 요구 of 요구들) {
    for (const h of 요구.항목) {
      if (h.한도방향 !== undefined) {
        const 열쇠 = 한도열쇠(h);
        const 앞 = 한도주인.get(열쇠);
        // 한도 하나가 시험 값 둘로 늘어 있어 같은 한도의 오류는 요구마다 한 줄만 낸다
        if (앞 !== undefined && 앞 !== 요구.번호 && !알림.has(`${요구.번호}|${열쇠}`)) {
          알림.add(`${요구.번호}|${열쇠}`);
          오류.push(`${요구.번호} ${h.번호} — 같은 한도(「${h.한도대상 ?? ''}」 ${h.한도수 ?? ''})를 ${앞} 이 이미 설계했다. 이 항목을 빼고 거절에 「같은 한도 — ${앞}」 로 적는다`);
        } else if (앞 === undefined) 한도주인.set(열쇠, 요구.번호);
      }
      // ③ 틀린 입력이 둘이면 하나가 다른 하나를 가린다 — 결정 테이블의 열은 조건 조합 하나가 항목이라 안 받는다
      if (h.축 === '예외' && (h.기법 === '동등 분할' || h.기법 === '상태 전이') && (h.어긴조건?.length ?? 0) !== 1) {
        오류.push(`${요구.번호} ${h.번호} — ${h.기법} 예외 항목이 어긴 조건은 하나여야 한다(지금 ${String(h.어긴조건?.length ?? 0)}개). 둘 이상이면 항목을 나눈다`);
      }
    }
    // ④ 0건만 있고 1건이 없으면 「없다 → 있다」 바뀜이 안 보인다
    const 경계값 = 요구.항목.filter((h) => h.축 === '경계' && h.한도방향 === undefined).map((h) => h.값);
    if (경계값.some((v) => v.startsWith('0')) && !경계값.some((v) => v.startsWith('1'))) 오류.push(`${요구.번호} — 0건 경계 항목이 있으면 1건 항목도 있어야 한다`);
  }
  return 오류;
}

/** 최소 기준 — 정규식이 잡은 경계 · 예외 축을 AI 설계가 항목으로도 거절로도 안 다뤘으면 빠짐. AI 가 더 잡는 것은 정상이라 거꾸로는 안 본다 */
export function 최소기준검사(원장: 검사원장항목, 설계: 요구설계): string[] {
  return (['경계', '예외'] as const)
    .filter((축) => (원장.설계?.[축].length ?? 0) > 0 && !설계.항목.some((h) => h.축 === 축) && !설계.거절.some((r) => r.축 === 축))
    .map((축) => `${원장.번호} ${축}`);
}

/** 기준(main)에 얼린 설계 가운데 지문이 같은 요구만 그대로 물려받는다 — 다음 작성에서 에이전트가 원장 사본에 싣는다 */
export function 기준물려받기(원장: readonly 검사원장항목[], 기준: 얼린설계 | null): 얼린요구[] {
  const 얼림 = new Map((기준?.요구 ?? []).map((r) => [r.번호, r]));
  return 원장.flatMap((h) => {
    const 앞 = 얼림.get(h.번호);
    return 앞 !== undefined && 앞.지문 === 지문얻기(h) ? [{ ...정리(앞), 지문: 앞.지문 }] : [];
  });
}

const 같은설계 = (가: 요구설계, 나: 요구설계) => JSON.stringify(정리(가)) === JSON.stringify(정리(나));

/**
 * AI 가 낸 설계 원문을 한꺼번에 검사한다 — 형식 · 값 단위 · 최소 기준 · 기준과의 대조. 지문이 같은 요구는 기준 것을 그대로 쓰고 AI 가 다르게 내면 형식 오류다.
 * 제외번호(안 보는 요구)는 설계를 안 내도 되고 얼리지도 않는다
 */
export function 설계검사(AI원문: unknown, 입력: { 원장: readonly 검사원장항목[]; 제외번호?: ReadonlySet<string>; 기준?: 얼린설계 | null }): 설계검사결과 {
  const 읽은 = 읽기(AI원문);
  const 비어 = { 요구: [] };
  if (읽은.오류.length > 0) return { 형식오류: 읽은.오류, 빠짐: [], 얼림: 비어 };
  const 제외 = 입력.제외번호 ?? new Set<string>();
  const 형식오류: string[] = [];
  const 낸것 = new Map(읽은.요구.map((r) => [r.번호, 정리(r)]));
  const 원장번호 = new Set(입력.원장.map((h) => h.번호));
  for (const 번호 of 낸것.keys()) if (!원장번호.has(번호)) 형식오류.push(`${번호} — 원장에 없는 요구다`);
  const 물려받음 = new Map(기준물려받기(입력.원장, 입력.기준 ?? null).map((r) => [r.번호, r]));
  const 새것: 얼린요구[] = [];
  const 빠짐: string[] = [];
  for (const h of 입력.원장) {
    if (제외.has(h.번호)) continue;
    const [AI, 앞] = [낸것.get(h.번호), 물려받음.get(h.번호)];
    if (앞 !== undefined) {
      if (AI !== undefined && !같은설계(AI, 앞)) 형식오류.push(`${h.번호} — 지문이 같은 요구의 설계는 바꾸지 않는다 — 사람이 design.json 을 고쳐 병합한다`);
    } else if (AI === undefined) 형식오류.push(`${h.번호} — 설계가 없다`);
    else {
      새것.push({ ...AI, 지문: 지문얻기(h) });
      빠짐.push(...최소기준검사(h, AI));
    }
  }
  // 기준에서 물려받은 요구가 먼저 한도를 갖는다 — 사람이 얼린 설계를 AI 가 고칠 수 없으므로 겹침은 늘 새 요구 쪽 오류여야 고칠 수 있다
  const 차례 = (목록: 얼린요구[]) => 목록.sort((a, b) => 요구번호순서(a.번호, b.번호));
  const 모두 = [...차례([...물려받음.values()].filter((r) => !제외.has(r.번호))), ...차례(새것)];
  형식오류.push(...값단위검사(모두));
  return { 형식오류, 빠짐, 얼림: { 요구: 차례([...모두]) } };
}
