// 게임 맵 훑기 파일 — authoring-game-nav.ts 가 남기고 길찾기 격자(authoring-game-path.ts)와 시뮬 계산이 읽는다(둘이 서로를 가져오지 않게 떼어 냈다) (도메인/게임 §3.10 「맵 파악」)
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

type 점 = readonly [number, number];

/** 못 심는 곳 하나 — 돌린 상자(중심 · 반 변 · y 축 각도) 또는 원 */
export type 막음모양 = { 중심: 점; 반: 점; 각: number } | { 중심: 점; 반지름: number };
/** 자료 폴더에 남기는 맵 훑기 — 열림 · 막힘은 칸 번호(i, j · 칸크기 단위), 끊김이면 다 못 물은 것(나머지는 모름으로 둔다) */
/** 풀림 — 묻는 동안 멈춤이 풀렸거나 캐릭터가 옮겨진 때(몇 번째 물음 · 초 · 그때 캐릭터 자리 x,y,z · 멈춤이 그대로였나) */
export interface 맵훑기 { 곳: string; 칸크기: number; 열림: Array<[number, number]>; 막힘: Array<[number, number]>; 끊김: boolean; 못심음: 막음모양[]; 캐릭터: string; 때: string; 풀림?: Array<{ 물은수: number; 초: number; 자리: readonly number[]; 멈춤: boolean }> }

/** 곳 열쇠를 파일 이름으로 — 바꾼 글자가 겹쳐도(stage:1 · stage 1) 다른 파일이 되게 열쇠 해시를 붙인다 */
export const 훑기파일 = (자료: string, 곳: string): string => join(자료, 'game-nav', `${곳.replace(/[^\p{L}\p{N}_-]+/gu, '_')}-${createHash('sha256').update(곳).digest('hex').slice(0, 8)}.json`);

/** 자료 폴더의 그 곳 맵 훑기 — 없거나 꼴이 틀리면 null */
export function 훑기읽기(자료: string, 곳: string): 맵훑기 | null {
  try {
    const v = JSON.parse(readFileSync(훑기파일(자료, 곳), 'utf8')) as 맵훑기;
    return v.곳 === 곳 && typeof v.칸크기 === 'number' && Array.isArray(v.열림) && Array.isArray(v.막힘) && Array.isArray(v.못심음) ? v : null;
  } catch {
    return null;
  }
}

/** 빌드 장면 충돌체로 미리 만든 그 곳의 못 심는 곳(authoring-game-plant-map.ts) — 모양은 식물 반지름(여유)만큼 넓힌 것이다. 모름은 모양을 못 만든 막는 층 충돌체(메시 · 지형) 이름 */
export interface 빌드막음 { 곳: string; 장면: string; 층: number[]; 여유: number; 못심음: 막음모양[]; 모름: string[]; 때: string }
export const 빌드막음파일 = (자료: string, 곳: string): string => 훑기파일(자료, 곳).replace(/\.json$/, '-빌드막음.json');

/** 그 곳의 빌드 못 심는 곳 — 없거나 꼴이 틀리면 null */
export function 빌드막음읽기(자료: string, 곳: string): 빌드막음 | null {
  try {
    const v = JSON.parse(readFileSync(빌드막음파일(자료, 곳), 'utf8')) as 빌드막음;
    return v.곳 === 곳 && Array.isArray(v.못심음) ? v : null;
  } catch {
    return null;
  }
}

/** 게임에 물은 심기 답 하나 — 미리보기를 그 자리로 옮겨 놓고 게임이 셈한 칸을 읽은 것(authoring-game-plant-ask.ts). 미리보기는 그때 고른 종류라 종류마다 물을 수 있다 */
export interface 심기답 { 자리: 점; 됨: boolean; 미리보기: string; 때: string }
export const 심기파일 = (자료: string, 곳: string): string => 훑기파일(자료, 곳).replace(/\.json$/, '-심기.json');
/** 자리후보와 답을 잇는 열쇠 — 계산 입력의 자리를 그대로 물으니 소수 둘째 자리까지 같으면 같은 자리다 */
export const 자리열쇠 = (p: 점): string => `${Math.round(p[0] * 100) / 100},${Math.round(p[1] * 100) / 100}`;

/** 그 곳에서 게임에 물은 심기 답들 — 없거나 꼴이 틀리면 빈 목록 */
export function 심기답들(자료: string, 곳: string): 심기답[] {
  try {
    const v = JSON.parse(readFileSync(심기파일(자료, 곳), 'utf8')) as { 곳?: unknown; 답?: unknown };
    return v.곳 === 곳 && Array.isArray(v.답) ? (v.답 as 심기답[]) : [];
  } catch {
    return [];
  }
}

/** 점이 못 심는 곳 안인가 — 상자는 y 축 각도만큼 되돌려 본다(Unity 는 위에서 볼 때 시계 방향) */
export function 막음안(모양: 막음모양, p: 점): boolean {
  const dx = p[0] - 모양.중심[0];
  const dz = p[1] - 모양.중심[1];
  if ('반지름' in 모양) return Math.hypot(dx, dz) <= 모양.반지름;
  const r = (모양.각 * Math.PI) / 180;
  const [c, s] = [Math.cos(r), Math.sin(r)];
  return Math.abs(dx * c - dz * s) <= 모양.반[0] && Math.abs(dx * s + dz * c) <= 모양.반[1];
}
