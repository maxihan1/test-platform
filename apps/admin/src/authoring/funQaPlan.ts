// fun QA 1P 최선 작전 — 측정이 끝날 때 결과(result.funQaPlans)와 함께 저장하고, 실제 플레이만 하는 측정(params.replayOf)이 다시 쓴다 (도메인/게임-플레이 "fun QA 작성" "실제 플레이만 다시")

/** 맵 하나의 작전 — 이름 셋은 실제 플레이 세션 글에 싣고, follow 는 kit 따라갈(순서대로 하기 입력)에서 세계 코드를 뺀 것이다 */
export interface 맵작전 {
  character: string;
  loadout: string;
  waves: number;
  follow: Record<string, unknown>;
}

/** 세계 코드는 맵마다 같아 한 번만 싣는다 — 맵마다 실으면 맵 열 곳에 200KB 가 넘는다. 세계 코드 없이 본보기 세계로 돈 모델이면 빈 글이다 */
export interface 펀QA작전 {
  world: string;
  maps: Record<string, 맵작전>;
}

/** 끝내기 본문(서버 기본 1MiB)에 리포트(800KB 까지)와 같이 실린다. 넘으면 에이전트가 작전을 빼고 올린다 */
export const 작전바이트상한 = 200_000;

const 객체인가 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const 글인가 = (v: unknown, 끝: number): v is string => typeof v === 'string' && v.length > 0 && v.length <= 끝;

/**
 * 저장할 작전이 맞나 — 맞으면 그 값, 틀리면 null. 맵 키는 리포트 stages 의 맵 키(`<맵>@1P` 의 앞)다.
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

/** 저장된 result 의 작전 — 없거나 모양이 틀리면 null */
export const 저장된작전 = (result: unknown): 펀QA작전 | null => (객체인가(result) ? 작전검사(result.funQaPlans) : null);
