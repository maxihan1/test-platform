// fun QA 이어서 측정 — 앞 측정이 작업 폴더에 남긴 규칙 확인 결과(배움) · 맵 결과를 다시 쓴다. 앞 단계를 다시 하면 뒤 단계 결과를 지운다 (도메인/게임-플레이 "fun QA 작성" "이어서 측정" · #16824)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import type { 시뮬배움 } from '../apps/admin/src/authoring/funQaSim.js';
import { 규칙확인값 } from './authoring-funqa-check.js';
import { 설계폴더, 읽기 } from './authoring-funqa-design.js';
import { type 맵결과, 결과파일 } from './authoring-funqa-sim.js';

export const 배움파일 = (자료: string): string => join(자료, 설계폴더, '확인', '배움.json');

/** 그 설계로 낸 뒤 단계 결과를 지운다 — 엔진 설계를 다시 하면 배움 · 맵 결과를, 규칙 확인을 다시 하면 맵 결과만(도우미 실력이 바뀐다) */
export function 뒤결과지우기(자료: string, 배움도: boolean): void {
  rmSync(join(자료, 설계폴더, '결과'), { recursive: true, force: true });
  if (배움도) rmSync(배움파일(자료), { force: true });
}

/** 앞 측정의 배움 — 자식 계정 폴더라 모양만 본다. 칸 값은 리포트 검사가 본다 */
export function 앞배움(자료: string): 시뮬배움 | null {
  const v = 읽기<Partial<Record<keyof 시뮬배움, unknown>>>(배움파일(자료));
  return v !== null && typeof v === 'object' && ['rules', 'hand', 'maps', 'reference'].every((k) => Array.isArray(v[k as keyof 시뮬배움])) ? (v as 시뮬배움) : null;
}

export function 배움쓰기(자료: string, 배움: 시뮬배움): void {
  mkdirSync(dirname(배움파일(자료)), { recursive: true });
  writeFileSync(배움파일(자료), JSON.stringify(배움));
}

/** 아직 결과가 없는 맵 — 시뮬 프로세스는 다 실행한 뒤에만 결과를 쓰니 읽히면 완료된 맵이다. 쓰다 끊긴 파일은 JSON 이 아니라 다시 실행한다 */
export const 남은맵 = (자료: string, 맵들: readonly string[]): string[] => 맵들.filter((m) => 읽기<맵결과>(결과파일(자료, m)) === null);

/**
 * 시뮬레이션할 맵 — 배움 파일에서 엔진 싱크가 문턱 미만인 맵을 뺀다(결정 51). 엔진이 그 맵 실제 플레이를 재현하지 못하면 시뮬이 고른 작전 · 예상 클리어율을 믿을 수 없다.
 * 싱크를 재지 못한 맵(측정을 못 함 · Windows 아님 · 실제 플레이 끔)과 배움 파일이 없는 측정은 그대로 시뮬레이션한다. 흐름 · 결과 검사(자식 프로세스) · 이어서 측정이 같은 기준을 쓰게 파일에서 읽는다
 */
export function 시뮬할맵(자료: string, 맵들: readonly string[]): string[] {
  const 미달 = 미달싱크(자료);
  return 맵들.filter((맵) => !미달.has(맵));
}

const 미달싱크 = (자료: string): Map<string, number> =>
  new Map((앞배움(자료)?.maps ?? []).flatMap((m) => (m.sync !== null && m.sync < 규칙확인값.문턱 ? [[m.map, m.sync] as const] : [])));

/** 이어서 측정이 앞 배움을 다시 쓸 때 알림에 붙일 글 — 규칙 확인을 건너뛰어 빠진 맵 알림이 이번 요청에 없어서다. 뺄 맵이 없으면 빈 글 */
export function 뺀맵알림(자료: string, 맵들: readonly string[]): string {
  const 미달 = 미달싱크(자료);
  const 뺀 = 맵들.flatMap((맵) => (미달.has(맵) ? [`${맵} ${Math.round(미달.get(맵)! * 100)}%`] : []));
  return 뺀.length === 0 ? '' : ` · 엔진 싱크가 ${규칙확인값.문턱 * 100}% 미만이라 시뮬레이션 · 실제 플레이를 하지 않는 맵: ${뺀.join(' · ')}`;
}
