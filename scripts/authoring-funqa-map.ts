// fun QA 지도 비교 — 시뮬에 넣은 숫자를 게임 지도(DB) 줄과 비교하고, 지도가 틀린 곳을 적은 설계서 지도수정 을 검사해 줄 글에 적용한다 (도메인/게임-플레이 "지도 업데이트" · 결정 49)
// 게임마다 이름이 다르니 코드는 필드 이름을 모른다. 시뮬 값의 근거가 가리키는 줄에 그 숫자가 있는지와, 게임 코드가 읽지 않는 필드의 값인지만 본다
import { 코드dll들, 코드머리, 코드메서드, 코드숫자들, 게임코드읽기, 안읽는필드, 필드읽나 } from './authoring-funqa-code.js';
import { type 선택, type 설계, type 지도수정, 읽기, 자료안 } from './authoring-funqa-design.js';
import type { 지도줄 } from './authoring-game-find.js';
import { 출처숫자 } from './authoring-game-sim-link.js';
import { type 근거판단, 근거아닌종류, 근거찾기, 값파일머리, 자료근거판단 } from './authoring-game-sim-sources.js';
import { 참조글 } from './authoring-learn-check.js';
import { 글에있나, 조각수, 조각식 } from './authoring-learn-prd-table.js';
import { 배운줄걸림 } from './authoring-words.js';

export const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
export const 목록 = (v: unknown): Record<string, unknown>[] => (Array.isArray(v) ? v.map(객체) : []);
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '' && v.length <= 300;
const 같나 = (a: number, b: number): boolean => Math.abs(a - b) < 1e-6;
/** 조각에 적힌 값 — 마지막 숫자다("레벨 2 공격 간격 4" 는 4). 없으면 NaN */
export const 끝수 = (조각: string): number => Number(조각.match(/\d+(?:\.\d+)?/g)?.at(-1));
export const 몇개 = (들: readonly string[], n: number): string => `${들.slice(0, n).join(' · ')}${들.length > n ? ` 외 ${들.length - n}건` : ''}`;

/** 시뮬에 넣은 숫자 — 설치물은 레벨마다라 여럿이다. 입력은 시뮬 입력 파일(적 · 웨이브)에서 온 값이고 이름이 맵 키나 적 이름이다 */
export interface 시뮬값 { 이름: string; 필드: string; 값들: number[]; 근거: readonly string[]; 입력?: true }

const 숫자들 = (v: unknown, 앞 = ''): [string, number][] =>
  typeof v === 'number' ? [[앞, v]] : Object.entries(객체(v)).flatMap(([k, x]) => 숫자들(x, 앞 === '' ? k : `${앞}.${k}`));
const 묶기 = (이름: string, 근거: readonly string[], 것들: readonly unknown[]): 시뮬값[] => {
  const 표 = new Map<string, number[]>();
  for (const [필드, v] of 것들.flatMap((x) => 숫자들(x))) 표.set(필드, [...(표.get(필드) ?? []), v]);
  return [...표].map(([필드, 값들]) => ({ 이름, 필드, 값들, 근거 }));
};

/**
 * 시뮬 입력 파일의 적 체력 · 속도, 웨이브 출현 수 · 간격, 둘째 웨이브부터의 쉬는 시간.
 * ponytail: 첫 웨이브 쉬는초(게임마다 다른 필드 · CAT PreTime) · 시작초 · 보상 · 피해 · 처음초는 계산한 값이 많아 안 본다. 그 값이 틀려 싱크가 어긋나면 넓힌다
 */
function 입력값들(자료: string, 설: 설계, 맵: string): 시뮬값[] {
  const f = 객체(읽기(자료안(자료, 설.맵들[맵] ?? '') ?? ''));
  const 근거들 = 객체(f.근거들);
  const 하나 = (이름: string, 필드: string, v: unknown, 경로: string): 시뮬값[] => {
    const g = 근거찾기(경로, 근거들);
    return typeof v === 'number' && typeof g === 'string' ? [{ 이름, 필드, 값들: [v], 근거: [g.trim()], 입력: true }] : [];
  };
  return [
    ...목록(f.적종류).flatMap((e) => ['체력', '속도'].flatMap((k) => 하나(String(e.이름), k, e[k], `적종류.${String(e.이름)}.${k}`))),
    ...목록(f.웨이브).flatMap((w, i) => [
      ...(i === 0 ? [] : 하나(맵, '쉬는초', w.쉬는초, `웨이브.${i}.쉬는초`)),
      ...목록(w.출현).flatMap((s, j) => ['수', '간격'].flatMap((k) => 하나(맵, `출현 ${k}`, s[k], `웨이브.${i}.출현.${j}.${k}`))),
    ]),
  ];
}

export const 시뮬값들 = (자료: string, 설: 설계, 맵들: readonly string[]): 시뮬값[] => [
  ...설.설치물들.flatMap((t) => 묶기(t.이름, t.근거, t.레벨)),
  ...설.캐릭터들.flatMap(({ 이름, 근거, ...값 }) => 묶기(이름, 근거, [값])),
  ...(설.적덮기 === undefined ? [] : 묶기('적덮기', 설.적덮기.근거, [{ 보상: 설.적덮기.보상, 끝초당피해: 설.적덮기.끝초당피해 }])),
  ...맵들.flatMap((맵) => 입력값들(자료, 설, 맵)),
];

/** 줄이 옮겨 온 값 파일 종류 — data.대봄.값파일 이 그 이름이다 */
const 줄종류 = (x: 지도줄): string | undefined => { const v = 객체(객체(x.learned?.data).대봄).값파일; return typeof v === 'string' ? v : undefined; };
const 근거종류 = (g: string): string | undefined => (g.startsWith(값파일머리) ? g.slice(값파일머리.length).split('#')[0]!.trim() : undefined);
/**
 * 시뮬 값의 근거가 가리키는 지도 줄 — 지도 키이거나 같은 값 파일에서 옮긴 줄이다. 측정 값을 담지 않는 종류와 추측 · 뒤집힌 줄은 뺀다.
 * 시뮬 입력 값은 값 파일에서 옮긴 줄만 본다. 규칙 줄은 합계나 설명이라 길 · 묶음마다의 수가 없다(CAT rule:겨울출현순서 는 웨이브 합계만 적었다)
 */
export const 비교줄들 = (v: 시뮬값, 줄들: readonly 지도줄[]): 지도줄[] => {
  const 종류들 = new Set(v.근거.map(근거종류));
  return 줄들.filter((x) => {
    const 종류 = 줄종류(x);
    const 이어짐 = (종류 !== undefined && 종류들.has(종류)) || (v.근거.includes(x.key) && (v.입력 === undefined || 종류 !== undefined));
    return 이어짐 && !근거아닌종류.has(x.kind) && x.learned?.belief !== 'GUESS' && x.learned?.belief !== 'OVERTURNED';
  });
};

/** 글에 지도수정 하나를 적용한다 — 이미 뒤 조각이 적힌 글은 그대로다(이어서 측정이 같은 설계를 다시 쓴다) */
export const 적용 = (글: string, c: 지도수정): string => (조각수(글, c.뒤) > 0 ? 글 : 글.replace(조각식(c.앞), () => c.뒤));
const 고친글 = (x: 지도줄, 수정들: readonly 지도수정[]): string => 수정들.filter((c) => c.키.includes(x.key)).reduce(적용, x.learned?.text ?? '');

/** 측정한 값이 아닌 data 필드 — 비교할 조건 · 이유 글 · 요구사항 번호 · 앞 정정 기록 */
const 값아닌 = new Set(['대봄', '안옮김', '안옮김칸', '안펼침', '요구', '정정']);
interface 볼것 { 설: 설계; 줄들: readonly 지도줄[]; 값들: readonly 시뮬값[]; 판단: 근거판단; 코드: ReturnType<typeof 게임코드읽기>; 안읽는: ReadonlySet<string> }
const 가정했나 = (설: 설계, ...말들: (string | number)[]): boolean => 설.가정.some((g) => 말들.every((x) => (typeof x === 'number' ? 글에있나(g, x) : g.includes(x))));

/** 지도 줄에 적힌 값 — 수정을 적용한 글과 data. 게임이 읽지 않는 필드의 값은 뺀다(글을 수정해도 data 에는 남아 있다) */
function 비교글(x: 지도줄, 볼: 볼것): string {
  if (x.learned === null) return x.line;
  const 안 = new Set(안읽는값들(줄종류(x), 볼).map((u) => u.경로));
  return `${고친글(x, 볼.설.지도수정 ?? [])} ${JSON.stringify(x.learned.data, (k, v: unknown) => (값아닌.has(k) || 안.has(k) ? undefined : v))}`;
}

/**
 * 시뮬 값이 지도 줄에 없는 곳 — 레벨마다 짝짓지 않고 그 항목의 줄을 모두 합쳐 본다(키우는 값은 앞 레벨 줄에 적혀 있다). 0 은 그 효과를 쓰지 않는다는 뜻이라 안 본다(범위 0).
 * ponytail: 작은 정수가 다른 값과 우연히 같으면 놓친다
 */
function 비교걸림(볼: 볼것): string[] {
  const 곳들 = new Map<string, Set<string>>();
  for (const v of 볼.값들) {
    const 줄 = 비교줄들(v, 볼.줄들);
    if (줄.length === 0 && v.입력) continue;
    const 글 = 줄.map((x) => 비교글(x, 볼)).join('\n');
    const 없는 = [...new Set(v.값들)].filter((n) => n !== 0 && !글에있나(글, n) && !가정했나(볼.설, v.이름, n));
    const 어디 = `${줄.length === 0 ? '비교할 지도 줄이 없는 값(근거에 값이 적힌 지도 키나 값파일: 을 단다)' : `지도 줄 ${몇개(줄.map((x) => x.key), 3)} 에 없는 값`} — ${v.이름}: `;
    if (없는.length > 0) 곳들.set(어디, (곳들.get(어디) ?? new Set()).add(`${v.필드} ${없는.join(' · ')}`));
  }
  return [...곳들].map(([어디, 들]) => 어디 + [...들].join(', '));
}

/** 값 파일 하나에서 게임이 읽지 않는 필드의 값들 — 누구는 데이터 하나(타입 + 이름)라 같은 데이터를 보여 주는 다른 줄을 찾는 데 쓴다. 홀로면 그 파일에 같은 숫자가 또 없다 */
function 안읽는값들(종류: string | undefined, { 판단, 안읽는 }: 볼것): { 경로: string; 필드: string; 누구: string; 수: number; 홀로: boolean }[] {
  const 칸 = 종류 === undefined ? {} : 객체(판단.값파일값(종류));
  return Object.entries(칸).flatMap(([경로, 수]) => {
    const i = 경로.lastIndexOf('.');
    const 부모 = 칸[경로.slice(0, i)];
    const [, 이름, 타입] = (typeof 부모 === 'string' ? 참조글.exec(부모) : null) ?? [];
    const 필드 = `${타입 ?? ''}.${경로.slice(i + 1)}`;
    return typeof 수 === 'number' && 안읽는.has(필드) ? [{ 경로, 필드, 누구: `${타입!}:${이름!}`, 수, 홀로: !Object.entries(칸).some(([k, x]) => k !== 경로 && x === 수) }] : [];
  });
}
const 묶음글 = (수들: readonly number[]): string => [...new Set(수들)].sort((a, b) => a - b).join(',');

/**
 * 시뮬 값이 게임이 읽지 않는 필드에서 왔나 — 값 묶음이 그 필드와 같고 같은 값 파일들의 다른 필드에는 그런 묶음이 없을 때다.
 * CAT 식물 공격 간격 4초(#16839)와, 모르는 둔화 시간을 공격 간격과 같게 정한 4초(#16831 · #16834 · #16839)가 이렇게 들어갔다
 */
function 안읽는값걸림(볼: 볼것): string[] {
  return 볼.값들.flatMap((v) => {
    const 종류들 = [...new Set([...v.근거.map(근거종류), ...비교줄들(v, 볼.줄들).map(줄종류)])].filter((x) => x !== undefined);
    const 안 = new Map(종류들.flatMap((k) => 안읽는값들(k, 볼)).map((u) => [u.경로, u.필드]));
    if (안.size === 0) return [];
    const 묶음 = new Map<string, number[]>();
    for (const k of 종류들) for (const [p, n] of Object.entries(객체(볼.판단.값파일값(k)))) if (typeof n === 'number') 묶음.set(p, [...(묶음.get(p) ?? []), n]);
    const 같은 = [...묶음].filter(([, 수들]) => 묶음글(수들) === 묶음글(v.값들)).map(([p]) => p);
    const 필드 = 같은.length > 0 && 같은.every((p) => 안.has(p)) ? 안.get(같은[0]!)! : null;
    return 필드 === null || 가정했나(볼.설, v.이름, 필드.split('.')[1]!) ? [] : [`${v.이름} ${v.필드} ${[...new Set(v.값들)].join(' · ')}: 게임이 읽지 않는 필드 ${필드} 의 값이다 — 게임 코드에서 실제로 쓰는 값을 찾아 넣는다`];
  });
}

/** 지도 글에 게임이 읽지 않는 필드의 값이 남은 줄 — 시뮬에 넣은 항목의 줄과 같은 데이터를 보여 주는 줄을 본다. 수정 항목이 있으면 같은 조각이 든 줄도 같이 수정하게 한다 */
function 남은줄걸림(볼: 볼것): string[] {
  const 수정들 = 볼.설.지도수정 ?? [];
  const 설계줄 = new Set(볼.값들.filter((v) => v.입력 === undefined).flatMap((v) => 비교줄들(v, 볼.줄들)));
  const 누구들 = new Set([...설계줄].flatMap((x) => 안읽는값들(줄종류(x), 볼)).map((u) => u.누구));
  const 곳들 = new Map<string, string[]>();
  for (const x of 볼.줄들) {
    if (못고칠줄(x) !== null || 수정들.some((c) => c.키.includes(x.key))) continue;
    const 글 = x.learned!.text;
    // 앞 측정이 업데이트한 줄은 이전 값이 설명으로 남을 수 있다("AttackTime 4(게임이 읽지 않음) · 실제 공격 간격 8.3") — 다시 수정하라고 하지 않는다
    const 정정됨 = 목록(객체(x.learned!.data).정정).map((c) => 끝수(String(c.앞)));
    for (const u of 안읽는값들(줄종류(x), 볼).filter((y) => (설계줄.has(x) || 누구들.has(y.누구)) && !정정됨.some((n) => 같나(n, y.수)))) {
      const 같은 = 수정들.find((c) => 같나(끝수(c.앞), u.수) && 조각수(글, c.앞) > 0);
      const 무엇 = 같은 !== undefined ? `"${같은.앞}" 이 다른 지도 줄에도 있다 — 같은 값이면 그 지도수정 의 키에 넣고 다른 값이면 항목을 따로 쓴다`
        : u.홀로 && 글에있나(글, u.수) && !가정했나(볼.설, u.필드.split('.')[1]!) ? `지도 줄 글에 게임이 읽지 않는 필드 ${u.필드} 의 값이 적혀 있다 — 실제로 쓰는 값을 확인해 지도수정 에 적는다` : null;
      if (무엇 !== null) 곳들.set(무엇, [...(곳들.get(무엇) ?? []), `${x.key}(${u.수})`]);
    }
  }
  return [...곳들].map(([무엇, 키들]) => `${무엇}: ${몇개(키들, 30)}`);
}

/** 이 일이 수정하지 않는 줄의 이유 — 배운 글이 없거나 사람이 정하는 줄(결함 후보 · 뒤집힘 · 사람이 적은 줄). 수정해도 되면 null */
export const 못고칠줄 = (x: 지도줄 | undefined): string | null =>
  x === undefined ? '지도에 없다' : x.learned === null ? '배운 글이 없는 줄이다' : x.kind === 'ODD' || x.learned.belief === 'OVERTURNED' || (x.learned.marks ?? []).includes('HUMAN') ? '사람이 정하는 줄이라 수정하지 않는다' : null;

/** 숫자와 + - * / 괄호만 계산한다 — 다른 글자가 들면 실행하지 않는다 */
const 계산 = (식: string): number => {
  if (!/^[\d.+\-*/() ]+$/.test(식)) return NaN;
  try {
    return Number(new Function(`return (${식});`)());
  } catch {
    return NaN;
  }
};

/** 뒤 의 값이 근거에서 나오나 — 식의 숫자가 모두 근거(게임 코드 메서드의 상수 · 값 파일이나 빌드 데이터의 필드)에 있고, 그 필드를 근거 메서드가 읽고, 식의 결과가 뒤 의 숫자와 같아야 한다 */
function 근거걸림(자료: string, c: 지도수정, { 판단, 코드, 안읽는 }: 볼것): string[] {
  const 본문들: string[] = [];
  const 읽은: { 필드: string; 이름: string; 수: number }[] = [];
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
    const 이름 = 경로.split('.').at(-1)!.replace(/\[\d+\]$/, '');
    const 부모 = 객체(판단.값파일값(근거종류(머리) ?? ''))[경로.slice(0, 경로.lastIndexOf('.'))];
    const 타입 = 근거종류(머리) === undefined ? 머리.split(':')[1]!.trim() : typeof 부모 === 'string' ? 참조글.exec(부모)?.[2] : undefined;
    읽은.push({ 필드: `${타입 ?? ''}.${이름}`, 이름, 수: r.수 });
  }
  const 코드있다 = 코드dll들(자료).length > 0;
  if (코드있다 && !c.근거.some((g) => g.startsWith(코드머리))) 틀림.push('게임 코드가 있는 빌드다 — 그 값을 읽는 메서드를 "게임 코드:<dll>:<타입>::<메서드>" 근거로 단다');
  for (const r of 읽은) {
    if (안읽는.has(r.필드)) 틀림.push(`근거 필드 ${r.필드} 는 게임이 읽지 않는다`);
    else if (코드있다 && !본문들.some((b) => 필드읽나(b, r.이름))) 틀림.push(`근거로 단 메서드가 필드 ${r.이름} 을 읽지 않는다`);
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

/** 지도수정 하나가 확인한 값인가. 게임 코드를 읽을 수 없는 빌드(IL2CPP)는 실제 플레이 비교가 대신 확인한다(authoring-funqa-map-put.ts) */
function 수정걸림(자료: string, i: number, 볼: 볼것): string[] {
  const { 줄들 } = 볼;
  const 수정들 = 볼.설.지도수정!;
  const c = 수정들[i]!;
  const [전, 후] = [끝수(c.앞), 끝수(c.뒤)];
  const 틀림: string[] = [];
  for (const k of c.키) {
    const x = 줄들.find((y) => y.key === k);
    const 왜 = 못고칠줄(x);
    if (왜 !== null) { 틀림.push(`키 ${k}: ${왜}`); continue; }
    const 글 = 고친글(x!, 수정들.slice(0, i));
    if (조각수(글, c.뒤) === 0 && 조각수(글, c.앞) !== 1) 틀림.push(`키 ${k}: 글에 "${c.앞}" 이 ${조각수(글, c.앞)}번 있다(한 번이어야 한다)`);
  }
  틀림.push(...근거걸림(자료, c, 볼));
  if (Number.isNaN(전) || 전 === 후) 틀림.push('앞 · 뒤 의 마지막 숫자가 이전 값 · 신규 값이어야 한다');
  if (!볼.값들.some((v) => v.필드 === c.필드 && v.값들.some((n) => 같나(n, 후)) && 비교줄들(v, 줄들).some((x) => c.키.includes(x.key)))) 틀림.push(`시뮬에 넣은 ${c.필드} 가운데 이 줄들을 근거로 단 ${후} 이 없다 — 시뮬에 넣은 값만 지도에 저장한다`);
  return [...틀림, ...배운줄걸림({ text: c.뒤 })].map((x) => `지도수정 ${i + 1}번(${c.필드}): ${x}`);
}

/** 지도수정 의 형태 — 에이전트도 서버로 보내기 전에 본다(자식 계정이 쓴 파일이다) */
export const 수정형태맞나 = (v: unknown): v is 지도수정[] =>
  Array.isArray(v) && v.map(객체).every((c) => ['필드', '앞', '뒤', '식'].every((k) => 글인가(c[k])) && ['키', '근거'].every((k) => Array.isArray(c[k]) && c[k].length > 0 && c[k].every(글인가)));

/**
 * 앞 측정이 지도에 저장한 값(data.정정)이 이번 빌드에서도 맞나 — 게임이 그 값을 변경했으면 같은 근거에서 다른 숫자가 나온다. 시뮬에 그 값을 넣은 줄만 본다.
 * 게임 코드로 확인한 값은 게임 코드가 없는 빌드에서 다시 볼 수 없어 넘어간다
 */
function 정정걸림(자료: string, 볼: 볼것): string[] {
  const 곳들 = new Map<string, Set<string>>();
  const 코드없다 = 코드dll들(자료).length === 0;
  for (const v of 볼.값들) {
    for (const x of 비교줄들(v, 볼.줄들).filter((y) => !(볼.설.지도수정 ?? []).some((c) => c.키.includes(y.key)))) {
      const 정정들: unknown = 목록(객체(x.learned?.data).정정).map((c) => ({ ...c, 키: [x.key] }));
      for (const c of 수정형태맞나(정정들) ? 정정들 : []) {
        const 값 = 끝수(c.뒤);
        if (c.필드 !== v.필드 || !v.값들.some((n) => 같나(n, 값)) || 조각수(x.learned!.text, c.뒤) === 0 || 가정했나(볼.설, v.이름, 값) || (코드없다 && c.근거.some((g) => g.startsWith(코드머리)))) continue;
        const 왜 = 근거걸림(자료, c, 볼);
        const 무엇 = `앞 측정이 지도에 저장한 "${c.뒤}" 이 이번 빌드의 근거와 다르다(${왜.join(' · ')}) — 다시 확인해 지도수정 에 적는다. 값이 그대로면 가정 한 줄에 이름과 값을 적는다`;
        if (왜.length > 0) 곳들.set(무엇, (곳들.get(무엇) ?? new Set()).add(x.key));
      }
    }
  }
  return [...곳들].map(([무엇, 키들]) => `${무엇}: ${몇개([...키들], 30)}`);
}

const 걸림상한 = 40;
/** 설계 검사에 더한다 — 시뮬 값과 지도가 다른 곳과 틀린 지도수정. 빈 목록이면 Pass. 입력 검사를 지난 설계만 준다 */
export function 지도걸림(자료: string, 설: 설계, 고른: 선택, 줄들: readonly 지도줄[]): string[] {
  if (설.지도수정 !== undefined && !수정형태맞나(설.지도수정)) return ['지도수정 은 { 필드, 키[], 앞, 뒤, 식, 근거[] } 의 목록이고 글은 1~300자다'];
  const 코드 = 게임코드읽기(자료);
  const 볼: 볼것 = { 설, 줄들, 값들: 시뮬값들(자료, 설, 고른.maps), 판단: 자료근거판단(자료), 코드, 안읽는: 안읽는필드(자료, 코드) };
  const 걸림 = [...new Set([...(설.지도수정 ?? []).flatMap((_, i) => 수정걸림(자료, i, 볼)), ...정정걸림(자료, 볼), ...안읽는값걸림(볼), ...남은줄걸림(볼), ...비교걸림(볼)])];
  return 걸림.length === 0 ? [] : [
    ...걸림.slice(0, 걸림상한), ...(걸림.length > 걸림상한 ? [`외 ${걸림.length - 걸림상한}건`] : []),
    '지도와 다른 값은 funqa-author.md "지도와 비교하기" 대로 맞춘다: ① 시뮬 값이 틀렸으면 지도 값을 쓴다 ② 지도가 틀렸으면 게임 코드 · 값 파일로 확인해 지도수정 에 적는다 ③ 지도에 없고 확인할 방법도 없는 값, 여러 값으로 계산한 값만 가정 한 줄에 이름과 값을 같이 적는다',
  ];
}
