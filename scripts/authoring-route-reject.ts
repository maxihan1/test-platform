// 조작 맵 줄 파일(app-route.json · game-route.json)을 서버 올리기 검사로 미리 돌려 서버가 거절할 자리를 모두 모은다
// 경로 검색은 형태가 틀린 줄을 말없이 빼거나 그대로 받아서, 자식의 탐색 검사가 여기서 안 짚으면 체크포인트가 틀린 줄을 빼고 올린 뒤 작성을 멈춘다(2026-11-27 #16095 · 2026-12-10 MDA #16416)
import { 상한 as 앱맵상한, 맵줄검사 } from '../apps/admin/src/prd/appRoute.js';
import { 상한 as 조작맵상한, 조작행검사 } from '../apps/admin/src/prd/gameRoute.js';
import { 새맵줄이름 } from './authoring-app-route.js';
import { 게임자리 } from './authoring-game.js';

type 올리기검사 = (본문: unknown) => { error: string; detail: string } | { rows: readonly { kind: string; fromKey: string; action: string }[] };

const 자리상한 = 20;

/**
 * 서버는 첫 자리만 말해 줄마다 따로 돌려 틀린 자리를 다 모은다. 줄이 다 맞을 때만 실제로 보낼 본문 전체(겹친 줄 · remove · 줄 수)를 본다.
 * 거절할 자리가 없으면 null, 있으면 「rows.3.fromKey · rows.7.reason 외 N개」
 */
export function 서버거절자리(검사: 올리기검사, 몸: unknown, 보낼몸: unknown = 몸): string | null {
  const 줄들 = typeof 몸 === 'object' && 몸 !== null ? (몸 as { rows?: unknown }).rows : undefined;
  const 자리들 = Array.isArray(줄들)
    ? 줄들.flatMap((x, i) => {
        const r = 검사({ rows: [x] });
        return 'error' in r ? [r.detail.replace(/^rows\.0/, `rows.${String(i)}`)] : [];
      })
    : [];
  if (자리들.length === 0) {
    const r = 검사(보낼몸);
    if ('error' in r) 자리들.push(r.detail);
  }
  return 자리들.length === 0 ? null : 자리줄(자리들);
}

/** 앱 — 경로 검색(새줄더하기)은 서버가 거절할 줄을 말없이 뺀다(#16095 · fromKey 의 「 · 」). 앱맵올리기는 앱맵거르기로 그 줄을 빼고 보낸다 */
export function 앱맵거절줄(몸: unknown): string | null {
  const 자리 = 서버거절자리(맵줄검사, 몸);
  return 자리 === null ? null : `${새맵줄이름} 에 서버가 거절할 줄이 있다 — ${자리} (글 칸에 「 · 」 「 → 」 · 줄바꿈 · 앞뒤 빈칸 · 끝의 「·」 「→」를 못 쓴다. 「까닭」은 진행 불가 줄에만, 같은 줄(종류 · 출발 · 동작)은 한 번만. 칸 규칙은 docs/spec/도메인/작성-앱-통로.md §7 「앱 조작 맵 통로」)`;
}

/** 게임 맵올리기는 돌발 팝업 행을 넣지도 지우지도 않는다 — 끝 보고로 나가 병합 뒤 서버가 올린다 */
export const 팝업빼기 = (v: unknown) => (Array.isArray(v) ? v.filter((x) => (x as { kind?: unknown } | null)?.kind !== 'POPUP') : v);

/**
 * 게임 — 경로 검색이 받는 행도 서버는 거절할 수 있다(앞뒤 빈칸 · 줄바꿈 · 한도). 행마다는 돌발 팝업 행까지 보고,
 * 본문 전체는 맵올리기가 실제로 보내는 것(팝업 뺀 것)으로 본다. JSON 이 아니면 null — 맵행읽기가 이미 짚는다
 */
export function 게임맵거절행(글: string | null): string | null {
  let 몸: { rows?: unknown; remove?: unknown } | null;
  try {
    몸 = JSON.parse(글 ?? 'null') as typeof 몸;
  } catch {
    return null;
  }
  if (typeof 몸 !== 'object' || 몸 === null) return null;
  const 자리 = 서버거절자리(조작행검사, 몸, { ...몸, rows: 팝업빼기(몸.rows), ...(몸.remove === undefined ? {} : { remove: 팝업빼기(몸.remove) }) });
  return 자리 === null ? null : `${게임자리.새맵행} 에 서버가 거절할 행이 있다 — ${자리} ${게임맵칸규칙}`;
}

// AI 가 action 에 긴 조작 설명을 적어 맵이 통째로 거절됐다(#16129 · 213자) — 어디에 무엇을 적어야 하는지까지 알려 준다
export const 게임맵칸규칙 = `(글 칸 한도 fromKey · action · toKey · helper ${String(조작맵상한.열쇠)}자 · warning · reason ${String(조작맵상한.글)}자. action 은 짧은 동작 이름이고 키 · 누르는 차례 같은 긴 설명은 warning 에 둔다. 줄바꿈 · 앞뒤 빈칸을 못 쓰고 같은 행(종류 · 출발 · 동작)은 한 번만. 칸 규칙은 docs/spec/도메인/게임-통로.md §7 「조작 맵」)`;

/** 「rows.3.action · rows.7.reason 외 N개」 — 서버는 첫 자리만 말해 에이전트가 모은 자리를 줄 하나로 */
export const 자리줄 = (자리들: readonly string[]): string => 자리들.slice(0, 자리상한).join(' · ') + (자리들.length > 자리상한 ? ` 외 ${String(자리들.length - 자리상한)}개` : '');

type 거른결과 = { rows: unknown; remove: unknown; 뺀자리: string[]; 다듬은수: number };

/**
 * 맵올리기가 보낼 행을 고른다. 서버는 행 하나만 틀려도(칸 한도 · 겹친 행 · remove 와 겹침 · 줄 수) PUT 전체를 거절해 같이 올릴 행까지 사라진다(#16129 · action 213자 · 앱 MDA #16416 rows.20.fromKey).
 * 틀린 것은 빼고 자리를 파일 차례(rows.<i>.<칸> · remove.<j>)로 모은다. 같은 행이 둘이면 뒤에 적은 것을 남긴다. 줄 수 상한을 넘는 뒤쪽 행도 뺀다.
 * `다듬기` 는 서버 검사 전에 행을 고친다(빌드 달기). 다듬은수는 남긴 행 가운데 다듬기가 바꾼 것. `팝업뺌` 이면 돌발 팝업 행은 넣지도 지우지도 않는다(게임)
 */
function 맵거르기(몸: { rows?: unknown; remove?: unknown }, 다듬기: (r: unknown) => unknown, 검사: 올리기검사, 최대줄: number, 팝업뺌: boolean): 거른결과 {
  const 뺀자리: string[] = [];
  const 남길 = new Map<string, { 행: unknown; 다듬음: boolean; i: number }>();
  for (const [i, r] of (Array.isArray(몸.rows) ? (몸.rows as unknown[]) : []).entries()) {
    if (팝업뺌 && (r as { kind?: unknown } | null)?.kind === 'POPUP') continue;
    const 행 = 다듬기(r);
    const 판 = 검사({ rows: [행] });
    if ('error' in 판) {
      뺀자리.push(판.detail.replace(/^rows\.0/, `rows.${String(i)}`));
      continue;
    }
    const [k] = 판.rows;
    const 열쇠 = JSON.stringify([k?.kind, k?.fromKey, k?.action]);
    const 앞 = 남길.get(열쇠);
    if (앞 !== undefined) 뺀자리.push(`rows.${String(앞.i)}.action`);
    남길.delete(열쇠);
    남길.set(열쇠, { 행, 다듬음: 행 !== r, i });
  }
  const remove = Array.isArray(몸.remove)
    ? (몸.remove as unknown[]).flatMap((x, j) => {
        const e = x as { kind?: unknown; fromKey?: unknown; action?: unknown } | null;
        if (팝업뺌 && e?.kind === 'POPUP') return [];
        if (!('error' in 검사({ rows: [], remove: [x] })) && !남길.has(JSON.stringify([e?.kind, e?.fromKey, e?.action]))) return [x];
        뺀자리.push(`remove.${String(j)}`);
        return [];
      })
    : 몸.remove;
  const 모두 = [...남길.values()];
  const 남은 = 모두.slice(0, 최대줄);
  for (const x of 모두.slice(최대줄)) 뺀자리.push(`rows.${String(x.i)}(줄 수 ${String(최대줄)}개 넘음)`);
  return { rows: Array.isArray(몸.rows) ? 남은.map((x) => x.행) : 몸.rows, remove, 뺀자리, 다듬은수: 남은.filter((x) => x.다듬음).length };
}

export const 게임맵거르기 = (몸: { rows?: unknown; remove?: unknown }, 다듬기: (r: unknown) => unknown): 거른결과 => 맵거르기(몸, 다듬기, 조작행검사, 조작맵상한.줄, true);
export const 앱맵거르기 = (몸: { rows?: unknown; remove?: unknown }, 다듬기: (r: unknown) => unknown): 거른결과 => 맵거르기(몸, 다듬기, 맵줄검사, 앱맵상한.줄, false);
