// 게임 맵 훑기 파일 — authoring-game-nav.ts 가 남기고 길찾기 격자(authoring-game-path.ts)와 시뮬 계산이 읽는다(둘이 서로를 가져오지 않게 떼어 냈다) (도메인/게임 §3.10 「맵 파악」)
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

type 점 = readonly [number, number];

/** 못 심는 곳 하나 — 돌린 상자(중심 · 반 변 · y 축 각도) 또는 원. 이름 — 그 오브젝트 경로(속성 규칙 줄을 막는 물체 묶음마다 세는 데 쓴다 · 옛 파일은 없다) */
export type 막음모양 = ({ 중심: 점; 반: 점; 각: number } | { 중심: 점; 반지름: number }) & { 이름?: string };
/** 자료 폴더에 남기는 맵 훑기 — 열림 · 막힘은 칸 번호(i, j · 칸크기 단위), 끊김이면 다 못 물은 것(나머지는 모름으로 둔다) */
/** 풀림 — 묻는 동안 멈춤이 풀렸거나 캐릭터가 옮겨졌거나 게임이 시간 배율을 바꾼 때(몇 번째 물음 · 초 · 그때 캐릭터 자리 x,y,z · 멈춤이 그대로였나 · 게임이 둔 배율. 배율은 다시 두었다) */
/** 처음때 — 처음부터 묻기 시작한 때(이어 묻기는 물려받는다). 심기 지도가 이보다 앞서 만들어졌으면 처음부터 다시 훑은 맵이라 그 답을 잇지 않는다. 옛 파일은 없다(때로 본다) */
/** 모름 — 이번 부르기에서 길 계산이 시간 안에 안 끝나 열림도 막힘도 아닌 칸 수. 있으면 끊김이고 다시 부르면 그 칸부터 묻는다. 옛 파일은 없다 */
export interface 맵훑기 { 곳: string; 칸크기: number; 열림: Array<[number, number]>; 막힘: Array<[number, number]>; 끊김: boolean; 못심음: 막음모양[]; 캐릭터: string; 때: string; 처음때?: string; 풀림?: Array<{ 물은수: number; 초: number; 자리: readonly number[]; 멈춤: boolean; 배율?: number }>; 모름?: number }

/** 곳 열쇠를 파일 이름으로 — 바꾼 글자가 겹쳐도(stage:1 · stage 1) 다른 파일이 되게 열쇠 해시를 붙인다 */
export const 훑기파일 = (자료: string, 곳: string): string => join(자료, 'game-nav', `${곳.replace(/[^\p{L}\p{N}_-]+/gu, '_')}-${createHash('sha256').update(곳).digest('hex').slice(0, 8)}.json`);

/** 자료 폴더의 그 곳 맵 훑기 — 없거나 형태가 틀리면 null */
export function 훑기읽기(자료: string, 곳: string): 맵훑기 | null {
  try {
    const v = JSON.parse(readFileSync(훑기파일(자료, 곳), 'utf8')) as 맵훑기;
    return v.곳 === 곳 && typeof v.칸크기 === 'number' && Array.isArray(v.열림) && Array.isArray(v.막힘) && Array.isArray(v.못심음) ? v : null;
  } catch {
    return null;
  }
}

/**
 * 게임에 물어 만든 그 곳의 심기 지도(authoring-game-plant-ask.ts --맵) — 맵 훑기의 열린 칸을 간격 칸마다 하나씩 골라 미리보기를 그 칸 가운데로 옮겨 판정을 읽은 것.
 * 칸은 [i, j, 됨] · 칸크기는 맵 훑기와 같다. 끊김이면 한도에 닿아 다 못 물었다(다시 부르면 안 물은 칸부터 잇는다).
 * 미리보기는 찾은 오브젝트 이름, 선택자는 부를 때 준 주소다(다른 곳의 심기 지도 명령을 채운다 · 옛 파일은 없다).
 * 앞거리는 미리보기와 캐릭터의 바닥 거리다(심을 자리 도우미가 설 자리를 구한다 · 옛 파일은 없다)
 */
export interface 심기지도 { 곳: string; 칸크기: number; 간격: number; 미리보기: string; 판정: string; 칸들: Array<[number, number, boolean]>; 끊김: boolean; 때: string; 선택자?: string; 앞거리?: number }
export const 심기지도파일 = (자료: string, 곳: string): string => 훑기파일(자료, 곳).replace(/\.json$/, '-심기지도.json');

/** 그 곳의 심기 지도 — 없거나 형태가 틀리면 null */
export function 심기지도읽기(자료: string, 곳: string): 심기지도 | null {
  try {
    const v = JSON.parse(readFileSync(심기지도파일(자료, 곳), 'utf8')) as 심기지도;
    return v.곳 === 곳 && typeof v.칸크기 === 'number' && typeof v.간격 === 'number' && Array.isArray(v.칸들) ? v : null;
  } catch {
    return null;
  }
}

/** 자리에서 가장 가까운 물은 칸의 답 — 간격 칸 거리 안에 물은 칸이 없으면 null(모름 · 자리후보마다 묻는 마지막 확인이 거른다) */
export function 심기지도답(지도: 심기지도, p: 점): boolean | null {
  let 가장: { d: number; 됨: boolean } | null = null;
  for (const [i, j, 됨] of 지도.칸들) {
    const d = Math.hypot((i + 0.5) * 지도.칸크기 - p[0], (j + 0.5) * 지도.칸크기 - p[1]);
    if (d <= 지도.간격 * 지도.칸크기 && (가장 === null || d < 가장.d)) 가장 = { d, 됨 };
  }
  return 가장?.됨 ?? null;
}

/**
 * 심기 지도에서 물을 칸 — 열린 칸을 간격 × 간격 묶음으로 나눠 묶음마다 묶음 가운데에 가장 가까운 칸 하나(벽 옆 묶음도 둘레 자리를 대신하게). 이미 물은 칸이 든 묶음은 건너뛴다(이어 묻기).
 * 걸을 수 없는 칸에는 심을 일이 없어 맵 훑기의 열린 칸만 묻는다
 */
export function 물을칸고르기(열림: ReadonlyArray<readonly [number, number]>, 간격: number, 이미: ReadonlyArray<readonly [number, number, boolean]> = []): Array<[number, number]> {
  const 묶음 = (i: number, j: number): string => `${Math.floor(i / 간격)},${Math.floor(j / 간격)}`;
  const 가운데까지 = (i: number, j: number): number => Math.hypot(i + 0.5 - (Math.floor(i / 간격) + 0.5) * 간격, j + 0.5 - (Math.floor(j / 간격) + 0.5) * 간격);
  const 이미묶음 = new Set(이미.map(([i, j]) => 묶음(i, j)));
  const 고름 = new Map<string, [number, number]>();
  for (const [i, j] of [...열림].sort((a, b) => a[0] - b[0] || a[1] - b[1])) {
    const k = 묶음(i, j);
    const 앞 = 고름.get(k);
    if (!이미묶음.has(k) && (앞 === undefined || 가운데까지(i, j) < 가운데까지(앞[0], 앞[1]))) 고름.set(k, [i, j]);
  }
  return [...고름.values()];
}

/** 심기 지도가 지금 맵 훑기보다 먼저 만들어졌나 — 맵을 처음부터 다시 훑었으면 그 답을 잇지 않는다. 때를 못 읽으면 낡았다고 안 본다 */
export function 지도낡음(지도: Pick<심기지도, '때'>, 훑음: Pick<맵훑기, '때' | '처음때'>): boolean {
  const [지, 처음] = [Date.parse(지도.때), Date.parse(훑음.처음때 ?? 훑음.때)];
  return Number.isFinite(지) && Number.isFinite(처음) && 지 < 처음;
}

/** 이 게임에서 맵 훑기를 한 곳이 하나라도 있나 — 있으면 NavMeshAgent 로 물을 길이 있는 게임이라 곳마다 훑기 · 심기 지도를 강제한다 */
export function 훑은곳있나(자료: string): boolean {
  try {
    return readdirSync(join(자료, 'game-nav')).some((f) => /-[0-9a-f]{8}\.json$/.test(f));
  } catch {
    return false;
  }
}

/** 게임에 물은 심기 답 하나 — 미리보기를 그 자리로 옮겨 놓고 게임이 셈한 칸을 읽은 것(authoring-game-plant-ask.ts). 미리보기는 그때 고른 종류라 종류마다 물을 수 있다 */
export interface 심기답 { 자리: 점; 됨: boolean; 미리보기: string; 때: string }
export const 심기파일 = (자료: string, 곳: string): string => 훑기파일(자료, 곳).replace(/\.json$/, '-심기.json');
/** 자리후보와 답을 잇는 열쇠 — 계산 입력의 자리를 그대로 물으니 소수 둘째 자리까지 같으면 같은 자리다 */
export const 자리열쇠 = (p: 점): string => `${Math.round(p[0] * 100) / 100},${Math.round(p[1] * 100) / 100}`;

/** 그 곳에서 게임에 물은 심기 답들 — 없거나 형태가 틀리면 빈 목록 */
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

/**
 * 그 곳의 심기 지도가 판을 열기에 모자란 이유 글(아니면 null) — 이 게임에서 맵 훑기를 한 곳이 하나도 없으면(물을 길이 없는 게임) null.
 * 시뮬 계산 · 판 여는 검사(authoring-game-sim-run 못심는곳빼기)와 조작 도우미의 장면 검사(authoring-game-plant-gate)가 같이 부른다
 */
export function 지도없음까닭(자료: string, 곳: string): string | null {
  const 훑음 = 훑기읽기(자료, 곳);
  if (훑음 === null && !훑은곳있나(자료)) return null;
  const 지도 = 심기지도읽기(자료, 곳);
  // 끊긴 맵 훑기 · 훑기가 늘어 안 물은 심기 지도 칸도 같다 — 안 물은 칸이 모름이라 길 · 못 심는 곳을 모른 채 판을 연다(2026-11-29 16119 다섯째 맵)
  return 훑음?.끊김 === true ? '맵 훑기가 끊겼다(같은 맵 훑기 명령을 다시 부르면 이어 묻는다)'
    : 지도 === null ? '심기 지도가 없다'
    : 지도.끊김 ? '심기 지도가 끊겼다'
    : 훑음 !== null && 지도.칸크기 !== 훑음.칸크기 ? '심기 지도의 칸 크기가 맵 훑기와 다르다(심기 지도 명령을 다시 부르면 새로 묻는다)'
    : 훑음 !== null && 지도낡음(지도, 훑음) ? '맵 훑기를 처음부터 다시 해 심기 지도가 낡았다(심기 지도 명령을 다시 부르면 새로 묻는다)'
    : 훑음 !== null && 물을칸고르기(훑음.열림, 지도.간격, 지도.칸들).length > 0 ? '맵 훑기가 늘어 심기 지도에 안 물은 칸이 남았다(심기 지도 명령을 다시 부르면 남은 칸만 묻는다)'
    : null;
}

/** 이 게임에서 앞서 쓴 캐릭터 주소(그 곳 것이 먼저) · 미리보기 선택자 · 판정 칸 — 명령 글을 AI 가 손으로 다시 짜지 않게 채운다 */
function 아는인자(자료: string, 곳: string): { 캐릭터?: string; 미리보기?: string; 판정?: string } {
  let 파일들: string[];
  try {
    파일들 = readdirSync(join(자료, 'game-nav')).sort();
  } catch {
    return {};
  }
  const 읽기 = (f: string): Record<string, unknown> => {
    try {
      return JSON.parse(readFileSync(join(자료, 'game-nav', f), 'utf8')) as Record<string, unknown>;
    } catch {
      return {};
    }
  };
  // 셸이 큰따옴표 안에서도 푸는 글자가 든 값은 채우지 않는다 — 찍은 명령을 그대로 붙여 넣는다
  const 글 = (v: unknown): string | undefined => (typeof v === 'string' && v !== '' && !/["$`\\]/.test(v) ? v : undefined);
  const 캐릭터 = 글(훑기읽기(자료, 곳)?.캐릭터) ?? 파일들.filter((f) => /-[0-9a-f]{8}\.json$/.test(f)).map((f) => 글(읽기(f).캐릭터)).find((x) => x !== undefined);
  // 미리보기 칸은 오브젝트 이름이라 부를 때 쓴 선택자(옛 파일에는 없다)로 채운다
  const 지도 = [심기지도파일(자료, 곳).split('/').pop()!, ...파일들.filter((f) => f.endsWith('-심기지도.json'))].map(읽기).find((x) => 글(x.선택자) !== undefined && 글(x.판정) !== undefined);
  return { ...(캐릭터 === undefined ? {} : { 캐릭터 }), ...(지도 === undefined ? {} : { 미리보기: 글(지도.선택자)!, 판정: 글(지도.판정)! }) };
}

/** 심기 지도를 만드는 명령 — 계산 출력 · 판 여는 검사 · 조작 도우미 장면 검사가 같은 글을 찍는다. 앞서 쓴 캐릭터 · 미리보기 · 판정 칸이 있으면 채운다 */
export function 지도명령(자료: string, 곳: string): string {
  const 앎 = 아는인자(자료, 곳);
  const 캐릭터 = 앎.캐릭터 === undefined ? '<캐릭터 주소>' : `"${앎.캐릭터}"`;
  const 미리 = 앎.미리보기 === undefined ? '<미리보기 선택자> <컴포넌트.칸>' : `"${앎.미리보기}" ${앎.판정}`;
  return `맵 훑기(\`npx tsx scripts/authoring-game-nav.ts ${자료} "${곳}" ${캐릭터}\` · 「다 못 물었다」면 같은 명령을 다시 불러 끝까지)를 한 뒤 그 맵에서 웨이브 전에 심기 준비로 가장 크게 막는 종류의 미리보기를 띄우고 \`npx tsx scripts/authoring-game-plant-ask.ts ${자료} --맵 "${곳}" ${미리}\`(끊기면 다시 불러 끝까지)`; // words-ok 도구가 찍는 문구를 그대로 쓴다
}
