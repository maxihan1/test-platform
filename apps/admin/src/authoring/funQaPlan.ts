// fun QA 칸(맵 × 인원)마다 최선 작전 — 측정이 끝날 때 결과(result.funQaPlans)와 함께 저장하고, 실제 플레이만 하는 측정(params.replayOf)이 다시 쓴다 (도메인/게임-플레이 "fun QA 작성" "실제 플레이만 다시")

/**
 * 칸 하나의 작전 — 이름 셋은 실제 플레이 세션 글에 싣는다(여러 캐릭터면 " + " 로 잇는다).
 * follow 는 1P 면 kit 따라갈(순서대로 하기 입력)에서 세계 코드를 뺀 것, 2P 이상이면 { 모델, 작전들 }(캐릭터마다 따라갈을 만들 재료)이다
 */
export interface 맵작전 {
  character: string;
  loadout: string;
  waves: number;
  follow: Record<string, unknown>;
}

/** 세계 코드는 맵마다 같아 한 번만 싣는다 — 맵마다 실으면 맵 열 곳에 200KB 가 넘는다. 세계 코드 없이 본보기 세계로 돈 모델이면 빈 글이다. maps 키는 칸 키(`<맵>@<n>P`)다 */
export interface 펀QA작전 {
  world: string;
  maps: Record<string, 맵작전>;
}

/**
 * 칸마다 맵 모델(12~21KB)을 통째로 실어 맵 열 곳 × 1P~4P 면 약 1MB 다. 200KB 였을 때는 2P 이상 칸이 빠져 4P 를 다시 플레이할 수 없었다(#16839 40칸 중 10칸).
 * 넘으면 에이전트가 인원 많은 칸부터 빼고 올린다
 */
export const 작전바이트상한 = 1_500_000;

/** 끝내기 본문 상한 — 리포트(800KB 까지)와 작전(위 상한)이 같이 실려 서버 기본 1MiB 를 넘는다 */
export const 끝내기몸상한 = 3 * 1024 * 1024;

const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const 글인가 = (v: unknown, 끝: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= 끝;

/**
 * 저장할 작전이 맞나 — 맞으면 그 값, 틀리면 null. 키는 리포트 stages 의 칸 키(`<맵>@<n>P`)다. 규칙 확인 측정은 에이전트 안에서만 맵 키로 쓴다.
 * 상한은 서버로 보내는 작전만이다. 규칙 확인 측정 작전은 에이전트 안에서만 쓰여 맵 열 곳이면 넘는다(#16824)
 */
export function 작전검사(v: unknown, 상한 = 작전바이트상한): 펀QA작전 | null {
  if (!객체인가(v) || typeof v.world !== 'string' || !객체인가(v.maps)) return null;
  const 맵들 = Object.entries(v.maps);
  if (맵들.length === 0 || 맵들.length > 100) return null;
  for (const [k, m] of 맵들) {
    if (!글인가(k, 100) || !객체인가(m) || !글인가(m.character, 100) || !글인가(m.loadout, 200) || !객체인가(m.follow)) return null;
    if (typeof m.waves !== 'number' || !Number.isSafeInteger(m.waves) || m.waves < 1) return null;
  }
  return new TextEncoder().encode(JSON.stringify(v)).length <= 상한 ? (v as unknown as 펀QA작전) : null;
}

/** 실제 플레이만 하는 측정이면 원래 측정 번호 — 아니면 null */
export function 원래측정(params: unknown): number | null {
  const n = 객체인가(params) ? params.replayOf : undefined;
  return typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : null;
}

/** 실제 플레이만 하는 측정의 인원 — players 가 1~4 하나면 그 값, 아니면 null(맵들 × 이 인원의 칸을 플레이한다) */
export function 다시플레이인원(params: unknown): number | null {
  const p = 객체인가(params) ? params.players : undefined;
  return Array.isArray(p) && p.length === 1 && Number.isInteger(p[0]) && p[0] >= 1 && p[0] <= 4 ? (p[0] as number) : null;
}

/** 칸 키 — 리포트 stages key 와 같다 */
export const 칸키 = (맵: string, 인원: number): string => `${맵}@${인원}P`;

/** 저장된 result 의 작전 — 없거나 모양이 틀리면 null. 2026-12-13 전 측정은 1P 작전만 맵 키로 저장했다 — 1P 칸 키로 읽는다 */
export function 저장된작전(result: unknown): 펀QA작전 | null {
  const v = 객체인가(result) ? 작전검사(result.funQaPlans) : null;
  return v === null ? null : { world: v.world, maps: Object.fromEntries(Object.entries(v.maps).map(([k, m]) => [k.includes('@') ? k : 칸키(k, 1), m])) };
}
