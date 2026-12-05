// 게임 배우기 — 건너뛰기 · 한도 없음 · 컨텍스트 교대 · 끝 조건과 이어 돌리기 · 세션 사이 올리기 · 이어 배우기 · 시험 뒤 내리기 · 양보 · 놓기 · PR 머리 줄 · 프롬프트
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { type 세션거리, type 학습손, 못뜬것은끊김, 학습번호들, 학습하기 } from './authoring-learn.js';
import { 지금지도 } from './authoring-game-find.js';
import { 배움올리기, 학습끝줄 } from './authoring-learn-io.js';
import { 정리할줄 } from './authoring-learn-left.js';
import { 맵종류, 넘김판 } from './authoring-learn-play.js';
import { 배울종류 } from './authoring-learn-map.js';
import { 학습프롬프트 } from './authoring-learn-prompt.js';
import type { 돌린결과 } from './authoring-spawn.js';
import { 넘긴세션, 컨텍스트크기 } from './authoring-usage.js';

const 분 = 60_000;
const 통로 = { 주소기지: 'http://admin:3000', 토큰: 't', 번호: 7 };
const 결과 = (x: Partial<돌린결과> = {}): 돌린결과 => ({ 코드: 0, 낸것: '낸것', 오류: '', 시간초과: false, 멈춤으로죽음: false, ...x });
// 확인 줄은 판 기록으로 대 본다 — 조건이 다른 판 둘(beforeEach 가 game-play 에 둔다)
const 대봄 = { 대봄: { 값: { 주소: 'V' }, 조건: { 주소: 'C' }, 기대: [{ 조건값: 'a', 값: 1 }, { 조건값: 'b', 값: 2 }] } };
const 규칙 = (key: string, x: object = {}) => ({ kind: 'RULE', key, name: '가', learned: { text: `${key} 배움`, belief: 'CONFIRMED', seen: 2, build: '59', data: 대봄, ...x } });
const 지도글 = (줄들: { kind: string; key: string; name: string; learned: object }[]) =>
  ['# 게임 지도', '', ...[...new Set(줄들.map((x) => x.kind))].flatMap((k) => [`## ${k} (${k}) — ${줄들.filter((x) => x.kind === k).length}개`, ...줄들.filter((x) => x.kind === k).map((x) => `- ${x.key} · ${x.name} · 배움 ${JSON.stringify(x.learned)}`)])].join('\n');
const 다배움 = 배울종류.map((k) => ({ ...규칙(`${k.toLowerCase()}:하나`), kind: k }));

let 자료 = '';
/** 서버 지도 — PUT 을 받으면 합치고 GET 이 글로 준다 */
let 서버지도: { kind: string; key: string; name: string; learned: object }[];
let 올린것: { key: string; learned: object | null }[][];
let 시계: number;
let 거절: { status: number; detail?: string } | null;
const 쓰기 = (이름: string, 값: unknown) => writeFileSync(join(자료, 이름), typeof 값 === 'string' ? 값 : JSON.stringify(값));
const 읽기 = (이름: string) => JSON.parse(readFileSync(join(자료, 이름), 'utf8')) as Record<string, unknown>;
const 적기 = (...줄들: object[]) => 쓰기('game-learned.json', { elements: 줄들 });

beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'learn-'));
  서버지도 = [];
  올린것 = [];
  시계 = Date.UTC(2026, 10, 25, 3);
  거절 = null;
  쓰기('game-map.txt', 지도글([]));
  mkdirSync(join(자료, 'game-play'));
  for (const [x, v] of [['a', '1'], ['b', '2']] as const) 쓰기(`game-play/2026112500000000${x === 'a' ? 1 : 2}-${x}.json`, { 끝글: [{ 주소: 'C', 경로: '/C', 글: x }, { 주소: 'V', 경로: '/V', 글: v }] });
  vi.spyOn(console, 'error').mockImplementation(() => undefined);
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    if (url.endsWith('/game-map')) return new Response(JSON.stringify({ text: 지도글(서버지도) }), { status: 200 });
    if (url.endsWith('/game-elements') && init?.method === 'PUT') {
      if (거절 !== null) return new Response(JSON.stringify({ error: 'BAD_ELEMENT', detail: 거절.detail }), { status: 거절.status });
      const { elements } = JSON.parse(String(init.body)) as { elements: (typeof 서버지도) };
      올린것.push(elements);
      서버지도 = [...서버지도.filter((x) => !elements.some((e) => e.key === x.key)), ...elements.filter((e) => e.learned !== null)];
      return new Response(null, { status: 204 });
    }
    return new Response('{}', { status: 404 });
  }));
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  rmSync(자료, { recursive: true, force: true });
});

type 세션 = (거리: 세션거리, 끊기: AbortSignal, 먹기: (줄: string) => void) => Partial<돌린결과> | void | Promise<Partial<돌린결과> | void>;
/** 컨텍스트 60% 에서 끊긴 세션 — 다음 세션이 새로 뜬다 */
const 교대 = { 코드: null, 마감으로끊김: true } as const;
/** 다섯 번 해 보는 동안 안 늘었다는 표시를 남기고 스스로 끝낸 세션 — 배우기가 끝난다 */
const 그만 = (): undefined => void writeFileSync(join(자료, 'game-learn.done'), '다섯 번 안 늘었다');
/** 세션마다 할 일을 차례로 주는 손(이어 돌린 세션도 한 칸). 세션 하나는 10분이 간 것으로 친다 */
function 손(세션들: 세션[], x: Partial<학습손> = {}) {
  const 거리들: 세션거리[] = [];
  const 끔 = vi.fn();
  // 첫 세션이 잡고, 놓으면 풀린다
  let 쥠 = false;
  let 차례 = 0;
  const o: 학습손 = {
    통로, 자료, 비밀: [], 못함: null,
    빌드: async () => '59',
    프롬프트: (거리) => (거리들.push(거리), `글${거리들.length}`),
    한번: vi.fn(async (글짓기, 끊기, 먹기) => {
      글짓기();
      쥠 = true;
      const r = await 세션들[차례++]?.(거리들.at(-1)!, 끊기, 먹기);
      시계 += 10 * 분;
      return { 돌린것: 결과(r ?? {}), 크레딧으로: false, 앞낸것: null };
    }),
    도우미가져오기: vi.fn(),
    거두기: vi.fn(async () => true),
    늘리기: vi.fn(() => 끔),
    쥐었나: () => 쥠,
    놓기: vi.fn(async () => void (쥠 = false)),
    양보: vi.fn(async () => false),
    빈것기다리기: vi.fn(async () => true),
    멈추라했다: () => false,
    알린다: vi.fn(),
    지금: () => 시계,
    ...x,
  };
  return { o, 거리들, 끔 };
}

describe('학습하기 — 건너뛰기', () => {
  it('지도에 배울 것이 없으면 세션을 안 띄우고 디바이스도 안 잡는다', async () => {
    쓰기('game-map.txt', 지도글(다배움));
    const { o } = 손([]);
    expect(await 학습하기(o)).toEqual({ 앞낸것: [] });
    expect(o.한번).not.toHaveBeenCalled();
    expect(o.도우미가져오기).not.toHaveBeenCalled();
    expect(o.늘리기).not.toHaveBeenCalled();
    expect(await 학습끝줄(통로, 자료, [])).toEqual([]);
  });

  it('앞 작성의 판 기록을 받아 오면 배울 것이 없어도 놀이시작을 지금으로 찍고, 받은 판이 없으면 안 찍는다', async () => {
    쓰기('game-map.txt', 지도글(다배움));
    const 받기 = vi.fn(() => ['game-play 2', 'game-calc 1']);
    await 학습하기(손([], { 파일가져오기: 받기 }).o);
    expect(받기).toHaveBeenCalledWith('59');
    expect(JSON.parse(readFileSync(join(자료, 'game-learn.json'), 'utf8')).놀이시작).toBe(new Date(시계).toISOString().replace(/\D/g, '').slice(0, 17));
    rmSync(join(자료, 'game-learn.json'));
    await 학습하기(손([], { 파일가져오기: () => ['game-calc 1'] }).o);
    expect(existsSync(join(자료, 'game-learn.json'))).toBe(false);
  });

  it('탐색을 지난 폴더 · 학습을 마친 폴더를 이어받으면 안 배운다', async () => {
    쓰기('game-explore.done', '탐색 플레이: 목표 1개');
    const { o } = 손([]);
    await 학습하기(o);
    rmSync(join(자료, 'game-explore.done'));
    쓰기('game-learn.json', { 쓴ms: 1, 세션: 1, 끝: true, 열쇠: [] });
    await 학습하기(o);
    expect(o.한번).not.toHaveBeenCalled();
  });

  it('디바이스 팜이 없거나 지도를 못 받았으면 안 배우고 PR 머리에 까닭을 적는다', async () => {
    const { o } = 손([], { 못함: '팜 없음' });
    await 학습하기(o);
    expect(await 학습끝줄(통로, 자료, [])).toEqual(['게임 학습: 안 함 — 팜 없음']);
    rmSync(join(자료, 'game-map.txt'));
    await 학습하기(손([]).o);
    expect(await 학습끝줄(통로, 자료, [])).toEqual(['게임 학습: 안 함 — 게임 지도를 못 받았다']);
  });
});

describe('학습하기 — 세션을 잇는다', () => {
  it('세션마다 적은 줄을 올리고 지도를 다시 받아 다음 세션이 이어 배운다 — 컨텍스트로 끊기면 새 세션, 다섯 번 안 늘었다는 표시면 게임플레이 없이 시험으로 간다', async () => {
    const { o, 거리들, 끔 } = 손([() => (적기(규칙('rule:1')), 교대), () => (적기(규칙('rule:2')), 교대), () => (적기(규칙('rule:3')), 그만()), () => undefined]);
    const r = await 학습하기(o);
    expect(올린것.map((x) => x.map((e) => e.key))).toEqual([['rule:1'], ['rule:2'], ['rule:3']]);
    expect(existsSync(join(자료, 'game-learned.json'))).toBe(false);
    expect(readFileSync(join(자료, 'game-map.txt'), 'utf8')).toContain('rule:3');
    expect(거리들.map((x) => (x.시험 === true ? '시험' : x.차례))).toEqual([1, 2, 3, '시험']);
    expect(거리들.map((x) => (x.시험 === true ? undefined : x.단계))).toEqual([undefined, undefined, undefined, undefined]);
    expect(거리들.map((x) => x.놓음)).toEqual([true, false, false, false]);
    expect(r).toEqual({ 앞낸것: [넘긴세션('낸것'), 넘긴세션('낸것'), '낸것', '낸것'] });
    expect(읽기('game-learn.json')).toMatchObject({ 세션: 4, 끝: true, 쓴ms: 40 * 분, 열쇠: ['rule:1', 'rule:2', 'rule:3'] });
    expect(읽기('game-learn.json')).not.toHaveProperty('단계');
    // 세션 사이에는 쥔 채이고 다 배운 뒤 한 번 놓는다
    expect(o.놓기).toHaveBeenCalledTimes(1);
    expect(끔).toHaveBeenCalledTimes(1);
  });

  it('배우는 세션 동안만 학습 표시를 둔다 — 시험 세션 · 끝난 뒤 · 앞 실행이 남긴 표시는 없다', async () => {
    쓰기('game-learning.now', '앞 실행');
    const 있나 = (): boolean => existsSync(join(자료, 'game-learning.now'));
    const 본것: boolean[] = [];
    const { o, 거리들 } = 손([() => (본것.push(있나()), 교대), () => (본것.push(있나()), 그만()), () => void 본것.push(있나())]);
    await 학습하기(o);
    expect(거리들.map((x) => x.시험 === true)).toEqual([false, false, true]);
    expect(본것).toEqual([true, true, false]);
    expect(있나()).toBe(false);
    expect(readFileSync(join(자료, 'game-cases.start'), 'utf8')).toBe(String(시계));
  });

  it('배울 것이 없어 건너뛰어도 케이스 시작 표시를 남긴다', async () => {
    쓰기('game-map.txt', 지도글(다배움));
    await 학습하기(손([]).o);
    expect(existsSync(join(자료, 'game-cases.start'))).toBe(true);
  });

  it('한도가 없다 — 남은 분을 안 주고, 스스로 끝내도 남은 것이 있으면 같은 세션을 이어 돌린다 · 계획으로 해 본 것 없이 두 번 스스로 끝내면 배우기를 그치고 시험으로 간다', async () => {
    const { o, 거리들 } = 손([() => undefined, () => undefined, () => undefined]);
    await 학습하기(o);
    expect(vi.mocked(o.한번).mock.calls.map((c) => c[3] === true)).toEqual([false, true, false]);
    expect(거리들).toMatchObject([{ 남은분: 0 }, { 시험: true, 남은분: 10 }]);
    expect(vi.mocked(o.알린다).mock.calls.map((c) => c[0]).join('\n')).toMatch(/이어서 실행한다[\s\S]*그친다[\s\S]*시험으로 간다/);
  });

  it('※ 정리 알림 뒤 끝낸 세션은 꽉 찬 대화를 다시 열지 않고 새 세션이 인수인계로 잇는다 · 그 세션이 다섯 번 안 늚을 남겼으면 끝 조건은 그대로 본다', async () => {
    const 찬줄 = JSON.stringify({ type: 'assistant', parent_tool_use_id: null, message: { usage: { input_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: 553_488 } } });
    const 알림뒤끝 = (n: number) => (_거리: 세션거리, _끊기: AbortSignal, 먹기: (줄: string) => void): undefined => (적기(규칙(`rule:${n}`)), 먹기(찬줄), undefined);
    const 그만도 = (n: number) => (거리: 세션거리, 끊기: AbortSignal, 먹기: (줄: string) => void): undefined => (알림뒤끝(n)(거리, 끊기, 먹기), 그만());
    const { o, 거리들 } = 손([알림뒤끝(1), 알림뒤끝(2), 그만도(3), () => undefined]);
    await 학습하기(o);
    expect(vi.mocked(o.한번).mock.calls.map((c) => c[3] === true)).toEqual([false, false, false, false]);
    expect(거리들.map((x) => (x.시험 === true ? '시험' : `${x.차례}${x.단계 ?? ''}`))).toEqual(['1', '2', '3', '시험']);
    const 알린것 = vi.mocked(o.알린다).mock.calls.map((c) => c[0]).join('\n');
    expect(알린것).not.toContain('그친다');
    expect(알린것.match(/※ 정리 알림 뒤 종료/g)).toHaveLength(3);
  });

  it('이어 돌린 세션이 계획으로 해 봤으면 다시 이어 돌린다 · 다 배웠으면(열린 물음 0 · 갈 곳마다 가 봄 · 나아감 줄 · 가 본 곳의 맵) 이어 돌리지 않는다', async () => {
    const 해봄 = (): undefined => {
      mkdirSync(join(자료, 'game-play'), { recursive: true });
      쓰기('game-play/20261126000000001-판.json', { 값기록: { 계획: 'trial:가', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] } });
    };
    const 이음 = 손([() => undefined, 해봄, () => undefined, 그만, () => undefined]);
    await 학습하기(이음.o);
    expect(vi.mocked(이음.o.한번).mock.calls.map((c) => c[3] === true)).toEqual([false, true, true, true, false]);
    rmSync(join(자료, 'game-learn.json'));
    const 곳 = { kind: 'STAGE', key: 'stage:첫 맵', name: '첫 맵', learned: { text: 'ㄱ', belief: 'SEEN', data: { 상태: '가봄', 장면: 'Map1', 맵: Object.fromEntries(맵종류.map((k) => [k, { 없음: '메뉴만 있다' }])), 안옮김: '진행 기록' } } };
    const 나아감 = { kind: 'GOAL', key: 'goal:나아감', name: '깬 맵 수', learned: { text: 'ㄱ', belief: 'SEEN', data: { 주소: 'ClearCount', 안옮김: '진행 기록' } } };
    const 꼭 = ['GOAL', 'MOVE', 'FLOW', 'BOUND'].map((k) => ({ kind: k, key: `${k.toLowerCase()}:없음`, name: '없음', learned: { text: `${k} 없음`, belief: 'SEEN', data: { 까닭: '메뉴만 있다' } } }));
    const 다 = 손([() => 적기(곳, 나아감, ...꼭), () => undefined]);
    await 학습하기(다.o);
    expect(vi.mocked(다.o.한번).mock.calls.map((c) => c[3] === true)).toEqual([false, false]);
    expect(다.거리들.map((x) => x.시험 === true)).toEqual([false, true]);
  });

  it('게임 배우기가 끝나면 깰 곳이 남아도 게임플레이 없이 시험으로 간다 — 스테이지 깨기는 fun QA 몫이다 · PR 머리에 게임플레이 줄이 없다', async () => {
    const 결과 = { 주소: 'ResultText', 깸: '승 리', 짐: '패 배' };
    const 곳 = { kind: 'STAGE', key: 'stage:첫 맵', name: '첫 맵', learned: { text: 'ㄱ', belief: 'SEEN', data: { 상태: '가봄', 결과, 안옮김: '진행 기록' } } };
    const 계획 = { kind: 'TRIAL', key: 'trial:첫 맵', name: '모서리판', learned: { text: 'ㄱ', belief: 'GUESS', data: { 곳: 'stage:첫 맵' } } };
    const 판 = (n: number, 글: string): undefined => {
      mkdirSync(join(자료, 'game-play'), { recursive: true });
      쓰기(`game-play/2026112600000000${n}-판.json`, { 값기록: { 계획: 'trial:첫 맵', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, 끝글: [{ 주소: 'ResultText', 경로: '/C/ResultText', 글 }] });
    };
    const { o, 거리들 } = 손([() => (적기(곳, 계획), 판(1, '패 배'), 그만()), () => undefined]);
    await 학습하기(o);
    expect(vi.mocked(o.한번).mock.calls.map((c) => c[3] === true)).toEqual([false, false]);
    expect(거리들.map((x) => (x.시험 === true ? '시험' : (x.단계 ?? '배우기')))).toEqual(['배우기', '시험']);
    expect(vi.mocked(o.알린다).mock.calls.map((c) => c[0]).join('\n')).not.toContain('못 깬 곳');
    expect((await 학습끝줄(통로, 자료, [])).join('\n')).not.toContain('게임플레이:');
  });

  it('fun QA 는 배울 것이 없어도 지표를 정하는 세션 한 번 뒤 게임플레이로 돌고, 깰 곳을 다 깨면 시험 없이 끝난다 — 정리 · 지도에 남길 것은 안 준다', async () => {
    const 결과 = { 주소: 'ResultText', 깸: '승 리', 짐: '패 배' };
    const 곳 = { kind: 'STAGE', key: 'stage:첫 맵', name: '첫 맵', learned: { text: 'ㄱ', belief: 'SEEN', data: { 상태: '가봄', 결과, 안옮김: '진행 기록' } } };
    const 계획 = { kind: 'TRIAL', key: 'trial:첫 맵', name: '모서리판', learned: { text: 'ㄱ', belief: 'GUESS', data: { 곳: 'stage:첫 맵' } } };
    const 판 = (n: number, 글: string): undefined => {
      mkdirSync(join(자료, 'game-play'), { recursive: true });
      쓰기(`game-play/2026112600000000${n}-판.json`, { 값기록: { 계획: 'trial:첫 맵', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, 끝글: [{ 주소: 'ResultText', 경로: '/C/ResultText', 글 }] });
    };
    const { o, 거리들 } = 손([() => undefined, () => (적기(곳, 계획), 판(1, '패 배')), () => 판(2, '승 리')], { 펀QA: true, 지표: { 글: () => '지표 정하기', 걸림: () => [] } });
    await 학습하기(o);
    expect(vi.mocked(o.한번).mock.calls.map((c) => c[3] === true)).toEqual([false, false, true]);
    expect(vi.mocked(o.한번).mock.calls[0]?.[0]()).toBe('지표 정하기');
    expect(거리들).toMatchObject([{ 단계: '게임플레이', 펀QA: true, 정리: [], 필드: 0, 차례: 2 }]);
    expect(vi.mocked(o.한번).mock.calls[2]?.[0]()).not.toContain('덜 봄');
    expect(vi.mocked(o.알린다).mock.calls.map((c) => c[0]).join('\n')).toContain('게임플레이를 끝낸다 — 남은 것이 없다 · 리포트를 쓴다');
    expect(읽기('game-learn.json')).toMatchObject({ 끝: true, 단계: '게임플레이' });
    expect(읽기('game-learn.json')).not.toHaveProperty('시험');
  });

  it('fun QA 지표 세션이 틀린 채 끝내면 같은 대화로 한 번 되묻고, 그래도 남으면 알리고 플레이한다. 이어받은 실행은 지표 세션을 건너뛴다', async () => {
    const 걸림 = vi.fn().mockReturnValueOnce(['번호 형태']).mockReturnValue(['스테이지 없음']);
    const { o } = 손([() => undefined, () => undefined, 그만], { 펀QA: true, 지표: { 글: () => '지표 정하기', 걸림 } });
    await 학습하기(o);
    expect(vi.mocked(o.한번).mock.calls.slice(0, 2).map((c) => [c[0](), c[3] === true])).toEqual([['지표 정하기', false], [expect.stringContaining('번호 형태'), true]]);
    expect(vi.mocked(o.알린다).mock.calls.map((c) => c[0]).join('\n')).toContain('fun QA 지표가 틀린 채 플레이로 간다 — 스테이지 없음');
    쓰기('game-learn.json', { 쓴ms: 분, 세션: 1, 끝: false, 열쇠: [] });
    const 이어 = 손([그만], { 펀QA: true, 지표: { 글: () => '지표 정하기', 걸림: () => [] } }).o;
    await 학습하기(이어);
    expect(vi.mocked(이어.한번).mock.calls.map((c) => c[0]())).not.toContain('지표 정하기');
  });

  it('시험(예측 하나 — 첫 판 10분에 5분) · 틀린 줄 다시 배우기(15분)는 에이전트만 아는 시간이다', async () => {
    쓰기('game-map.txt', 지도글([규칙('rule:1')]));
    const 답 = () => 쓰기('game-exam-answer.json', { 예측: [{ 열쇠: 'rule:1', 조건: 'ㄱ', 예측: { 값: 1 } }], 결과: [{ 열쇠: 'rule:1', 잰값: [9] }] });
    const 끝 = 손([그만, 답, () => undefined]);
    await 학습하기(끝.o);
    expect(끝.거리들).toMatchObject([{ 남은분: 0 }, { 시험: true, 남은분: 15 }, { 틀림: true, 남은분: 15 }]);
  });

  it('시험 뒤 틀린 줄을 다시 배우는 세션은 안 늚 집계 · 그만 표시를 처음부터 시작한다(16136 은 앞 배우기의 안 늚 5 를 물려받아 첫 계획부터 막혔다)', async () => {
    쓰기('game-map.txt', 지도글([규칙('rule:1')]));
    const 안늚 = () => (쓰기('game-learn-grow.json', { 셈: { 확인: 1, 가봄: 0, 나아감: {} }, 안늚: 5, 기록: null }), 그만());
    const 답 = () => 쓰기('game-exam-answer.json', { 예측: [{ 열쇠: 'rule:1', 조건: 'ㄱ', 예측: { 값: 1 } }], 결과: [{ 열쇠: 'rule:1', 잰값: [9] }] });
    let 남은표시: string[] = [];
    const 다시 = () => void (남은표시 = ['game-learn-grow.json', 'game-learn.done'].filter((f) => existsSync(join(자료, f))));
    const 끝 = 손([안늚, 답, 다시]);
    await 학습하기(끝.o);
    expect(끝.거리들.at(-1)).toMatchObject({ 틀림: true });
    expect(남은표시).toEqual([]);
  });

  it('시험 시간은 첫 판 10분에 예측마다 5분을 더하고, 마감 5분 전 알림은 잰 것을 결과로 적으라는 글이다 — 16124 는 15분 안에 예측 여덟을 못 쟀다', async () => {
    vi.useFakeTimers();
    쓰기('game-map.txt', 지도글([규칙('rule:1'), 규칙('rule:2'), 규칙('rule:3')]));
    let 알림 = '';
    const 멈춘시험: 세션 = (_거리, 끊기) => new Promise((끝) => {
      setTimeout(() => (알림 = readFileSync(join(자료, 'game-learn.wrap'), 'utf8')), 21 * 분);
      끊기.addEventListener('abort', () => 끝({ 코드: null, 마감으로끊김: true }));
    });
    const { o, 거리들 } = 손([그만, 멈춘시험, () => undefined]);
    const 돎 = 학습하기(o);
    await vi.advanceTimersByTimeAsync(19 * 분);
    expect(existsSync(join(자료, 'game-learn.wrap'))).toBe(false);
    await vi.advanceTimersByTimeAsync(6 * 분 + 1);
    await 돎;
    expect(거리들[1]).toMatchObject({ 시험: true, 남은분: 25 });
    expect(알림).toContain('결과');
    expect(알림).not.toContain('쪽지');
  });

  it('컨텍스트로 끊기거나 정리 알림 뒤 끝낸 세션이 두 번 이어 한 줄도 못 올리면 그친다 — 계획 없이 헛돌며 디바이스를 쥐지 않게. 그치면 시험으로 간다', async () => {
    const { o, 거리들 } = 손([() => 교대, () => 교대, () => undefined]);
    await 학습하기(o);
    expect(거리들.map((x) => (x.시험 === true ? '시험' : (x.단계 ?? '배우기')))).toEqual(['배우기', '배우기', '시험']);
    expect(vi.mocked(o.알린다).mock.calls.map((c) => c[0]).join('\n')).toContain('컨텍스트로 끊기거나 정리 알림 뒤 끝낸 세션이 2번 이어 한 줄도 못 배웠다 · 시험으로 간다');
  });

  it('배포 전에 게임플레이로 넘어간 작성을 이어 하면 단계를 버리고 배우기 끝에 시험으로 간다', async () => {
    쓰기('game-learn.json', { 쓴ms: 30 * 분, 세션: 3, 끝: false, 열쇠: ['rule:1'], 단계: '게임플레이' });
    const { o, 거리들 } = 손([그만, () => undefined]);
    await 학습하기(o);
    expect(거리들.map((x) => (x.시험 === true ? '시험' : (x.단계 ?? '배우기')))).toEqual(['배우기', '시험']);
    expect(읽기('game-learn.json')).not.toHaveProperty('단계');
  });

  it('다섯 번 안 늚 표시가 있어도 정리할 줄이 남으면 끝나지 않고 이어 돌린다', async () => {
    const 덜 = (key: string) => 규칙(key, { belief: 'SEEN' });
    const { o, 거리들 } = 손([() => (적기(덜('rule:가')), 그만()), () => 적기(규칙('rule:가', { belief: 'SEEN', data: { 안옮김: '화면에만 있음' } })), () => undefined]);
    await 학습하기(o);
    expect(vi.mocked(o.한번).mock.calls.map((c) => c[3] === true)).toEqual([false, true, false]);
    expect(거리들.map((x) => x.시험 === true)).toEqual([false, true]);
  });

  it('시험은 배우기가 끝난 뒤 한 번이다', async () => {
    const { o, 거리들 } = 손([() => 교대, 그만, () => undefined]);
    await 학습하기(o);
    expect(거리들.map((x) => x.시험 === true)).toEqual([false, false, true]);
  });

  it('반영 · 이어 작성은 30분에 끊고 5분 전에 정리하라는 알림을 남긴다 — 남은 분은 알리지 않는다', async () => {
    vi.useFakeTimers();
    let 알림 = '';
    const 멈춘세션: 세션 = (_거리, 끊기) => new Promise((끝) => {
      setTimeout(() => (알림 = readFileSync(join(자료, 'game-learn.wrap'), 'utf8')), 26 * 분);
      끊기.addEventListener('abort', () => 끝({ 코드: null, 마감으로끊김: true }));
    });
    const { o, 거리들 } = 손([멈춘세션], { 번호들: ['CG-REQ-001'] });
    const 돎 = 학습하기(o);
    await vi.advanceTimersByTimeAsync(24 * 분);
    expect(existsSync(join(자료, 'game-learn.wrap'))).toBe(false);
    await vi.advanceTimersByTimeAsync(6 * 분 + 1);
    await 돎;
    expect(알림).toContain('곧 세션을 끊는다');
    expect(알림).not.toMatch(/\d+분/);
    expect(거리들).toHaveLength(1);
  });

  it('컨텍스트 창의 55% 면 정리 알림, 60% 면 교대한다 — 보조 AI 줄은 안 센다', async () => {
    const 줄 = (n: number, 보조 = false) => JSON.stringify({ type: 'assistant', parent_tool_use_id: 보조 ? 'x' : null, message: { usage: { input_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: n - 10 } } });
    const 본: unknown[] = [];
    const { o } = 손([(_거리, 끊기, 먹기) => {
      먹기(줄(700_000, true));
      먹기(줄(549_999));
      본.push(existsSync(join(자료, 'game-learn.wrap')));
      먹기(줄(550_000));
      본.push(readFileSync(join(자료, 'game-learn.wrap'), 'utf8').includes('컨텍스트'), 끊기.aborted);
      먹기(줄(600_000));
      본.push(끊기.aborted);
      return { 코드: null, 마감으로끊김: true };
    }, () => undefined]);
    await 학습하기(o);
    expect(본).toEqual([false, true, false, true]);
    expect(컨텍스트크기(줄(20))).toBe(20);
    expect(컨텍스트크기(줄(20, true))).toBeNull();
    expect(컨텍스트크기('{"type":"result"}')).toBeNull();
  });

  it('시험 세션의 컨텍스트 55% 알림도 쪽지가 아니라 잰 것을 결과로 적으라는 글이다', async () => {
    쓰기('game-map.txt', 지도글([규칙('rule:1')]));
    const 줄 = JSON.stringify({ type: 'assistant', parent_tool_use_id: null, message: { usage: { input_tokens: 10, cache_creation_input_tokens: 0, cache_read_input_tokens: 549_990 } } });
    let 알림 = '';
    const { o } = 손([그만, (_거리, _끊기, 먹기) => {
      먹기(줄);
      알림 = readFileSync(join(자료, 'game-learn.wrap'), 'utf8');
    }, () => undefined]);
    await 학습하기(o);
    expect(알림).toContain('결과');
    expect(알림).not.toContain('쪽지');
  });

  it('이어받으면 쓴 시간 · 세션 수를 잇는다 — 한도가 없어 다시 배운다', async () => {
    쓰기('game-learn.json', { 쓴ms: 115 * 분, 세션: 3, 끝: false, 열쇠: ['rule:1'] });
    const { o } = 손([그만, () => undefined]);
    await 학습하기(o);
    expect(읽기('game-learn.json')).toMatchObject({ 세션: 5, 쓴ms: 135 * 분, 끝: true });
  });

  it('사람이 멈추거나 끊기거나 못 띄우면 적은 줄을 올린 뒤 그 결과로 작성을 끝낸다', async () => {
    for (const x of [{ 코드: null, 멈춤으로죽음: true }, { 코드: 1 }, { 코드: null, 오류: 'spawn claude ENOENT' }, { 코드: null, 시간초과: true }]) {
      rmSync(join(자료, 'game-learn.json'), { force: true });
      올린것 = [];
      const { o } = 손([() => (적기(규칙('rule:1')), x)]);
      const r = await 학습하기(o);
      expect(r.끝?.돌린것).toMatchObject(x);
      expect(r.앞낸것).toEqual([]);
      expect(올린것).toHaveLength(1);
      // 끊긴 세션은 세지 않는다 — 세면 반영은 이어받았을 때 한 번도 안 배우고 끝난다
      expect(읽기('game-learn.json')).toMatchObject({ 끝: false, 세션: 0, 쓴ms: 10 * 분 });
      expect(o.놓기).toHaveBeenCalled();
    }
  });

  it('반영이 한도에 걸려 멈췄다 이어받으면 남은 시간만큼 다시 배운다', async () => {
    const 첫 = 손([() => ({ 코드: 1 })], { 번호들: ['CG-REQ-001'] });
    expect((await 학습하기(첫.o)).끝).toBeDefined();
    expect(첫.o.도우미가져오기).toHaveBeenCalledTimes(1);
    const 둘 = 손([() => 적기(규칙('rule:1'))], { 번호들: ['CG-REQ-001'] });
    await 학습하기(둘.o);
    expect(둘.거리들).toMatchObject([{ 남은분: 20, 차례: 1 }]);
    // 이어받은 트리는 앞 세션 것이다 — 다시 가져오면 지운 도우미가 되살아난다
    expect(둘.o.도우미가져오기).not.toHaveBeenCalled();
  });

  it('반영을 이어받았는데 앞 세션이 이미 다 배워 올렸으면 빈 세션을 띄우지 않는다', async () => {
    const 확인 = { ...규칙('rule:1'), reqIds: ['CG-REQ-001'] };
    쓰기('game-learn.json', { 쓴ms: 10 * 분, 세션: 0, 끝: false, 열쇠: ['rule:1'] });
    쓰기('game-map.txt', 지도글([확인]).replace('rule:1 · 가', 'rule:1 · 가 · 근거 CG-REQ-001'));
    const { o } = 손([], { 번호들: ['CG-REQ-001'] });
    await 학습하기(o);
    expect(o.한번).not.toHaveBeenCalled();
  });

  it('앞 세션이 돈 뒤 다음 세션이 못 뜨면 실패가 아니라 끊김이다 — 배운 폴더와 토큰을 지킨다', async () => {
    const r = await 학습하기(손([() => (적기(규칙('rule:1')), 교대), () => ({ 코드: null, 오류: 'spawn claude EAGAIN' })]).o);
    expect(r.끝?.돌린것).toMatchObject({ 코드: 1, 오류: 'spawn claude EAGAIN' });
    expect(r.앞낸것).toEqual([넘긴세션('낸것')]);
    expect(못뜬것은끊김(결과({ 코드: null }), [])).toMatchObject({ 코드: null });
    expect(못뜬것은끊김(결과({ 코드: null, 멈춤으로죽음: true }), ['x'])).toMatchObject({ 코드: null });
  });

  it('크레딧이 도중에 떨어져 이어 띄우면 프롬프트를 다시 짓는다 — 쥔 디바이스 · 정리 알림', async () => {
    const { o, 거리들 } = 손([], {
      한번: vi.fn(async (글짓기: () => string) => {
        글짓기();
        쓰기('game-learn.wrap', '컨텍스트가 거의 찼다');
        시계 += 20 * 분;
        글짓기();
        expect(existsSync(join(자료, 'game-learn.wrap'))).toBe(false);
        return { 돌린것: 결과({ 코드: 1 }), 크레딧으로: false, 앞낸것: null };
      }),
      쥐었나: vi.fn().mockReturnValueOnce(false).mockReturnValue(true),
    });
    await 학습하기(o);
    expect(거리들).toMatchObject([{ 남은분: 0, 놓음: true }, { 남은분: 0, 놓음: false }]);
  });

  it('디바이스를 못 잡고 끝난 세션 뒤에는 쥐었다고 알리지도 비켜 주지도 않는다', async () => {
    const { o, 거리들 } = 손([() => 적기(규칙('rule:1')), () => undefined], { 쥐었나: () => false, 양보: vi.fn(async () => true) });
    await 학습하기(o);
    expect(거리들.every((x) => x.놓음)).toBe(true);
    expect(o.양보).not.toHaveBeenCalled();
  });

  it('마지막 세션이 남긴 정리 알림을 지운다 — 케이스를 쓰는 세션의 찾기 명령에 안 찍힌다. 안 배우는 폴더에서도 지운다', async () => {
    await 학습하기(손([() => 쓰기('game-learn.wrap', 'ㄱ'), () => 쓰기('game-learn.wrap', 'ㄱ')]).o);
    expect(existsSync(join(자료, 'game-learn.wrap'))).toBe(false);
    쓰기('game-learn.wrap', 'ㄱ');
    await 학습하기(손([]).o);
    expect(existsSync(join(자료, 'game-learn.wrap'))).toBe(false);
  });

  it('세션이 끝난 뒤 온 멈춤은 사람 멈춤으로 끝낸다 · 못 거두면 바로 끝낸다', async () => {
    const 멈춤 = await 학습하기(손([() => undefined], { 멈추라했다: () => true }).o);
    expect(멈춤.끝?.돌린것.멈춤으로죽음).toBe(true);
    rmSync(join(자료, 'game-learn.json'));
    const { o } = 손([() => 적기(규칙('rule:1'))], { 거두기: async () => false });
    expect((await 학습하기(o)).끝).toBeDefined();
    expect(올린것).toEqual([]);
  });

  it('기다리는 정식 실행이 있으면 세션 경계에서 놓고 다음 세션에 다시 잡으라고 알린다', async () => {
    const { o, 거리들 } = 손([() => (적기(규칙('rule:1')), 교대), () => 교대, 그만, () => undefined], { 양보: vi.fn().mockResolvedValueOnce(true).mockResolvedValue(false) });
    await 학습하기(o);
    expect(거리들.map((x) => x.놓음)).toEqual([true, true, false, false]);
    expect(o.놓기).toHaveBeenCalledTimes(2);
    // 첫 세션 앞과 다 배운 뒤에는 묻지 않는다
    expect(o.양보).toHaveBeenCalledTimes(3);
    expect(o.빈것기다리기).toHaveBeenCalledTimes(1);
  });

  it('비켜 준 뒤 다시 안 비면 배우기를 그치고 작성은 간다 · 기다리다 사람이 멈추면 멈춤으로 끝낸다', async () => {
    const { o, 거리들 } = 손([() => 적기(규칙('rule:1'))], { 양보: async () => true, 빈것기다리기: async () => false });
    expect((await 학습하기(o)).끝).toBeUndefined();
    expect(거리들).toHaveLength(1);
    expect((await 학습끝줄(통로, 자료, []))[0]).toContain('비켜 준 PC 가 다시 비지 않음');
    rmSync(join(자료, 'game-learn.json'));
    let 멈춤 = false;
    const 손2 = 손([() => 적기(규칙('rule:2'))], { 양보: async () => true, 빈것기다리기: async () => (멈춤 = true), 멈추라했다: () => 멈춤 });
    const r = await 학습하기(손2.o);
    expect(r.끝?.돌린것.멈춤으로죽음).toBe(true);
    expect(r.앞낸것).toEqual(['낸것']);
  });

  it('서버가 줄을 안 받으면 다음 세션에 까닭을 넘기고 적은 파일을 지키며, 작성 끝에 한 번 더 올린다', async () => {
    거절 = { status: 400, detail: 'elements.0.key' };
    const { o, 거리들 } = 손([() => (적기(규칙('rule:1')), 교대), 그만, 그만, () => undefined]);
    await 학습하기(o);
    expect(거리들[1]).toMatchObject({ 못올림: ['배운 줄을 서버가 안 받았다(400 elements.0.key)'] });
    expect(existsSync(join(자료, 'game-learned.json'))).toBe(true);
    거절 = null;
    await 학습끝줄(통로, 자료, []);
    expect(서버지도.map((x) => x.key)).toEqual(['rule:1']);
  });

  it('반영 · 이어 작성은 고친 요구에 닿는 것만 한 세션이고 시험은 안 본다', async () => {
    const { o, 거리들 } = 손([() => 적기(규칙('rule:1'))], { 번호들: ['CG-REQ-001'] });
    await 학습하기(o);
    expect(거리들).toHaveLength(1);
    expect(거리들[0]).toMatchObject({ 부분: true, 남은분: 30, 배울것: { 번호: ['CG-REQ-001'], 빈종류: [] } });
    expect((await 학습끝줄(통로, 자료, []))[0]).toContain('안 봄(고친 요구에 닿는 줄만 30분 배움)');
  });
});

describe('학습하기 — 시험', () => {
  it('틀린 줄을 「덜 봄」으로 내려 올리고, 남은 시간에 그 줄을 다시 배운다', async () => {
    const 시험: 세션 = () => {
      expect((읽기('game-exam.json') as unknown as { 열쇠: string }[]).map((x) => x.열쇠)).toEqual(['rule:1', 'rule:2']);
      쓰기('game-exam-answer.json', { 예측: [{ 열쇠: 'rule:1', 조건: 'ㄱ', 예측: { 값: 1 } }, { 열쇠: 'rule:2', 조건: 'ㄱ', 예측: { 값: 1 } }], 결과: [{ 열쇠: 'rule:1', 잰값: [1] }, { 열쇠: 'rule:2', 잰값: [9] }], 판: { 끝: true, 이김: true, 기록: '없음.json' } });
    };
    const { o, 거리들 } = 손([() => (적기(규칙('rule:1'), 규칙('rule:2')), 교대), () => 교대, 그만, 시험, () => undefined]);
    await 학습하기(o);
    expect(올린것.at(-1)).toEqual([{ ...규칙('rule:2'), learned: { ...규칙('rule:2').learned, belief: 'SEEN' } }]);
    expect(거리들).toHaveLength(5);
    // 틀린 줄만 다시 배운다 — 빈 종류 · 남은 궁금한 것 · 물음 트리는 안 싣는다
    expect(거리들[4]).not.toHaveProperty('트리');
    expect(거리들[4]).toMatchObject({ 틀림: true, 배울것: { 빈종류: [], 궁금: ['rule:2'], 빌드다름: [], 게임글: [] } });
    expect((await 학습끝줄(통로, 자료, []))[0]).toBe('게임 학습: 세션 5번 · 50분 — 시험: 첫 판을 끝냈다고 했지만 조작 기록 없음 · 예측 2개 — 맞음 1 · 틀림 1 — 「확인」에서 내린 줄: rule:2');
  });

  it('첫 판은 시험 세션이 남긴 조작 기록이어야 간 것이다 — 앞 세션의 기록 · 폴더 이름은 안 친다. 까닭의 비밀번호는 자르기 전에 본다', async () => {
    mkdirSync(join(자료, 'game-play'), { recursive: true });
    쓰기('game-play/옛것.json', '{}');
    utimesSync(join(자료, 'game-play', '옛것.json'), 1, 1);
    const 시험 = (판: object): 세션 => () => (쓰기('game-play/새것.json', '{}'), 쓰기('game-exam-answer.json', { 예측: [], 결과: [], 판 }));
    const 성적 = async (판: object, 비밀: string[] = []) => {
      rmSync(join(자료, 'game-learn.json'), { force: true });
      await 학습하기(손([그만, 시험(판)], { 비밀 }).o);
      return String(읽기('game-learn.json').시험);
    };
    expect(await 성적({ 끝: true, 기록: '새것.json' })).toContain('첫 판 끝까지 감');
    expect(await 성적({ 끝: true, 기록: '옛것.json' })).toContain('조작 기록 없음');
    expect(await 성적({ 끝: true, 기록: '..' })).toContain('조작 기록 없음');
    // 같은 이름으로 남는 화면 파일은 기록이 아니다
    쓰기('game-play/새것-005s.jpg', 'x');
    expect(await 성적({ 끝: true, 기록: '새것-005s.jpg' })).toContain('조작 기록 없음');
    expect(await 성적({ 끝: false, 까닭: `${'가'.repeat(76)}pw-secret-1` }, ['pw-secret-1'])).not.toContain('pw-');
  });

  it('다 맞히면 다시 배우지 않는다', async () => {
    const { o, 거리들 } = 손([() => 교대, 그만, () => 쓰기('game-exam-answer.json', { 예측: [], 결과: [] })]);
    await 학습하기(o);
    expect(거리들).toHaveLength(3);
  });
});

describe('학습하기 — 덜 봄 · 추측 정리', () => {
  const 덜 = (key: string, x: object = {}) => 규칙(key, { belief: 'SEEN', ...x });
  const 안옮김 = (key: string) => 덜(key, { data: { 안옮김: '화면에만 있음' } });
  const 단계들 = (거리들: 세션거리[]) => 거리들.map((x) => (x.시험 === true ? '시험' : x.틀림 === true ? '다시 배우기' : (x.단계 ?? '배우기')));

  it('요구가 될 수 있는 덜 봄 · 추측 줄과 본 횟수가 모자란 확인 줄을 고른다 — 안 옮기기로 한 줄 · 치트 · 사람이 바로잡은 줄 · 요구가 될 수 없는 종류 · 횟수를 채운 확인 · 뒤집힘은 뺀다', () => {
    쓰기('game-map.txt', 지도글([
      덜('rule:덜'), { ...규칙('calc:셈', { belief: 'GUESS' }), kind: 'CALC' }, 안옮김('rule:안옮김'), 덜('rule:치트', { marks: ['CHEAT'] }), 덜('rule:사람', { marks: ['HUMAN'] }),
      { ...덜('ask:물음'), kind: 'ASK' }, 규칙('rule:확인'), 규칙('rule:뒤집힘', { belief: 'OVERTURNED' }), 규칙('rule:한번', { seen: 1, data: { 대봄: { 값: { 주소: '없는자리' }, 기대: [{ 값: 1 }] } } }),
    ]));
    expect(정리할줄(자료)).toEqual(['rule:덜', 'rule:한번', 'calc:셈']);
  });

  it('판 기록이 없다는 안옮김 이유와 빌드 데이터 근거 줄도 고른다', () => {
    쓰기('game-map.txt', 지도글([덜('rule:기록없음', { data: { 안옮김: '판 기록이 game-play 에 없어 다시 읽을 수 없다' } }), 규칙('rule:빌드', { text: '빌드 PlantTypeData Damage 30 과 같다' }), 안옮김('rule:화면')]));
    expect(정리할줄(자료)).toEqual(['rule:기록없음', 'rule:빌드']);
  });

  it('fun QA 영역 줄은 정리할 줄에서 빠진다 — 값 파일 칸을 대봄으로 단 줄은 funqa 를 달아도 기능 줄이라 덜 봄이면 든다', () => {
    쓰기('game-map.txt', 지도글([덜('rule:덜'), 덜('rule:재기', { data: { 영역: 'funqa' } }), 덜('rule:고정', { data: { 영역: 'funqa', 대봄: { 값파일: 'PlantTypeData' } } })]));
    expect(정리할줄(자료)).toEqual(['rule:덜', 'rule:고정']);
  });

  it('게임 배우기는 정리할 줄이 남으면 끝나지 않는다 — 계획으로 해 본 판이 없어도 정리가 줄면 헛이음으로 안 센다', async () => {
    const { o, 거리들 } = 손([() => 적기(덜('rule:가'), 덜('rule:나')), () => 적기(안옮김('rule:가')), () => 적기(안옮김('rule:나')), 그만, () => undefined]);
    await 학습하기(o);
    expect(단계들(거리들)).toEqual(['배우기', '시험']);
    const 알림 = vi.mocked(o.알린다).mock.calls.map((c) => c[0]).filter((x) => x.includes('이어서 실행한다'));
    expect(알림.map((x) => /덜 봄 · 추측 정리 \d/.exec(x)?.[0] ?? '없음')).toEqual(['덜 봄 · 추측 정리 2', '덜 봄 · 추측 정리 1', '없음']);
    expect(vi.mocked(o.한번).mock.calls.map((c) => c[3] === true)).toEqual([false, true, true, true, false]);
  });

  it('시험 뒤에도 정리할 줄이 남았으면 다시 배우기 세션이 맡고 줄마다 30초를 더한다 — 틀린 줄은 정리 목록에 안 넣는다', async () => {
    쓰기('game-map.txt', 지도글([규칙('rule:1')]));
    const 답 = () => 쓰기('game-exam-answer.json', { 예측: [{ 열쇠: 'rule:1', 조건: 'ㄱ', 예측: { 값: 1 } }], 결과: [{ 열쇠: 'rule:1', 잰값: [9] }] });
    const { o, 거리들 } = 손([() => (적기(규칙('rule:1'), 덜('rule:가'), 덜('rule:나')), 그만()), () => undefined, 답, () => undefined]);
    await 학습하기(o);
    expect(단계들(거리들)).toEqual(['배우기', '시험', '다시 배우기']);
    expect(거리들[2]).toMatchObject({ 남은분: 16, 정리: ['rule:가', 'rule:나'], 배울것: { 궁금: ['rule:1'] } });
  });

  it('시험 뒤 빠진 값 파일 필드만 남았어도 다시 배우고 필드 수를 싣는다', async () => {
    mkdirSync(join(자료, 'game-props'));
    쓰기('game-props/Hero.json', { 종류: 'Hero', 장면: 'Map1', 읽은때: 'x', 출처: '실행 중', 칸: { 'Stats.Speed': 5 }, 목록칸: [] });
    const { o, 거리들 } = 손([그만, () => undefined, () => undefined]);
    await 학습하기(o);
    expect(거리들.at(-1)).toMatchObject({ 틀림: true, 남은분: 16, 필드: 1, 정리: [] });
  });

  it('시험에서 틀린 줄이 없어도 정리할 줄이 남았으면 다시 배운다', async () => {
    const { o, 거리들 } = 손([() => (적기(덜('rule:가')), 그만()), () => undefined, () => undefined]);
    await 학습하기(o);
    expect(거리들.at(-1)).toMatchObject({ 틀림: true, 남은분: 16, 정리: ['rule:가'], 배울것: { 궁금: [] } });
  });
});

describe('학습끝줄', () => {
  it('시험 성적 · 버그 후보 · 사람에게 물을 것만 — 배운 규칙은 안 싣는다. 비밀번호가 섞이면 글을 안 적는다', async () => {
    쓰기('game-learn.json', { 쓴ms: 분, 세션: 1, 끝: true, 시험: '첫 판 끝까지 감(이김)', 열쇠: ['rule:1', 'odd:1', 'ask:1'] });
    쓰기('game-map.txt', 지도글([규칙('rule:1'), { ...규칙('odd:1', { text: '체력이 0 인데 안 진다' }), kind: 'ODD' }, { ...규칙('ask:1', { data: { 막힘: '계정 하나 더' } }), kind: 'ASK' }]));
    expect(await 학습끝줄(통로, 자료, [])).toEqual(['게임 학습: 세션 1번 · 1분 — 시험: 첫 판 끝까지 감(이김)', '게임 버그 후보: 가 — 체력이 0 인데 안 진다', '게임에서 사람에게 물을 것: 가(계정 하나 더)']);
    expect((await 학습끝줄(통로, 자료, ['끝까지 감']))[0]).toBe('게임 학습: 테스트 계정 비밀번호가 들어 있어 안 적음');
  });
});

describe('배움올리기', () => {
  it('지도를 다시 못 받으면 적은 파일을 남긴다 — 먼저 지우면 다음 세션 지도에서 이번 줄이 사라진다', async () => {
    적기(규칙('rule:1'));
    vi.stubGlobal('fetch', vi.fn(async (url: string) => (url.endsWith('/game-elements') ? new Response(null, { status: 204 }) : new Response('{}', { status: 500 }))));
    const r = await 배움올리기(통로, 자료, []);
    expect(r.열쇠).toEqual(['rule:1']);
    expect(r.못올림[0]).toContain('지도를 다시 못 받았다');
    expect(existsSync(join(자료, 'game-learned.json'))).toBe(true);
  });

  it('계획(TRIAL) 줄은 서버에 안 올리고 작업 폴더의 계획 글에 합친다 — 지금 지도에는 보이고 learned: null 은 지운다 (AIM-F6-01)', async () => {
    const 계획 = (key: string, learned: object | null = { text: `${key} 계획`, belief: 'GUESS', data: { 곳: 'stage:첫 맵' } }) => ({ kind: 'TRIAL', key, name: key, learned });
    적기(규칙('rule:1'), 계획('trial:가'), 계획('trial:나'));
    expect((await 배움올리기(통로, 자료, [])).열쇠).toEqual(['rule:1', 'trial:가', 'trial:나']);
    expect(올린것.flat().map((e) => e.key)).toEqual(['rule:1']);
    expect(existsSync(join(자료, 'game-learned.json'))).toBe(false);
    expect(지금지도(자료)!.줄들.filter((x) => x.kind === 'TRIAL').map((x) => x.key)).toEqual(['trial:가', 'trial:나']);
    적기(계획('trial:가', null));
    await 배움올리기(통로, 자료, []);
    expect(올린것).toHaveLength(1);
    expect((JSON.parse(readFileSync(join(자료, 'game-trials', 'trials.json'), 'utf8')) as { elements: { key: string }[] }).elements.map((e) => e.key)).toEqual(['trial:나']);
    // 이 변경 전에 서버에 올라간 계획 줄을 지우는 것은 서버로 보낸다 — 안 보내면 서버 줄이 되살아난다
    서버지도 = [계획('trial:옛') as never];
    쓰기('game-map.txt', 지도글(서버지도));
    적기(계획('trial:옛', null));
    await 배움올리기(통로, 자료, []);
    expect(올린것.at(-1)).toEqual([계획('trial:옛', null)]);
    expect(서버지도).toEqual([]);
  });

  it('비밀번호가 든 줄은 안 올린다', async () => {
    적기(규칙('rule:1', { text: 'pw-secret-1' }));
    expect((await 배움올리기(통로, 자료, ['pw-secret-1'])).못올림).toEqual(['배운 줄에 테스트 계정 비밀번호가 들어 있다']);
    expect(올린것).toEqual([]);
  });
});

describe('학습하기 — 쪽지', () => {
  it('앞 세션이 지도에 남긴 쪽지를 다음 학습 세션에 넘긴다 — 시험 세션에는 안 준다', async () => {
    const 쪽지줄 = { kind: 'PLAY', key: 'play:쪽지', name: '쪽지', learned: { text: '첫 맵 3판 다 짐. 다음에는 길 옆에 심어 본다', belief: 'GUESS' } };
    const { o, 거리들 } = 손([() => (적기(규칙('rule:1'), 쪽지줄), 교대), () => (적기(규칙('rule:2')), 그만()), 그만, () => undefined]);
    await 학습하기(o);
    expect(거리들[0]).not.toHaveProperty('쪽지');
    expect(거리들[1]).toMatchObject({ 차례: 2, 쪽지: '첫 맵 3판 다 짐. 다음에는 길 옆에 심어 본다' });
    expect(거리들.find((x) => x.시험 === true)).not.toHaveProperty('쪽지');
  });
});

describe('학습하기 — 물음 트리', () => {
  it('열린 물음이 어디서 나왔나를 다음 세션에 트리로 넘긴다', async () => {
    const 유령 = { kind: 'BEHAVIOR', key: 'behavior:유령', name: '유령', learned: { text: 'ㄱ', belief: 'SEEN', seen: 1 } };
    const 물음 = { kind: 'ASK', key: 'ask:죽으면', name: '죽으면 무엇이 생기나', learned: { text: 'ㄱ', belief: 'GUESS', data: { 어디서: 'behavior:유령' } } };
    const { o, 거리들 } = 손([() => (적기(유령, 물음), 교대), 그만, 그만, () => undefined]);
    await 학습하기(o);
    expect(거리들[0]).not.toHaveProperty('트리');
    expect(거리들[1]).toMatchObject({ 트리: ['- behavior:유령 · 유령 [덜 봄]', '  - ? ask:죽으면 · 죽으면 무엇이 생기나'] });
    expect(거리들.find((x) => x.시험 === true)).not.toHaveProperty('트리');
  });
});

describe('학습하기 — 멈춰 둔 판', () => {
  it('앞 세션이 판을 멈춘 채 끝났으면 쥔 디바이스의 다음 세션에 알리고, 디바이스를 놓을 때 표시를 지운다', async () => {
    const 멈춘다 = () => 쓰기('game-freeze.json', { 배율: 1, 때: new Date().toISOString() });
    const { o, 거리들 } = 손([() => (적기(규칙('rule:1')), 멈춘다(), 교대), () => (적기(규칙('rule:2')), 그만()), 그만, () => undefined]);
    await 학습하기(o);
    expect(거리들[0]).not.toHaveProperty('멈춤');
    expect(거리들[1]).toMatchObject({ 차례: 2, 멈춤: true });
    expect(거리들.find((x) => x.시험 === true)).toMatchObject({ 멈춤: true });
    expect(existsSync(join(자료, 'game-freeze.json'))).toBe(false);
  });

  it('표시가 남아 있어도 디바이스를 안 쥐고 있으면 멈춘 판이 아니다 — 놓은 게임은 꺼졌다', async () => {
    쓰기('game-freeze.json', { 배율: 1, 때: new Date().toISOString() });
    const { o, 거리들 } = 손([() => 적기(규칙('rule:1')), () => undefined, () => undefined]);
    await 학습하기(o);
    expect(거리들[0]).not.toHaveProperty('멈춤');
  });
});

describe('학습번호들', () => {
  it('반영은 다시 씀 · 새 항목, 이어 작성은 남은 번호, 그 밖은 전체다', () => {
    expect(학습번호들({ 반영: { 다시씀: [{ 번호: 'A' }], 새항목: ['B'] } })).toEqual(['A', 'B']);
    expect(학습번호들({ 이어작성: { 남은: ['C'] } })).toEqual(['C']);
    expect(학습번호들({})).toBeUndefined();
  });
});

describe('학습프롬프트', () => {
  const 재료 = { 서비스: 'CGP', 폴더: 'catsgo-pc', 자료: '/자료', 화면: { 못읽음: 'ㄱ', 게임: true as const, PC: { 패드: [] } }, 계획: [], 지금판: '/자료/prd-now.json', 항목수: 0, 가이드: null };
  const 배울것 = { 빈종류: ['RULE'], 궁금: ['ask:1'], 안잰글: ['rule:글1', 'rule:글2'], 안써봄: ['rule:치료'], 빌드다름: [], 게임글: [], 번호: [] };

  it('학습 — 지침 · 빌드 · 배울 것 · 계획으로 해 보기를 주고 놓지 말라고 한다. 시각 · 남은 분은 안 준다. 케이스 작성 스킬은 부르지 않는다', () => {
    const 글 = 학습프롬프트(재료, { 배울것, 남은분: 30, 빌드: '59', 놓음: true, 못올림: [], 부분: false, 차례: 1 });
    expect(글).toContain('references/game-learn.md');
    expect(글).not.toContain('game-learn-play.md');
    expect(학습프롬프트(재료, { 배울것, 남은분: 30, 빌드: '59', 놓음: true, 못올림: [], 부분: false, 차례: 1, 단계: '게임플레이' })).toContain('references/game-learn.md` 와 `.claude/skills/tpx-author/references/game-learn-play.md`');
    expect(글).not.toMatch(/\d+분이다|까지 · 한국 시간/);
    expect(글).toContain('--plan <계획 줄 열쇠>');
    expect(글).toContain('끝은 에이전트가 정한다');
    expect(글).toContain('지금 빌드: 59');
    expect(글).toContain('빈 종류: RULE');
    expect(글).not.toContain('안 잰 칸');
    expect(글).toContain('`release` 하지 마라');
    expect(글).toContain('[단계] 게임 배우기');
    expect(글).toContain('글로 된 자료가 없다');
    expect(글).toContain('튜토리얼 끝까지');
    expect(글).toContain('알림이 없으면 끝내지 않는다');
    expect(글).toContain('막혔으면(판이 계속 어긋나거나 조작이 안 먹히면) 끝내지 말고 물음 트리');
    expect(글).toContain('`{ kind: "MOVE", fromKey, action, toKey?, status: "OK", warning?, durationMs?, fields? }`');
    expect(글).toContain('status 는 영문 "OK" · "BLOCKED" 만 받는다');
    expect(글).toContain('reason 은 BLOCKED 행에만');
    expect(글).toContain('`.claude/skills/tpx-author/references/game.md` §8.3');
    expect(글.trimEnd().split('\n').at(-1)).toContain('끝까지 한국어 해요체');
    expect(글).toContain('읽기만 하고 안 해 본 것 2');
    expect(글).toContain('판에서 아직 안 써 본 것 1: rule:치료');
    expect(글).toContain('authoring-game-tree.ts /자료');
    expect(글).toContain('authoring-game-props.ts <주소>');
    for (const 좁은 of [{ 부분: true, 차례: 1 }, { 부분: false, 차례: 3, 틀림: true as const }]) {
      const 좁은글 = 학습프롬프트(재료, { 배울것, 남은분: 30, 놓음: true, 못올림: [], ...좁은 });
      expect(좁은글).not.toContain('튜토리얼 끝까지');
      expect(좁은글).toContain('위에 적은 것을 다 배웠을 때 끝낸다');
      expect(좁은글).not.toContain('다른 가지를 골라');
    }
    expect(글).not.toMatch(/^\/tpx-author/);
  });

  it('쪽지 — 앞 AI 가 남긴 말을 「배울 것」 맨 위에 생각일 뿐이라는 말과 함께 싣는다. 없으면 안 싣는다', () => {
    const 글 = 학습프롬프트(재료, { 배울것, 남은분: 30, 놓음: false, 못올림: [], 부분: false, 차례: 2, 쪽지: '첫 맵 3판 다 짐\n다음에는 길 옆에 심어 본다' });
    expect(글).toContain('> 첫 맵 3판 다 짐\n> 다음에는 길 옆에 심어 본다');
    expect(글).toContain('생각일 뿐이다');
    expect(글.indexOf('앞 AI 가 남긴 쪽지')).toBeGreaterThan(글.indexOf('--- 배울 것 ---'));
    expect(글.indexOf('앞 AI 가 남긴 쪽지')).toBeLessThan(글.indexOf('빈 종류'));
    expect(학습프롬프트(재료, { 배울것, 남은분: 30, 놓음: true, 못올림: [], 부분: false, 차례: 1 })).not.toContain('남긴 쪽지');
  });

  it('fun QA 게임플레이 — 판이 리포트 재료라는 말과 잴 거리(영역 funqa)를 싣는다. 보통 게임플레이에는 없다', () => {
    const 놀이 = { 배울것, 남은분: 0, 놓음: true, 못올림: [], 부분: false, 차례: 1, 단계: '게임플레이' as const };
    expect(학습프롬프트(재료, { ...놀이, 펀QA: true })).toContain('이번 작성은 fun QA 다');
    expect(학습프롬프트(재료, { ...놀이, 펀QA: true })).not.toContain('판 해 보고 못 깨면 다음 맵을 해 본다');
    expect(학습프롬프트(재료, { ...놀이, 펀QA: true })).toContain('`data.영역` 이 `funqa`');
    expect(학습프롬프트(재료, 놀이)).not.toContain('fun QA 다');
  });

  it('이어진 세션 — 앞 세션의 대화가 없다고 알리고 쥔 디바이스를 다시 잡지 않게 하며 못 올린 것부터 고치게 한다', () => {
    const 글 = 학습프롬프트({ ...재료, 항목수: 3 }, { 배울것, 남은분: 20, 놓음: false, 못올림: ['elements.0.key 가 틀렸다'], 부분: false, 차례: 2 });
    expect(글).toContain('앞 세션의 대화는 없다');
    expect(글).toContain('다시 잡지 말고');
    expect(글).toContain('이것부터 고쳐라**: elements.0.key');
    expect(글).toContain('/자료/prd-now.json');
  });

  it('물음 트리 — 있으면 싣고 길면 자른다', () => {
    const 긴 = Array.from({ length: 70 }, (_, i) => `- ? ask:${i} · 물음`);
    const 글 = 학습프롬프트(재료, { 배울것, 남은분: 30, 놓음: true, 못올림: [], 부분: false, 차례: 1, 트리: 긴 });
    expect(글).toContain('  - ? ask:59 · 물음\n  (나머지 10줄은 물음 트리 명령으로 본다)');
    expect(학습프롬프트(재료, { 배울것, 남은분: 30, 놓음: true, 못올림: [], 부분: false, 차례: 1 })).not.toContain('**물음 트리**');
  });

  it(`게임플레이 — 단계 표지를 바꾸고, 깰 곳 · 쓸것 · ${넘김판}판 뒤 다음 맵(미클리어)을 알리고 웨이브 넘기기는 거절된다고 하고(판 수 50 은 없다), 튜토리얼 차례는 안 준다`, () => {
    const 글 = 학습프롬프트(재료, { 배울것, 남은분: 0, 놓음: false, 못올림: [], 부분: false, 차례: 4, 단계: '게임플레이' });
    expect(글).toContain('[단계] 게임플레이');
    expect(글).not.toContain('[단계] 게임 배우기');
    expect(글).toContain('`data.쓸것`(그 곳 맵 정보 하나 이상)');
    expect(글).toContain(`${넘김판}판 해 보고 못 깨면 다음 맵을 해 본다 — 그 곳은 미클리어로 남는다. 다만 fun QA 에서는 학습 · 측정 모두 열 판 · 맞추기 판 2판 · 시뮬레이션상 불가 상한 없이 계속 플레이한다(웨이브 넘기기 · 게임 함수 부르기는 이 단계에서 거절된다`); expect(글).not.toContain('정보 모으기를 한 번'); expect(글).not.toContain('50판');
    expect(글).toContain('깰 곳마다 깨거나 못깸으로 적을 때까지');
    expect(글).not.toContain('튜토리얼 끝까지');
  });

  it('덜 봄 · 추측 정리 — 게임 배우기 · 시험 뒤 다시 배우기에 싣고 반영 · 이어 작성에는 안 싣는다. 틀린 줄이 없으면 틀린 줄 글은 안 싣는다', () => {
    const 정리 = ['rule:가', 'calc:셈'];
    const 놀이 = 학습프롬프트(재료, { 배울것, 남은분: 0, 놓음: false, 못올림: [], 부분: false, 차례: 4, 정리 });
    expect(놀이).toContain('덜 봄 · 추측 정리 2** (PRD 로 못 가는 줄): rule:가 · calc:셈 — 전부는 `npx tsx scripts/authoring-learn-left.ts /자료`');
    expect(놀이).toContain('`data.대봄` 에 달아 확인으로 올린다');
    expect(놀이).toContain('`data.안옮김` 에 이유를 적는다');
    expect(학습프롬프트(재료, { 배울것, 남은분: 0, 놓음: false, 못올림: [], 부분: true, 차례: 1, 정리 })).not.toContain('추측 정리');
    const 다시 = 학습프롬프트(재료, { 배울것: { ...배울것, 궁금: [] }, 남은분: 16, 놓음: false, 못올림: [], 부분: false, 차례: 6, 틀림: true, 정리 });
    expect(다시).toContain('덜 봄 · 추측 정리 2');
    expect(다시).not.toContain('시험에서 틀린 줄');
    expect(학습프롬프트(재료, { 배울것, 남은분: 0, 놓음: false, 못올림: [], 부분: false, 차례: 4, 필드: 3 })).toContain('지도에 남길 것 3** (값 파일 필드 · 안 펼친 빌드 데이터 · 속성 규칙 · 다시 넘길 맵) — 목록은 `npx tsx scripts/authoring-learn-left.ts /자료`');
  });

  it('반영 — 맡은 번호만', () => {
    const 글 = 학습프롬프트(재료, { 배울것: { ...배울것, 번호: ['CGP-REQ-001'] }, 남은분: 30, 놓음: true, 못올림: [], 부분: true, 차례: 1 });
    expect(글).toContain('고친 요구에 닿는 것만 배운다: CGP-REQ-001');
    expect(글).not.toContain('빈 종류');
  });

  it('시험 — 지도만 보게 하고 기획서 자리를 안 준다', () => {
    const 글 = 학습프롬프트({ ...재료, 항목수: 3, 가이드: '/자료/guide/guide.md' }, { 시험: true, 남은분: 30, 놓음: false });
    expect(글).toContain('[단계] 배운 것 시험');
    expect(글).not.toContain('/자료/prd-now.json');
    expect(글).not.toContain('guide.md');
    // 시험 세션은 배우는 법을 안 읽는다 — 시험 지침만 연다. 멈춰 가며 하기도 안 권한다(원래 속도로 잰다)
    expect(글).toContain('references/game-learn-exam.md');
    expect(글).not.toContain('references/game-learn.md');
    expect(글).not.toContain('--freeze');
  });

  it('볼 눈 — 학습 세션에 멈춰 가며 하기와 도중 화면을 알려 주고, 앞 세션이 멈춘 채 끝났으면 판이 멈춰 있다고 알린다', () => {
    const 글 = 학습프롬프트(재료, { 배울것, 남은분: 30, 놓음: false, 못올림: [], 부분: false, 차례: 2, 멈춤: true });
    expect(글).toContain('`--freeze`');
    expect(글).toContain('5초마다 화면이 남는다');
    expect(글).toContain('판이 멈춰 있다');
    expect(글).toContain('그 판을 이을지 새로 할지');
    expect(학습프롬프트(재료, { 시험: true, 남은분: 30, 놓음: false, 멈춤: true })).toContain('시험의 첫 판은 처음부터 새로 한다');
    expect(학습프롬프트(재료, { 배울것, 남은분: 30, 놓음: true, 못올림: [], 부분: false, 차례: 1 })).not.toContain('판이 멈춰 있다');
  });
});
