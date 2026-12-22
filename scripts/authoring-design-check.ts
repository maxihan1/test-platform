// 설계 대조 — 얼린 설계(docs/cases/<접두사>.design.json)가 기준이다. 형식 · 값 단위 · 최소 기준 · 기준(main)과의 대조에 표의 커버리지 항목 대조를 더해 PR 머리 줄을 만든다
// 표 글은 모른다 — 읽기는 authoring-ledger-check.ts 가 하고 읽은 줄을 넘긴다(거꾸로 import 하면 순환이 생긴다)

import { 값없이되는머리, 얼린설계읽기 } from './authoring-design-ai.js';
import { 기준물려받기, 지문얻기, type 검사원장항목, 설계검사 } from './authoring-design-ai-check.js';
import { type 얼린설계, 거절머리 } from './authoring-design-ai-types.js';
import { type 항목줄, 커버리지검사 } from './authoring-design-cover.js';
import { 번호찾기 } from './authoring-ledger.js';
import { 기준줄열쇠, 화면잡이줄인가 } from './authoring-slots.js';
import { 옛칸읽기 } from './authoring-old-keys.js';

export type 설계항목 = 검사원장항목;

export interface 설계대조결과 {
  /** 정규식(최소 기준)이 잡았는데 설계에 그 축 항목도 거절도 없는 칸 `REQ-… 경계` */
  빠짐: string[];
  /** 설계 없음 · 지문 · 형식 · 값 단위 · 기준 대조 · 거절 줄 형식 */
  형식오류: string[];
  /** `<요구> <항목> — <무엇>` */
  커버리지: string[];
  /** 설계 · 「설계 거절」 표로 뺀 칸 `REQ-… 경계` */
  거절: string[];
  /** 얼린 설계 가운데 대조한 요구 — 요약 줄 · 기법 대조가 쓴다. 설계를 못 읽었으면 null */
  얼림: 얼린설계 | null;
}

export interface 얼린재료 {
  /** design.json 글. 파일이 없으면 null */
  글: string | null;
  /** 기준(main)의 design.json. 없거나 안 받았으면 null */
  기준: 얼린설계 | null;
}

/** 기준(main)의 design.json 글 → 얼린 설계. 못 읽으면 이유 — 깨진 기준을 없는 것으로 치면 지문이 같은 요구의 설계를 바꿔도 못 잡는다 */
export function 기준설계읽기(글: string, 경로: string): { 설계: 얼린설계 } | { 이유: string } {
  try {
    const 읽은 = 얼린설계읽기(JSON.parse(글));
    return 읽은.오류.length > 0 ? { 이유: `기준 버전의 ${경로} 형식 오류: ${읽은.오류.slice(0, 3).join(' · ')}` } : { 설계: 읽은.설계 };
  } catch (e) {
    return { 이유: `기준 버전의 ${경로} 를 못 읽었다: ${e instanceof Error ? e.message : String(e)}` };
  }
}

const 칸축 = ['경계', '예외'] as const;
type 칸축 = (typeof 칸축)[number];
const 칸축인가 = (글: string): 글 is 칸축 => (칸축 as readonly string[]).includes(글);
const 거절머리식 = (이유: string) => 거절머리.find((h) => new RegExp(`^${h} —\\s*\\S`).test(이유));

/** 얼린 설계 글에서 지문만 뽑는다 — 요구 문장이 바뀌었는데 설계가 옛 것이면 막으려고 */
const 지문들 = (원문: unknown): Map<string, string> => {
  const 목록 = typeof 원문 === 'object' && 원문 !== null && Array.isArray((원문 as { 요구?: unknown }).요구) ? ((원문 as { 요구: unknown[] }).요구) : [];
  return new Map(목록.flatMap((r) => (typeof r === 'object' && r !== null && typeof (r as { 번호?: unknown }).번호 === 'string' ? [[(r as { 번호: string }).번호, String((r as { 지문?: unknown }).지문 ?? '')] as const] : [])));
};

/**
 * 표가 얼린 설계를 덮었는지. 칸은 축이 같은 줄이면 상태 · 기준 줄 여부와 상관없이 채운다는 옛 규칙은 없어졌다 —
 * 이제 설계 항목마다 케이스가 하나다(커버리지). 안 보는 요구는 제외 · 줄이 없는 요구 · 줄이 전부 기준 줄인 요구다
 * (오류 추정 · 버튼 반응 · 미션 줄은 줄로 안 센다). 「설계 거절」 표 줄은 옛 표 호환으로 계속 읽는다(값 열이 비면 축 전체)
 */
export function 설계대조(
  원장: readonly 설계항목[],
  줄들: readonly 항목줄[],
  거절행들: Record<string, string>[],
  제외번호: ReadonlySet<string>,
  기준줄: ReadonlySet<string>,
  얼림재료: 얼린재료,
): 설계대조결과 {
  const 설계들 = new Map(원장.map((h) => [h.번호, h.설계]));
  const 요구한다 = (번호: string, 축: 칸축) => (설계들.get(번호)?.[축].length ?? 0) > 0;
  const 원장차례로 = (칸들: Set<string>) => 원장.flatMap(({ 번호 }) => 칸축.map((축) => `${번호} ${축}`)).filter((칸) => 칸들.has(칸));

  // 안 보는 요구 — 줄이 없으면 원장대조가 빠짐으로 세고, 기준 줄만 있으면 사람이 이미 본 요구다.
  // 오류 추정 · 버튼 반응 줄은 화면을 잡으려고 단 번호라 줄로 안 친다. 미션 줄(게임 시나리오)도 설계 항목을 안 채운다
  const 번호줄 = new Map<string, 항목줄[]>();
  for (const 줄 of 줄들) {
    if (줄.축.trim() === '미션' || 화면잡이줄인가(줄.출처)) continue;
    for (const 번호 of new Set(번호찾기(줄.출처).번호들)) 번호줄.set(번호, [...(번호줄.get(번호) ?? []), 줄]);
  }
  const 안봄 = new Set(제외번호);
  for (const { 번호 } of 원장) {
    const 든줄 = 번호줄.get(번호) ?? [];
    if (든줄.length === 0 || 든줄.every((줄) => 기준줄.has(기준줄열쇠(줄)))) 안봄.add(번호);
  }

  const 형식오류: string[] = [];
  const 거절칸 = new Set<string>();
  for (const 행 of 거절행들) {
    const 요구칸 = (행['요구'] ?? '').trim();
    const 축 = (행['축'] ?? '').trim();
    const 값 = (행['값'] ?? '').trim();
    const 이유 = (옛칸읽기(행)['이유'] ?? '').trim();
    const [번호, ...더] = 번호찾기(요구칸).번호들;
    const 틀림 = (이유: string) => 형식오류.push(`설계 거절 줄 「${요구칸}」 — ${이유}`);
    // 범위 · 여러 번호를 받으면 한 줄로 요구 여럿을 말없이 빼게 된다 — 칸마다 이유를 남기게 한다
    if (/[~～]/.test(요구칸)) 틀림('범위는 안 된다');
    else if (번호 === undefined || 더.length > 0) 틀림('요구 번호가 하나가 아니다');
    else if (!칸축인가(축)) 틀림('축은 경계 · 예외 중 하나다');
    else if (이유 === '') 틀림('이유가 비었다');
    // 설계가 요구하지 않는 칸의 거절은 무시한다 — 앞 실행이 main 에 남긴 거절 줄이 기획서 개정으로 쓸모없어져도 관문 0 을 막지 않게
    else if (요구한다(번호, 축)) {
      const 머리 = 거절머리식(이유);
      // 이번에 안 보는 요구사항의 줄은 머리를 안 본다. main 표에 머리 없는 옛 거절 줄이 149줄 남아 있어 상관없는 작성마다 그 줄을 수정하게 했다(AFX-F3-01 D8)
      if (안봄.has(번호)) 거절칸.add(`${번호} ${축}`);
      else if (머리 === undefined) 틀림(`이유는 「${거절머리.join(' · ')}」 가운데 하나로 시작하고 「<머리> — <이유>」 형태다`);
      // 표 줄의 값은 설계 항목을 빼지 않는다(옛 표 호환) — 시험 값 하나를 빼려면 설계 JSON 거절로 보낸다
      else if (값 === '' && !값없이되는머리.has(머리)) 틀림('값이 빈 거절 줄(그 축 전체)은 "오판 —" · "같은 한도 —" 만 쓴다. 시험 값 하나를 빼려면 표가 아니라 설계 JSON 의 거절에 값과 같이 적고 다시 얼린다');
      else 거절칸.add(`${번호} ${축}`);
    }
  }

  const 볼것 = 원장.filter((h) => !안봄.has(h.번호));
  const 결과 = (a: Partial<설계대조결과>): 설계대조결과 => ({ 빠짐: [], 형식오류, 커버리지: [], 거절: 원장차례로(거절칸), 얼림: null, ...a });
  if (볼것.length === 0) return 결과({});

  if (얼림재료.글 === null) {
    형식오류.push(`설계 없음 — 요구 ${String(볼것.length)}개의 설계가 없다. 요구마다 설계 JSON 을 내어 npm run ledger:design -- 얼리기 <원장 사본> <AI 설계 JSON> <접두사> 로 얼린다`);
    return 결과({});
  }
  let 원문: unknown;
  try {
    원문 = JSON.parse(얼림재료.글);
  } catch (e) {
    형식오류.push(`설계(design.json)를 읽지 못했다: ${e instanceof Error ? e.message : String(e)}`);
    return 결과({});
  }
  // 원장에서 빠진 요구의 옛 설계는 다음 얼리기가 지운다 — 거기서 막으면 케이스를 못 고친다
  const 원장번호 = new Set(원장.map((h) => h.번호));
  const 목록 = typeof 원문 === 'object' && 원문 !== null && Array.isArray((원문 as { 요구?: unknown }).요구) ? (원문 as { 요구: unknown[] }).요구 : null;
  const 걸러냄 = 목록 === null ? 원문 : { 요구: 목록.filter((r) => typeof r !== 'object' || r === null || 원장번호.has(String((r as { 번호?: unknown }).번호))) };
  const 지문 = 지문들(걸러냄);
  for (const h of 볼것) {
    const 얼린지문 = 지문.get(h.번호);
    if (얼린지문 !== undefined && 얼린지문 !== 지문얻기(h)) 형식오류.push(`${h.번호} — 요구 문장이 바뀌었는데 설계는 옛 문장의 것이다(지문이 다르다). 설계를 다시 내어 얼린다`);
  }
  const 검사 = 설계검사(걸러냄, { 원장, 제외번호: 안봄, 기준: 얼림재료.기준 });
  형식오류.push(...검사.형식오류);
  // design.json 안 거절도 거절 목록에 든다 — 빠짐을 면하는 것은 최소 기준검사가 이미 본다
  for (const r of 검사.얼림.요구) for (const g of r.거절) 거절칸.add(`${r.번호} ${g.축}`);
  const 빠짐 = 검사.빠짐.filter((칸) => !거절칸.has(칸));
  // main 에 얼린 설계를 물려받은 요구는 AI 가 못 바꾼다 — 정상 항목이 없어도 막으면 빠져나갈 길이 없다
  const 물려받음 = new Set(기준물려받기(원장, 얼림재료.기준).map((r) => r.번호));
  const 커버리지 = 커버리지검사(검사.얼림, 줄들, 기준줄, 물려받음);
  return 결과({ 빠짐, 커버리지, 얼림: 검사.얼림 });
}

export function 경고줄(이름: string, 목록: string[], 앞수: number, 머리 = '⚠️ '): string[] {
  if (목록.length === 0) return [];
  const 더 = 목록.length > 앞수 ? ' …' : '';
  return [`${머리}${이름} ${String(목록.length)} — ${목록.slice(0, 앞수).join(' · ')}${더}`];
}

/** 얼린 설계 요약 `설계: 요구 N 중 항목 a(정상 x · 경계 y · 예외 z) · 거절 b` — 요구 N 은 원장 요구 수, 항목은 대조한 요구의 것 */
export function 설계요약줄(요구수: number, 결과: 설계대조결과): string {
  const 항목 = (결과.얼림?.요구 ?? []).flatMap((r) => r.항목);
  const 축별 = (축: string) => String(항목.filter((h) => h.축 === 축).length);
  return `설계: 요구 ${String(요구수)} 중 항목 ${String(항목.length)}(정상 ${축별('정상')} · 경계 ${축별('경계')} · 예외 ${축별('예외')}) · 거절 ${String(결과.거절.length)}`;
}

/** PR 머리 설계 줄. 요약은 늘 싣는다 — 덜 잡힌 문서(설계가 적게 붙은 요구)가 사람 눈에 보이게 */
export function 설계줄들(원장: readonly 설계항목[], 결과: 설계대조결과 | null): string[] {
  if (결과 === null) return [`설계: 요구 ${String(원장.length)} 중 항목 — 대조를 건너뛰었다`];
  return [
    설계요약줄(원장.length, 결과),
    ...경고줄('설계 칸 빠짐', 결과.빠짐, 10),
    ...경고줄('설계 형식 오류', 결과.형식오류, 3),
    ...경고줄('커버리지', 결과.커버리지, 3),
    ...경고줄('설계 거절', 결과.거절, 10, ''),
  ];
}
