// fun QA 지도 업데이트 — 설계 검사를 지난 지도수정 을 규칙 확인 측정 기록과 비교하고, 확인한 값만 서버의 게임 지도(DB) 줄에 이전 값 · 근거 · 빌드와 같이 저장한다 (도메인/게임-플레이 "지도 업데이트" · 결정 49)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { 요소검사 } from '../apps/admin/src/prd/gameMap.js';
import { 규칙확인값 } from './authoring-funqa-check.js';
import { 코드머리 } from './authoring-funqa-code.js';
import { type 선택, type 설계, type 지도수정, 선택파일, 설계파일, 설계폴더, 읽기 } from './authoring-funqa-design.js';
import { 맵싱크 } from './authoring-funqa-learn.js';
import { 객체, 목록, 몇개, 못고칠줄, 비교줄들, 수정형태맞나, 적용 } from './authoring-funqa-map.js';
import { type 지도줄, 배움떼기, 지도읽기 } from './authoring-game-find.js';
import { 게임자리 } from './authoring-game.js';
import { 부른다 } from './authoring-io.js';
import { 글자들 } from './authoring-learn-map.js';
import { 끝수 } from './authoring-learn-prd-table.js';
import { 계정섞였나 } from './authoring-reverse.js';
import { type 화면통로, 안전히읽기 } from './authoring-screens-keep-io.js';

const 실측파일 = (자료: string): string => join(자료, 설계폴더, '확인', '지도수정.json');
/** 이전 값 · 신규 값으로 각각 재현한 엔진 싱크(측정 기록이 있는 맵 평균). 측정 기록이 없거나 시뮬 입력 파일의 값이면 null */
type 실측 = { 이전: number; 신규: number } | null;

/** 그 경로의 값이 후 이면 전 으로 */
const 값대체 = (v: unknown, [k, ...남은]: readonly string[], 후: number, 전: number): unknown => {
  if (k === undefined) return v === 후 ? 전 : v;
  return k in 객체(v) ? { ...객체(v), [k]: 값대체(객체(v)[k], 남은, 후, 전) } : v;
};

/**
 * 항목 하나만 지도의 이전 값으로 되돌린 설계 — 그 지도 줄을 근거로 단 설치물 · 캐릭터 · 적덮기에서. 달라진 곳이 없으면 null.
 * ponytail: 신규 값이 같은 레벨은 모두 그 항목의 이전 값으로 되돌린다(CAT RedFlower 는 레벨마다 이전 값이 5 · 4 · 3 이다). 저장할지 정하는 어림이라, 레벨마다 싱크가 갈리는 게임이 나오면 키에서 레벨을 짝짓는다
 */
function 이전설계(설: 설계, c: 지도수정, 줄들: readonly 지도줄[]): 설계 | null {
  const 이것 = (x: { 근거: string[] }): boolean => 비교줄들({ 이름: '', 필드: '', 값들: [], 근거: x.근거 }, 줄들).some((y) => c.키.includes(y.key));
  const 대체 = <T>(x: T): T => 값대체(x, c.필드.split('.'), 끝수(c.뒤), 끝수(c.앞)) as T;
  const 앞: 설계 = {
    ...설,
    설치물들: 설.설치물들.map((t) => (이것(t) ? { ...t, 레벨: t.레벨.map(대체) } : t)),
    캐릭터들: 설.캐릭터들.map((x) => (이것(x) ? 대체(x) : x)),
    ...(설.적덮기 === undefined || !이것(설.적덮기) ? {} : { 적덮기: 대체(설.적덮기) }),
  };
  return JSON.stringify(앞) === JSON.stringify(설) ? null : 앞;
}

/** 검사 명령 "지도수정"(자식 계정 — 세계 코드를 실행한다) — 항목마다 이전 값 · 신규 값의 엔진 싱크를 실측파일에 쓴다 */
export function 실측비교(자료: string): string[] {
  const 고른 = 읽기<선택>(선택파일(자료));
  const 설 = 읽기<설계>(설계파일(자료));
  const 지도글 = 안전히읽기(자료, 게임자리.지도, 20_000_000);
  if (고른 === null || 설 === null || 지도글 === null) return ['선택 · 설계 · 지도 파일이 없다'];
  const { 줄들 } = 지도읽기(지도글);
  const 싱크들 = (s: 설계): Map<string, number> => new Map(고른.maps.flatMap((맵) => { const r = 맵싱크(자료, s, 맵); return r !== null && '싱크' in r ? [[맵, r.싱크] as const] : []; }));
  const 신규 = 싱크들(설);
  const 결과 = (설.지도수정 ?? []).map((c): 실측 => {
    const 앞 = 신규.size === 0 ? null : 이전설계(설, c, 줄들);
    const 이전 = 앞 === null ? new Map<string, number>() : 싱크들(앞);
    const 평균 = (표: ReadonlyMap<string, number>): number => Math.round(([...이전.keys()].reduce((a, 맵) => a + (표.get(맵) ?? 0), 0) / 이전.size) * 1000) / 1000;
    return 이전.size === 0 ? null : { 이전: 평균(이전), 신규: 평균(신규) };
  });
  mkdirSync(dirname(실측파일(자료)), { recursive: true });
  writeFileSync(실측파일(자료), JSON.stringify(결과));
  return [];
}

/** 저장하지 않는 이유 — 게임 코드로 확인한 값은 실제 플레이가 이전 값에만 맞을 때, 게임 코드가 없는 빌드의 값은 실제 플레이가 신규 값에 맞는지 확인하지 못했을 때다. 저장해도 되면 null */
export function 안저장(c: 지도수정, 실: 실측): string | null {
  const 맞음 = (싱크: number): boolean => 싱크 >= 규칙확인값.문턱;
  const 글 = 실 === null ? '실제 플레이와 비교한 기록이 없다' : `엔진 싱크가 이전 값 ${Math.round(실.이전 * 100)}% · 신규 값 ${Math.round(실.신규 * 100)}% 다`;
  if (c.근거.some((g) => g.startsWith(코드머리))) return 실 !== null && 맞음(실.이전) && !맞음(실.신규) ? `실제 플레이가 이전 값에 맞는다(${글})` : null;
  return 실 !== null && 맞음(실.신규) && 실.신규 > 실.이전 ? null : `게임 코드가 없는 빌드인데 실제 플레이로 확인하지 못했다(${글})`;
}

/** 줄 이름 전체 — 지도줄.name 은 이름 안의 " · " 에서 잘린다. 기획서에서 온 종류가 아니면 서버가 보낸 이름으로 덮어써서 전체를 보낸다 */
const 온이름 = (x: 지도줄): string => 배움떼기(x.line).앞.slice(`${x.key} · `.length).split(/ · (?:기획서 |근거 |기획서가 바뀜|서버 |케이스 |거친 케이스 없음)/)[0]!;

/**
 * 에이전트 — 확인한 값을 지도 줄 글에 적용해 저장하고 리포트 주의 문장을 돌려준다(수정할 것이 없으면 빈 글). 저장하지 않은 값 · 줄도 이유와 같이 적는다. 이전 값 · 식 · 근거 · 실측 · 빌드 · 요청 번호는 줄의 data.정정 에 쌓는다.
 * 기획서 값과 믿음은 변경하지 않는다. 저장하지 못해도 측정은 계속한다 — 몇 시간 걸리는 시뮬을 지도 저장 하나로 버리지 않게
 */
export async function 지도업데이트(o: { 통로: 화면통로; 자료: string; 비밀: readonly string[]; 빌드: string | undefined; 지도받기: () => Promise<{ 글: string } | { 까닭: string }>; 비교: () => Promise<string[]>; 알린다: (글: string) => void }): Promise<string> {
  const 수정들: unknown = 읽기<설계>(설계파일(o.자료))?.지도수정 ?? [];
  if (!수정형태맞나(수정들) || 수정들.length === 0) return '';
  rmSync(실측파일(o.자료), { force: true });
  const 걸림 = await o.비교();
  if (걸림.length > 0) o.알린다(`fun QA 지도 값을 실제 플레이와 비교하지 못했다: ${걸림.join(' / ')}`);
  const 실측들 = 읽기<실측[]>(실측파일(o.자료)) ?? [];
  const 볼 = 수정들.map((c, i) => ({ c, 실측: 실측들[i] ?? null, 왜: 안저장(c, 실측들[i] ?? null) }));
  const 안함 = 볼.flatMap(({ c, 왜 }) => (왜 === null ? [] : [`${c.앞} → ${c.뒤}(${왜})`]));
  if (안함.length > 0) o.알린다(`fun QA 게임 지도에 저장하지 않은 값 ${안함.length}건: ${안함.join(' / ')}`);
  const 주의 = (...글들: string[]): string => [...글들, 안함.length === 0 ? '' : `게임 지도와 다른 값으로 시뮬레이션했지만 지도에 저장하지 않은 값이 있습니다: ${몇개(안함, 3)}.`].filter((x) => x !== '').join(' ');
  const 못함 = (왜: string): string => {
    o.알린다(`fun QA 게임 지도를 업데이트하지 못했다: ${왜}`);
    return 주의(`게임 지도에서 틀린 값을 찾았지만 업데이트하지 못했습니다(${왜}).`);
  };
  const 할 = 볼.filter((x) => x.왜 === null);
  if (할.length === 0) return 주의();
  // 서버는 줄의 배운 것을 통째로 대체한다 — 보내기 바로 전에 다시 받은 지도에 적용한다
  const 지도 = await o.지도받기();
  if ('까닭' in 지도) return 못함(`지도를 다시 받지 못했다 · ${지도.까닭}`);
  const { 줄들 } = 지도읽기(지도.글);
  const 종류들 = new Map(줄들.map((x) => [x.kind, [] as string[]]));
  const elements: Record<string, unknown>[] = [];
  const 뺀: string[] = [];
  const 된 = new Set<지도수정>();
  let 이미 = 0;
  for (const 키 of new Set(할.flatMap(({ c }) => c.키))) {
    const x = 줄들.find((y) => y.key === 키);
    const 왜 = 못고칠줄(x);
    if (x === undefined || x.learned === null || 왜 !== null) { 뺀.push(`${키}(${왜 ?? '줄이 없다'})`); continue; }
    const 들 = 할.filter(({ c }) => c.키.includes(키));
    const 정정: Record<string, unknown>[] = [];
    let 글: string | null = x.learned.text;
    for (const { c, 실측 } of 들) {
      const 다음: string | null = 글 === null ? null : 적용(글, c);
      if (다음 !== null && 다음 !== 글) 정정.push({ 필드: c.필드, 앞: c.앞, 뒤: c.뒤, 식: c.식, 근거: c.근거, 실측, 빌드: o.빌드 ?? null, 요청: o.통로.번호 });
      글 = 다음;
    }
    if (글 === null) { 뺀.push(`${키}(그 사이 줄 글이 변경됐다)`); continue; }
    if (정정.length === 0) 이미 += 1;
    else {
      const data = 객체(x.learned.data);
      const e = { kind: x.kind, key: 키, name: 온이름(x), learned: { ...x.learned, text: 글, data: { ...data, 정정: [...목록(data.정정), ...정정] } } };
      // 한 줄이 상한(learned 10,000자)을 넘으면 서버가 본문 전체를 거절한다 — 그 줄만 뺀다
      const 본 = 요소검사({ elements: [e] }, 종류들);
      if ('error' in 본) { 뺀.push(`${키}(${본.detail})`); continue; }
      elements.push(e);
    }
    for (const { c } of 들) 된.add(c);
  }
  if (뺀.length > 0) o.알린다(`fun QA 게임 지도에서 업데이트하지 못한 줄 ${뺀.length}건: ${몇개(뺀, 10)}`);
  if (계정섞였나(글자들(elements), o.비밀)) return 못함('테스트 계정 비밀번호가 들어 있다');
  if (elements.length > 0) {
    try {
      const 답 = await 부른다(o.통로.주소기지, o.통로.토큰, `/authoring/requests/${o.통로.번호}/game-elements`, { method: 'PUT', body: { elements } });
      if (답.status !== 204) return 못함(`서버 ${답.status} ${String(객체(답.몸).detail ?? '').slice(0, 100)}`.trim());
    } catch (e) {
      return 못함(e instanceof Error ? e.message : String(e));
    }
  }
  const 뺀글 = 뺀.length === 0 ? '' : `업데이트하지 못한 줄이 있습니다: ${몇개(뺀, 3)}.`;
  if (된.size === 0) return 주의(뺀글);
  const 값들 = 몇개([...된].map((c) => `${온이름(c.키.map((k) => 줄들.find((x) => x.key === k)).find((x) => x !== undefined)!).slice(0, 40)} ${c.앞} → ${c.뒤}`), 3);
  o.알린다(`fun QA 게임 지도 업데이트 ${elements.length}줄${이미 > 0 ? `(앞 측정에서 이미 ${이미}줄)` : ''}: ${값들}`);
  return 주의(`게임 지도에서 틀린 값이 적힌 ${elements.length + 이미}줄을 업데이트했습니다: ${값들}.`, 뺀글);
}
