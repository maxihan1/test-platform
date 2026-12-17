// fun QA 가 게임 코드 글(game-code/<dll>.txt · authoring-game-code.py)을 읽는 곳 — 근거로 적은 메서드 찾기 · 메서드 안 숫자와 읽는 필드 · 게임이 한 번도 읽지 않는 데이터 필드 (도메인/게임-플레이 "게임 규칙 배우기" 1 · "지도 업데이트")
import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import { 종류표읽기 } from './authoring-game-bundles.js';
import { 게임자리 } from './authoring-game.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

export const 코드머리 = '게임 코드:';
export const 코드근거꼴 = /^게임 코드:([A-Za-z0-9_-][A-Za-z0-9._-]{0,120}):(.+)::([^:]+)$/;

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

/**
 * 근거 "게임 코드:<dll>:<타입>::<메서드>" 가 가리키는 메서드의 본문 — 이름이 같은 메서드가 여럿이면 다 잇는다. 없으면 이유 글.
 * 타입은 전체 이름이나 끝 이름(`.` · `/` 뒤)으로 맞춘다. 없는 함수를 지어내 근거로 적지 않게 본다
 */
export function 코드메서드(자료: string, 근거: string, 코드: 게임코드): { 본문: string } | { 왜: string } {
  const m = 코드근거꼴.exec(근거);
  if (m === null) return { 왜: `근거 ${근거} 는 "게임 코드:<dll>:<타입>::<메서드>" 형태가 아니다` };
  const [, dll, 타입, 메서드] = m as unknown as [string, string, string, string];
  const 타입들 = 코드(dll);
  if (타입들 === null) return { 왜: `게임 코드 ${dll}.txt 가 없다 — ${join(자료, 게임자리.게임코드)} 에 있는 dll 이름을 쓴다` };
  const 본문들 = 타입들.filter(({ 이름 }) => 이름 === 타입 || 이름.endsWith(`.${타입}`) || 이름.endsWith(`/${타입}`))
    .flatMap(({ 글 }) => 글.split('\n== method ').slice(1)).filter((b) => [메서드, `${메서드} (몸 없음)`].includes(b.split('\n')[0]!));
  return 본문들.length > 0 ? { 본문: 본문들.join('\n') } : { 왜: `게임 코드 ${dll}.txt 에 ${타입}::${메서드} 이 없다 — "#### type" · "== method" 줄의 이름을 그대로 쓴다` };
}

/** 메서드 본문에 적힌 숫자 상수 — `ldc.r4 0.3` · `ldc.i4.s 10` · `ldc.i4.5` */
export const 코드숫자들 = (본문: string): number[] =>
  [...본문.matchAll(/^\d+: ldc\.[ir][48](?:\.([0-8]|m1))?(?:\.s)?(?: (\S+))?$/gm)].map((m) => Number(m[2] ?? (m[1] === 'm1' ? -1 : m[1])));

const 필드읽기 = /^\d+: lds?flda? (.+)::([^:\s]+)$/gm;
/** 메서드 본문이 그 이름의 필드를 읽나 — 필드를 바로 읽거나 같은 이름의 get 함수를 부른다 */
export const 필드읽나 = (본문: string, 필드: string): boolean =>
  [...본문.matchAll(필드읽기)].some((m) => m[2] === 필드) || 본문.split('\n').some((l) => / call(?:virt)? /.test(l) && l.endsWith(`::get_${필드}`));

/**
 * 게임 코드가 한 번도 읽지 않는 데이터 필드 — "PlantTypeData.AttackTime" 꼴. 값은 들어 있어도 게임이 쓰지 않는다(CAT 식물 공격 간격 4초 · 실제 8.3초. #16839 가 이 값을 썼다).
 * 확실한 것만 낸다. 빌드 데이터 타입이고, 그 타입이 게임 코드에서 그 필드를 선언하고, 같은 타입의 다른 필드는 읽는 곳이 있어야 한다.
 * 타입을 같이 봐야 한다 — 이름만 보면 다른 타입의 같은 이름 필드(MonsterTypeData.AttackTime)를 읽는 코드 때문에 놓친다. 게임 코드가 없으면 빈 목록이다
 */
export function 안읽는필드(자료: string, 코드: 게임코드 = 게임코드읽기(자료)): ReadonlySet<string> {
  const 선언 = new Set<string>();
  const 읽음 = new Set<string>();
  for (const dll of 코드dll들(자료)) {
    for (const { 이름, 글 } of 코드(dll) ?? []) {
      const 짧은 = 이름.split(/[./]/).at(-1)!;
      for (const f of (/^fields: (.*)$/m.exec(글)?.[1] ?? '').split(', ')) 선언.add(`${짧은}.${f}`);
      for (const m of 글.matchAll(필드읽기)) 읽음.add(`${m[1]!}.${m[2]!}`);
    }
  }
  return new Set([...종류표읽기(자료)].flatMap(([타입, 칸들]) => {
    const 들 = 칸들.map((x) => `${타입}.${x.칸}`).filter((k) => 선언.has(k));
    return 들.some((k) => 읽음.has(k)) ? 들.filter((k) => !읽음.has(k)) : [];
  }));
}
