// 게임 배우기의 검사 — 계획 · 회고 · 「확인」 줄을 AI 가 옮겨 적은 글이 아니라 판 기록 파일의 값으로 대 본다 (도메인/게임 §3.10 「게임 배우기」 「지도 검증」 · 「회고」)
// 2026-11-26 다섯 번째 실측 — 본 값은 맞았는데 본 것보다 크게 말한 「확인」 줄(진 판이라 최고 기록이 안 남는다 · 네 항 합)이 올라갔다
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

import { 게임자리 } from './authoring-game.js';
import type { 시간표 } from './authoring-game-play-time.js';

/** 해 보는 동안 2초마다 읽는 값 — 칸이 있으면 오브젝트 값(`get`), 없으면 그 자리의 화면 글자(`text`). 화면은 같은 값을 보여 주는 글자 자리 */
export interface 볼값 { 이름: string; 주소: string; 칸?: string; 화면?: string }
export type 비교 = '>=' | '<=' | '==' | '>' | '<';
/** 잘되고 있으면 이 값이 이렇다 — 부터 · 까지는 다른 볼값이 그 수 이상 · 이하일 때만 본다(「1웨이브 끝까지 세계수 50 이상」) */
export interface 기대 { 값: string; 비교: 비교; 기준: number; 부터?: { 값: string; 기준: number }; 까지?: { 값: string; 기준: number } }
/** 위치 — 캐릭터 위치를 읽는 자리(칸은 {x,y,z} · 배열 · 「(1.0, 2.0, 3.0)」 글 가운데 무엇이든 된다). 적으면 2초마다 같이 읽어 서 있던 비율을 남긴다
 * 곳 — 이 계획으로 해 보는 곳(STAGE 열쇠). 게임플레이는 판 수를 곳마다 센다 · 쓸것 — 이 계획이 믿고 쓰는 지도 줄 열쇠(곳의 맵 종류는 `<곳>#<종류>`) */
export interface 계획 { 볼값: 볼값[]; 기대: 기대[]; 목표: { 값: string; 기준: number }; 곳?: string; 쓸것?: string[]; 위치?: { 주소: string; 칸: string } }

/** 게임마다 하나 — 얼마나 나아갔나를 보여 주는 값(깬 맵 수 · 레벨 · 해금 수). 해 볼 때마다 이 이름으로 같이 읽는다 */
export const 나아감열쇠 = 'goal:나아감';
export const 나아감 = '나아감';
/** 깰 곳의 결과 자리를 칸으로 읽을 때 에이전트가 볼값에 더하는 이름 */
export const 결과이름 = '결과';
export const 회고머리 = 'play:';
/** 전략 계산 줄(CALC)의 열쇠 머리 — `authoring-game-calc.ts` 가 이 열쇠로 줄 초안을 낸다 */
export const 계산머리 = 'calc:';
const 기록이름꼴 = /^\d{17}-[^/\\]+$/;
export const 까닭들 = ['손', '믿은것', '몰랐던것', '됨'] as const;
const 비교들: readonly string[] = ['>=', '<=', '==', '>', '<'];
const 볼값상한 = 10;

const 객체 = (v: unknown): Record<string, unknown> => (typeof v === 'object' && v !== null && !Array.isArray(v) ? (v as Record<string, unknown>) : {});
const 글인가 = (v: unknown): v is string => typeof v === 'string' && v.trim() !== '';
const 수인가 = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);
/** 화면 글자의 서식 태그 — WaveText 는 `<font-weight="600">2/6</font-weight>` 라 태그를 두면 600 을 읽었다(#16052) */
const 태그 = /<[^>]*>/g;
const 태그뺌 = (글: string): string => 글.replace(태그, '');

/** 값을 수로 — 글이면 처음 나오는 수(「6/6」 → 6 · 「웨이브 3」 → 3). ponytail: 첫 수만 본다, 「남은 3 / 6」 처럼 둘째 수가 뜻이면 칸을 읽는다 */
export function 수로(v: unknown): number | null {
  if (수인가(v)) return v;
  if (typeof v !== 'string') return null;
  // 태그 자리는 빈칸으로 — 「<b>3</b><sub>6</sub>」 이 36 으로 붙지 않게
  const m = /-?\d+(?:\.\d+)?/.exec(v.replace(태그, ' ').replace(/,/g, ''));
  return m === null ? null : Number(m[0]);
}

const 자리꼴 = (v: unknown): v is { 주소: string; 칸?: string } => 글인가(객체(v).주소) && (객체(v).칸 === undefined || 글인가(객체(v).칸));

/** 나아감 줄의 읽을 자리 — 없으면 null */
export function 나아감자리(data: unknown): 볼값 | null {
  return 자리꼴(data) ? { 이름: 나아감, 주소: data.주소, ...(data.칸 === undefined ? {} : { 칸: data.칸 }) } : null;
}

/** 계획(TRIAL) 줄의 data 에서 읽을 값 · 기대 · 목표 — 틀리면 까닭 글 */
export function 계획읽기(data: unknown): 계획 | string {
  const d = 객체(data);
  const 볼 = d.볼값;
  if (!Array.isArray(볼) || 볼.length === 0 || 볼.length > 볼값상한) return `data.볼값 에 읽을 값 1~${볼값상한}개를 [{ 이름, 주소, 칸?, 화면? }] 로 적는다`;
  const 이름들 = new Set<string>([나아감, 결과이름]);
  for (const b of 볼) {
    const x = 객체(b);
    if (!글인가(x.이름) || !자리꼴(b) || (x.화면 !== undefined && !글인가(x.화면))) return 'data.볼값 은 [{ 이름, 주소, 칸?, 화면? }] 이다 — 칸이 있으면 오브젝트 값, 없으면 그 자리의 화면 글자를 읽는다';
    if (이름들.has(x.이름)) return `data.볼값 이름 「${x.이름}」 이 겹친다(「${나아감}」 · 「${결과이름}」 은 에이전트가 쓴다)`;
    이름들.add(x.이름);
  }
  const 있나 = (이름: unknown): boolean => typeof 이름 === 'string' && 이름들.has(이름);
  const 문 = (g: unknown): boolean => g === undefined || (있나(객체(g).값) && 수인가(객체(g).기준));
  const 기대들 = d.기대;
  if (!Array.isArray(기대들) || 기대들.length === 0 || 기대들.length > 볼값상한) return 'data.기대 에 「잘되고 있으면 이 값이 이렇다」를 [{ 값, 비교, 기준, 부터?, 까지? }] 로 하나 이상 적는다 — 숫자로 못 적는 계획은 무엇이 어긋났는지 못 따진다';
  for (const g of 기대들) {
    const x = 객체(g);
    if (!있나(x.값) || !비교들.includes(String(x.비교)) || !수인가(x.기준) || !문(x.부터) || !문(x.까지)) return `data.기대 는 [{ 값: <볼값 이름>, 비교: ${비교들.join(' | ')}, 기준: <수>, 부터?: { 값, 기준 }, 까지?: { 값, 기준 } }] 이다`;
  }
  const 목표 = 객체(d.목표);
  if (!있나(목표.값) || !수인가(목표.기준)) return 'data.목표 에 이번에 닿으려는 수를 { 값: <볼값 이름>, 기준: <수> } 로 적는다';
  if (d.곳 !== undefined && !글인가(d.곳)) return 'data.곳 에 이 계획으로 해 볼 곳(STAGE 줄 열쇠)을 적는다';
  if (d.쓸것 !== undefined && (!Array.isArray(d.쓸것) || !d.쓸것.every(글인가))) return 'data.쓸것 은 이 계획이 믿고 쓰는 지도 줄 열쇠 목록이다(곳의 맵 종류는 「<곳 열쇠>#<종류>」)';
  if (d.위치 !== undefined && !(자리꼴(d.위치) && 글인가(객체(d.위치).칸))) return 'data.위치 는 캐릭터 위치를 읽는 { 주소, 칸 } 이다 — 서 있던 비율을 재는 데 쓴다';
  return { 볼값: 볼 as 볼값[], 기대: 기대들 as 기대[], 목표: { 값: 목표.값 as string, 기준: 목표.기준 as number }, ...(d.곳 === undefined ? {} : { 곳: d.곳 as string }), ...(d.쓸것 === undefined ? {} : { 쓸것: d.쓸것 as string[] }), ...(d.위치 === undefined ? {} : { 위치: d.위치 as { 주소: string; 칸: string } }) };
}

/** 지는 순간에만 깨지는 기대 — 「>= 1」 · 「> 0」 처럼 살아만 있으면 맞는 것. 예측 숫자가 아니다 */
const 살기만하면 = (g: 기대): boolean => (g.비교 === '>=' && g.기준 <= 1) || (g.비교 === '>' && g.기준 < 1);

/**
 * 게임플레이 단계의 계획 조건 — 계산 줄(`calc:`)을 쓸것에 달고, 기대에 예측 숫자(「5웨이브 끝에 세계수 40 이상」)가 하나는 있어야 한다.
 * 계산 없이 심는 자리만 바꿔 판을 돌리던 것(Cats Go! 둘째 맵 48판)을 막는다. 게임 배우기 단계의 계획에는 걸지 않는다
 */
export function 놀이계획검사(계획: Pick<계획, '기대' | '쓸것'>): string | null {
  if (!(계획.쓸것 ?? []).some((k) => k.startsWith(계산머리))) return `게임플레이 계획의 data.쓸것 에 계산 줄 열쇠(${계산머리}<이름>)를 하나 이상 적는다 — scripts/authoring-game-calc.ts 로 시뮬(적이 오는 곳) · 자리를 계산해 CALC 줄로 올린 뒤 그 줄을 쓴다`;
  if (계획.기대.every(살기만하면)) return '게임플레이 계획의 data.기대 에 예측 숫자를 하나 이상 적는다(예: 5웨이브 끝에 세계수 40 이상) — 「>= 1」 처럼 지는 순간에만 깨지는 기대는 계산이 맞았는지 못 가른다';
  return null;
}

const 견줌 = (a: number, 비: 비교, b: number): boolean => (비 === '>=' ? a >= b : 비 === '<=' ? a <= b : 비 === '>' ? a > b : 비 === '<' ? a < b : a === b);

/** 이 때의 값들에서 처음 어긋난 기대 — 문이 안 열렸거나 값을 못 읽었으면 안 본다 */
export function 어긋난기대(기대들: readonly 기대[], 값: Readonly<Record<string, number | null>>): 기대 | null {
  const 열림 = (g: 기대): boolean => {
    const 부터 = g.부터 === undefined ? true : (값[g.부터.값] ?? null) !== null && 값[g.부터.값]! >= g.부터.기준;
    const 까지 = g.까지 === undefined ? true : (값[g.까지.값] ?? null) !== null && 값[g.까지.값]! <= g.까지.기준;
    return 부터 && 까지;
  };
  return 기대들.find((g) => 열림(g) && (값[g.값] ?? null) !== null && !견줌(값[g.값]!, g.비교, g.기준)) ?? null;
}

export const 기대글 = (g: 기대): string => `${g.값} ${g.비교} ${g.기준}${g.부터 === undefined ? '' : ` (${g.부터.값} ${g.부터.기준} 부터)`}${g.까지 === undefined ? '' : ` (${g.까지.값} ${g.까지.기준} 까지)`}`;

/** 판 기록 json 가운데 이 검사가 읽는 칸 */
export interface 값때 { 초: number; 값: Record<string, number | null>; 화면?: Record<string, number | null>; 위치?: [number, number, number] | null }
export interface 어긋남 { 초: number; 값이름: string; 값: number; 기대: string; 사진?: string }
/** 계산 — 계획이 쓴 계산 줄(calc:)마다 그때의 data JSON. 기대가 깨졌거나 목표에 못 닿고 졌는데 계산 줄이 그대로면 다음 계획을 막는다(authoring-learn-play 계산안고침) */
/** 시작때 — 함수를 부른 시각(epoch ms) · 때.초의 0 이다. 재현 비교가 순서대로 하기 기록(따라감.시작때)과 시계를 맞춘다 */
export interface 값기록 { 계획: string; 볼값: 볼값[]; 간격ms: number; 때: 값때[]; 어긋남: 어긋남 | null; 화면다름: string[]; 계산?: Record<string, string>; 서있음?: number; 시작때?: number }
export interface 끝글줄 { 주소: string; 경로: string; 글: string }
/** 멈춤 — 판 중간 멈춤 순간의 볼값(authoring-game-play-stop) */
/** 따라감 — 순서대로 하기(kit gameplay)가 남긴 행동기록 · 다시 계산 · 끝. 함수가 끊겨도(멈춤 · 한도) 남는다 */
/** 값파일 — 판 기록이 아니라 오브젝트를 펼쳐 남긴 값 파일 하나(값파일기록들). 대봄의 `{ 값파일, 칸 }` 자리만 읽는다 */
export interface 판기록 { 이름: string; 값파일?: { 종류: string; 칸: Record<string, unknown> }; 값?: unknown; 값기록?: 값기록; 끝글?: 끝글줄[]; 장면들?: string[]; 멈춤?: { 초: number; 값: Record<string, number | null> }; 치트?: true; 시간표?: 시간표; 따라감?: unknown }

/** 자료 폴더의 판 기록 — 지켜보기 · 새것 글은 뺀다. 이름순이 시간순이다 */
export function 판기록들(자료: string): 판기록[] {
  const 폴더 = join(자료, 게임자리.조작기록);
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더).filter((x) => x.endsWith('.json') && 기록이름꼴.test(x.slice(0, -5)) && !/^\d{17}-지켜보기/.test(x)).sort();
  } catch {
    return [];
  }
  return 이름들.flatMap((x) => {
    try {
      const 몸 = 객체(JSON.parse(readFileSync(join(폴더, x), 'utf8')));
      return [{ 이름: x.slice(0, -5), 값: 몸.값, ...(몸.값기록 === undefined ? {} : { 값기록: 몸.값기록 as 값기록 }), ...(Array.isArray(몸.끝글) ? { 끝글: 몸.끝글 as 끝글줄[] } : {}), ...(Array.isArray(몸.장면들) ? { 장면들: (몸.장면들 as unknown[]).filter(글인가) } : {}), ...(객체(몸.멈춤).값 === undefined ? {} : { 멈춤: 몸.멈춤 as NonNullable<판기록['멈춤']> }), ...(몸.치트 === true ? { 치트: true as const } : {}), ...(수인가(객체(몸.시간표).기다림ms) ? { 시간표: 몸.시간표 as 시간표 } : {}), ...(몸.따라감 === undefined ? {} : { 따라감: 몸.따라감 }) }];
    } catch {
      return [];
    }
  });
}

/** 엔진이 데이터 참조를 글로 보여 주는 형태 — 「Knight_Level1 (Game.Config.UnitData)」. 1 은 인스턴스, 2 는 타입 짧은 이름 */
export const 참조글 = /^(.+?) \((?:[\w`]+\.)*(\w+)\)$/;

/** 웨이브 넘기기로 본 값 파일에서 근거가 되는 칸 — 데이터 참조 칸 가운데 아래 칸까지 읽은 것과 그 아래 칸. 진행을 넘겨도 데이터 값은 그대로다 */
export function 정적칸(칸: Record<string, unknown>): Record<string, unknown> {
  const 열쇠들 = Object.keys(칸);
  const 머리들 = 열쇠들.filter((k) => typeof 칸[k] === 'string' && 참조글.test(칸[k]) && 열쇠들.some((j) => j.startsWith(`${k}.`)));
  return Object.fromEntries(Object.entries(칸).filter(([k]) => 머리들.some((p) => k === p || k.startsWith(`${p}.`))));
}

/**
 * 오브젝트를 펼쳐 남긴 값 파일(`game-props/<종류>.json` — authoring-game-props · 판 도중 펼치기)을 판 기록 꼴로 — 칸이 없는 파일 · 값을 바꾼 치트로 본 파일은 뺀다.
 * 웨이브 넘기기로 본 파일(진행만)은 정적 데이터 칸만 남긴다 — 살아 있는 칸(체력 · 자리)은 넘기기 · 치우기가 흔든다.
 * CLI 로 읽은 식물 · 악마 수치가 판 기록에 안 남아 확인으로 못 올라갔다(2026-11-29 사용자 「cli 에서 트래킹했는데 왜 케이스로 안 만드는 거야」)
 */
export function 값파일기록들(자료: string): 판기록[] {
  const 폴더 = join(자료, 게임자리.값파일);
  let 이름들: string[];
  try {
    이름들 = readdirSync(폴더).filter((x) => x.endsWith('.json')).sort();
  } catch {
    return [];
  }
  return 이름들.flatMap((x) => {
    try {
      const 몸 = 객체(JSON.parse(readFileSync(join(폴더, x), 'utf8')));
      const 칸 = 몸.진행만 === true ? 정적칸(객체(몸.칸)) : 객체(몸.칸);
      return 글인가(몸.종류) && Object.keys(칸).length > 0 && 몸.치트 !== true ? [{ 이름: `값파일 ${x}`, 값파일: { 종류: 몸.종류, 칸 } }] : [];
    } catch {
      return [];
    }
  });
}

/** 대봄이 대 보는 기록 — 판 기록과 값 파일 */
export const 대볼기록들 = (자료: string): 판기록[] => [...판기록들(자료), ...값파일기록들(자료)];

/** 정해진 값을 기계가 한 번 정확히 읽은 값 파일은 두 번 본 것으로 센다 — 고정 문턱(2)은 채우고 랜덤 문턱(10)은 못 채운다. 「두 번 본다」는 동작을 볼 때의 규칙이다(2026-11-29 사용자) */
const 값파일무게 = 2;
const 무게 = (들: readonly 판기록[]): number => 들.reduce((n, r) => n + (r.값파일 === undefined ? 1 : 값파일무게), 0);

/** 「확인」 줄이 가리키는 값 자리 — 오브젝트 값(주소 · 칸)은 2초 기록에서, 화면 글자(주소)는 끝 화면 글에서, 돌려준 값은 함수가 돌려준 값에서, 값 파일(종류 · 칸)은 펼쳐 남긴 값 파일에서 */
export type 값자리 = { 주소: string; 칸?: string } | { 돌려준: string } | { 값파일: string; 칸: string };

export function 값찾기(기록: 판기록, 자리: 값자리): unknown {
  if ('값파일' in 자리) return 기록.값파일?.종류 === 자리.값파일 && Object.hasOwn(기록.값파일.칸, 자리.칸) ? 기록.값파일.칸[자리.칸] : undefined;
  if (기록.값파일 !== undefined) return undefined;
  // 배열은 숫자 조각으로 원소에 들어간다 — 16117 · 16120 이 `식물들.0.이름` 을 못 읽어 다른 값으로 돌아갔다
  if ('돌려준' in 자리) return 자리.돌려준.split('.').reduce<unknown>((v, k) => (Array.isArray(v) ? (/^(0|[1-9]\d*)$/.test(k) ? v[Number(k)] : undefined) : Object.hasOwn(객체(v), k) ? 객체(v)[k] : undefined), 기록.값);
  // 칸이 없으면 화면 글자다 — 2초 기록(수로 바꾼 값 · 끝보다 최대 2초 앞)이 아니라 끝 화면 글자 그대로 본다
  if (자리.칸 === undefined) return 기록.끝글?.find((e) => e.주소 === 자리.주소 || e.경로 === 자리.주소)?.글;
  const 기 = 기록.값기록;
  const 볼 = 기?.볼값.find((b) => b.주소 === 자리.주소 && b.칸 === 자리.칸);
  if (기 === undefined || 볼 === undefined) return undefined;
  for (let i = 기.때.length - 1; i >= 0; i -= 1) if ((기.때[i]!.값[볼.이름] ?? null) !== null) return 기.때[i]!.값[볼.이름];
  return undefined;
}

const 자리읽기 = (v: unknown): 값자리 | null => (글인가(객체(v).값파일) && 글인가(객체(v).칸) ? { 값파일: 객체(v).값파일 as string, 칸: 객체(v).칸 as string } : 글인가(객체(v).돌려준) ? { 돌려준: 객체(v).돌려준 as string } : 자리꼴(v) ? { 주소: v.주소, ...(v.칸 === undefined ? {} : { 칸: v.칸 }) } : null);
const 자리글 = (z: 값자리): string => ('값파일' in z ? `값 파일 ${z.값파일} ${z.칸}` : '돌려준' in z ? `돌려준 ${z.돌려준}` : `${z.주소}${z.칸 === undefined ? '' : ` ${z.칸}`}`);
type 기대값 = string | number | { 아님: string | number };
const 기대값인가 = (v: unknown): v is 기대값 => typeof v === 'string' || 수인가(v) || (객체(v).아님 !== undefined && (typeof 객체(v).아님 === 'string' || 수인가(객체(v).아님)));
export const 같나 = (본: unknown, 적은: string | number): boolean => (typeof 적은 === 'number' ? 수로(본) === 적은 : 태그뺌(String(본)).trim() === 태그뺌(적은).trim());
const 맞나 = (본: unknown, 적은: 기대값): boolean => (typeof 적은 === 'object' ? !같나(본, 적은.아님) : 같나(본, 적은));
const 값글 = (v: 기대값): string => (typeof v === 'object' ? `${JSON.stringify(v.아님)} 아님` : JSON.stringify(v));

const 대봄꼴 = 'data.대봄 은 { 값: <자리>, 조건?: <자리>, 기대: [{ 조건값?, 값 }] } 이나 { 셈: { 항: [<자리>…], 합: <자리> } } 이나 { 값파일: "<종류>" }(줄 data 의 칸을 값 파일 칸과 통째로) 이다(자리는 { 주소, 칸? } · { 돌려준: "<점 경로 · 배열은 식물들.0.이름>" } · { 값파일: "<종류>", 칸: "<컴포넌트.칸>" }, 값에 { 아님: x } 도 된다)';

/** 대봄 { 값파일: <종류> } — 대상 표 줄은 칸이 열댓 개라 칸마다 대봄을 달 수 없다. 줄 data 에 값 파일과 같은 이름으로 적은 칸을 다 대 본다 */
const 통째인가 = (대: Record<string, unknown>): boolean => 글인가(대.값파일) && 대.칸 === undefined && 대.값 === undefined && 대.셈 === undefined;
const 같은값 = (본: unknown, 적은: unknown): boolean => (typeof 적은 === 'number' || typeof 적은 === 'string' ? 같나(본, 적은) : JSON.stringify(본) === JSON.stringify(적은));
function 통째검사(data: Record<string, unknown>, 종류: string, 기록들: readonly 판기록[]): string[] {
  const 칸 = 기록들.find((r) => r.값파일?.종류 === 종류)?.값파일?.칸;
  if (칸 === undefined) return [`값 파일 ${종류} 가 없다 — 그 오브젝트를 펼쳐(authoring-game-props) 남긴 뒤 적는다`];
  const 겹친 = Object.keys(data).filter((k) => k !== '대봄' && Object.hasOwn(칸, k));
  if (겹친.length === 0) return [`data 에 값 파일 ${종류} 의 칸을 같은 이름으로 적는다(예: ${Object.keys(칸).slice(0, 3).join(' · ')})`];
  return 겹친.filter((k) => !같은값(칸[k], data[k])).map((k) => `값 파일 ${종류} 의 ${k} 가 ${JSON.stringify(칸[k])} 인데 ${JSON.stringify(data[k])} 로 적었다`);
}

/**
 * 「확인」 줄 검사 — 줄이 고른 판이 아니라 자료 폴더의 판 기록 전부에서 값을 직접 읽는다. 걸리는 까닭들(빈 목록이면 통과).
 * 조건을 적으면 조건값마다 기록이 있어야 하고 값이 갈려야 한다 · 조건이 없으면 「늘 이 값」 · 셈은 항마다 0 아닌 판이 있어야 한다
 */
export function 대봄검사(data: unknown, 기록들: readonly 판기록[]): string[] {
  const 대 = 객체(객체(data).대봄);
  if (Object.keys(대).length === 0) return [`확인은 판 기록으로 대 볼 수 있어야 한다 — ${대봄꼴}`];
  if (통째인가(대)) return 통째검사(객체(data), 대.값파일 as string, 기록들);
  if (대.셈 !== undefined) {
    const 셈 = 객체(대.셈);
    const 항 = Array.isArray(셈.항) ? 셈.항.map(자리읽기) : [];
    const 합 = 자리읽기(셈.합);
    if (항.length < 2 || 항.some((x) => x === null) || 합 === null) return [대봄꼴];
    const 판들 = 기록들.flatMap((r) => {
      const 수들 = 항.map((z) => 수로(값찾기(r, z!)));
      const 합수 = 수로(값찾기(r, 합));
      return 수들.every((n) => n !== null) && 합수 !== null ? [{ 이름: r.이름, 수들: 수들 as number[], 합수 }] : [];
    });
    if (판들.length === 0) return [`셈의 항 · 합이 다 든 판 기록이 없다(${자리글(합)})`];
    return [
      ...판들.filter((p) => p.수들.reduce((a, b) => a + b, 0) !== p.합수).map((p) => `${p.이름} 에서 항의 합 ${p.수들.join('+')} 이 ${p.합수} 와 다르다`),
      ...항.flatMap((z, i) => (판들.some((p) => p.수들[i] !== 0) ? [] : [`항 ${자리글(z!)} 이 0 아닌 판이 없다 — 더해진 적이 없는 항이다`])),
    ];
  }
  const 값 = 자리읽기(대.값);
  const 조건 = 대.조건 === undefined ? null : 자리읽기(대.조건);
  const 기대들 = Array.isArray(대.기대) ? 대.기대.map(객체) : [];
  if (값 === null || (대.조건 !== undefined && 조건 === null) || 기대들.length === 0 || 기대들.some((g) => !기대값인가(g.값) || (조건 !== null && !(typeof g.조건값 === 'string' || 수인가(g.조건값))))) return [대봄꼴];
  if (조건 === null) {
    if (기대들.length !== 1) return ['조건이 없으면 기대는 하나다(늘 이 값)'];
    const 든 = 기록들.filter((r) => 값찾기(r, 값) !== undefined);
    if (무게(든) < 2) return [`${자리글(값)} 값이 든 판 기록이 ${든.length}개다 — 판 기록 둘이나 값 파일 하나가 있어야 「늘」이라 한다`];
    return 든.filter((r) => !맞나(값찾기(r, 값), 기대들[0]!.값 as 기대값)).map((r) => `${r.이름} 에서 ${자리글(값)} 이 ${JSON.stringify(값찾기(r, 값))} 이다(적은 것 ${값글(기대들[0]!.값 as 기대값)})`);
  }
  if (기대들.length < 2) return ['조건을 적으면 조건값을 둘 이상 적는다 — 다른 조건에서 값이 달라야 그 조건이 까닭이다'];
  const 걸림: string[] = [];
  for (const g of 기대들) {
    const 든 = 기록들.filter((r) => 값찾기(r, 값) !== undefined && 값찾기(r, 조건) !== undefined && 같나(값찾기(r, 조건), g.조건값 as string | number));
    if (든.length === 0) 걸림.push(`${자리글(조건)} 이 ${JSON.stringify(g.조건값)} 인 판 기록이 없다 — 그 조건으로 해 보기 전에는 덜 봄이다`);
    for (const r of 든) if (!맞나(값찾기(r, 값), g.값 as 기대값)) 걸림.push(`${r.이름} 에서 ${자리글(조건)} ${JSON.stringify(g.조건값)} 인데 ${자리글(값)} 이 ${JSON.stringify(값찾기(r, 값))} 이다(적은 것 ${값글(g.값 as 기대값)})`);
  }
  const 값들 = 기대들.map((g) => JSON.stringify(g.값));
  if (기대들.every((g) => typeof g.값 !== 'object') && new Set(값들).size === 1) 걸림.push('조건이 달라도 적은 값이 같다 — 그 조건은 까닭이 아니다');
  return 걸림;
}

/**
 * 대봄이 판 기록 전부에서 맞으면 대 본 판 수(값이 든 판 · 조건이면 적은 조건값의 판 · 셈이면 항과 합이 다 수인 판), 안 맞거나 대봄이 없으면 null.
 * 본 횟수(seen)를 AI 가 손으로 세지 않아도 PRD 문턱을 이 수로 채운다(authoring-learn-prd 가르기 · 2026-11-29 사용자)
 */
export function 대봄판수(data: unknown, 모든기록: readonly 판기록[]): number | null {
  // 치트를 켜고 한 판은 PRD 근거가 아니다(가르기 「치트로 봄」)
  const 기록들 = 모든기록.filter((r) => r.치트 !== true);
  if (대봄검사(data, 기록들).length > 0) return null;
  // 검사를 지났으니 자리 꼴은 맞다
  const 대 = 객체(객체(data).대봄);
  if (통째인가(대)) return 값파일무게;
  if (대.셈 !== undefined) {
    const 자리들 = [...(객체(대.셈).항 as unknown[]), 객체(대.셈).합].map((z) => 자리읽기(z)!);
    return 무게(기록들.filter((r) => 자리들.every((z) => 수로(값찾기(r, z)) !== null)));
  }
  const 값 = 자리읽기(대.값)!;
  const 조건 = 대.조건 === undefined ? null : 자리읽기(대.조건)!;
  const 조건값들 = (대.기대 as unknown[]).map((g) => 객체(g).조건값 as string | number);
  return 무게(기록들.filter((r) => 값찾기(r, 값) !== undefined && (조건 === null || (값찾기(r, 조건) !== undefined && 조건값들.some((c) => 같나(값찾기(r, 조건), c))))));
}

/** 회고 줄 열쇠의 판 기록 이름 — 쪽지 같은 다른 PLAY 줄이면 null */
export const 회고기록이름 = (열쇠: string): string | null => (열쇠.startsWith(회고머리) && 기록이름꼴.test(열쇠.slice(회고머리.length)) ? 열쇠.slice(회고머리.length) : null);

/** 그 볼값이 해 보는 동안 닿은 가장 큰 수 */
export const 가장큰 = (기: 값기록, 이름: string): number | null => 기.때.reduce<number | null>((m, t) => ((t.값[이름] ?? null) === null ? m : m === null ? t.값[이름]! : Math.max(m, t.값[이름]!)), null);
