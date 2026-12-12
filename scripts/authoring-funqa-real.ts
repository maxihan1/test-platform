// fun QA 실제 플레이 — 1P 로 클리어한 칸의 최선 작전을 순서대로 하기 입력으로 쓰고, 디바이스에서 한 번 플레이한 기록을 리포트 칸(actual)으로 읽는다 (도메인/게임-플레이 "fun QA 작성" "실제 플레이")
// 에이전트가 시뮬 뒤에 따라갈 파일을 쓰고, 실제 플레이 세션의 조작 도우미(authoring-game-play.ts --funqa <맵>)가 그 파일로 플레이해 기록 파일을 남긴다
import { createHash } from 'node:crypto';
import { chownSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { type 따라가기덧, type 따라갈, type 따라간기록, type 모델, 따라가기, 새기록, 손읽기 } from '@platform/kit/gameplay';

import type { 맵작전, 펀QA작전 } from '../apps/admin/src/authoring/funQaPlan.js';
import type { 시뮬실제 } from '../apps/admin/src/authoring/funQaSim.js';
import type { 맵선택지 } from '../apps/admin/src/authoring/funQaOptions.js';
import { type 설계, 설계폴더, 읽기 } from './authoring-funqa-design.js';
import { type 맵결과, type 팀결과, 결과파일, 캐릭터작전만들기, 틀만들기 } from './authoring-funqa-sim.js';
import { 게임자리 } from './authoring-game.js';

/** 실제 플레이 세션 한 번의 마감 — PC 잡기 · 빌드 설치 · 1P 클리어 맵을 하나씩 끝까지 플레이할 시간 */
export const 실제마감ms = 60 * 60_000;
const 이유상한 = 300;

/** 실제 — 시뮬 최선 작전 플레이 · 확인 — 시뮬 전 규칙 확인 측정(결정 48). 폴더만 다르고 따라 하기 · 기록은 같다 */
export type 플레이종류 = '실제' | '확인';
const 실제폴더 = (자료: string, 종류: 플레이종류 = '실제'): string => join(자료, 설계폴더, 종류);
export const 맵이름 = (맵: string): string => basename(결과파일('', 맵), '.json');
export const 따라갈파일 = (자료: string, 맵: string, 종류: 플레이종류 = '실제'): string => join(실제폴더(자료, 종류), `${맵이름(맵)}-따라갈.json`);
export const 기록파일 = (자료: string, 맵: string, 종류: 플레이종류 = '실제'): string => join(실제폴더(자료, 종류), `${맵이름(맵)}-기록.json`);

/**
 * 조각들은 시간 한도로 나눠 부른 기록이다(이어 붙인다). hp 는 웨이브마다 마지막으로 읽은 거점 HP. 따라갈해시는 플레이에 쓴 따라갈 파일의 sha256.
 * 상태들은 규칙 확인 측정만 — 판 상태를 읽을 때마다 [판 시작부터 초, 거점 HP, 남은 적 | null]. 엔진 싱크가 5초마다 비교하는 실제 값이다
 */
export interface 기록묶음 { 조각들: 따라간기록[]; hp: (number | null)[]; 따라갈해시?: string; 상태들?: [number, number, number | null][] }
const 해시 = (글: string): string => createHash('sha256').update(글).digest('hex');

export interface 실제할칸 { 맵: string; 팀: 팀결과; 웨이브수: number }

/** 1P 로 클리어한 칸 — 최선 팀의 작전이 남은 칸만. 1P 로 못 깨는 맵 · 2P 이상은 차후 명세다(2026-12-08 사용자 "1p로 성공 하는 맵만 우선") */
export function 실제할칸들(결과들: readonly 맵결과[]): 실제할칸[] {
  return 결과들.flatMap((r) =>
    r.칸들
      .filter((c) => c.인원 === 1 && c.최선?.이김 === true)
      .flatMap((c) => {
        const 팀 = c.팀들.find((t) => t.건너뜀 === undefined && t.작전 !== undefined && t.팀.join('+') === c.최선!.팀.join('+'));
        return 팀 === undefined ? [] : [{ 맵: r.맵, 팀, 웨이브수: c.웨이브수 }];
      }),
  );
}

/**
 * 따라갈 것 — 시뮬과 같은 모델 · 같은 작전. 캐릭터 걷기 · 공격 · 담당 · 값배 · 역할습관 · 자리 후보 · 줍기 순서 · 자리 무게를 모델에 싣는다.
 * 다시 계산도 이 정책 하나만 본다(버금 · 문턱 후보 없음) — 다른 작전으로 갈아타면 시뮬 예측과 비교가 안 된다
 */
export function 따라갈만들기(자료: string, 설: 설계, 칸: 실제할칸): 따라갈 {
  const t = 틀만들기(자료, 설, 칸.맵);
  const c = 캐릭터작전만들기(t, t.m, 칸.팀.팀[0]!, 칸.팀.작전![0]!);
  const 모델: 모델 = {
    ...t.m,
    캐릭터: { ...t.m.캐릭터, 걷기속도: c.걷기속도, 공격: c.공격 },
    팀: [{ 종류: c.종류, 공격: c.공격 }],
    자리후보: c.자리후보 ?? t.m.자리후보,
    줍기순서: c.줍기순서 === '공격먼저' ? '공격먼저' : '줍기먼저',
    자리무게: c.자리무게,
    ...(c.담당 === undefined ? {} : { 담당: c.담당 }),
    ...(c.값배 === undefined ? {} : { 값배: c.값배 }),
    ...(c.역할습관 === undefined ? {} : { 역할습관: c.역할습관 }),
    정책들: [[...c.정책]],
    문턱후보: {},
  };
  return { 모델, 정책: [...c.정책], 버금: [] };
}

/**
 * 저장할 작전 — 맵마다 따라갈 입력에서 세계 코드를 빼고(맵마다 같아 world 로 한 번만) 세션 글에 실을 이름 셋을 단다.
 * 끝내기 result.funQaPlans 로 서버에 남아 실제 플레이만 하는 측정(params.replayOf)이 다시 쓴다
 */
export function 작전만들기(자료: string, 설: 설계, 칸들: readonly 실제할칸[]): 펀QA작전 {
  let world = '';
  const maps: Record<string, 맵작전> = {};
  for (const 칸 of 칸들) {
    const 갈 = 따라갈만들기(자료, 설, 칸);
    const { 세계글, ...모델 } = 갈.모델;
    world = 세계글 ?? world;
    maps[칸.맵] = { character: 칸.팀.팀[0]!, loadout: 칸.팀.역할[0]?.설치물 ?? '-', waves: 칸.웨이브수, follow: { ...갈, 모델 } as unknown as Record<string, unknown> };
  }
  return { world, maps };
}

/** 세션 글에 싣는 맵 한 줄 — 저장한 작전의 이름 셋 */
export const 작전칸들 = (작전: 펀QA작전): 실제프롬프트칸[] => Object.entries(작전.maps).map(([맵, m]) => ({ 맵, 캐릭터: m.character, 설치물: m.loadout, 웨이브수: m.waves }));

/**
 * 맵마다 따라갈 파일(세계 코드를 다시 넣은 것)을 쓰고 그 해시를 돌려준다. 실제 플레이 세션(자식 계정)이 같은 폴더에 기록을 쓰게 폴더를 자식 것으로 넘긴다.
 * 자식이 따라갈 파일을 바꿔 다른 작전으로 플레이하면 기록의 해시가 달라 실제읽기가 none 으로 둔다
 */
export function 따라갈쓰기(자료: string, 작전: 펀QA작전, 자식: { uid: number; gid: number } | null, 종류: 플레이종류 = '실제'): Map<string, string> {
  mkdirSync(실제폴더(자료, 종류), { recursive: true });
  const 해시들 = new Map<string, string>();
  for (const [맵, m] of Object.entries(작전.maps)) {
    const 갈 = m.follow as unknown as 따라갈;
    const 글 = JSON.stringify({ ...갈, 모델: { ...갈.모델, ...(작전.world === '' ? {} : { 세계글: 작전.world }) } });
    writeFileSync(따라갈파일(자료, 맵, 종류), 글);
    해시들.set(맵, 해시(글));
  }
  if (자식 !== null) chownSync(실제폴더(자료, 종류), 자식.uid, 자식.gid);
  return 해시들;
}

/** 실제 플레이 세션 글 — 정본 지침은 tpx-author references/funqa-play.md */
export interface 실제프롬프트칸 { 맵: string; 캐릭터: string; 설치물: string; 웨이브수: number }
export function 실제프롬프트(폴더: string, 자료: string, 칸들: readonly 실제프롬프트칸[], 맵들: readonly 맵선택지[], 종류: 플레이종류 = '실제'): string {
  const 줄 = 칸들.map((c) => `- ${c.맵}(${맵들.find((m) => m.key === c.맵)?.name ?? c.맵}) · 캐릭터 ${c.캐릭터} · 설치물 ${c.설치물} · ${c.웨이브수}웨이브`);
  return [
    종류 === '확인'
      ? '`[단계] fun QA 규칙 확인` 을 말하고 시작해라. 시뮬레이션 전에 게임 규칙과 조작 도우미 실력을 확인하려고 Windows PC 에서 맵마다 한 번 측정 플레이를 한다. 이기는 것이 목적이 아니다. 작전은 정해져 있고 순서는 코드가 따른다. 너는 게임에 들어가는 함수와 손동작만 쓴다. 케이스 · PRD · PR 은 없다.'
      : '`[단계] fun QA 실제 플레이` 를 말하고 시작해라. 시뮬이 혼자(1P) 클리어한 맵을 Windows PC 에서 맵마다 한 번 실제로 플레이한다. 작전은 정해져 있고 순서는 코드가 따른다. 너는 게임에 들어가는 함수와 손동작만 쓴다. 케이스 · PRD · PR 은 없다.',
    '플레이할 맵(이 차례대로):',
    ...줄,
    `먼저 \`.claude/skills/tpx-author/references/funqa-play.md\` 를 읽는다. 앞 작성이 배운 조작 도우미는 tests/${폴더}/helpers/ 에 있다. 지도는 ${join(자료, 게임자리.지도)} 다.`,
    `맵마다 \`npx tsx scripts/authoring-game-play.ts ${폴더} <도우미 파일> <함수> '<인자 JSON 배열>' ${종류 === '확인' ? '--funqa-check' : '--funqa'} <맵 키>\` 를 출력에 "fun QA 플레이 끝" 줄이 나올 때까지 부른다("이어 하기" 줄이면 같은 명령을 다시 부른다).`,
    '다 하면 PC 를 놓고(`npx control-cli release`) "플레이 끝" 한 줄만 쓰고 끝낸다. 결과 정리 · 리포트는 에이전트가 한다.',
  ].join('\n');
}

const 둥 = (v: number): number => Math.round(v * 10) / 10;
/** 그 조각에서 플레이가 끝났나 — 이김 · 짐, 판을 나감, 조작 도우미가 멈춤(같은 자리에서 다시 불러도 또 멈춘다) */
const 끝글 = (x: 따라간기록): string | undefined => x.끝 ?? (x.나감 !== undefined ? '판 나감' : x.멈춤 !== undefined ? `중단: ${x.멈춤}` : undefined);
const 못들어감인가 = (v: unknown): boolean => typeof v === 'object' && v !== null && '못들어감' in v;

/**
 * 조작 도우미(--funqa)가 부른다 — 판 함수가 돌려준 손으로 따라 하고, 판 상태를 읽을 때마다 그 웨이브의 거점 HP 를 남긴다.
 * 앞 조각이 안 끝났으면 이어 붙인다. 끝난 맵은 다시 플레이하지 않는다(맵마다 한 번)
 */
export function 펀QA준비(자료: string, 맵: string, 덧: 따라가기덧 = {}, 종류: 플레이종류 = '실제'): { 함수: (판함수: (game: unknown) => unknown) => (game: unknown) => Promise<unknown>; 남기기: () => string | undefined | null } | string {
  let 갈글: string;
  let 갈: 따라갈;
  try {
    갈글 = readFileSync(따라갈파일(자료, 맵, 종류), 'utf8');
    갈 = JSON.parse(갈글) as 따라갈;
  } catch {
    return 종류 === '확인' ? `${맵} 의 따라갈 파일이 없다 — 프롬프트의 맵 키를 그대로 쓴다` : `${맵} 의 따라갈 파일이 없다 — 시뮬이 혼자(1P) 클리어한 맵만 플레이한다. 프롬프트의 맵 키를 그대로 쓴다`;
  }
  const 묶음: 기록묶음 = { ...(읽기<기록묶음>(기록파일(자료, 맵, 종류)) ?? { 조각들: [], hp: [] }), 따라갈해시: 해시(갈글) };
  // 읽은 때(epoch ms)로 모았다가 남길 때 판 시작부터 초로 바꾼다 — 판에 들어가기 전 읽기도 이 함수를 지나 시작때가 아직 없다
  const 읽은: [number, number, number | null][] = [];
  const 앞 = 묶음.조각들.at(-1);
  const 앞끝 = 앞 === undefined ? undefined : 끝글(앞);
  if (앞끝 !== undefined) return `${맵} 은 이미 끝까지 플레이했다(${앞끝}) — 맵마다 한 번이다`;
  const 기록 = 새기록(앞 === undefined ? undefined : { 이름: `${맵}#${묶음.조각들.length}`, 따라감: 앞 });
  const 함수 = (판함수: (game: unknown) => unknown) => async (game: unknown): Promise<unknown> => {
    const 준 = await 판함수(game);
    if (못들어감인가(준)) return 준;
    const 손 = 손읽기(준, [갈.정책]);
    if (typeof 손 === 'string') throw new Error(손);
    const 상태 = async () => {
      const s = await 손.상태();
      if (s.판안 !== false && s.웨이브 >= 1) 묶음.hp[s.웨이브 - 1] = s.지킬것;
      if (종류 === '확인' && s.판안 !== false) 읽은.push([Date.now(), s.지킬것, s.남은적 ?? null]);
      return s;
    };
    return 따라가기({ ...손, 상태 }, 갈, 기록, 덧);
  };
  // 게임에 못 들어간 부르기는 남기지 않는다 — 다음 부르기가 처음부터 한다. 돌려주는 글이 있으면 그 맵은 끝이다(이김 · 짐 · 판 나감 · 중단)
  const 남기기 = (): string | undefined | null => {
    if (기록.행동기록.length === 0 && 끝글(기록) === undefined) return null;
    묶음.조각들.push(기록);
    if (종류 === '확인') {
      // 따라가기의 행동 초와 같은 시계 — 앞 조각들이 쓴 초(시작초)에 이번 부르기가 판에 들어간 때부터 흐른 초를 더한다
      const 앞초 = 기록.시작초 ?? 0;
      const t0 = 기록.시작때 ?? 읽은[0]?.[0] ?? 0;
      묶음.상태들 = [...(묶음.상태들 ?? []), ...읽은.map(([ms, hp, 적]): [number, number, number | null] => [둥(앞초 + Math.max(0, ms - t0) / 1000), hp, 적])];
    }
    writeFileSync(기록파일(자료, 맵, 종류), JSON.stringify(묶음));
    return 끝글(기록);
  };
  return { 함수, 남기기 };
}

/** 기록 파일이 조작 도우미가 쓴 형태인가 — 자식 계정이 쓰는 파일이라 숫자 칸을 본다 */
export function 묶음읽기(자료: string, 맵: string, 종류: 플레이종류 = '실제'): 기록묶음 | null {
  const v = 읽기<기록묶음>(기록파일(자료, 맵, 종류));
  const 수 = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x);
  const 맞음 = v !== null && Array.isArray(v.조각들) && Array.isArray(v.hp) && v.hp.every((x) => x === null || 수(x))
    && v.조각들.every((x) => typeof x === 'object' && x !== null && Array.isArray(x.행동기록) && (x.걸린초 === undefined || 수(x.걸린초)) && (x.끝 === undefined || x.끝 === '이김' || x.끝 === '짐'))
    && (v.상태들 === undefined || (Array.isArray(v.상태들) && v.상태들.every((x) => Array.isArray(x) && 수(x[0]) && 수(x[1]) && (x[2] === null || 수(x[2])))));
  return 맞음 ? v : null;
}

/**
 * 기록 파일을 리포트 칸으로. 끝까지 못 간 플레이(끊김 · 나감 · 중단 · 기록 없음)와 따라갈 파일이 바뀐 플레이는 none 이고 이유를 단다.
 * ponytail: 기록은 자식이 쓰는 파일이라 형태 · 해시만 본다. 자식이 플레이 없이 이긴 기록을 지어 쓰면 못 가린다 — 판 값기록(서버 쪽 관찰)과 비교하려면 조작 도우미 기록을 에이전트가 따로 받아야 한다
 */
export function 실제읽기(자료: string, 맵: string, 웨이브수: number, 따라갈해시?: string): 시뮬실제 {
  const 묶음 = 묶음읽기(자료, 맵);
  const 끝 = 묶음?.조각들.at(-1);
  if (묶음 === null || 끝 === undefined) return { result: 'none', reached: 0, hp: [], sec: 0, why: '플레이 기록이 없습니다(게임에 들어가기 전에 세션이 끝났습니다)' };
  if (따라갈해시 !== undefined && 묶음.따라갈해시 !== 따라갈해시) return 못함('플레이에 쓴 작전 파일이 시뮬이 쓴 것과 달라 비교하지 않았습니다');
  // 읽지 못한 웨이브는 앞 웨이브 값으로 채운다
  const hp: number[] = [];
  for (const v of 묶음.hp) hp.push(typeof v === 'number' ? v : (hp.at(-1) ?? 0));
  const sec = 둥(묶음.조각들.reduce((a, x) => a + (x.걸린초 ?? 0), 0));
  if (끝.끝 === '이김') return { result: 'clear', reached: 웨이브수, hp: hp.slice(0, 웨이브수), sec, why: null };
  if (끝.끝 === '짐') {
    const n = Math.max(1, hp.length);
    return { result: 'fail', reached: n - 1, hp: [...hp.slice(0, n - 1), 0], sec, why: `${n}웨이브에서 실패했습니다(마지막으로 읽은 거점 HP ${hp[n - 1] ?? 0})` };
  }
  const 왜 = 끝.나감?.왜 ?? 끝.멈춤 ?? '세션이 끝나 플레이를 이어 하지 못했습니다';
  return { result: 'none', reached: 0, hp: [], sec, why: `${Math.max(1, hp.length)}웨이브 도중 끊겼습니다: ${왜}`.slice(0, 이유상한) };
}

/** 플레이하지 못한 칸 — PC 가 없거나 Windows 게임이 아닐 때 */
export const 못함 = (왜: string): 시뮬실제 => ({ result: 'none', reached: 0, hp: [], sec: 0, why: 왜.slice(0, 이유상한) });
