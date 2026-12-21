// 칸 번호 — 요구사항 표 줄마다 칸(요구 · 종류 · 축 · 상태)과 그 줄이 가져야 할 tcId 를 정하는 순수 함수
// AI 대신 코드가 정한다 — 같은 기획서를 여러 번 돌려도 같은 요구는 같은 칸 · 같은 번호가 되게 (도메인/작성 §3.6 「★ 원장」 「칸과 번호」).
// 표 글은 모른다 — 읽기는 authoring-ledger-check.ts 가 하고 읽은 줄을 넘긴다(거꾸로 import 하면 순환이 생긴다)

import { TCID, tcId종류, 번호열쇠, 게임시나리오인가 } from '../apps/admin/src/catalog/rules.js';
import { 번호열머리 } from './authoring-conflicts-apply.js';
import { 번호찾기 } from './authoring-ledger.js';
import { type 원장자리, 기능자리들 } from './authoring-slots-fn.js';
import { 영역번호매기기, 영역찾기 } from './authoring-slots-area.js';
import { 옛번호매기기 } from './authoring-slots-legacy.js';
import { type 상태, type 축, 미션표시, 버튼반응표시, 상태차례, 오류추정항목, 오류추정항목들, 줄상태, 표시뒤, 축차례 } from './authoring-slots-mark.js';

// 다른 파일이 여기서 가져다 쓰는 표시 판정 — 옮긴 뒤에도 주소가 그대로다
export { 오류추정줄인가, 줄상태, 화면잡이줄인가 } from './authoring-slots-mark.js';

/** 한 케이스(덩이)에 줄 몇 개까지 — R5 의 확인 10문장과 같은 값 */
export const 칸줄상한 = 10;

export interface 표줄 {
  /** 요구사항 표 안 줄 차례(0부터) */
  차례: number;
  출처: string;
  축: string;
  /** 백틱을 벗긴 글 */
  tcId: string;
  /** 줄이 덮는 설계 항목 번호(`N1` · `B2` · `E1`). 정상 · 경계 · 예외 줄만 적고 UI · 미션 · 오류 추정 · 버튼 반응 줄과 옛 표는 빈다 (작성 §3.6 「커버리지 항목」) */
  항목?: string;
}

export interface 칸재료 {
  접두사: string;
  기준줄: string[];
  칸: Record<string, string>;
  /** 옛 표 줄의 tcId 후보 — 칸 열쇠 → 고를 차례의 tcId 들. 옛 표가 아니면 없다 (PRD-F3-03) */
  옛칸?: Record<string, string[]>;
  쓰인: string[];
  /** 기능 고정 자리를 세 칸씩 잡나 — 원장 사본을 처음 만들 때 정한다. 작성 중 항목이 붙어 333개를 넘어도 이미 매긴 번호가 안 바뀌게(spec-review) */
  기능셋씩?: boolean;
  /** 영역 번호(`CGP-FN-PLANT-012`)로 매기는 애플리케이션인가 — 원장 사본을 처음 만들 때 정한다(작성 §3.6 「영역 번호」 「언제 갈아타나」) */
  영역번호?: true;
  /** 기준 design.json 의 지문과 달라 다시 설계된 요구 — 항목 번호가 다시 매겨져 그 요구의 항목 칸은 물려받지 않는다 */
  바뀐요구?: string[];
  /** 요구 번호 → 영역 코드 — 이번 트리의 얼린 설계에서 번호를 매길 때마다 싣는다(`재료에영역싣기`). 사본에는 없다 */
  요구영역?: Record<string, string>;
}

export interface 칸결과 {
  /** 차례 → 그 줄이 가져야 할 tcId */
  기대: Map<number, string>;
  어긋남: string[];
  알림: string[];
}

type 갈래 = 'UI' | 'FN' | 'GS';
// 문단 모드 번호는 글 속 자리일 뿐이라 개정판에서 엉뚱한 문단이 물려받는다 — 번호 모드 요구만 물려받는다
const 문단번호 = /^P\d*-\d+$/;

/** tcId 의 종류 — 규칙 쪽 `tcId종류` 는 GS 를 기능으로 센다. 번호열이 따로라 여기서는 가른다 */
const tcId갈래 = (tcId: string): 갈래 => (게임시나리오인가(tcId) ? 'GS' : tcId종류(tcId));
const 축인가 = (글: string): 글 is 축 => (축차례 as readonly string[]).includes(글);
const 제거한줄 = (줄: 표줄) => 줄.tcId.startsWith('제거함(');

/** 기준(main) 표 줄을 알아보는 열쇠 — 출처의 빈칸 수가 달라도 같은 줄이다. 축이 들어야 축만 바꾼 줄이 기준 줄로 검사를 비켜 가지 않는다 */
export function 기준줄열쇠(줄: Pick<표줄, 'tcId' | '축' | '출처'>): string {
  return `${줄.tcId}|${줄.축.trim()}|${줄.출처.trim().replace(/\s+/g, ' ')}`;
}

export interface 덩이 {
  /** `${요구}|${갈래}|${축}|${상태}#${번째}` — 오류 추정 · 버튼 반응 칸은 상태 뒤에 `:${항목}`, 설계 항목이 있으면 축 자리에 항목 번호 */
  열쇠: string;
  /** 원장 번호 · 원장 밖 번호 · 번호가 없으면 `#${줄 차례}` */
  요구: string;
  /** 1부터. 원장 밖 요구면 없다 */
  원장차례: number | undefined;
  갈래: 갈래;
  축: 축;
  상태: 상태;
  /** 오류 추정 칸의 점검 목록 항목 · 버튼 반응 칸의 화면 이름. 다른 상태는 빈 글 */
  항목: string;
  /** 줄이 덮는 설계 항목 번호. 항목 칸이 아니면 빈 글 */
  설계항목: string;
  /** 한 칸 안 몇째 덩이(0부터) */
  번째: number;
  줄들: 표줄[];
}

// 칸 차례 — 원장 요구(원장 차례) → 원장 밖 번호(글자 차례) → 번호 없는 줄(표 차례)
const 무리 = (d: 덩이) => (d.원장차례 !== undefined ? 0 : d.요구.startsWith('#') ? 2 : 1);
const 무리안차례 = (d: 덩이) => d.원장차례 ?? (d.요구.startsWith('#') ? Number(d.요구.slice(1)) : 0);
const 글차례 = (가: string, 나: string) => (가 < 나 ? -1 : 가 > 나 ? 1 : 0);
const 항목차례 = (항목: string) => {
  const i = 오류추정항목들.indexOf(항목);
  return i === -1 ? 오류추정항목들.length : i;
};
// 항목 번호는 축 글자 뒤 숫자 차례다(B2 < B10). 빈 글은 맨 앞
const 항목수 = (항목: string) => Number(항목.slice(1)) || 0;
const 칸차례 = (가: 덩이, 나: 덩이) =>
  무리(가) - 무리(나) ||
  무리안차례(가) - 무리안차례(나) ||
  글차례(가.요구, 나.요구) ||
  축차례.indexOf(가.축) - 축차례.indexOf(나.축) ||
  항목수(가.설계항목) - 항목수(나.설계항목) ||
  상태차례.indexOf(가.상태) - 상태차례.indexOf(나.상태) ||
  항목차례(가.항목) - 항목차례(나.항목) ||
  글차례(가.항목, 나.항목) ||
  가.번째 - 나.번째;

/** 줄들을 칸 · 덩이로 묶어 칸 차례로 돌려준다. 축이 넷 밖인 줄은 어긋남에 싣고 뺀다 */
function 덩이로묶기(줄들: 표줄[], 원장번호들: string[], 어긋남: string[], 확인필요: ReadonlySet<string> = new Set()): 덩이[] {
  const 원장차례 = new Map<string, number>();
  원장번호들.forEach((번호, i) => {
    if (!원장차례.has(번호)) 원장차례.set(번호, i + 1);
  });
  const 칸들 = new Map<string, Omit<덩이, '열쇠' | '번째'>>();
  for (const 줄 of [...줄들].sort((가, 나) => 가.차례 - 나.차례)) {
    const 축 = 줄.축.trim();
    if (!축인가(축)) {
      어긋남.push(`요구 줄 ${줄.차례 + 1} 축 「${축}」 — UI · 정상 · 경계 · 예외 · 미션 중 하나가 아니다`);
      continue;
    }
    // 미션 줄 — 요구 번호가 아니라 미션이 칸이다. 같은 미션의 줄 여럿이 한 케이스라 줄 수 상한 · 요구 하나 규칙을 안 건다(한 줄이 규칙 하나)
    if (축 === '미션') {
      const 미션 = 미션표시.exec(줄.출처)?.[1];
      if (미션 === undefined) {
        어긋남.push(`요구 줄 ${줄.차례 + 1} 미션 줄 출처에 「미션 M01」 형태가 없다`);
        continue;
      }
      const 열쇠 = `${미션}|GS|미션|정식`;
      const 한칸 = 칸들.get(열쇠) ?? { 요구: 미션, 원장차례: undefined, 갈래: 'GS' as const, 축, 상태: '정식' as const, 항목: '', 설계항목: '', 줄들: [] };
      한칸.줄들.push(줄);
      칸들.set(열쇠, 한칸);
      continue;
    }
    // 버튼 반응은 누른 직후 반응만 보는 UI 케이스다 — 기능 축에 달면 기능 번호열을 먹는다. 보류가 같이 적혀도 그렇다
    const 버튼줄 = 버튼반응표시.test(줄.출처);
    if (버튼줄 && 축 !== 'UI') {
      어긋남.push(`요구 줄 ${줄.차례 + 1} 버튼 반응 줄의 축 「${축}」 — UI 여야 한다`);
      continue;
    }
    const 번호들 = 번호찾기(줄.출처).번호들;
    let 앞: { 요구: string; 원장차례: number } | undefined;
    // 버튼 반응 줄은 첫 번호가 화면을 잡는 요구다 — 뒤 번호(반응을 적은 요구)가 원장에서 더 앞이어도 한 화면이 한 칸이게
    for (const 번호 of 버튼줄 ? 번호들.slice(0, 1) : 번호들) {
      const i = 원장차례.get(번호);
      if (i !== undefined && (앞 === undefined || i < 앞.원장차례)) 앞 = { 요구: 번호, 원장차례: i };
    }
    const 요구 = 앞?.요구 ?? 번호들[0] ?? `#${줄.차례}`;
    const 갈래: 갈래 = 축 === 'UI' ? 'UI' : 'FN';
    const 상태 = 줄상태(줄.출처);
    // 정식 줄에 요구가 둘이면 AI 가 케이스를 묶은 것이다 — R1 이 543줄 중 355줄에 앞 요구 번호를 붙여 케이스가 176 · 482 로 갈렸다(PRD-F9-10).
    // 확인 필요 항목 번호는 안 센다 — 화면 오류 문구 항목은 그 문구를 확인하는 정식 예외 줄 출처에 더한다(작성 §3.6 「★ 역방향」).
    // API 줄(`API POST /v1/pushes 400`)도 안 센다 — 한 케이스가 기획서 요구 하나와 그 요청이 받는 응답 코드를 같이 덮는다(도메인/API §3.8 「작성」)
    const 원장것 = [...new Set(번호들.filter((번호) => 원장차례.has(번호) && !확인필요.has(번호) && !번호.startsWith('API ')))];
    if (상태 === '정식' && 원장것.length > 1)
      어긋남.push(`요구 줄 ${줄.차례 + 1} 출처에 요구 번호가 둘 이상이다(${원장것.join(' · ')}) — 정식 줄은 요구 하나만 적고 번호마다 줄을 나눈다`);
    // 버튼 반응 칸은 화면 이름이 항목이다(「공통」은 머리 메뉴 · 바닥 링크)
    const 항목칸 = 상태 === '오류추정' || 상태 === '버튼반응';
    const 항목 = 상태 === '오류추정' ? 오류추정항목(줄.출처) : 상태 === '버튼반응' ? 표시뒤(버튼반응표시, 줄.출처) : '';
    // 설계 항목이 적힌 정상 · 경계 · 예외 줄은 항목 번호가 칸이다. 항목 칸(오류 추정 · 버튼 반응)과 항목이 빈 줄은 지금 열쇠 그대로 — 기준 표의 칸재료.칸 열쇠가 바이트까지 같아야 물려받기가 산다
    const 설계항목 = !항목칸 && (축 === '정상' || 축 === '경계' || 축 === '예외') ? (줄.항목 ?? '').trim() : '';
    const 칸열쇠 = 설계항목 !== '' ? `${요구}|${갈래}|${설계항목}|${상태}` : `${요구}|${갈래}|${축}|${상태}${항목칸 ? `:${항목}` : ''}`;
    const 칸 = 칸들.get(칸열쇠) ?? { 요구, 원장차례: 앞?.원장차례, 갈래, 축, 상태, 항목, 설계항목, 줄들: [] };
    칸.줄들.push(줄);
    칸들.set(칸열쇠, 칸);
  }
  const 덩이들: 덩이[] = [];
  for (const [칸열쇠, 칸] of 칸들) {
    const 크기 = 칸.갈래 === 'GS' ? 칸.줄들.length : 칸줄상한;
    for (let 번째 = 0; 번째 * 크기 < 칸.줄들.length; 번째 += 1) {
      const 줄들 = 칸.줄들.slice(번째 * 크기, (번째 + 1) * 크기);
      덩이들.push({ ...칸, 열쇠: `${칸열쇠}#${번째}`, 번째, 줄들 });
    }
  }
  return 덩이들.sort(칸차례);
}

const 물려받는가 = (d: 덩이) => d.갈래 === 'GS' || (d.원장차례 !== undefined && !문단번호.test(d.요구));

/**
 * 기준 표 줄로 칸 재료를 만든다 — (칸, 덩이)마다 덩이 안에서 처음 쓸 만한 tcId. 한 번호를 두 덩이에 주지 않는다.
 * `옛번호` 는 원본 번호 → 그 번호를 근거로 단 표준 기획서 항목 번호들(원장 차례)이다. 표준 기획서 전에 만든 표(옛 표)의 줄은 출처가
 * 원본 번호라 원장 칸이 아니다 — 그 tcId 를 후보 항목들의 같은 칸 후보(`옛칸`)에 쌓고, 칸번호가 원장 차례로 아직 안 준 첫 후보를 준다
 * (작성 §3.6 「★ 표준 기획서」 「기존 서비스」 · PRD-F3-03)
 */
export function 칸재료만들기(
  접두사: string,
  기준줄들: 표줄[],
  쓰인: Iterable<string>,
  원장번호들: string[],
  옛번호: ReadonlyMap<string, readonly string[]> = new Map(),
  /** 영역 번호 여부와 다시 설계된 요구 — `영역재료만들기`(authoring-areas.ts)가 낸다 */
  영역재료?: { 영역번호: boolean; 바뀐요구: readonly string[] },
): 칸재료 {
  const 칸: Record<string, string> = {};
  const 준번호 = new Set<string>();
  const 덩이들 = 덩이로묶기(기준줄들.filter((줄) => !제거한줄(줄)), 원장번호들, []);
  const 줄것 = (d: 덩이) => d.줄들.map((줄) => 줄.tcId).find((t) => TCID.test(t) && tcId갈래(t) === d.갈래 && !준번호.has(번호열쇠(t)));
  for (const d of 덩이들) {
    if (!물려받는가(d)) continue;
    const t = 줄것(d);
    if (t === undefined) continue;
    칸[d.열쇠] = t;
    준번호.add(번호열쇠(t));
  }
  // 옛 표 줄 — 덩이 줄들의 원본 번호 전부로 후보 항목을 찾는다(첫 번호만 보면 뒤 번호만 근거로 단 항목이 못 받는다)
  const 옛칸: Record<string, string[]> = {};
  const 걸린수 = new Map<string, number>();
  for (const d of 덩이들) {
    if (d.원장차례 !== undefined || d.갈래 === 'GS') continue;
    const 원본들 = new Set(d.줄들.flatMap((줄) => 번호찾기(줄.출처).번호들).filter((n) => !문단번호.test(n)));
    const 후보 = new Set([...원본들].flatMap((n) => 옛번호.get(n) ?? []));
    const t = 후보.size === 0 ? undefined : 줄것(d);
    if (t === undefined) continue;
    const 꼬리 = d.열쇠.slice(d.요구.length);
    for (const 번호 of 후보) (옛칸[`${번호}${꼬리}`] ??= []).push(t);
    걸린수.set(t, (걸린수.get(t) ?? 0) + 후보.size);
  }
  // 갈 곳이 적은 번호를 앞에 — 쪼개진 원본의 번호가 다른 원본의 하나뿐인 자리를 먼저 가져가 그 번호를 잃지 않게.
  // ponytail: 탐욕 배정이다. 후보가 얽혀 그래도 잃으면 PR 머리 「새 표에 없음」에 보인다 — 잦으면 이분 매칭으로 바꾼다
  for (const 목록 of Object.values(옛칸)) 목록.sort((가, 나) => (걸린수.get(가) ?? 0) - (걸린수.get(나) ?? 0));
  return {
    접두사,
    // tcId 칸이 「—」인 줄(판정 불가 · 철회)도 기준 줄이다 — 번호 명령이 사람의 줄을 덮어쓰지 않게. 빈칸만 뺀다
    기준줄: 기준줄들.filter((줄) => 줄.tcId !== '').map(기준줄열쇠),
    칸,
    ...(Object.keys(옛칸).length > 0 ? { 옛칸 } : {}),
    쓰인: [...new Set(쓰인)].sort(),
    기능셋씩: 원장번호들.length * 3 <= 999,
    ...(영역재료?.영역번호 === true ? { 영역번호: true as const } : {}),
    ...((영역재료?.바뀐요구.length ?? 0) > 0 ? { 바뀐요구: [...new Set(영역재료?.바뀐요구)].sort() } : {}),
  };
}

/** 줄마다 가져야 할 tcId. 판정은 칸 차례로 해서 줄 배열 순서가 결과를 바꾸지 않는다 */
export function 칸번호(원장: readonly 원장자리[], 줄들: 표줄[], 재료: 칸재료): 칸결과 {
  const 어긋남: string[] = [];
  const 알림: string[] = [];
  const { 접두사 } = 재료;
  const 영역모드 = 재료.영역번호 === true;
  const n = 원장.length;
  const 기능 = 기능자리들(원장, 재료.기능셋씩);
  // 고정 범위 끝 — 이 번호까지는 원장 차례로 정해진 자리다. 세 자리를 넘으면 고정을 접고 칸 차례로 잇는다
  const 끝: Record<갈래, number> = { UI: n, FN: 기능.끝, GS: 0 };
  for (const 갈래 of ['UI', 'FN'] as const) {
    if (영역모드 || 끝[갈래] <= 999) continue;
    끝[갈래] = 0;
    알림.push(`번호 상한 — 원장 ${n}개라 ${갈래 === 'UI' ? 'UI' : '기능'} 번호를 칸 차례로 매겼다`);
  }
  const 기준 = new Set(재료.기준줄);
  const 덩이들 = 덩이로묶기(
    줄들.filter((줄) => !제거한줄(줄) && !기준.has(기준줄열쇠(줄))),
    원장.map((h) => h.번호),
    어긋남,
    new Set(원장.filter((h) => h.확인필요).map((h) => h.번호)),
  );
  // 옛 형태 P-004 와 P-FN-004 는 한 번호 — 같은 숫자를 두 번 쓰면 실행 이력이 섞인다
  const 잡힌 = new Set(재료.쓰인.map(번호열쇠));
  const 번호 = new Map<덩이, string>();
  const 정하기 = (d: 덩이, tcId: string) => {
    번호.set(d, tcId);
    잡힌.add(번호열쇠(tcId));
  };
  const 바뀐 = new Set(재료.바뀐요구);
  // 항목 번호는 정리가 다시 매기므로 다시 설계된 요구의 항목 칸은 물려받지 않는다. 영역이 다른 번호도 안 받는다(옛 형태는 영역이 없어 그대로 받는다)
  const 물려줄만한가 = (d: 덩이, tcId: string) =>
    !(d.설계항목 !== '' && 바뀐.has(d.요구)) && !(영역모드 && 번호열머리(tcId)?.영역 !== undefined && 번호열머리(tcId)?.영역 !== 영역찾기(d, 재료.요구영역));
  // 판정 차례가 결과를 바꾸지 않게 — 물려받기 · 고정을 모든 덩이에 먼저, 그다음 유지, 마지막에 새 번호
  for (const d of 덩이들) {
    const 물려 = 재료.칸[d.열쇠];
    if (물려받는가(d) && 물려 !== undefined && 물려줄만한가(d, 물려)) 정하기(d, 물려);
  }
  // 옛 표 번호는 후보 칸 여럿에 걸려 있다 — 칸 차례(원장 차례)로 아직 안 준 첫 후보를 받는다. 원장 칸 물려받기가 먼저다
  const 준 = new Set([...번호.values()].map(번호열쇠));
  for (const d of 덩이들) {
    if (번호.has(d) || !물려받는가(d)) continue;
    const 옛 = 재료.옛칸?.[d.열쇠]?.find((t) => !준.has(번호열쇠(t)));
    if (옛 === undefined) continue;
    정하기(d, 옛);
    준.add(번호열쇠(옛));
  }
  const 기대만들기 = () => {
    const 기대 = new Map<number, string>();
    for (const [d, tcId] of 번호) for (const 줄 of d.줄들) 기대.set(줄.차례, tcId);
    return 기대;
  };
  // 영역 번호는 고정 자리 셈을 안 쓴다 — 지금 표 유지 · 쓰인 번호 재사용 금지 · 영역 끝 번호 다음(authoring-slots-area.ts)
  if (영역모드) {
    영역번호매기기(덩이들, 번호, 정하기, 잡힌, 재료, tcId갈래, 어긋남, 알림);
    return { 기대: 기대만들기(), 어긋남, 알림 };
  }
  옛번호매기기(덩이들, 번호, 정하기, 잡힌, { 접두사, 원장, 기능, 끝 }, tcId갈래, 어긋남);
  return { 기대: 기대만들기(), 어긋남, 알림 };
}
