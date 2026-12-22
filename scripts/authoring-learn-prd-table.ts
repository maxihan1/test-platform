// 배운 것 → PRD 옮김 표(game-prd.json) 읽기와 지도 → 요구 비교의 글 비교 (도메인/게임 §3.10 「배운 것을 PRD · 테스트로」)
// authoring-learn-prd 가 300줄을 넘어 떼어 냈다(AIM-F6-01)
import { 게임자리 } from './authoring-game.js';

const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});

export interface 옮김표 {
  옮김: Map<string, string[]>;
  안옮김: Map<string, string>;
  틀림: string | null;
}

/** 자식이 적은 `game-prd.json` — `{ "옮김": { "<열쇠>": ["<번호>", …] }, "안옮김": { "<열쇠>": "<이유>" } }`. 없으면 빈 표 */
export function 옮김읽기(글: string | null): 옮김표 {
  const 빈 = (틀림: string | null): 옮김표 => ({ 옮김: new Map(), 안옮김: new Map(), 틀림 });
  if (글 === null) return 빈(null);
  let 몸: Record<string, unknown>;
  try {
    몸 = 객체(JSON.parse(글));
  } catch {
    return 빈(`${게임자리.옮김} 을 JSON 으로 못 읽었다`);
  }
  const 옮김 = new Map<string, string[]>();
  for (const [열쇠, 번호들] of Object.entries(객체(몸.옮김))) {
    if (!Array.isArray(번호들) || 번호들.length === 0 || !번호들.every(글인가)) return 빈(`${게임자리.옮김} 의 ${열쇠} — 요구 번호의 배열을 적는다`);
    옮김.set(열쇠, [...new Set(번호들)]);
  }
  const 안옮김 = new Map<string, string>();
  for (const [열쇠, 이유] of Object.entries(객체(몸.안옮김))) {
    if (!글인가(이유)) return 빈(`${게임자리.옮김} 의 ${열쇠} — 안 옮긴 이유를 적는다`);
    안옮김.set(열쇠, 이유);
  }
  return { 옮김, 안옮김, 틀림: null };
}

/** 요구 문장에 값이 있나 — 수는 다른 수의 일부가 아니어야 하고(1 이 10 에 걸리지 않게) 자릿수 쉼표(1,000)만 뺀다("6,9,12" 는 세 수다). 글은 빈칸 · 서식 태그를 빼고 본다 */
export function 글에있나(문장: string, v: string | number): boolean {
  if (typeof v === 'number') return new RegExp(`(?<![\\d.])${String(v).replace('.', '\\.')}(?![\\d]|\\.\\d)`).test(문장.replace(/(?<=\d),(?=\d{3}(?!\d))/g, ''));
  const 빼기 = (글: string): string => 글.replace(/<[^>]*>/g, '').replace(/\s+/g, '');
  return 빼기(문장).includes(빼기(v));
}

/** 글에 그 조각이 몇 번 있나 — 조각 끝의 수가 더 긴 수의 앞부분이면 안 센다("공격 간격 4" 가 "공격 간격 4.5" · "공격 간격 40" 에 걸리지 않게) */
export const 조각식 = (조각: string): RegExp => new RegExp(`${/^\d/.test(조각) ? '(?<![\\d.])' : ''}${조각.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?!\\.?\\d)`, 'g');
export const 조각수 = (글: string, 조각: string): number => [...글.matchAll(조각식(조각))].length;
/** 뒤 조각 밖에 남은 앞 조각 수 — 뒤 가 앞 을 설명으로 품을 수 있다("AttackTime 4(게임이 읽지 않음) · 실제 공격 간격 8.3"). 한 줄에 레벨이 여럿이면 다른 레벨이 먼저 뒤 값일 수도 있다 */
export const 남은앞 = (글: string, 앞: string, 뒤: string): number => 글.split(조각식(뒤)).reduce((n, x) => n + 조각수(x, 앞), 0);
/** 조각에 적힌 값 — 마지막 숫자다("레벨 2 공격 간격 4" 는 4). 없으면 NaN */
export const 끝수 = (조각: string): number => Number(조각.match(/\d+(?:\.\d+)?/g)?.at(-1));
