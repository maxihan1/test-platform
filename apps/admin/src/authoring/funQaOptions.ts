// fun QA 시뮬레이션 대상 선택지 — 게임 지도 행에서 고를 수 있는 맵 · 인원을 뽑고 작성 요청의 선택을 검사한다 (도메인/작성 §7 GET /api/authoring/funqa · params.maps · params.players)

export interface 맵선택지 {
  key: string;
  name: string;
  level: string | null;
}
export interface 펀QA선택지 {
  maps: 맵선택지[];
  players: number[];
}
export interface 지도행 {
  kind: string;
  key: string;
  learned: unknown;
}

const 객체 = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);

/** 살아 있는 배운 것(null 도 뒤집힘도 아닌)의 text · data. 아니면 null */
function 배움(v: unknown): { text: string; data: Record<string, unknown> } | null {
  if (!객체(v) || v.belief === 'OVERTURNED') return null;
  return { text: typeof v.text === 'string' ? v.text : '', data: 객체(v.data) ? v.data : {} };
}

/** 맵 조각(data.맵.적 · 지킬것)에 값이 있나. 값은 객체 · 점 목록 · 사각형 무엇이든 되고 메뉴 줄은 { 없음: 이유 } 로 적힌다 (도메인/게임-맵 · scripts/authoring-learn-play.ts) */
function 맵값있음(data: Record<string, unknown>, 종류: string): boolean {
  const 맵 = data['맵'];
  const 조각 = 객체(맵) ? 맵[종류] : undefined;
  return 객체(조각) && 조각['값'] !== undefined && 조각['값'] !== null;
}

/** 지도 행 → 시뮬레이션에서 고를 수 있는 맵 · 인원. 시뮬 입력(적 · 지킬것)이 없는 줄(메뉴 등)은 맵이 아니다 */
export function 펀QA선택지만들기(행들: readonly 지도행[]): 펀QA선택지 {
  const 맵들: { key: string; name: string; level: string | null; 번호: number | null }[] = [];
  for (const 행 of 행들) {
    const 배운 = 행.kind === 'STAGE' ? 배움(행.learned) : null;
    if (배운 === null || !맵값있음(배운.data, '적') || !맵값있음(배운.data, '지킬것')) continue;
    const 이름 = /"([^"]+)"/.exec(배운.text);
    // 이름 바로 뒤 괄호 "이름"(소형 · 쉬움) 의 마지막 조각이 난이도다
    const 괄호 = 이름 === null ? null : /^\(([^)]*)\)/.exec(배운.text.slice(이름.index + 이름[0].length));
    const 조각 = 괄호?.[1]?.split(' · ').map((s) => s.trim()).filter((s) => s !== '') ?? [];
    const 번호 = /\d+/.exec(배운.text);
    맵들.push({ key: 행.key, name: 이름?.[1] ?? 행.key.replace(/^stage:/, ''), level: 조각.at(-1) ?? null, 번호: 번호 === null ? null : Number(번호[0]) });
  }
  const 번호순 = 맵들.length > 0 && 맵들.every((m) => m.번호 !== null);
  맵들.sort((a, b) => (번호순 ? (a.번호 as number) - (b.번호 as number) : 0) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return { maps: 맵들.map(({ key, name, level }) => ({ key, name, level })), players: 인원들(행들) };
}

function 인원들(행들: readonly 지도행[]): number[] {
  const 합 = new Set<number>();
  let 범위: number[] | null = null;
  for (const 행 of 행들) {
    if (행.kind !== 'STAGE' && 행.kind !== 'MULTI') continue;
    const 배운 = 배움(행.learned);
    if (배운 === null) continue;
    const 값 = 배운.data['인원'];
    if (Array.isArray(값) && 값.length > 0 && 값.every((n) => Number.isSafeInteger(n) && n > 0)) {
      for (const n of 값 as number[]) 합.add(n);
    } else if (범위 === null) {
      const m = /(\d+)P\s*~\s*(\d+)P/.exec(배운.text);
      if (m !== null && Number(m[1]) >= 1 && Number(m[2]) >= Number(m[1])) 범위 = Array.from({ length: Number(m[2]) - Number(m[1]) + 1 }, (_, i) => Number(m[1]) + i);
    }
  }
  if (합.size > 0) return [...합].sort((a, b) => a - b);
  return 범위 ?? [1];
}

/** 요청 params 의 maps · players 가 선택지 안의 값이고 비어 있지 않고 겹치지 않나 */
export function 선택맞나(값: Record<string, unknown>, 선택지: 펀QA선택지): boolean {
  const 맞다 = <T>(v: unknown, 허용: readonly T[]): boolean => Array.isArray(v) && v.length > 0 && new Set(v).size === v.length && v.every((x) => 허용.includes(x as T));
  return 맞다(값.maps, 선택지.maps.map((m) => m.key)) && 맞다(값.players, 선택지.players);
}
