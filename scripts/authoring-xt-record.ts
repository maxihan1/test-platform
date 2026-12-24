// 탐색적 테스트 기록의 형태. AI 가 명령으로 적은 줄을 검사하고, 비밀값을 가리고, 상한에 맞춰 자르고, 서버로 보낼 형태로 모은다 (도메인/탐색적테스트 §3.18 "기록 명령" · §7 "작성 에이전트")
// 기록 명령(authoring-xt)과 에이전트(authoring-xt-run)가 같은 함수를 지난다. 기록 파일은 자식 계정이 쓸 수 있어, 에이전트도 읽은 줄을 다시 검사한다
import { join } from 'node:path';

import { 녹화번호 } from '../apps/admin/src/authoring/funQaSim.js';
import { jsonb에맞춘다 } from '../apps/admin/src/jsonbText.js';
import { 비밀가리기 } from './authoring-reverse.js';
import { 안전히읽기 } from './authoring-screens-keep-io.js';

/** §7 의 상한 그대로다. 하나만 넘어도 서버가 그 목표의 기록 전체를 거절한다 */
export const 상한 = { 시도: 200, 못해본것: 30, 질문: 20, 의심: 10, 절차: 30, 값: 20, 확인: 2, 제목: 120, 글: 500, 알게된것: 240, 오류: 4_000, 횟수: 100_000, 영상초: 1_000_000 } as const;
/** 더 알게 된 것이 없는 시도가 이만큼 이어지면 목표를 종료한다 (§3.18 결정 5) */
export const 없음한도 = 5;

export type 단계 = '탐색' | '마무리' | '확인' | '비교';
export const 종류들 = ['시도', '의심', '못해본것', '질문', '확인', '비교'] as const;
export type 종류 = (typeof 종류들)[number];
/** 단계마다 받는 명령. 마무리와 비교에는 PC 가 없다 */
export const 받는종류: Record<단계, readonly 종류[]> = { 탐색: ['시도', '의심', '못해본것', '질문'], 마무리: ['못해본것', '질문'], 확인: ['확인'], 비교: ['비교'] };

/** 자료 폴더 안 기록 자리. 그림도 여기 둔다 */
export const 기록폴더 = 'xt';
const 기록파일 = 'record.jsonl';
export const 기록길 = (자료: string): string => join(자료, 기록폴더, 기록파일);
const 파일상한 = 20_000_000;

export type 영상 = { session: string; at: number } | null;
/** 마지막에 읽은 게임 오류의 번호와 시각. 게임을 다시 켜면 번호가 1 부터 다시 시작해서, 시각까지 같아야 같은 오류다 */
export type 오류자리 = { seq: number; at: string } | null;
interface 의심줄 {
  t: '의심'; title: string; steps: string[]; look: string; expected: string; actual: string; basis: 'PRD' | 'ERROR' | 'INCONSISTENT'; basisText: string;
  tries: number; hits: number; values: { at: string; text: string }[]; errors: string | null; pos: [number, number] | null; video: 영상; 그림: string | null; err: 오류자리;
}
export type 줄 =
  | { t: '시도'; text: string; count: number; learned: string; err: 오류자리; 칸남음?: true }
  | 의심줄
  | { t: '못해본것'; text: string; why: string }
  | { t: '질문'; text: string }
  | { t: '확인'; seq: number; text: string; video: 영상; 그림: string | null }
  | { t: '비교'; seq: number; n: number; same: boolean };

export interface 의심 extends Omit<의심줄, 't' | 'err'> { seq: number }
export interface 탐색기록 {
  tried: { text: string; count: number }[];
  notTried: { text: string; why: string }[];
  questions: string[];
  findings: 의심[];
  /** 더 알게 된 것이 없는 시도가 다섯 번 이어졌다. 한 번 참이면 계속 참이다 */
  그만: boolean;
}

export const 없음인가 = (글: string): boolean => /^없(?:음|다|습니다|어요)?[.\s]*$/.test(글);
const 알게된글 = (learned: string): string => ` (알게 된 것: ${learned})`;
const 근거들 = ['PRD', 'ERROR', 'INCONSISTENT'] as const;
const 그림이름 = /^[a-z0-9-]{1,40}\.png$/;

/** 글자 단위(이모지도 하나)로 자른다. 서버가 같은 단위로 센다 */
export const 자르기 = (글: string, n: number): string => {
  const 자들 = [...글];
  return 자들.length <= n ? 글 : `${자들.slice(0, n - 1).join('')}…`;
};

/**
 * 입력(AI 가 준 JSON 이나 기록 파일의 한 줄)을 저장할 줄로. 받을 수 없으면 이유다. 가린 뒤에 자른다. 먼저 자르면 비밀값의 앞부분이 남는다.
 * `잘린` 은 자른 필드 이름이라 명령이 그대로 알려 준다
 */
export function 줄만들기(t: 종류, 입력: unknown, 비밀들: readonly string[]): { 줄: 줄; 잘린: string[] } | { 이유: string } {
  if (typeof 입력 !== 'object' || 입력 === null || Array.isArray(입력)) return { 이유: 'JSON 객체 하나로 적는다' };
  const v = 입력 as Record<string, unknown>;
  const 잘린: string[] = [];
  const 글 = (값: unknown, 이름: string, n: number): string => {
    if (typeof 값 !== 'string') return '';
    const 가린 = 비밀가리기(jsonb에맞춘다(값), 비밀들).trim();
    const 자른 = 자르기(가린, n);
    if (자른 !== 가린) 잘린.push(`${이름} ${String(n)}자`);
    return 자른;
  };
  const 목록 = (값: unknown, 이름: string, n: number): unknown[] => {
    const 들 = Array.isArray(값) ? 값 : [];
    if (들.length > n) 잘린.push(`${이름} ${String(n)}개`);
    return 들.slice(0, n);
  };
  const 횟수 = (값: unknown): number | null => (typeof 값 === 'number' && Number.isInteger(값) && 값 >= 1 ? Math.min(값, 상한.횟수) : null);
  const 순번 = (값: unknown, n: number): number | null => (typeof 값 === 'number' && Number.isInteger(값) && 값 >= 1 && 값 <= n ? 값 : null);
  const e = (typeof v.err === 'object' && v.err !== null ? v.err : {}) as { seq?: unknown; at?: unknown };
  const err = typeof e.seq === 'number' && typeof e.at === 'string' ? { seq: e.seq, at: e.at } : null;
  const 그림 = typeof v.그림 === 'string' && 그림이름.test(v.그림) ? v.그림 : null;
  const 됐다 = (줄: 줄) => ({ 줄, 잘린 });
  const 빈것 = (칸들: Record<string, string>): { 이유: string } | null => {
    const 이름들 = Object.entries(칸들).filter(([, 글]) => 글 === '').map(([이름]) => 이름);
    return 이름들.length === 0 ? null : { 이유: `비워 둘 수 없다: ${이름들.join(' · ')}` };
  };

  if (t === '시도') {
    // 둘을 한 글로 보낸다. 합친 뒤에 자르면 알게 된 것이 알림 없이 사라져서, 여기서 나눠 자른다
    const learned = 글(v.learned, 'learned', 상한.알게된것);
    const text = 글(v.text, 'text', 없음인가(learned) ? 상한.글 : 상한.글 - [...알게된글(learned)].length);
    const count = 횟수(v.count);
    if (count === null) return { 이유: 'count 는 해 본 횟수다(1 이상의 정수)' };
    return 빈것({ text, 'learned(알게 된 것이 없으면 "없음")': learned }) ?? 됐다({ t, text, count, learned, err, ...(v.칸남음 === true ? { 칸남음: true as const } : {}) });
  }
  if (t === '못해본것') {
    const [text, why] = [글(v.text, 'text', 상한.글), 글(v.why, 'why', 상한.글)];
    return 빈것({ text, why }) ?? 됐다({ t, text, why });
  }
  if (t === '질문') {
    const text = 글(v.text, 'text', 상한.글);
    return 빈것({ text }) ?? 됐다({ t, text });
  }
  if (t === '확인') {
    const [seq, text] = [순번(v.seq, 상한.의심), 글(v.text, 'text', 상한.글)];
    if (seq === null) return { 이유: 'seq 는 지시문에 적힌 번호다' };
    return 빈것({ text }) ?? 됐다({ t, seq, text, video: 영상읽기(v.video), 그림 });
  }
  if (t === '비교') {
    const [seq, n] = [순번(v.seq, 상한.의심), 순번(v.n, 상한.확인)];
    if (seq === null || n === null || typeof v.same !== 'boolean') return { 이유: '{ "seq": 번호, "n": 몇 번째 해 본 것(1 이나 2), "same": true 나 false } 로 적는다' };
    return 됐다({ t, seq, n, same: v.same });
  }

  const title = 글(v.title, 'title', 상한.제목);
  // 넘친 줄을 버리면 결함이 나오는 마지막 동작이 빠져 재현되지 않는다. 앞에서부터 몇 줄씩 이어 붙여 30줄 안으로 맞춘다
  const 받은줄 = (Array.isArray(v.steps) ? v.steps : []).filter((x): x is string => typeof x === 'string' && x.trim() !== '');
  if (받은줄.length > 상한.절차) 잘린.push(`steps ${String(상한.절차)}줄(버리지 않고 몇 줄씩 이어 붙였다)`);
  const 묶음 = Math.ceil(받은줄.length / 상한.절차);
  const steps = Array.from({ length: Math.ceil(받은줄.length / Math.max(1, 묶음)) }, (_, i) => 받은줄.slice(i * 묶음, (i + 1) * 묶음).join(' → ')).map((x) => 글(x, 'steps 한 줄', 상한.글)).filter((x) => x !== '');
  const [look, expected, actual, basisText] = [글(v.look, 'look', 상한.글), 글(v.expected, 'expected', 상한.글), 글(v.actual, 'actual', 상한.글), 글(v.basisText, 'basisText', 상한.글)];
  const basis = 근거들.find((x) => x === v.basis);
  const 빔 = 빈것({ title, steps: steps.join(''), look, expected, actual, basisText, 'basis(PRD · ERROR · INCONSISTENT 가운데 하나. 없으면 결함 의심이 아니라 질문으로 적는다)': basis ?? '' });
  if (빔 !== null) return 빔;
  const [tries, hits] = [횟수(v.tries), 횟수(v.hits)];
  if (tries === null || hits === null || hits > tries) return { 이유: 'tries 는 해 본 횟수, hits 는 그 가운데 나온 횟수다' };
  if (hits < 2) return { 이유: '두 번 이상 본 것만 결함 의심이다. 같은 조건으로 한 번 더 해 본다. 다시 나오지 않으면 시도로만 적는다' };
  // 재현 확인 AI 는 절차와 볼 것만 받는다. 거기에 결과가 적혀 있으면 본 것을 거기에 맞춘다
  const 미리 = [title, expected, actual].find((x) => [look, ...steps].some((y) => y.includes(x)));
  if (미리 !== undefined) return { 이유: `steps 나 look 에 결과가 적혀 있다("${자르기(미리, 60)}"). 다른 AI 가 결과를 모르고 다시 해 보게, 할 동작과 볼 것만 적는다` };
  const values = 목록(v.values, 'values', 상한.값).flatMap((x) => {
    const o = (typeof x === 'object' && x !== null ? x : {}) as Record<string, unknown>;
    const [at, text] = [글(typeof o.at === 'number' ? String(o.at) : o.at, 'values 시각', 상한.글), 글(o.text, 'values 한 줄', 상한.글)];
    return text === '' ? [] : [{ at, text }];
  });
  const 수 = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);
  const pos: [number, number] | null = Array.isArray(v.pos) && v.pos.length === 2 && 수(v.pos[0]) && 수(v.pos[1]) ? [v.pos[0], v.pos[1]] : null;
  const errors = 글(v.errors, '게임 오류', 상한.오류);
  return 됐다({ t: '의심', title, steps, look, expected, actual, basis: basis!, basisText, tries, hits, values, errors: errors === '' ? null : errors, pos, video: 영상읽기(v.video), 그림, err });
}

function 영상읽기(v: unknown): 영상 {
  const o = (typeof v === 'object' && v !== null ? v : {}) as { session?: unknown; at?: unknown };
  if (typeof o.session !== 'string' || !녹화번호.test(o.session) || typeof o.at !== 'number' || !Number.isFinite(o.at)) return null;
  return { session: o.session, at: Math.min(상한.영상초, Math.max(0, o.at)) };
}

/** 기록 파일의 줄들. 형태가 틀린 줄은 버린다. 파일이 없으면 빈 목록이다 */
export function 줄들읽기(자료: string, 비밀들: readonly string[]): 줄[] {
  const 글 = 안전히읽기(join(자료, 기록폴더), 기록파일, 파일상한) ?? '';
  return 글.split('\n').flatMap((한줄) => {
    if (한줄.trim() === '') return [];
    try {
      const v = JSON.parse(한줄) as { t?: unknown };
      const t = 종류들.find((x) => x === v.t);
      const r = t === undefined ? { 이유: '' } : 줄만들기(t, v, 비밀들);
      return '줄' in r ? [r.줄] : [];
    } catch {
      return []; // 쓰다가 끊긴 마지막 줄
    }
  });
}

/** 탐색 세션의 줄들을 목표 하나의 기록으로. 상한을 넘은 줄은 뒤에서 버린다 */
export function 모으기(줄들: readonly 줄[]): 탐색기록 {
  const r: 탐색기록 = { tried: [], notTried: [], questions: [], findings: [], 그만: false };
  let 이어진없음 = 0;
  for (const x of 줄들) {
    if (x.t === '시도') {
      // 맵 점검에서 걸을 칸이 남은 동안에 적은 "없음"은 세지 않는다. 세면 다 걷기 전에 종료하거나, 다 걸은 순간 이상한 자리를 다시 가 보지 못하고 종료한다
      if (!없음인가(x.learned)) 이어진없음 = 0;
      else if (x.칸남음 !== true) 이어진없음 += 1;
      if (이어진없음 >= 없음한도) r.그만 = true;
      if (r.tried.length < 상한.시도) r.tried.push({ text: 없음인가(x.learned) ? x.text : `${x.text}${알게된글(x.learned)}`, count: x.count });
    } else if (x.t === '의심') {
      이어진없음 = 0;
      const { t: _t, err: _err, ...남은 } = x;
      if (r.findings.length < 상한.의심) r.findings.push({ seq: r.findings.length + 1, ...남은 });
    } else if (x.t === '못해본것' && r.notTried.length < 상한.못해본것) r.notTried.push({ text: x.text, why: x.why });
    else if (x.t === '질문' && r.questions.length < 상한.질문) r.questions.push(x.text);
  }
  return r;
}

/** 재현 확인에서 의심 하나에 해 본 것들. same 은 비교를 마치기 전이면 null 이다 */
export function 확인모으기(줄들: readonly 줄[], seq: number): { text: string; same: boolean | null; video: 영상; 그림: string | null }[] {
  const 본것 = 줄들.flatMap((x) => (x.t === '확인' && x.seq === seq ? [{ text: x.text, same: null as boolean | null, video: x.video, 그림: x.그림 }] : [])).slice(0, 상한.확인);
  for (const x of 줄들) if (x.t === '비교' && x.seq === seq && 본것[x.n - 1] !== undefined) 본것[x.n - 1]!.same = x.same;
  return 본것;
}

export interface 재현 { state: 'WAITING' | 'REPRODUCED' | 'NOT_REPRODUCED' | 'NOT_CHECKED'; seen: { text: string; same: boolean | null }[]; why: string | null; video: 영상 }

/**
 * 재현 확인의 결과. 한 번이라도 같으면 재현됨이고, 해 본 것이 모두 다르면 재현 안 됨이다. 해 보지 못했거나 답을 받지 못한 것은 확인하지 못함이고 `못한이유` 를 적는다.
 * 그림과 영상은 같다고 답한 것을, 없으면 마지막에 해 본 것을 남긴다
 */
export function 재현판정(본것: ReturnType<typeof 확인모으기>, 못한이유: string): { 재현: 재현; 그림: string | null } {
  const 같은 = 본것.find((x) => x.same === true);
  const 고른 = 같은 ?? 본것.at(-1);
  const state = 같은 !== undefined ? 'REPRODUCED' : 본것.length > 0 && 본것.every((x) => x.same === false) ? 'NOT_REPRODUCED' : 'NOT_CHECKED';
  const why = state !== 'NOT_CHECKED' ? null : 본것.length > 0 ? '탐색 때 본 것과 같은지 답을 받지 못했습니다' : 못한이유;
  return { 재현: { state, seen: 본것.map(({ text, same }) => ({ text, same })), why, video: 고른?.video ?? null }, 그림: 고른?.그림 ?? null };
}
