// 시뮬 입력의 값연결 — 입력에 적은 출처(값 파일 · 빌드 데이터)에서 코드가 숫자를 읽어 그 칸에 넣는다. AI 가 숫자를 손으로 옮기다 틀린 일(경로 수 3 → 2)을 막는다
// 근거 형태는 지금 근거 검사(authoring-game-sim-sources)와 같다. 게임 이름은 모르고 입력 칸 이름만 본다
import { type 모델, 빌드머리 } from '@platform/kit/gameplay';
import { type 근거판단, 값파일머리, 근거찾기, 근거칸값들 } from './authoring-game-sim-sources.js';

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 수인가 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
const 처음 = (들: readonly string[]): string => `${들.slice(0, 10).join(' · ')}${들.length > 10 ? ` 외 ${들.length - 10}개` : ''}`;
const 개수끝 = '.@수';

/** 입력 JSON 한 단계 — 배열이면 조각이 숫자일 때 번호, 아니면 이름 칸이 조각과 같은 원소 */
function 내려가기(지금: unknown, 조각: string): unknown {
  if (Array.isArray(지금)) return /^\d+$/.test(조각) ? 지금[Number(조각)] : 지금.find((x) => 객체(x).이름 === 조각);
  return Object.hasOwn(객체(지금), 조각) ? 객체(지금)[조각] : undefined;
}
const 입력값 = (입력: unknown, 경로: string): unknown => 경로.split('.').reduce<unknown>((지금, 조각) => (지금 === undefined ? undefined : 내려가기(지금, 조각)), 입력);

/** 출처의 칸 경로 — 값 파일 칸은 키 자체에 점이 든 평평한 객체일 수 있어 남은 경로 전체를 키로 먼저 찾고, 없으면 점으로 나눠 따라간다 */
function 출처값(뿌리: unknown, 경로: string): unknown {
  if (경로 === '') return 뿌리;
  if (Object.hasOwn(객체(뿌리), 경로)) return 객체(뿌리)[경로];
  const 앞 = 경로.split('.')[0]!;
  const 다음 = 내려가기(뿌리, 앞);
  return 다음 === undefined ? undefined : 출처값(다음, 경로.slice(앞.length + 1));
}

/** "<머리>#<칸 경로>" 에서 숫자 하나를 읽는다 — 머리가 근거 형태(값파일:<종류> · 빌드 데이터:<타입>)이고 그 값이 유한한 숫자여야 한다 */
export function 출처숫자(출처: string, 판단: 근거판단): { 수: number; 근거: string } | { 틀림: string } {
  const i = 출처.indexOf('#');
  if (i < 0) return { 틀림: `출처 ${출처} 에 # 가 없다 — "값파일:<종류>#<칸 경로>" 나 "빌드 데이터:<타입 이름>#<필드 경로>" 로 적는다` };
  const 근거 = 출처.slice(0, i).trim();
  const 경로 = 출처.slice(i + 1).trim();
  const 값파일 = 근거.startsWith(값파일머리);
  if (!값파일 && !근거.startsWith(빌드머리)) return { 틀림: `출처 ${출처} 는 값파일: 이나 빌드 데이터: 로 시작해야 한다` };
  const 뿌리 = 값파일 ? 판단.값파일값(근거.slice(값파일머리.length).trim()) : 판단.빌드값(근거.slice(빌드머리.length).trim());
  if (뿌리 === undefined) return { 틀림: `출처 ${출처} 의 ${값파일 ? '값 파일' : '빌드 데이터 타입'}이 없다` };
  const 수 = 출처값(뿌리, 경로);
  return 수인가(수) ? { 수, 근거 } : { 틀림: `출처 ${출처} 의 값이 숫자가 아니다(${JSON.stringify(수) ?? '없음'})` };
}

export interface 값연결결과 { 입력: Record<string, unknown>; 채움: string[]; 다름: string[] }

/**
 * 입력 `값연결 { "<입력 경로>": "<출처>" }` 로 숫자를 채운다. 입력 경로 끝이 `.@수` 면 채우지 않고 그 앞 경로의 개수(객체는 키 수 · 배열은 길이)가 출처 숫자와 같은지만 본다.
 * 채운 칸은 입력 근거들에 그 출처 앞부분을 넣는다(이미 있으면 덮어쓴다) — 값을 데이터에서 읽었으니 근거 검사를 같은 출처로 통과한다. 판단 없음 — 자료 폴더 밖 입력
 */
export function 값연결하기(입력: Record<string, unknown>, 판단: 근거판단 | undefined): 값연결결과 | { 틀림: string } {
  if (입력.값연결 === undefined) return { 입력, 채움: [], 다름: [] };
  const 연결 = 객체(입력.값연결);
  if (Object.keys(연결).length === 0 || Object.values(연결).some((v) => !글인가(v))) return { 틀림: '값연결 은 { "<입력 경로>": "<출처>" } 이다 — 출처는 "값파일:<종류>#<칸 경로>" 나 "빌드 데이터:<타입 이름>#<필드 경로>"' };
  if (판단 === undefined) return { 틀림: '값연결은 <자료 폴더>/game-calc/ 안 입력에서만 읽는다 — 입력을 그 폴더로 옮겨 다시 계산한다' };
  const 새 = structuredClone(입력);
  const 근거들 = 객체(새.근거들);
  const 채움: string[] = [];
  const 다름: string[] = [];
  for (const [경로, 출처] of Object.entries(연결) as [string, string][]) {
    const 읽음 = 출처숫자(출처, 판단);
    if ('틀림' in 읽음) return { 틀림: `값연결 ${경로} — ${읽음.틀림}` };
    if (경로.endsWith(개수끝)) {
      const 앞 = 경로.slice(0, -개수끝.length);
      const 그곳 = 입력값(새, 앞);
      const 개수 = Array.isArray(그곳) ? 그곳.length : typeof 그곳 === 'object' && 그곳 !== null ? Object.keys(그곳).length : undefined;
      if (개수 === undefined) return { 틀림: `값연결 ${경로} — 입력에서 ${앞} 를 못 찾았거나 객체나 목록이 아니다` };
      if (개수 !== 읽음.수) return { 틀림: `${앞} 개수 ${개수} · 데이터 ${읽음.수}(${출처}) — 입력의 ${앞} 을 데이터와 같은 개수로 맞춘다` };
      continue;
    }
    const 조각 = 경로.split('.');
    const 부모 = 조각.length === 1 ? 새 : 입력값(새, 조각.slice(0, -1).join('.'));
    const 끝 = 조각.at(-1)!;
    const 있나 = Array.isArray(부모) ? /^\d+$/.test(끝) && Number(끝) < 부모.length : Object.hasOwn(객체(부모), 끝);
    if (typeof 부모 !== 'object' || 부모 === null || !있나) return { 틀림: `값연결 ${경로} — 입력에서 그 칸을 못 찾았다(칸을 먼저 적고 숫자는 아무 값이나 둔다)` };
    const 전 = (부모 as Record<string, unknown>)[끝];
    if (수인가(전) && 전 !== 읽음.수) 다름.push(`${경로} AI ${전} → 데이터 ${읽음.수}`);
    (부모 as Record<string, unknown>)[끝] = 읽음.수;
    근거들[경로] = 읽음.근거;
    채움.push(경로);
  }
  return { 입력: { ...새, 근거들 }, 채움, 다름 };
}

/** 근거가 값 파일 · 빌드 데이터인데 값연결로 안 채운 칸 — 숫자를 손으로 옮긴 칸이다(맞추기로 맞춘 칸은 뺀다) */
export function 연결안한칸(m: 모델, 입력: Record<string, unknown>, 채움: readonly string[]): string[] {
  const 근거들 = 객체(입력.근거들);
  const 맞추기 = 객체(입력.맞추기);
  return 근거칸값들(m).map(([p]) => p).filter((p) => {
    const 근거 = 근거찾기(p, 근거들);
    return typeof 근거 === 'string' && (근거.trim().startsWith(값파일머리) || 근거.trim().startsWith(빌드머리)) && 근거찾기(p, 맞추기) === undefined && !채움.includes(p);
  });
}

export const 연결줄글 = (연결: Pick<값연결결과, '채움' | '다름'>): string[] => [
  ...(연결.채움.length === 0 ? [] : [`값 자동 채움 ${연결.채움.length}칸`]),
  ...(연결.다름.length === 0 ? [] : [`AI 가 적은 숫자와 데이터가 다른 칸 ${연결.다름.length}(${처음(연결.다름)})`]),
];
