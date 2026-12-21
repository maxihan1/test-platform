// 케이스 영역 목록 흐름 — 영역 번호 여부 판정 · 번호 매길 재료 · 끝 보고의 result.caseAreas · PR 머리 `영역:` 줄을 만드는 순수 함수 (도메인/작성 §3.6 「영역 번호」)
// 영역 목록은 서비스 설정(service.case_areas)이 정본이고 여기서는 이번 작성이 더할 영역만 정한다. 서버는 병합 때 그대로 저장한다

import { join } from 'node:path';

import { 지문얻기, type 검사원장항목 } from './authoring-design-ai-check.js';
import { 얼린파일경로, 얼린파일읽기 } from './authoring-design-ai-io.js';
import { 영역금지, 영역형태, type 얼린설계 } from './authoring-design-ai-types.js';
import { 테스트고침읽기, 화면이맞음읽기 } from './authoring-apply.js';
import type { 보고손 } from './authoring-io.js';
import { 안전히읽기 } from './authoring-old-table.js';
import type { 칸재료 } from './authoring-slots.js';

export interface 영역줄 {
  code: string;
  name: string;
}

// 서버 영역 목록 상한과 같다(apps/admin/src/prd/caseAreasMerge.ts) — 거기는 db 를 끌고 와 스크립트가 못 가져다 쓴다
export const 영역상한 = 50;
/** 자식이 새 영역의 이름을 적는 파일 — 자료 폴더 기준. `[{ "code": "PLANT", "name": "식물" }]` */
export const 영역목록파일 = join('out', 'case-areas.json');

/** 서버 끝내기 검사(`영역목록읽기`)와 같은 규칙 — 코드 형식 · 이름 1~40자 · 50줄 · 코드 겹침 없음. 틀리면 서버가 목록을 통째로 거절한다 */
export function 영역목록읽기(원문: unknown): { 목록: 영역줄[]; 오류: string[] } {
  if (!Array.isArray(원문)) return { 목록: [], 오류: ['영역 목록은 [{ "code", "name" }] 목록이다'] };
  const 오류: string[] = [];
  if (원문.length > 영역상한) 오류.push(`영역 목록이 ${String(영역상한)}줄을 넘는다(${String(원문.length)}줄)`);
  const 본 = new Set<string>();
  const 목록: 영역줄[] = [];
  for (const x of 원문) {
    const { code, name } = (typeof x === 'object' && x !== null ? x : {}) as { code?: unknown; name?: unknown };
    const 이름 = typeof name === 'string' ? name.trim() : '';
    if (typeof code !== 'string' || !영역형태.test(code) || (영역금지 as readonly string[]).includes(code)) {
      오류.push(`영역 코드 「${String(code)}」 는 영문 대문자 · 숫자 2~8자이고 ${영역금지.join(' · ')} 는 못 쓴다`);
    } else if (본.has(code)) 오류.push(`영역 코드 ${code} 가 겹친다`);
    else if (이름.length < 1 || 이름.length > 40) 오류.push(`영역 ${code} 의 이름은 1~40자다`);
    else {
      본.add(code);
      목록.push({ code, name: 이름 });
    }
  }
  return { 목록, 오류 };
}

/** 얼린 설계의 요구 번호 → 영역 코드. 영역이 없는 요구는 빠진다 */
export function 설계영역들(설계: 얼린설계 | null): Record<string, string> {
  return Object.fromEntries((설계?.요구 ?? []).flatMap((r) => (r.영역 === undefined ? [] : [[r.번호, r.영역] as const])));
}

/**
 * 영역 번호 애플리케이션인가 · 다시 설계된 요구 — 칸재료만들기의 마지막 인자다.
 * 영역 번호: 영역 목록이 있거나, 기준 design.json 에 영역 코드가 있거나, 영역 목록이 비었고 기준 테스트 폴더에 케이스 파일이 없어 이번에 영역을 정하는 경우
 * (「언제 갈아타나」). 케이스가 있는 옛 애플리케이션은 지금 번호를 그대로 쓴다.
 * 바뀐 요구: 기준 설계에 있는데 지문이 달라진 요구 — 정리가 항목 번호를 다시 매겨 그 요구는 기준 줄 tcId 를 물려받지 않는다
 */
export function 영역재료만들기(입력: {
  기준설계: 얼린설계 | null;
  원장: readonly 검사원장항목[];
  영역목록: readonly 영역줄[];
  기준케이스수: number;
}): { 영역번호: boolean; 바뀐요구: string[] } {
  const 기준 = new Map((입력.기준설계?.요구 ?? []).map((r) => [r.번호, r]));
  return {
    영역번호: 입력.영역목록.length > 0 || [...기준.values()].some((r) => r.영역 !== undefined) || 입력.기준케이스수 === 0,
    바뀐요구: 입력.원장.filter((h) => {
      const 앞 = 기준.get(h.번호);
      return 앞 !== undefined && 앞.지문 !== 지문얻기(h);
    }).map((h) => h.번호),
  };
}

/** 칸번호를 부르기 전에 이번 트리의 얼린 설계에서 요구 영역을 싣는다. 영역 번호가 아니면 그대로 */
export const 재료에영역싣기 = (재료: 칸재료, 설계: 얼린설계 | null): 칸재료 => (재료.영역번호 === true ? { ...재료, 요구영역: 설계영역들(설계) } : 재료);

/**
 * 이번 작성이 끝 보고(result.caseAreas)에 실을 영역 — 얼린 설계가 쓴 코드 가운데 claim 의 영역 목록(기존)에도 main 설계(기준설계)에도 없는 것.
 * main 설계에만 있는 코드(반영 때 50줄 상한에 걸림 · 웹에서 바로 병합)는 이름 없이 코드로 둔다(작성 §3.6 "언제 갈아타나" · AFX D10).
 * 이름은 자식이 낸 목록(이름원문)에서 찾는다. 이름이 없거나 목록 형식이 틀리면 그 영역은 빼고 문제에 싣는다 — 서버는 형식이 틀린 목록을 통째로 거절한다
 */
export function 영역결과(설계: 얼린설계 | null, 이름원문: unknown, 기존: readonly 영역줄[], 기준설계: 얼린설계 | null = null): { 새: 영역줄[]; 문제: string[]; 알림: string[] } {
  const 쓴코드 = [...new Set((설계?.요구 ?? []).flatMap((r) => (r.영역 === undefined ? [] : [r.영역])))];
  const 있음 = new Set([...기존.map((r) => r.code), ...Object.values(설계영역들(기준설계))]);
  const 새코드 = 쓴코드.filter((c) => !있음.has(c));
  if (새코드.length === 0) return { 새: [], 문제: [], 알림: [] };
  const 문제: string[] = [];
  let 이름들: 영역줄[] = [];
  if (이름원문 === undefined) 문제.push(`새 영역 ${새코드.join(' · ')} 의 이름 파일(${영역목록파일})이 없다`);
  else {
    const 읽음 = 영역목록읽기(이름원문);
    문제.push(...읽음.오류.map((m) => `${영역목록파일} — ${m}`));
    이름들 = 읽음.목록;
  }
  // 자식이 적은 차례를 따르고, 이름을 못 찾은 코드는 문제로 남긴다
  const 새 = 이름들.filter((r) => 새코드.includes(r.code));
  if (이름원문 !== undefined) for (const 코드 of 새코드.filter((c) => !새.some((r) => r.code === c))) 문제.push(`새 영역 ${코드} 의 이름이 ${영역목록파일} 에 없다`);
  const 알림 = 기존.length + 새.length > 영역상한 ? [`영역 목록이 ${String(영역상한)}줄을 넘는다 — 병합해도 새 영역을 서비스 설정에 못 더한다`] : [];
  return { 새, 문제, 알림 };
}

/**
 * 트리의 얼린 설계 · 자료 폴더의 이름 파일을 읽어 `영역결과` 를 낸다. 못 읽은 것은 문제로 싣고 영역은 비운다.
 * 영역 번호 애플리케이션이 아니면 영역을 정하지 않는다 — 새 영역이 병합되면 그 애플리케이션이 영역 번호 모드로 넘어간다 (「언제 갈아타나」)
 */
export function 영역결과읽기(트리: string, 접두사: string, 자료: string, 기존: readonly 영역줄[], 영역번호: boolean, 기준설계: 얼린설계 | null = null): { 새: 영역줄[]; 문제: string[]; 알림: string[] } {
  if (!영역번호) return { 새: [], 문제: [], 알림: [] };
  let 설계: 얼린설계 | null;
  try {
    설계 = 얼린파일읽기(얼린파일경로(접두사, join(트리, 'docs', 'cases')));
  } catch (e) {
    return { 새: [], 문제: [e instanceof Error ? e.message : String(e)], 알림: [] };
  }
  let 이름원문: unknown;
  try {
    const 글 = 안전히읽기(join(자료, 영역목록파일));
    이름원문 = 글 === null ? undefined : JSON.parse(글);
  } catch (e) {
    return { 새: [], 문제: [`${영역목록파일} 을 못 읽었다: ${e instanceof Error ? e.message : String(e)}`], 알림: [] };
  }
  return 영역결과(설계, 이름원문, 기존, 기준설계);
}

/** 서버 `끝내기영역맞나` 와 같은 쪽 — 테스트 고침 · 화면이 맞음 작성은 영역을 못 정하고, 실으면 서버가 400 으로 거절해 PR 이 사라진다 */
export const 영역싣나 = (것: { params?: unknown }): boolean => 화면이맞음읽기(것) === undefined && 테스트고침읽기(것) === undefined;

/** 작성이 DONE 으로 끝날 때 result.caseAreas 를 싣는 손 — 새 영역이 없거나 다른 끝이면 그대로다 */
export function 영역싣는손(손: 보고손, 새영역: () => 영역줄[]): 보고손 {
  return {
    ...손,
    끝내기: (몸) => {
      const 들 = 새영역();
      if (몸.status !== 'DONE' || 들.length === 0) return 손.끝내기(몸);
      const 결과 = typeof 몸.result === 'object' && 몸.result !== null ? (몸.result as Record<string, unknown>) : {};
      return 손.끝내기({ ...몸, result: { ...결과, caseAreas: 들 } });
    },
  };
}

const 머리줄상한 = 20;

/**
 * PR 머리 맨 위 `영역:` 줄. 새 영역이 있으면 그 목록(사람이 병합 전에 보는 것), 영역 번호인데 새 영역이 없으면 개수, 영역 번호가 아니면 줄이 없다
 */
export function 영역머리줄(영역번호: boolean, 기존: readonly 영역줄[], 새: readonly 영역줄[]): string | null {
  if (새.length > 0) {
    const 목록 = 새.slice(0, 머리줄상한).map((r) => `${r.code} ${r.name}`).join(' · ');
    return `영역: ${목록}${새.length > 머리줄상한 ? ` 외 ${String(새.length - 머리줄상한)}개` : ''}(새로 ${String(새.length)})`;
  }
  return 영역번호 ? `영역: 그대로 ${String(기존.length)}개` : null;
}
