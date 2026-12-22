// 원장 대조 — 원장의 번호마다 요구사항 표에서 케이스로 덮였는지, 「제외」 표에 사유와 함께 한 줄로 있는지 본다
// 에이전트가 올리기 직전에 authoring-ledger-verdict 로 부르고(빠짐 · 형식 오류는 셈과 PR 본문 머리에 적고 거절하지 않는다 — 2026-09-30 게이트 1. 케이스 파일 0건만 거절한다 — 2026-11-08 「케이스 0건」),
// 사람과 자식은 `npm run check:ledger` 로 부른다 (도메인/작성 §3.6 「★ 원장」)

import { tcId종류 } from '../apps/admin/src/catalog/rules.js';
import { 케이스조각들 } from './authoring-proc-pieces.js';
import { type 원장항목, 번호찾기 } from './authoring-ledger.js';
import type { 얼린설계 } from './authoring-design-ai-types.js';
import { 제거함읽기 } from './authoring-ledger-hold.js';
import { 백틱벗기기, 칸채우기, 표읽기 } from './authoring-md-table.js';
import { type 칸재료, type 표줄, 칸번호, 화면잡이줄인가 } from './authoring-slots.js';

export { 표읽기 };

/** 제외 종류 — 닫힌 목록. **목록의 정본은 여기다** — 명세 · 스킬은 이 목록을 가리킨다. 「만들 수 없는 응답」은 API 줄(만들 길 없는 4xx)에만 (도메인/API §3.8 「작성」) */
// "준비 경로 없음"은 가이드 · 맵 · API 정의서에 그 상태를 만드는 경로가 없는 요구다. 사유 칸은 만들 상태 한 줄이고 사람이 가이드에 적으면 이어 작성이 다시 맡는다 (작성-케이스 "★ 준비 경로 요청")
export const 제외종류 = ['다음 요청', '되돌릴 수 없음', '자료 없음', '요구 아님', '사람이 뺌', '계정 미등록', '만들 수 없는 응답', '환경 한계', '테스트 가치 없음', '준비 경로 없음'] as const;
export type 제외종류 = (typeof 제외종류)[number];

/**
 * 「환경 한계」 사유 머리 — 닫힌 목록. 미리 아는 도구 · 시간 한계만 요구째 뺀다 — 자유 사유면 AI 가 아무 요구나 뺀다 (도메인/작성 §3.6 「★ 보류 케이스」 「애초에 안 나오게」).
 * 뒤의 셋은 공용 시험 서버가 못 해 주는 것이다 — 머리를 따로 두어 환경이 늘면 그 줄만 골라 다시 쓴다 (도메인/작성 §3.6 「★ 테스트 데이터」 · SEED-F1-04)
 */
export const 환경한계 = [
  '앱 응답 늦추기',
  '서버 세션만 끊기',
  '서버 전체 초기화',
  '케이스 한도를 넘는 기다림',
  '게임 서버 다시 켜기',
  '시계 넘기기',
  'PC 전용',
  '호출 한도 채우기',
  '바깥 서비스',
  '메일 읽기',
] as const;

/** 출처 칸 하나에 몰아 적을 수 있는 번호 수 — 한 줄에 원장을 통째로 적어 대조를 통과하지 못하게 */
const 출처상한 = 10;
const tcId형태 = /^[A-Z][A-Z0-9]{0,11}-(?:(?:UI|FN|GS)-(?:[A-Z][A-Z0-9]{1,7}-)?)?\d+$/;

export interface 셈 {
  총: number;
  케이스: number;
  제외: Partial<Record<제외종류, number>>;
  빠짐: number;
}

export interface 대조결과 {
  빠짐: string[];
  형식오류: string[];
  경고: string[];
  셈: 셈;
  /** 원장 번호 → 그 번호를 덮은 tcId 들. 보류 케이스만으로 덮였는지는 셈을 만드는 쪽이 이것으로 가린다 */
  덮음: Map<string, Set<string>>;
  /** 원장 번호 → 제외 종류. 케이스로 덮인 번호는 뺀다 — `셈.제외` 와 같은 거름이라야 번호 목록이 종류별 수와 맞는다 */
  제외번호: Map<string, 제외종류>;
  /** 제외 `계정 미등록` 번호 → 역할 이름(케이스로 덮인 번호는 뺐다). 스캔이 req_hold 를 채우는 것과 같은 읽기다 */
  계정보류: Map<string, string>;
  /** UI 케이스로만 덮인 원장 번호(원장 순서) — R19 를 사람이 PR 에서 보게 하는 보고용이다. 빠짐으로 세지 않는다 */
  UI만: string[];
  /** 그 종류 케이스가 하나라도 덮은 원장 번호 수. 두 종류가 같이 덮은 번호는 둘 다에 든다 — 대시보드가 종류를 따로 본다 (작성 §3.6 「셈을 남긴다」) */
  종류: { 기능: number; UI: number };
  /** tcId 가 칸 번호와 다른 요구 줄 · 번호를 못 매긴 줄. 덮음 · 셈은 그대로다 — 번호 하나 틀렸다고 덮은 요구를 빠짐으로 떨구지 않는다 (작성 §3.6 「칸과 번호」) */
  칸어긋남: string[];
  칸알림: string[];
}

/** 기준(main) 표에서 뽑아 대조에 넘기는 것 — 사람의 결정 · 앞 실행이 남긴 「다음 요청」 · 칸 번호 재료(기준 표를 못 읽었으면 null) */
export interface 기준결정 {
  사람이뺌: Set<string>;
  다음요청: Set<string>;
  /** 표에 「제거함(…)」으로 있던 요구 번호 — 사람이 반영 때 뺀 보류. 에이전트는 이 번호의 줄만 인정한다 (2026-10-12) */
  제거함?: Set<string>;
  칸재료: 칸재료 | null;
  /** 기준(main)의 프로시저 파일 · 절에 쓰인 프로시저 번호 — 번호 명령이 그 다음부터 매긴다 (작성 §3.6 「프로시저 절 · 프로시저 번호」) */
  쓰인프로시저?: string[];
  /** 기준(main)의 docs/cases/<접두사>.design.json — 없으면 null. 안 주면(옛 호출) 올리기가 기준 대조를 못 한다 (작성 §3.6 「AI 구조화 설계」 「얼리기」) */
  기준설계?: 얼린설계 | null;
  /** 이어 작성이 다시 쓸 넘긴 케이스(params.heldLater). 기준 표에 "제거함(tcId)" 줄이 남은 tcId 와 그 줄들이 커버하던 번호다 (D6) */
  다시쓸?: { tcId: string; 번호들: string[] }[];
  /** 다시 쓸 수 없는 넘긴 케이스 tcId. 기준 표에 "제거함(tcId)" 줄이 없거나 그 줄의 요구사항이 지금 기획서에 없다 */
  다시쓸없음?: string[];
}

/**
 * 케이스 파일 글들에서 tcId 를 모은다 — 대조의 `있는케이스` 재료. 파일 이름이 아니라 **`defineCase` 선언**을 문법 트리로 읽는다.
 * 글자로 찾으면 절차 제목에 「tcId: 'X'」 만 적어도 케이스가 있는 것으로 쳐 대조를 넘는다 (2026-09-30 코드 검토).
 * 프로시저 파일은 선언한 케이스마다 센다 — 그 tcId 를 선언한 프로시저 파일이 있으면 덮은 것이다 (작성 §3.6 「★ 테스트 프로시저 작성」 「관문」 0)
 */
export function tcId들(글들: string[]): Set<string> {
  return new Set(글들.flatMap((글) => 케이스조각들(글).map((c) => c.tcId)));
}

/**
 * 「요구사항」 표에서 `기대`(차례 → tcId)가 있는 줄의 tcId 칸만 고쳐 쓴다 — 번호 명령(`npm run ledger:number`)이 부른다.
 * 다른 칸 · 다른 절(미확정 · 보류 표도 tcId 칸이 있다) · 줄 끝 `\r` · 칸의 백틱은 그대로 둔다
 */
export function 표번호채우기(표글: string, 기대: Map<number, string>): string {
  return 칸채우기(표글, '요구사항', 'tcId', 기대);
}

/**
 * 요구 줄이 테스트로 덮는 번호. 오류 추정 · 버튼 반응 줄의 첫 번호는 화면을 잡으려고 적은 요구라 그 테스트가 확인하지 않는다 — 뺀다.
 * 뒤 번호(그 결과를 올린 확인 필요 항목)는 덮는다. 지도 ① 과 원장 대조가 이 함수 하나로 센다 (작성 §3.6 「오류 추정」 · PRD-F9-08).
 * 번호가 하나뿐이면(확인 필요 항목을 못 적은 줄) 그대로 센다 — 빼면 케이스가 지도 밖이 돼 화면 값 케이스가 확정으로 돈다
 */
export function 덮는번호들(출처: string): string[] {
  const 번호들 = 번호찾기(출처).번호들;
  return 화면잡이줄인가(출처) && 번호들.length > 1 ? 번호들.slice(1) : 번호들;
}

/** 「요구사항」 표 줄을 칸 계산 재료로 — 차례는 표읽기 차례다. 「항목」 열(그 줄이 덮는 설계 항목 번호)이 없거나 빈 옛 표는 키를 안 싣는다 */
export function 요구줄들(표글: string): (표줄 & { 항목?: string })[] {
  return 표읽기(표글, '요구사항').map((행, 차례) => {
    const 항목 = (행['항목'] ?? '').trim();
    return { 차례, 출처: 행['출처'] ?? '', 축: (행['축'] ?? '').trim(), tcId: 백틱벗기기(행['tcId'] ?? ''), ...(항목 === '' ? {} : { 항목 }) };
  });
}

/**
 * 원장을 표와 비교한다.
 * `있는케이스` — 올릴 트리에 실제로 있는 tcId. 주면 요구 줄의 tcId 파일이 있어야 덮은 것으로 친다(자식이 쓴 표만 믿지 않는다).
 * `에이전트` — 참이면 「사람이 뺌」을 형식 오류로 친다. 작성 에이전트의 자식은 사람 결정을 대신 못 한다
 */
export function 원장대조(
  원장: 원장항목[],
  표글: string,
  // 에이전트 — 참이면 「사람이 뺌」을 형식 오류로 친다. 단 사람이뺌(기준(main) 표에 이미 있던 번호)의 줄은 인정한다 — 사람의 결정이다 (2026-09-30 게이트 1)
  // 다음요청 — 기준 표에 있던 「다음 요청」 번호. 칸재료 — 주면(에이전트) 요구 줄 tcId 를 칸 번호와 비교한다 (2026-10-04 게이트 1)
  선택: { 있는케이스?: Set<string>; 에이전트: boolean; 사람이뺌?: Set<string>; 다음요청?: Set<string>; 제거함?: Set<string>; 칸재료?: 칸재료 | null },
): 대조결과 {
  const 형식오류: string[] = [];
  const 케이스로 = new Map<string, Set<string>>();
  const 제외로 = new Map<string, 제외종류>();
  const 역할로 = new Map<string, string>();
  const 표번호 = new Set<string>();
  const 기능으로 = new Set<string>();
  const UI로 = new Set<string>();

  for (const 행 of 표읽기(표글, '요구사항')) {
    const 번호들 = 번호찾기(행['출처'] ?? '').번호들;
    번호들.forEach((b) => 표번호.add(b));
    if (번호들.length > 출처상한) {
      형식오류.push(`요구 줄 출처 칸에 번호가 ${String(번호들.length)}개다 — ${String(출처상한)}개까지`);
      continue;
    }
    // 사람이 반영 때 뺀 보류 — 빠짐으로 안 센다. 역할이 적혔으면 계정 미등록, 없으면(판정 불가) 사람이 뺌. 에이전트는 기준 표에 있던 번호만 인정한다 (작성 §3.6 「★ 역할별 계정」)
    const 제거 = 제거함읽기(행);
    if (제거 !== null) {
      for (const b of 번호들) {
        if (선택.에이전트 && !(선택.제거함?.has(b) ?? false)) continue;
        제외로.set(b, 제거.역할 === null ? '사람이 뺌' : '계정 미등록');
        if (제거.역할 !== null) 역할로.set(b, 제거.역할);
      }
      continue;
    }
    // 백틱을 벗긴다 — 번호 명령 · 칸 대조와 같은 글로 본다(사람 표는 tcId 를 백틱으로 감싼다)
    const tcId = 백틱벗기기(행['tcId'] ?? '');
    if (!tcId형태.test(tcId)) continue;
    if (선택.있는케이스 !== undefined && !선택.있는케이스.has(tcId)) {
      형식오류.push(`요구 줄의 tcId ${tcId} 케이스 파일이 없다`);
      continue;
    }
    // 종류는 tcId 에서만 읽는다 — 옛 형태는 기능으로 본다 (작성 §3.6). 축 칸은 자식이 쓴 글이라 믿지 않는다
    const UI줄 = tcId종류(tcId) === 'UI';
    for (const b of 덮는번호들(행['출처'] ?? '')) {
      케이스로.set(b, (케이스로.get(b) ?? new Set<string>()).add(tcId));
      (UI줄 ? UI로 : 기능으로).add(b);
    }
  }

  for (const 행 of 표읽기(표글, '제외')) {
    const 요구 = 행['요구'] ?? '';
    const 종류 = (행['종류'] ?? '').trim();
    const 번호들 = 번호찾기(요구).번호들;
    번호들.forEach((b) => 표번호.add(b));
    const 틀림 = (이유: string) => 형식오류.push(`제외 줄 「${요구}」 — ${이유}`);
    if (/[~～]/.test(요구)) {
      틀림('범위는 못 쓴다');
      continue;
    }
    if (번호들.length !== 1) {
      틀림('한 줄에 번호 하나');
      continue;
    }
    if (!(제외종류 as readonly string[]).includes(종류)) {
      틀림(`모르는 종류 「${종류}」`);
      continue;
    }
    if (종류 === '사람이 뺌' && 선택.에이전트 && !(선택.사람이뺌?.has(번호들[0] ?? '') ?? false)) {
      틀림('「사람이 뺌」은 사람 세션만 쓴다');
      continue;
    }
    // 범위는 AI 가 줄이지 않는다 — 1차 MKT 가 「필수를 먼저 덮었다」며 9개를 뺐다 (작성 §3.6 원장 표 「제외 종류」)
    if (종류 === '다음 요청' && 선택.에이전트 && !(선택.다음요청?.has(번호들[0] ?? '') ?? false)) {
      틀림('「다음 요청」은 작성 에이전트가 새로 못 쓴다');
      continue;
    }
    if (종류 === '만들 수 없는 응답' && !(번호들[0] ?? '').startsWith('API ')) {
      틀림('「만들 수 없는 응답」은 API 줄에만 쓴다');
      continue;
    }
    if ((행['사유'] ?? '').trim() === '') {
      틀림('사유가 비었다');
      continue;
    }
    if (종류 === '환경 한계' && !환경한계.some((h) => new RegExp(`^${h} — \\S`).test((행['사유'] ?? '').trim()))) {
      틀림(`「환경 한계」 사유는 「<${환경한계.join(' · ')}> — <한 문장>」 형태다`);
      continue;
    }
    if (종류 === '테스트 가치 없음' && !/^겪는 것 없음 — \S/.test((행['사유'] ?? '').trim())) {
      틀림('「테스트 가치 없음」 사유는 「겪는 것 없음 — <한 문장>」 형태다');
      continue;
    }
    제외로.set(번호들[0] ?? '', 종류 as 제외종류);
    if (종류 === '계정 미등록') 역할로.set(번호들[0] ?? '', (행['사유'] ?? '').trim());
  }

  const 원장번호 = new Set(원장.map((h) => h.번호));
  const 빠짐 = 원장.map((h) => h.번호).filter((b) => !케이스로.has(b) && !제외로.has(b));
  const 밖 = [...표번호].filter((b) => !원장번호.has(b));
  const 제외번호 = new Map([...제외로].filter(([b]) => 원장번호.has(b) && !케이스로.has(b)));
  const 제외셈: Partial<Record<제외종류, number>> = {};
  for (const 종류 of 제외번호.values()) 제외셈[종류] = (제외셈[종류] ?? 0) + 1;
  const 계정보류 = new Map([...제외번호].filter(([, 종류]) => 종류 === '계정 미등록').map(([b]): [string, string] => [b, 역할로.get(b) ?? '']));
  const 칸어긋남: string[] = [];
  let 칸알림: string[] = [];
  if (선택.에이전트 && 선택.칸재료 != null) {
    const 줄들 = 요구줄들(표글);
    const 칸 = 칸번호(원장, 줄들, 선택.칸재료);
    칸어긋남.push(...칸.어긋남);
    for (const 줄 of 줄들) {
      const 기대 = 칸.기대.get(줄.차례);
      if (기대 !== undefined && 줄.tcId !== 기대) 칸어긋남.push(`요구 줄 ${String(줄.차례 + 1)} tcId ${줄.tcId === '' ? '(빈칸)' : 줄.tcId} — 칸 번호 ${기대}`);
    }
    칸알림 = 칸.알림;
  }
  const 덮음 = new Map<string, Set<string>>();
  for (const { 번호 } of 원장) {
    const 덮은것 = 케이스로.get(번호);
    if (덮은것 !== undefined) 덮음.set(번호, 덮은것);
  }
  return {
    빠짐,
    형식오류,
    경고: 밖.length > 0 ? [`원장에 없는 번호가 표에 있다 — ${밖.join(' · ')}`] : [],
    셈: {
      총: 원장.length,
      케이스: 원장.filter((h) => 케이스로.has(h.번호)).length,
      제외: 제외셈,
      빠짐: 빠짐.length,
    },
    덮음,
    제외번호,
    계정보류,
    UI만: 원장.map((h) => h.번호).filter((b) => 케이스로.has(b) && !기능으로.has(b)),
    종류: { 기능: 원장.filter((h) => 기능으로.has(h.번호)).length, UI: 원장.filter((h) => UI로.has(h.번호)).length },
    칸어긋남,
    칸알림,
  };
}

/**
 * 표의 「제외」에서 「사람이 뺌」 번호만. 에이전트가 기준(main) 표에서 뽑아 들고 대조에 넘긴다 —
 * 사람이 병합 뒤 적은 결정을 다음 실행이 형식 오류 · 빠짐으로 세지 않게. 한 줄에 번호 하나가 아닌 줄은 뺀다(대조가 형식 오류로 본다)
 */
export function 사람이뺀번호(표글: string): Set<string> {
  return 제외번호들(표글, '사람이 뺌');
}

/** 표의 「제외」에서 그 종류 번호만 — 에이전트가 기준 표에서 뽑는다. 한 줄에 번호 하나가 아닌 줄은 뺀다 */
export function 제외번호들(표글: string, 종류: 제외종류): Set<string> {
  const 번호들 = 표읽기(표글, '제외')
    .filter((행) => (행['종류'] ?? '').trim() === 종류)
    .map((행) => 번호찾기(행['요구'] ?? '').번호들)
    .filter((b) => b.length === 1);
  return new Set(번호들.map((b) => b[0] ?? ''));
}

/** PR 본문 머리에 싣는 셈 한 줄 — 에이전트가 센 것이다(자식 요약을 믿지 않는다) */
export function 셈글(셈: 셈, 가족: Record<string, number>): string {
  const 제외수 = Object.values(셈.제외).reduce((a, n) => a + (n ?? 0), 0);
  const 종류별 = Object.entries(셈.제외)
    .map(([k, n]) => `${k} ${String(n)}`)
    .join(' · ');
  const 가족글 = Object.entries(가족)
    .map(([k, n]) => `${k} ${String(n)}`)
    .join(' · ');
  return `원장: 요구 ${String(셈.총)} → 케이스 ${String(셈.케이스)} · 제외 ${String(제외수)}${종류별 === '' ? '' : `(${종류별})`} · 빠짐 ${String(셈.빠짐)}${가족글 === '' ? '' : ` · 번호 가족 ${가족글}`}`;
}

/** 「설계 거절」 표 줄 — 모든 칸이 빈 행은 표 틀의 빈 예시라 형식 오류로 넘기지 않는다 */
export function 설계거절행들(표글: string): Record<string, string>[] {
  return 표읽기(표글, '설계 거절').filter((행) => Object.values(행).some((v) => v !== ''));
}
