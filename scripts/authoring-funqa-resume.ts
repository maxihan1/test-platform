// fun QA 이어서 측정 — 앞 측정이 작업 폴더에 남긴 규칙 확인 결과(배움) · 맵 결과를 다시 쓴다. 앞 단계를 다시 하면 뒤 단계 결과를 지운다 (도메인/게임-플레이 "fun QA 작성" "이어서 측정" · #16824)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import type { 시뮬배움 } from '../apps/admin/src/authoring/funQaSim.js';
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
