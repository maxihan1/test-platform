// fun QA 가 게임 코드 글(game-code/<dll>.txt · authoring-game-code.py)을 읽는 곳 — 근거로 적은 메서드 찾기 · 메서드 안 숫자와 읽는 필드 · 게임이 한 번도 읽지 않는 데이터 필드 · 지도수정 의 근거 검사 (도메인/게임-플레이 "게임 규칙 배우기" 1 · "지도 업데이트")
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

import type { 지도수정 } from './authoring-funqa-design.js';
import { type 종류표, 종류표읽기 } from './authoring-game-bundles.js';
import { 출처숫자 } from './authoring-game-sim-link.js';
import { type 근거판단, 값파일머리 } from './authoring-game-sim-sources.js';
import { 게임자리 } from './authoring-game.js';
import { 참조글 } from './authoring-learn-check.js';
import { 끝수 } from './authoring-learn-prd-table.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

export const 코드머리 = '게임 코드:';
export const 코드근거형태 = /^게임 코드:([A-Za-z0-9_-][A-Za-z0-9._-]{0,120}):(.+)::([^:]+)$/;

interface 코드타입 { 이름: string; 글: string }
/** dll 이름 → 그 글의 타입들. 글이 없으면 null */
export type 게임코드 = (dll: string) => readonly 코드타입[] | null;

/** dll 글은 한 번만 읽는다(규칙 300줄이 같은 dll 을 가리킨다). 읽기 상한은 꺼내기 상한 2천만 자를 UTF-8 4바이트로 센 것이다 */
export function 게임코드읽기(자료: string): 게임코드 {
  const 읽은 = new Map<string, 코드타입[] | null>();
  return (dll) => {
    if (!읽은.has(dll)) {
      const 글 = 안전히읽기(join(자료, 게임자리.게임코드), `${dll}.txt`, 80_000_000);
      읽은.set(dll, 글 === null ? null : 글.split('#### type ').slice(1).map((b) => ({ 이름: b.slice(0, b.indexOf(' extends')), 글: b })));
    }
    return 읽은.get(dll) ?? null;
  };
}

/** 자료 폴더에 있는 게임 코드 dll 이름들 — 없으면 이 빌드는 게임 코드를 읽을 수 없다(IL2CPP · 꺼내기 실패) */
export function 코드dll들(자료: string): string[] {
  try {
    return readdirSync(join(자료, 게임자리.게임코드)).filter((f) => f.endsWith('.txt')).map((f) => f.slice(0, -'.txt'.length)).sort();
  } catch {
    return [];
  }
}

/** 그 타입의 메서드 본문들 — 타입은 전체 이름이나 끝 이름(`.` · `/` 뒤)으로 맞춘다 */
const 본문찾기 = (타입들: readonly 코드타입[], 타입: string, 메서드: string): string[] =>
  타입들.filter(({ 이름 }) => 이름 === 타입 || 이름.endsWith(`.${타입}`) || 이름.endsWith(`/${타입}`))
    .flatMap(({ 글 }) => 글.split('\n== method ').slice(1)).filter((b) => [메서드, `${메서드} (몸 없음)`].includes(b.split('\n')[0]!));

/**
 * 근거 "게임 코드:<dll>:<타입>::<메서드>" 가 가리키는 메서드의 본문 — 이름이 같은 메서드가 여럿이면 다 잇는다. 없으면 이유 글. 없는 함수를 지어내 근거로 적지 않게 본다
 */
export function 코드메서드(자료: string, 근거: string, 코드: 게임코드): { 본문: string } | { 왜: string } {
  const m = 코드근거형태.exec(근거);
  if (m === null) return { 왜: `근거 ${근거} 는 "게임 코드:<dll>:<타입>::<메서드>" 형태가 아니다` };
  const [, dll, 타입, 메서드] = m as unknown as [string, string, string, string];
  const 타입들 = 코드(dll);
  if (타입들 === null) return { 왜: `게임 코드 ${dll}.txt 가 없다 — ${join(자료, 게임자리.게임코드)} 에 있는 dll 이름을 쓴다` };
  const 본문들 = 본문찾기(타입들, 타입, 메서드);
  return 본문들.length > 0 ? { 본문: 본문들.join('\n') } : { 왜: `게임 코드 ${dll}.txt 에 ${타입}::${메서드} 이 없다 — "#### type" · "== method" 줄의 이름을 그대로 쓴다` };
}

/** 메서드 본문에 적힌 숫자 상수 — `ldc.r4 0.3` · `ldc.i4.s 10` · `ldc.i4.5` */
export const 코드숫자들 = (본문: string): number[] =>
  [...본문.matchAll(/^\d+: ldc\.[ir][48](?:\.([0-8]|m1))?(?:\.s)?(?: (\S+))?$/gm)].map((m) => Number(m[2] ?? (m[1] === 'm1' ? -1 : m[1])));

/** 타입의 끝 이름 — 타입 안에 선언한 타입은 그 dll 안에서 "바깥/안", 다른 dll 에서 "안" 으로 적힌다 */
const 끝이름 = (타입: string): string => 타입.split(/[./]/).at(-1)!;
const 필드읽기 = /^\d+: lds?flda? (.+)::([^:\s]+)$/gm;
const 겟부르기 = /^\d+: call(?:virt)? (.+)::get_([^:\s]+)$/gm;
/**
 * 메서드 본문이 그 필드를 읽나 — 필드를 바로 읽거나 같은 이름의 get 함수를 부른다. 타입을 주면 그 타입의 필드만 본다(CAT 은 식물 · 악마 데이터에 같은 이름 AttackTime 이 있다).
 * 다른 타입의 get 함수면 그 함수가 읽는 필드를 한 단계 더 본다(CAT Action::get_Duration 은 ActionConfig::Duration 을 돌려준다)
 */
export const 필드읽나 = (본문: string, 타입: string | undefined, 필드: string, 타입들: readonly 코드타입[] = []): boolean => {
  const 맞나 = (b: string, 식: RegExp): boolean => [...b.matchAll(식)].some((m) => m[2] === 필드 && (타입 === undefined || 끝이름(m[1]!) === 타입));
  return 맞나(본문, 필드읽기) || 맞나(본문, 겟부르기) || [...본문.matchAll(겟부르기)].some((m) => m[2] === 필드 && 본문찾기(타입들, 끝이름(m[1]!), `get_${필드}`).some((b) => 맞나(b, 필드읽기)));
};

const 모든타입 = (자료: string, 코드: 게임코드): 코드타입[] => 코드dll들(자료).flatMap((dll) => [...(코드(dll) ?? [])]);
/** 게임 코드가 그 타입에 바로 선언한 필드 — "PlantTypeData.AttackTime" 형태. 상속한 필드는 부모 타입 이름으로 나온다 */
export const 선언필드 = (자료: string, 코드: 게임코드): ReadonlySet<string> =>
  new Set(모든타입(자료, 코드).flatMap(({ 이름, 글 }) => (/^fields: (.*)$/m.exec(글)?.[1] ?? '').split(', ').map((f) => `${끝이름(이름)}.${f}`)));

/**
 * 게임 코드가 한 번도 읽지 않는 데이터 필드 — "PlantTypeData.AttackTime" 형태. 값은 들어 있어도 게임이 쓰지 않는다(CAT 식물 공격 간격 4초 · 실제 8.3초. #16839 가 이 값을 썼다).
 * 확실한 것만 낸다. 빌드 데이터 타입이고, 그 타입이 게임 코드에서 그 필드를 선언하고, 같은 타입의 다른 필드는 읽는 곳이 있어야 한다.
 * 타입을 같이 봐야 한다 — 이름만 보면 다른 타입의 같은 이름 필드(MonsterTypeData.AttackTime)를 읽는 코드 때문에 놓친다.
 * 게임 코드가 없거나, 글로 쓰지 못한 게임 dll 이 있으면(꺼내기가 남긴 skipped.json) 그 dll 이 읽는지 알 수 없어 빈 목록이다
 */
export function 안읽는필드(자료: string, 코드: 게임코드 = 게임코드읽기(자료)): ReadonlySet<string> {
  if (existsSync(join(자료, 게임자리.게임코드, 'skipped.json'))) return new Set();
  const 선언 = 선언필드(자료, 코드);
  const 읽음 = new Set(모든타입(자료, 코드).flatMap(({ 글 }) => [...글.matchAll(필드읽기)].map((m) => `${끝이름(m[1]!)}.${m[2]!}`)));
  return new Set([...종류표읽기(자료)].flatMap(([타입, 칸들]) => {
    const 들 = 칸들.map((x) => `${타입}.${x.칸}`).filter((k) => 선언.has(k));
    return 들.some((k) => 읽음.has(k)) ? 들.filter((k) => !읽음.has(k)) : [];
  }));
}

export const 같나 = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
/** 근거가 값 파일이면 그 종류 */
export const 근거종류 = (g: string): string | undefined => (g.startsWith(값파일머리) ? g.slice(값파일머리.length).split('#')[0]!.trim() : undefined);
export interface 근거자료 { 판단: 근거판단; 코드: 게임코드; 선언: ReadonlySet<string>; 표: 종류표; 안읽는: ReadonlySet<string> }

/** 숫자와 + - * / 괄호만 계산한다 — 다른 글자가 들면 실행하지 않는다 */
const 계산 = (식: string): number => {
  if (!/^[\d.+\-*/() ]+$/.test(식)) return NaN;
  try {
    return Number(new Function(`return (${식});`)());
  } catch {
    return NaN;
  }
};

/** 빌드 데이터 경로의 끝 필드를 담은 타입 — "SniperAttackAction#<데이터 이름>.Config.Duration" 은 종류표가 적은 Config 의 타입 ActionConfig 다. 타입을 모르는 필드(목록)를 지나면 undefined */
const 빌드주인 = (타입: string, 조각들: readonly string[], 표: 종류표): string | undefined =>
  조각들.slice(1, -1).reduce<string | undefined>((t, 칸) => 표.get(t ?? '')?.find((x) => x.칸 === 칸)?.타입, 타입);

/** 뒤 의 값이 근거에서 나오나 — 식의 숫자가 모두 근거(게임 코드 메서드의 상수 · 값 파일이나 빌드 데이터의 필드)에 있고, 그 필드를 근거 메서드가 읽고, 식의 결과가 뒤 의 숫자와 같아야 한다 */
export function 근거걸림(자료: string, c: 지도수정, { 판단, 코드, 선언, 표, 안읽는 }: 근거자료): string[] {
  const 본문들: string[] = [];
  const 읽은: { 타입: string | undefined; 이름: string; 수: number }[] = [];
  const 틀림: string[] = [];
  for (const g of c.근거) {
    if (g.startsWith(코드머리)) {
      const r = 코드메서드(자료, g, 코드);
      if ('왜' in r) 틀림.push(r.왜);
      else 본문들.push(r.본문);
      continue;
    }
    const r = 출처숫자(g, 판단);
    if ('틀림' in r) { 틀림.push(r.틀림); continue; }
    const [머리, 경로] = [g.slice(0, g.indexOf('#')), g.slice(g.indexOf('#') + 1).trim()];
    const 조각들 = 경로.split('.').map((x) => x.replace(/\[\d+\]$/, ''));
    const 부모 = (판단.값파일값(근거종류(머리) ?? '') as Record<string, unknown> | undefined)?.[경로.slice(0, 경로.lastIndexOf('.'))];
    const 타입 = 근거종류(머리) === undefined ? 빌드주인(머리.split(':')[1]!.trim(), 조각들, 표) : typeof 부모 === 'string' ? 참조글.exec(부모)?.[2] : 조각들.at(-2);
    // 타입을 모르거나(목록 안) 부모 타입에서 상속한 필드면 이름만 본다
    읽은.push({ 타입: 선언.has(`${타입 ?? ''}.${조각들.at(-1)!}`) ? 타입 : undefined, 이름: 조각들.at(-1)!, 수: r.수 });
  }
  const 타입들 = 모든타입(자료, 코드);
  const 코드있다 = 타입들.length > 0;
  if (코드있다 && !c.근거.some((g) => g.startsWith(코드머리))) 틀림.push('게임 코드가 있는 빌드다 — 그 값을 읽는 메서드를 "게임 코드:<dll>:<타입>::<메서드>" 근거로 단다');
  if (!코드있다 && c.근거.some((g) => !g.startsWith(코드머리) && !g.startsWith(값파일머리))) 틀림.push('게임 코드가 없는 빌드다 — 빌드 데이터의 값을 게임이 쓰는지 확인할 수 없어 값 파일 근거만 받는다');
  for (const r of 읽은) {
    const 필드 = r.타입 === undefined ? r.이름 : `${r.타입}.${r.이름}`;
    if (안읽는.has(필드)) 틀림.push(`근거 필드 ${필드} 는 게임이 읽지 않는다`);
    else if (코드있다 && !본문들.some((b) => 필드읽나(b, r.타입, r.이름, 타입들))) 틀림.push(`근거로 단 메서드가 필드 ${필드} 을 읽지 않는다`);
  }
  const 재료 = [...읽은.map((r) => r.수), ...본문들.flatMap(코드숫자들)];
  const 수들 = c.식.match(/\d+(?:\.\d+)?/g) ?? [];
  const 없는 = 수들.filter((n) => !재료.some((m) => 같나(m, Number(n))));
  // 단위를 변환하는 수 하나는 근거 없이 쓴다(1 / 0.5 · 300 / 1000)
  const 단위만 = 없는.length === 1 && 수들.length > 1 && [1, 60, 100, 1000].includes(Number(없는[0]));
  if (없는.length > 0 && !단위만) 틀림.push(`식의 ${없는.join(' · ')} 이 근거에 없다`);
  if (!같나(계산(c.식), 끝수(c.뒤))) 틀림.push(`식 ${c.식} 의 결과가 뒤 의 숫자 ${끝수(c.뒤)} 와 다르다(식은 숫자와 + - * / 괄호만 쓴다)`);
  return 틀림;
}
