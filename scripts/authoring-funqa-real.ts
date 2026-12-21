// fun QA 실제 플레이 — 시뮬이 찾은 칸(맵 × 인원)마다 최선 작전을 순서대로 하기 입력으로 쓰고, 디바이스에서 한 번 플레이한 기록을 리포트 칸(actual)으로 읽는다 (도메인/게임-플레이 "fun QA 작성" "실제 플레이")
// 에이전트가 시뮬 뒤에 따라갈 파일을 쓰고, 실제 플레이 세션의 조작 도우미(authoring-game-play.ts --funqa <칸 키>)가 그 파일로 플레이해 기록 파일을 남긴다. 2P 이상 칸은 캐릭터마다 따라가기를 같이 실행한다
import { createHash } from 'node:crypto';
import { chownSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';

import { type 따라가기덧, type 따라갈, type 따라간기록, type 모델, type 손, type 캐릭터작전, 따라가기, 새기록, 손읽기, 캐릭터모델, 판나감초 } from '@platform/kit/gameplay';

import { type 맵작전, type 펀QA작전, 작전검사, 작전바이트상한, 칸키 } from '../apps/admin/src/authoring/funQaPlan.js';
import { type 시뮬실제, 녹화번호 } from '../apps/admin/src/authoring/funQaSim.js';
import type { 맵선택지 } from '../apps/admin/src/authoring/funQaOptions.js';
import { type 설계, 설계폴더, 읽기 } from './authoring-funqa-design.js';
import { type 맵결과, type 팀결과, type 틀, 결과파일, 캐릭터작전만들기, 틀만들기 } from './authoring-funqa-sim.js';
import { type 변경기록들, type 상태줄, 지켜보기 } from './authoring-funqa-watch.js';
import { 게임자리 } from './authoring-game.js';
import { 격자걷기 } from './authoring-game-sim-run.js';

/** 실제 플레이 세션 한 번의 마감 — PC 잡기 · 빌드 설치 · 칸을 하나씩 끝까지 플레이할 시간. 칸마다 15분(1P 맵 넷이 33분 걸렸다 · 여럿은 로비가 길다), 60분에서 4시간 사이 */
export const 실제마감ms = (칸수: number): number => Math.min(4 * 60, Math.max(60, 15 * 칸수)) * 60_000;
const 이유상한 = 300;

/** 실제 — 시뮬 최선 작전 플레이(키는 칸 키) · 확인 — 시뮬 전 규칙 확인 측정(결정 48 · 키는 맵 키). 폴더만 다르고 따라 하기 · 기록은 같다 */
export type 플레이종류 = '실제' | '확인';
const 실제폴더 = (자료: string, 종류: 플레이종류 = '실제'): string => join(자료, 설계폴더, 종류);
export const 맵이름 = (맵: string): string => basename(결과파일('', 맵), '.json');
export const 따라갈파일 = (자료: string, 맵: string, 종류: 플레이종류 = '실제'): string => join(실제폴더(자료, 종류), `${맵이름(맵)}-따라갈.json`);
export const 기록파일 = (자료: string, 맵: string, 종류: 플레이종류 = '실제'): string => join(실제폴더(자료, 종류), `${맵이름(맵)}-기록.json`);

/**
 * 조각들은 시간 한도로 나눠 부른 기록이다(이어 붙인다). hp 는 웨이브마다 마지막으로 읽은 거점 HP. 따라갈해시는 플레이에 쓴 따라갈 파일의 sha256.
 * 상태들은 규칙 확인 측정만 — 판 상태를 읽을 때마다 [판 시작부터 초, 거점 HP, 남은 적 | null]. 엔진 싱크가 5초마다 비교하는 실제 값이다.
 * watch 를 건 측정은 값이 변경될 때마다 그 칸만 값이 있는 줄을 더한다(다른 칸은 null · 결정 51).
 * 2P 이상 칸이면 조각들 · hp 는 첫 캐릭터 것이고 동료조각들[k - 1] 이 k 번 캐릭터의 조각들이다(이어 부를 때 그 캐릭터 기록에 잇는다).
 * 녹화는 칸 첫 부르기 때 잡혀 있던 PC 의 VISION 녹화 번호와 잡은 시각(epoch ms)이다. 칸 결과의 영상 위치가 된다. 부르기 사이에 다시 할당돼 녹화 번호가 변경되면 끝때에 그 앞 조각이 끝난 때를 적어 첫 녹화에 남은 구간까지만 가리킨다
 */
export interface 기록묶음 { 조각들: 따라간기록[]; hp: (number | null)[]; 따라갈해시?: string; 상태들?: 상태줄[]; 동료조각들?: 따라간기록[][]; 동료중단?: { 번호: number; 왜: string }; 녹화?: { 세션: string; 잡은때: number; 끝때?: number } }
const 해시 = (글: string): string => createHash('sha256').update(글).digest('hex');

export interface 실제할칸 { 맵: string; 인원: number; 팀: 팀결과; 웨이브수: number; 이김: boolean }
export const 할칸키 = (칸: Pick<실제할칸, '맵' | '인원'>): string => 칸키(칸.맵, 칸.인원);

/**
 * 플레이할 칸 — 최선 팀의 작전이 남은 칸만. 시뮬이 클리어한 칸을 인원 적은 칸부터(1P 는 로비가 짧다) 먼저 하고, 클리어하지 못한 칸은 그 뒤에 진 웨이브까지 플레이한다.
 * 세션 마감에 걸려도 클리어 칸 확인이 먼저 끝나게 한다. 1P 만 하던 것을 2P~4P 칸까지(2026-12-13 사용자 "실제 플레이 1P~4P 모두"), 클리어하지 못한 칸까지(2026-12-14 사용자 · LEFT-F1-75) 넓혔다
 */
export function 실제할칸들(결과들: readonly 맵결과[]): 실제할칸[] {
  return 결과들
    .flatMap((r) =>
      r.칸들
        .flatMap((c) => {
          const 최선 = c.최선;
          const 팀 = 최선 === null ? undefined : c.팀들.find((t) => t.건너뜀 === undefined && t.작전 !== undefined && t.팀.join('+') === 최선.팀.join('+'));
          return 팀 === undefined ? [] : [{ 맵: r.맵, 인원: c.인원, 팀, 웨이브수: c.웨이브수, 이김: 최선!.이김 }];
        }),
    )
    .sort((a, b) => Number(b.이김) - Number(a.이김) || a.인원 - b.인원);
}

/** 작전을 만드는 데 쓰는 칸 — 시뮬 승패는 플레이 순서에만 쓰여 규칙 확인 측정(시뮬 전)은 없다 */
type 작전칸 = Omit<실제할칸, '이김'>;
const 칸작전들 = (t: 틀, 칸: 작전칸): 캐릭터작전[] => 칸.팀.팀.map((c, k) => 캐릭터작전만들기(t, t.m, c, 칸.팀.작전![k]!));

/**
 * 따라갈 것 — 시뮬과 같은 모델 · 같은 작전. 캐릭터 걷기 · 공격 · 담당 · 값배 · 역할습관 · 자리 후보 · 줍기 순서 · 자리 무게를 모델에 싣는다.
 * 다시 계산도 이 정책 하나만 본다(버금 · 문턱 후보 없음) — 다른 작전으로 갈아타면 시뮬 예측과 비교가 안 된다
 */
export function 따라갈만들기(자료: string, 설: 설계, 칸: 실제할칸): 따라갈 {
  const t = 틀만들기(자료, 설, 칸.맵);
  return 캐릭터따라갈(t.m, 칸작전들(t, 칸));
}

/**
 * 나번 캐릭터의 따라갈 — 2P 이상이면 팀(모든 캐릭터 작전 · 내 번호)을 달아 다시 계산이 팀 전체를 흘리고 내 행동만 남긴다(kit 따라갈팀 · FQS-F4-03).
 * 모델은 1P 와 같게 내 캐릭터 값만 싣는다 — 4인 실측이 이렇게 했다
 */
export function 캐릭터따라갈(m: 모델, 작전들: readonly 캐릭터작전[], 나 = 0): 따라갈 {
  const c = 작전들[나]!;
  const 모델 = 캐릭터모델(m, c);
  return { 모델, 정책: [...c.정책], 버금: [], ...(작전들.length > 1 ? { 팀: { 작전들: [...작전들], 나 } } : {}) };
}

/**
 * 저장할 작전 — 칸마다 따라갈 입력에서 세계 코드를 빼고(맵마다 같아 world 로 한 번만) 세션 글에 실을 이름 셋을 단다.
 * 1P 는 따라갈 그대로, 2P 이상은 { 모델, 작전들 } 이다 — 캐릭터마다 따라갈을 실으면 모델이 인원만큼 겹친다. 키는 칸 키(규칙 확인 측정은 맵 키로 넘긴다).
 * 끝내기 result.funQaPlans 로 서버에 남아 실제 플레이만 하는 측정(params.replayOf)이 다시 쓴다
 */
export function 작전만들기(자료: string, 설: 설계, 칸들: readonly 작전칸[], 키 = 할칸키): 펀QA작전 {
  let world = '';
  const maps: Record<string, 맵작전> = {};
  for (const 칸 of 칸들) {
    const t = 틀만들기(자료, 설, 칸.맵);
    const 들 = 칸작전들(t, 칸);
    const { 세계글, ...모델 } = 들.length === 1 ? 캐릭터따라갈(t.m, 들).모델 : t.m;
    world = 세계글 ?? world;
    const follow = 들.length === 1 ? { ...캐릭터따라갈(t.m, 들), 모델 } : { 모델, 작전들: 들 };
    const loadout = 칸.팀.역할.length === 0 ? '-' : 칸.팀.역할.map((r) => r.설치물).join(' / ');
    maps[키(칸)] = { character: 칸.팀.팀.join(' + '), loadout, waves: 칸.웨이브수, follow: follow as unknown as Record<string, unknown> };
  }
  return { world, maps };
}

const 키인원 = (키: string): number => Number(/@(\d+)P$/.exec(키)?.[1] ?? 1);

/**
 * 서버에 보낼 작전 — 상한을 넘으면 시뮬이 클리어하지 못한 칸(먼저뺄)부터, 그다음 인원 많은 칸부터 뺀다. 클리어하지 못한 칸까지 저장하면서(LEFT-F1-75) 상한에 더 자주 닿아
 * 클리어한 큰 인원 칸이 먼저 빠지지 않게 한다. 플레이는 빼기 전 작전으로 한다. 다 빼도 넘으면 null
 */
export function 저장할작전(작전: 펀QA작전, 상한 = 작전바이트상한, 먼저뺄: ReadonlySet<string> = new Set()): 펀QA작전 | null {
  const maps = { ...작전.maps };
  for (const k of Object.keys(maps).sort((a, b) => Number(먼저뺄.has(b)) - Number(먼저뺄.has(a)) || 키인원(b) - 키인원(a))) {
    if (작전검사({ world: 작전.world, maps }, 상한) !== null) break;
    delete maps[k];
  }
  return 작전검사({ world: 작전.world, maps }, 상한);
}

/** 세션 글에 싣는 칸 한 줄 — 저장한 작전의 이름 셋 */
export const 작전칸들 = (작전: 펀QA작전): 실제프롬프트칸[] => Object.entries(작전.maps).map(([키, m]) => ({ 키, 캐릭터: m.character, 설치물: m.loadout, 웨이브수: m.waves }));

/**
 * 칸마다 따라갈 파일(세계 코드를 다시 넣은 것)을 쓰고 그 해시를 돌려준다. 2P 이상 칸은 캐릭터 차례대로 따라갈 배열이다. 실제 플레이 세션(자식 계정)이 같은 폴더에 기록을 쓰게 폴더를 자식 것으로 넘긴다.
 * 자식이 따라갈 파일을 바꿔 다른 작전으로 플레이하면 기록의 해시가 달라 실제읽기가 none 으로 둔다
 */
export function 따라갈쓰기(자료: string, 작전: 펀QA작전, 자식: { uid: number; gid: number } | null, 종류: 플레이종류 = '실제'): Map<string, string> {
  mkdirSync(실제폴더(자료, 종류), { recursive: true });
  const 해시들 = new Map<string, string>();
  const 세계 = 작전.world === '' ? {} : { 세계글: 작전.world };
  for (const [키, m] of Object.entries(작전.maps)) {
    const f = m.follow as { 모델: 모델; 작전들?: 캐릭터작전[] };
    const 글 = f.작전들 !== undefined
      ? JSON.stringify(f.작전들.map((_, k) => 캐릭터따라갈({ ...f.모델, ...세계 }, f.작전들!, k)))
      : JSON.stringify({ ...(f as unknown as 따라갈), 모델: { ...f.모델, ...세계 } });
    writeFileSync(따라갈파일(자료, 키, 종류), 글);
    해시들.set(키, 해시(글));
  }
  if (자식 !== null) chownSync(실제폴더(자료, 종류), 자식.uid, 자식.gid);
  return 해시들;
}

/** 실제 플레이 세션 글 — 정본 지침은 tpx-author references/funqa-play.md */
export interface 실제프롬프트칸 { 키: string; 캐릭터: string; 설치물: string; 웨이브수: number }
export function 실제프롬프트(폴더: string, 자료: string, 칸들: readonly 실제프롬프트칸[], 맵들: readonly 맵선택지[], 종류: 플레이종류 = '실제'): string {
  const 이름 = (키: string): string => {
    // 규칙 확인 측정의 두 번째부터는 `<맵 키>#<회>` 다(authoring-funqa-learn.ts 측정키)
    const 회 = /#(\d+)$/.exec(키)?.[1];
    const [맵, n] = 키.replace(/#\d+$/, '').split('@') as [string, string | undefined];
    const 맵이름 = 맵들.find((m) => m.key === 맵)?.name ?? 맵;
    return `${n === undefined ? 맵이름 : `${맵이름} ${n}`}${회 === undefined ? '' : ` ${회}번째 측정`}`;
  };
  const 줄 = 칸들.map((c) => `- ${c.키}(${이름(c.키)}) · 캐릭터 ${c.캐릭터} · 설치물 ${c.설치물} · ${c.웨이브수}웨이브`);
  const 여럿 = 칸들.some((c) => 키인원(c.키) > 1);
  return [
    종류 === '확인'
      ? '`[단계] fun QA 규칙 확인` 을 말하고 시작해라. 시뮬레이션 전에 게임 규칙과 조작 도우미 실력을 확인하려고 Windows PC 에서 맵마다 두 번(모든 맵 첫 번째를 한 뒤 두 번째) 측정 플레이를 한다. 두 번째는 다른 작전이다. 이기는 것이 목적이 아니다. 작전은 정해져 있고 순서는 코드가 따른다. 너는 게임에 들어가는 함수와 손동작만 쓴다. 케이스 · PRD · PR 은 없다.'
      : '`[단계] fun QA 실제 플레이` 를 말하고 시작해라. 시뮬이 최선 작전을 찾은 칸(맵 × 인원)을 Windows PC 에서 칸마다 한 번 실제로 플레이한다. 시뮬이 클리어하지 못한 칸도 지는 웨이브까지 끝까지 플레이한다(지는 것도 결과다). 작전은 정해져 있고 순서는 코드가 따른다. 너는 게임에 들어가는 함수와 손동작만 쓴다. 케이스 · PRD · PR 은 없다.',
    종류 === '확인' ? '플레이할 맵(이 차례대로):' : '플레이할 칸(이 차례대로):',
    ...줄,
    ...(여럿 ? ['2P 이상 칸은 PC 한 대에서 가상 패드로 캐릭터마다 조작한다. 판 함수는 그 인원으로 로비에 들어가 좌석마다 캐릭터 · 설치물을 맞춘 뒤 손동작을 캐릭터 차례대로 배열로 돌려준다(지침 "여러 캐릭터").'] : []),
    `먼저 \`.claude/skills/tpx-author/references/funqa-play.md\` 를 읽는다. 앞 작성이 배운 조작 도우미는 tests/${폴더}/helpers/ 에 있다. 지도는 ${join(자료, 게임자리.지도)} 다.`,
    `${종류 === '확인' ? '목록 줄' : '칸'}마다 \`npx tsx scripts/authoring-game-play.ts ${폴더} <도우미 파일> <함수> '<인자 JSON 배열>' ${종류 === '확인' ? '--funqa-check <목록의 키>' : '--funqa <칸 키>'}\` 를 출력에 "fun QA 플레이 끝" 줄이 나올 때까지 부른다("이어 하기" 줄이면 같은 명령을 다시 부른다).`,
    '다 하면 PC 를 놓고(`npx control-cli release`) "플레이 끝" 한 줄만 쓰고 끝낸다. 결과 정리 · 리포트는 에이전트가 한다.',
  ].join('\n');
}

const 둥 = (v: number): number => Math.round(v * 10) / 10;
/** 그 조각에서 플레이가 끝났나 — 이김 · 짐, 판을 나감, 조작 도우미가 멈춤(같은 자리에서 다시 불러도 또 멈춘다) */
const 끝글 = (x: 따라간기록): string | undefined => x.끝 ?? (x.나감 !== undefined ? '판 나감' : x.멈춤 !== undefined ? `중단: ${x.멈춤}` : undefined);
const 같이중단글 = '다른 캐릭터가 오류로 중단돼 같이 중단한다';
const 못들어감인가 = (v: unknown): boolean => typeof v === 'object' && v !== null && '못들어감' in v;

/**
 * 조작 도우미(--funqa)가 부른다 — 판 함수가 돌려준 손으로 따라 하고, 판 상태를 읽을 때마다 그 웨이브의 거점 HP 를 남긴다.
 * 2P 이상 칸이면 판 함수가 손동작을 캐릭터 차례대로 배열로 돌려주고, 캐릭터마다 따라가기를 같이 실행한다. 팀읽기는 각 손의 상태(자리 · 재화)로 만든다.
 * 앞 조각이 안 끝났으면 이어 붙인다. 끝난 칸은 다시 플레이하지 않는다(칸마다 한 번)
 */
export function 펀QA준비(자료: string, 키: string, 덧: 따라가기덧 = {}, 종류: 플레이종류 = '실제', 녹화?: 기록묶음['녹화']): { 함수: (판함수: (game: unknown) => unknown) => (game: unknown) => Promise<unknown>; 남기기: () => string | undefined | null } | string {
  let 갈글: string;
  let 갈들: 따라갈[];
  try {
    갈글 = readFileSync(따라갈파일(자료, 키, 종류), 'utf8');
    const v = JSON.parse(갈글) as 따라갈 | 따라갈[];
    갈들 = Array.isArray(v) ? v : [v];
  } catch {
    return 종류 === '확인' ? `${키} 의 따라갈 파일이 없다 — 프롬프트 목록의 키(두 번째 측정은 끝의 #2 까지)를 그대로 쓴다` : `${키} 의 따라갈 파일이 없다 — 프롬프트의 칸 키를 그대로 쓴다`;
  }
  // 다시 계산 · 걷는 길이 시뮬과 같은 격자 길찾기를 쓴다 — 파일에는 함수를 못 실어 읽을 때 붙인다(#1472)
  갈들 = 갈들.map((g) => { const w = 격자걷기(자료, g.모델); return { ...g, 걷기: w.걷기, ...(w.길 === undefined ? {} : { 길: w.길 }) }; });
  const n = 갈들.length;
  const 묶음: 기록묶음 = { ...(읽기<기록묶음>(기록파일(자료, 키, 종류)) ?? { 조각들: [], hp: [] }), 따라갈해시: 해시(갈글) };
  // 읽은 때(epoch ms)로 모았다가 남길 때 판 시작부터 초로 바꾼다 — 판에 들어가기 전 읽기도 이 함수를 지나 시작때가 아직 없다
  const 읽은: 상태줄[] = [];
  let 지켜봄: 변경기록들 | null = null;
  let 깨짐: { 번호: number; 이유: unknown } | undefined;
  const 앞들 = 갈들.map((_, k) => (k === 0 ? 묶음.조각들 : (묶음.동료조각들?.[k - 1] ?? [])).at(-1));
  const 앞끝 = 앞들[0] === undefined ? undefined : 끝글(앞들[0]);
  if (앞끝 !== undefined) return `${키} 은 이미 끝까지 플레이했다(${앞끝}) — ${종류 === '확인' ? '목록의 키' : '칸'}마다 한 번이다`;
  const 기록들 = 앞들.map((앞) => 새기록(앞 === undefined ? undefined : { 이름: `${키}#${묶음.조각들.length}`, 따라감: 앞 }));
  const 함수 = (판함수: (game: unknown) => unknown) => async (game: unknown): Promise<unknown> => {
    const 준 = await 판함수(game);
    if (못들어감인가(준)) return 준;
    const 받은 = n === 1 ? [준] : 준;
    if (!Array.isArray(받은) || 받은.length !== n) throw new Error(`${n}명 칸이다 — 게임 입장 함수가 손동작 ${n}개를 캐릭터 차례대로 배열로 반환해야 한다(지침 funqa-play.md "여러 캐릭터")`);
    const 손들 = 받은.map((x, k) => {
      const h = 손읽기(x, [갈들[k]!.정책]);
      if (typeof h === 'string') throw new Error(n === 1 ? h : `${k + 1}번 캐릭터: ${h}`);
      return h;
    });
    const 알림 = 덧.알림 ?? ((글: string): void => console.log(글));
    // 규칙 확인이면 판 함수가 알려 준 거점 HP · 남은 적 경로에 watch 를 건다 — 상태를 읽는 사이에 변경된 값도 시각과 같이 남긴다(결정 51)
    지켜봄 = 종류 === '확인' ? await 지켜보기(game, 받은[0], 알림) : null;
    const 끝모으기 = async <T>(r: T): Promise<T> => (await 지켜봄?.끝(알림), r);
    const 상태 = async () => {
      const s = await 손들[0]!.상태();
      if (s.판안 !== false && s.웨이브 >= 1) 묶음.hp[s.웨이브 - 1] = s.지킬것;
      if (종류 === '확인' && s.판안 !== false) 읽은.push([Date.now(), s.지킬것, s.남은적 ?? null]);
      await 지켜봄?.모으기();
      return s;
    };
    if (n === 1) return 끝모으기(await 따라가기({ ...손들[0]!, 상태 }, 갈들[0]!, 기록들[0]!, 덧));
    // 팀읽기는 캐릭터마다 마지막으로 읽은 자리 · 재화를 준다. 다시 읽으면 한 번 계산에 상태 읽기가 n번, 팀 전체로 n²번이 PC 한 대에 몰린다
    const 마지막: (Awaited<ReturnType<NonNullable<손['팀읽기']>>>[number] | undefined)[] = [];
    깨짐 = undefined as typeof 깨짐; // 클로저에서 채워지는 값이라 undefined 로 좁혀지지 않게 한다
    // 한 캐릭터가 오류로 끝나면 나머지 손도 다음 명령에서 같이 끝낸다. 부르기가 끝난 뒤에도 패드를 누르고 기록을 바꾸지 않게 한다
    const 막은손 = (h: 손, 읽기: 손['상태'], k: number): 손 => {
      const 막음 = <A extends unknown[], R>(f: (...a: A) => Promise<R>) => async (...a: A): Promise<R> => {
        if (깨짐 !== undefined) throw new Error(같이중단글);
        return f(...a);
      };
      const 손k = Object.fromEntries(Object.entries(h).map(([이름, f]) => [이름, typeof f === 'function' ? 막음(f as (...a: unknown[]) => Promise<unknown>) : f])) as unknown as 손;
      return { ...손k, 상태: 막음(async () => { const st = await 읽기(); 마지막[k] = { 자리: st.자리, 재화: st.재화 }; return st; }) };
    };
    // 첫 캐릭터 상태는 거점 HP 를 남기는 것으로 읽는다
    const 막은들 = 손들.map((h, k) => 막은손(h, k === 0 ? 상태 : h.상태, k));
    const 팀읽기 = () => Promise.all(막은들.map(async (h, k) => 마지막[k] ?? (await h.상태(), 마지막[k]!)));
    const 결과들 = await Promise.allSettled(
      막은들.map((h, k) => 따라가기({ ...h, 팀읽기 }, 갈들[k]!, 기록들[k]!, { ...덧, 알림: (글) => 알림(`[${k + 1}P] ${글}`) }).catch((e: unknown) => { 깨짐 ??= { 번호: k + 1, 이유: e }; throw e; })),
    );
    if (깨짐 !== undefined) throw 깨짐.이유;
    // ponytail: 결과는 첫 캐릭터 기록으로 읽는다. 다른 캐릭터가 중단된 이유는 실패 · 플레이하지 못한 칸의 이유에만 덧붙는다. 클리어한 칸에는 안 보인다(LEFT-F1-98)
    return 끝모으기((결과들[0] as PromiseFulfilledResult<unknown>).value);
  };
  // 게임에 못 들어간 부르기는 남기지 않는다 — 다음 부르기가 처음부터 한다. 돌려주는 글이 있으면 그 칸은 끝이다(이김 · 짐 · 판 나감 · 중단)
  const 남기기 = (): string | undefined | null => {
    const 기록 = 기록들[0]!;
    // 2P 이상은 동료가 움직였으면 첫 캐릭터가 아직 가만히 있어도 남긴다. 안 남기면 다음 부르기에서 동료가 같은 판을 처음부터 다시 한다
    if (기록들.every((x) => x.행동기록.length === 0 && 끝글(x) === undefined)) return null;
    묶음.조각들.push(기록);
    if (묶음.녹화 === undefined) { if (녹화 !== undefined) 묶음.녹화 = 녹화; }
    else if (묶음.녹화.끝때 === undefined && 녹화?.세션 !== 묶음.녹화.세션) 묶음.녹화.끝때 = 조각끝(묶음.조각들.at(-2)) ?? 묶음.녹화.잡은때;
    if (n > 1) 묶음.동료조각들 = 기록들.slice(1).map((x, i) => [...(묶음.동료조각들?.[i] ?? []), x]);
    // 오류로 끝난 캐릭터의 기록에는 멈춤도 나감도 없어 원래 오류는 여기서만 얻는다. 첫 캐릭터가 낸 오류는 그 기록으로 읽히므로 남기지 않는다
    if (깨짐 !== undefined && 깨짐.번호 > 1) 묶음.동료중단 = { 번호: 깨짐.번호, 왜: 깨짐.이유 instanceof Error ? 깨짐.이유.message : String(깨짐.이유) };
    else delete 묶음.동료중단; // 이어 한 부르기가 오류 없이 갔으면 앞 부르기의 오류는 지금 결과의 이유가 아니다
    if (종류 === '확인') {
      // 따라가기의 행동 초와 같은 시계 — 앞 조각들이 쓴 초(시작초)에 이번 부르기가 판에 들어간 때부터 흐른 초를 더한다
      const 앞초 = 기록.시작초 ?? 0;
      const 줄들 = 지켜봄?.합치기(읽은) ?? [...읽은].sort((a, b) => a[0] - b[0]);
      const t0 = 기록.시작때 ?? 줄들[0]?.[0] ?? 0;
      묶음.상태들 = [...(묶음.상태들 ?? []), ...줄들.map(([ms, hp, 적]): 상태줄 => [둥(앞초 + Math.max(0, ms - t0) / 1000), hp, 적])];
    }
    writeFileSync(기록파일(자료, 키, 종류), JSON.stringify(묶음));
    return 끝글(기록);
  };
  return { 함수, 남기기 };
}

/** 기록 파일이 조작 도우미가 쓴 형태인가 — 자식 계정이 쓰는 파일이라 숫자 칸을 본다 */
const 조각끝 = (x: 따라간기록 | undefined): number | undefined => (x?.시작때 === undefined ? undefined : x.시작때 + (x.걸린초 ?? 0) * 1000); // 판에 들어간 때 + 이번 부르기에서 흐른 초
export function 묶음읽기(자료: string, 맵: string, 종류: 플레이종류 = '실제'): 기록묶음 | null {
  const v = 읽기<기록묶음>(기록파일(자료, 맵, 종류));
  const 수 = (x: unknown): boolean => typeof x === 'number' && Number.isFinite(x);
  const 맞음 = v !== null && Array.isArray(v.조각들) && Array.isArray(v.hp) && v.hp.every((x) => x === null || 수(x))
    && v.조각들.every((x) => typeof x === 'object' && x !== null && Array.isArray(x.행동기록) && (x.걸린초 === undefined || 수(x.걸린초)) && (x.끝 === undefined || x.끝 === '이김' || x.끝 === '짐'))
    && (v.상태들 === undefined || (Array.isArray(v.상태들) && v.상태들.every((x) => Array.isArray(x) && 수(x[0]) && (x[1] === null || 수(x[1])) && (x[2] === null || 수(x[2])))))
    && (v.동료조각들 === undefined || (Array.isArray(v.동료조각들) && v.동료조각들.every(Array.isArray)))
    && (v.동료중단 === undefined || (typeof v.동료중단 === 'object' && v.동료중단 !== null && Number.isInteger(v.동료중단.번호) && v.동료중단.번호 >= 2 && typeof v.동료중단.왜 === 'string'))
    && (v.녹화 === undefined || (typeof v.녹화?.세션 === 'string' && 녹화번호.test(v.녹화.세션) && 수(v.녹화.잡은때) && (v.녹화.끝때 === undefined || 수(v.녹화.끝때))));
  return 맞음 ? v : null;
}

/** 조각의 초(판 시작부터 이어진다)를 시각(epoch ms)으로. 캐릭터마다 판에 들어간 때와 앞 조각이 쓴 초가 따로라 초끼리는 비교하지 못한다 */
const 조각때 = (x: 따라간기록 | undefined, 초: unknown): number =>
  typeof 초 === 'number' && typeof x?.시작때 === 'number' ? x.시작때 + (초 - (typeof x.시작초 === 'number' ? x.시작초 : 0)) * 1000 : NaN;

/**
 * 다른 캐릭터(2번 이상)가 중단된 이유를 캐릭터 차례대로 " · k번 캐릭터 중단: 이유" 로 잇는다. 같이 중단한 줄은 원래 오류와 같은 말이라 뺀다.
 * 캐릭터들은 판 하나를 같이 써 판 밖이 모두에게 같이 온다. 이김 · 짐으로 끝난 캐릭터는 뺀다. 판 나감은 팀이 지거나 판이 끝나도 남으므로,
 * 첫 캐릭터가 그 뒤에도 판 안에서 행동을 시작했을 때만 혼자 나간 것으로 본다(판 밖을 처음 읽은 때 + 판나감초 보다 늦게 시작한 행동이 있다)
 */
function 동료중단글(묶음: 기록묶음): string {
  const 이유들 = new Map<number, string>();
  const 첫 = 묶음.조각들.at(-1), 첫행동때 = 조각때(첫, 첫?.행동기록.at(-1)?.시작초);
  const 글인가 = (v: unknown): v is string => typeof v === 'string' && v !== '' && !v.includes(같이중단글);
  묶음.동료조각들?.forEach((조각들, i) => {
    const x = Array.isArray(조각들) ? 조각들.at(-1) : undefined;
    if (x === undefined || x.끝 !== undefined) return;
    const 혼자나감 = 첫행동때 > 조각때(x, x.나감?.초) + 판나감초 * 1000;
    const 왜 = 글인가(x.멈춤) ? x.멈춤 : 혼자나감 ? x.나감?.왜 : undefined;
    if (글인가(왜)) 이유들.set(i + 2, 왜);
  });
  if (묶음.동료중단 !== undefined && 묶음.동료중단.왜 !== '') 이유들.set(묶음.동료중단.번호, 묶음.동료중단.왜);
  return [...이유들].sort((a, b) => a[0] - b[0]).map(([k, 왜]) => ` · ${k}번 캐릭터 중단: ${왜}`).join('');
}

/**
 * 기록 파일을 리포트 칸으로. 끝까지 못 간 플레이(끊김 · 나감 · 중단 · 기록 없음)와 따라갈 파일이 바뀐 플레이는 none 이고 이유를 단다.
 * HP이름은 진 이유에 쓴다. 설치물이 없는 게임은 "팀 HP" 다(2026-12-20 사용자).
 * ponytail: 기록은 자식이 쓰는 파일이라 형태 · 해시만 본다. 자식이 플레이 없이 이긴 기록을 지어 쓰면 못 가린다 — 판 값기록(서버 쪽 관찰)과 비교하려면 조작 도우미 기록을 에이전트가 따로 받아야 한다
 */
export function 실제읽기(자료: string, 맵: string, 웨이브수: number, 따라갈해시?: string, HP이름 = '거점 HP'): 시뮬실제 {
  const 묶음 = 묶음읽기(자료, 맵);
  const 끝 = 묶음?.조각들.at(-1);
  if (묶음 === null || 끝 === undefined) return { result: 'none', reached: 0, hp: [], sec: 0, why: '플레이 기록이 없습니다(게임에 들어가기 전에 세션이 끝났습니다)' };
  if (따라갈해시 !== undefined && 묶음.따라갈해시 !== 따라갈해시) return 못함('플레이에 쓴 작전 파일이 시뮬이 쓴 것과 달라 비교하지 않았습니다');
  // 읽지 못한 웨이브는 앞 웨이브 값으로 채운다
  const hp: number[] = [];
  for (const v of 묶음.hp) hp.push(typeof v === 'number' ? v : (hp.at(-1) ?? 0));
  const sec = 둥(묶음.조각들.reduce((a, x) => a + (x.걸린초 ?? 0), 0));
  const [녹, 첫때] = [묶음.녹화, 묶음.조각들[0]?.시작때], 끝때 = 녹?.끝때 ?? 조각끝(끝);
  const 영상 = 녹 === undefined || 첫때 === undefined || 끝때 === undefined || 첫때 < 녹.잡은때 || 끝때 < 첫때 ? {} : { video: { session: 녹.세션, from: 둥((첫때 - 녹.잡은때) / 1000), to: 둥((끝때 - 녹.잡은때) / 1000) } };
  if (끝.끝 === '이김') return { result: 'clear', reached: 웨이브수, hp: hp.slice(0, 웨이브수), sec, why: null, ...영상 };
  if (끝.끝 === '짐') {
    const n = Math.max(1, hp.length);
    return { result: 'fail', reached: n - 1, hp: [...hp.slice(0, n - 1), 0], sec, why: `${n}웨이브에서 실패했습니다(마지막으로 읽은 ${HP이름} ${hp[n - 1] ?? 0})${동료중단글(묶음)}`.slice(0, 이유상한), ...영상 };
  }
  const 왜 = 끝.나감?.왜 ?? 끝.멈춤 ?? '세션이 끝나 플레이를 이어 하지 못했습니다';
  return { result: 'none', reached: 0, hp: [], sec, why: `${Math.max(1, hp.length)}웨이브 도중 끊겼습니다: ${왜}${동료중단글(묶음)}`.slice(0, 이유상한), ...영상 };
}

/** 플레이하지 못한 칸 — PC 가 없거나 Windows 게임이 아닐 때 */
export const 못함 = (왜: string): 시뮬실제 => ({ result: 'none', reached: 0, hp: [], sec: 0, why: 왜.slice(0, 이유상한) });
