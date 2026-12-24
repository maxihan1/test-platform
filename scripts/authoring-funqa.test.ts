// fun QA 시뮬 흐름 — 선택 읽기 · 팀 조합 수 · 입력 검사 · 엔진 건강 검사 · 결과 · 기준선 검사 · 리포트 형태를 작은 가짜 맵으로 본다 (도메인/게임-플레이 "fun QA 작성" · 결정 47)
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { 기본세계글 } from '@platform/kit/gameplay';

import { 리포트검사 } from '../apps/admin/src/authoring/funQa.js';
import { 결과걸림, 엔진걸림, 출현걸림, 출현재기 } from './authoring-funqa-check.js';
import { 규칙커버걸림, 입력걸림, 파일없는맵 } from './authoring-funqa-design.js';
import { 리포트만들기, 상한맞추기 } from './authoring-funqa-report.js';
import { type 맵결과, type 팀결과, 맵시뮬, 탐색기, 팀들, 틀만들기 } from './authoring-funqa-sim.js';
import { 오류줄 } from './authoring-funqa-child.js';
import { type 흐름손, 단계표지, 선택읽기, 앱링크길, 펀QA흐름, 표지잇기 } from './authoring-funqa.js';
import { 맵, 설계본, 자료만들기, 자료지우기, 지도줄글 } from './authoring-funqa.fixture.js';
import { 지도읽기 } from './authoring-game-find.js';

// 긴 계산이 이어지면 vitest worker 가 60초 안에 답하지 못해 실행 전체가 "Timeout calling onTaskUpdate" 로 Fail 이 된다. 테스트마다 한 번 쉬어 답할 틈을 준다
afterEach(() => new Promise<void>((r) => { setImmediate(r); }));

afterAll(자료지우기);

const 지도키 = new Set(['stage:캐릭터']);

describe('선택 · 조합', () => {
  it('빌드 이름을 알면 app-link 에 buildNo 로 실어 게임 파일을 만든 빌드를 받는다 — 모르면 서버가 최신 빌드를 준다', () => {
    expect(앱링크길(7, '2.1.3')).toBe('/authoring/requests/7/app-link?buildNo=2.1.3');
    expect(앱링크길(7, 'a b')).toBe('/authoring/requests/7/app-link?buildNo=a%20b');
    expect(앱링크길(7)).toBe('/authoring/requests/7/app-link');
  });

  it('app-link 가 준 빌드 이름으로 앞 작성 게임 파일을, 빌드 링크로 빌드 데이터 · 게임 코드를 꺼낸다 (게임 규칙 배우기 1)', async () => {
    const 부른길: string[] = [];
    vi.stubGlobal('fetch', async (주소: string) => {
      부른길.push(주소);
      return 주소.includes('/app-link') ? Response.json({ app: 'https://hub/api/builds/6889/x.zip?sig=1', buildNo: '2.1.3' }) : new Response('{}', { status: 500 });
    });
    try {
      const 부름: string[] = [];
      const o = { 통로: { 주소기지: 'http://admin', 토큰: 't', 번호: 7 }, 자료: 자료만들기(), params: { maps: [맵], players: [1] }, 빌드이름: '2.1.3',
        파일가져오기: (빌드: string | undefined) => void 부름.push(`파일 ${String(빌드)}`), 빌드데이터꺼내기: async (링크: string) => void 부름.push(`꺼내기 ${링크}`),
        표지: async (이름: string) => void 부름.push(이름), 동안: (일: (신호: AbortSignal) => Promise<unknown>) => 일(new AbortController().signal) } as unknown as 흐름손<string>;
      const r = await 펀QA흐름(o);
      expect(부름).toEqual(['파일 2.1.3', 단계표지.설계, '꺼내기 https://hub/api/builds/6889/x.zip?sig=1']);
      expect(부른길[0]).toBe('http://admin/api/authoring/requests/7/app-link?buildNo=2.1.3');
      expect(r.몸).toMatchObject({ status: 'FAILED' });
      const 멈춘 = new AbortController();
      멈춘.abort();
      const 중단 = await 펀QA흐름({ ...o, 동안: (일: (신호: AbortSignal) => Promise<unknown>) => 일(멈춘.signal) } as unknown as 흐름손<string>);
      expect(중단.몸).toEqual({ status: 'FAILED', error: '빌드 데이터를 꺼내다 중단했다' });
      expect(부른길.filter((x) => x.includes('/game-map'))).toHaveLength(1);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('맵 · 인원이 둘 다 있어야 선택이다 — 결정 47 전 요청은 null', () => {
    expect(선택읽기({ funQa: true, maps: ['stage:A'], players: [1, 2] })).toEqual({ maps: ['stage:A'], players: [1, 2] });
    expect(선택읽기({ funQa: true })).toBeNull();
    expect(선택읽기({ funQa: true, maps: [], players: [1] })).toBeNull();
  });
  it('캐릭터 셋이면 인원마다 중복 허용 · 순서 없는 조합이 3 · 6 · 10 · 15개다', () => {
    expect([1, 2, 3, 4].map((n) => 팀들(['보보', '루미', '캣피'], n).length)).toEqual([3, 6, 10, 15]);
  });
});

describe('단계 표지', () => {
  it('fun QA 표지는 진척 표와 서버 단계 글에 같이 적는다 — [측정] 카드가 단계 글로 지금 단계를 켠다(12-09 #16381 "케이스를 만드는 중"에 머묾)', async () => {
    const 진척: string[] = [];
    const 단계글: string[] = [];
    // 단계 글은 늦게 도착해야 기다리는지 보인다 — 자식 박동보다 늦게 닿으면 서버가 childRunning 을 내려 [측정 중단]이 안 먹힌다
    const 표지 = 표지잇기((x) => void 진척.push(x), (x) => new Promise((끝) => setTimeout(() => 끝(void 단계글.push(x)), 5)));
    await 표지(단계표지.설계);
    expect(단계글).toEqual(['fun QA 엔진 설계']);
    await 표지(단계표지.시뮬);
    expect(진척).toEqual(['fun QA 엔진 설계', 'fun QA 시뮬레이션']);
    expect(단계글).toEqual(['fun QA 엔진 설계', 'fun QA 시뮬레이션']);
  });
  it('단계 글을 못 올려도 흐름은 멈추지 않는다 — 박동이 같은 글을 다시 보낸다', async () => {
    await expect(표지잇기(() => {}, () => Promise.reject(new Error('502')))(단계표지.리포트)).resolves.toBeUndefined();
  });
});

describe('검사 자식 프로세스', () => {
  it('에이전트처럼 node --import tsx 로 떠도 검사가 실행된다 — 자료 · 임시 폴더가 저장소 밖이어도 tsx 를 찾는다(12-09 "설계 검사를 못 실행했다(1) Node.js v24")', () => {
    const 임시 = mkdtempSync(join(tmpdir(), 'funqa-cwd-'));
    // -e 로 띄우면 그 코드가 execArgv 에 실려 자식이 같은 코드를 다시 띄운다 — 에이전트처럼 파일로 띄운다
    const 부를것 = join(임시, '부르기.mts');
    writeFileSync(부를것, `import { 검사실행 } from ${JSON.stringify(join(process.cwd(), 'scripts/authoring-funqa-child.ts'))}; console.log(JSON.stringify(await 검사실행(${JSON.stringify(임시)}, '설계', null, ${JSON.stringify(임시)})));`);
    const r = spawnSync(process.execPath, ['--import', 'tsx', 부를것], { cwd: process.cwd(), encoding: 'utf8', timeout: 50_000 });
    const 걸림 = JSON.parse(r.stdout.trim().split('\n').at(-1) ?? '[]') as string[];
    expect(걸림.join('\n')).not.toContain('검사를 못 실행했다');
    expect(걸림.join('\n')).toContain('가 없다 — 에이전트가 쓴다');
  }, 60_000);
  it('잡히지 않은 예외면 마지막 "Node.js vX" 줄 말고 오류 이름이 든 줄을 보인다', () => {
    expect(오류줄("node:internal/x:268\n  throw new ERR_MODULE_NOT_FOUND(a)\n        ^\n\nError [ERR_MODULE_NOT_FOUND]: Cannot find package 'tsx'\n    at f (node:x)\n\nNode.js v24.20.0")).toBe("Error [ERR_MODULE_NOT_FOUND]: Cannot find package 'tsx'");
    expect(오류줄('그냥 한 줄')).toBe('그냥 한 줄');
  });
});

describe('입력 검사', () => {
  it('맞는 설계는 Pass 하고, 근거가 없거나 지도에 없는 키 · 다른 맵 파일은 짚는다', () => {
    const d = 자료만들기();
    const 고른 = { maps: [맵], players: [1] };
    expect(입력걸림(d, 설계본(), 지도키, 고른)).toEqual([]);
    const 틀림 = 입력걸림(d, 설계본({ 캐릭터들: [{ 이름: '가', 걷기속도: 2, 공격: { 사거리: 1, 공격력: 10, 간격: 1 }, 근거: ['stage:없는키'] }], 적덮기: { 보상: 1, 근거: [] } }), 지도키, 고른);
    expect(틀림.join('\n')).toContain('근거 "stage:없는키" 가 지도에 없다');
    expect(틀림.join('\n')).toContain('적덮기: 근거가 없다');
    expect(입력걸림(d, 설계본(), 지도키, { maps: ['stage:다른곳'], players: [1] }).join('\n')).toContain('stage:다른곳: 맵들 에 시뮬 입력 파일');
  });
  it('맵마다 출현 표(웨이브마다 마릿수 · 초)와 근거를 요구한다', () => {
    const d = 자료만들기();
    const 고른 = { maps: [맵], players: [1] };
    expect(입력걸림(d, 설계본({ 출현: {} }), 지도키, 고른).join('\n')).toContain(`맵 ${맵}: 출현 에 웨이브마다`);
    expect(입력걸림(d, 설계본({ 출현: { [맵]: { 웨이브: [{ 마릿수: 0, 초: 6 }], 근거: ['값파일:출현기#웨이브'] } } }), 지도키, 고른).join('\n')).toContain(`맵 ${맵}: 출현 에 웨이브마다`);
    expect(입력걸림(d, 설계본({ 출현: { [맵]: { 웨이브: [{ 마릿수: 3, 초: 6 }], 근거: [] } } }), 지도키, 고른).join('\n')).toContain(`출현 ${맵}: 근거가 없다`);
  });
});

describe('규칙 줄 확인 (시뮬 시작 전)', () => {
  it('선택한 맵에 걸리는 규칙성 줄마다 규칙커버 한 줄을 요구한다 — 달리기 · 폭탄 쿨타임이 지도에 있는데 시뮬에서 빠져도 통과했다(#16839)', () => {
    const 배움 = (덧: Record<string, unknown> = {}) => ({ text: 'ㄱ', belief: 'CONFIRMED', data: {}, ...덧 });
    const { 줄들 } = 지도읽기([
      '## 조작 (INPUT) — 1개', 지도줄글('input:달리기', '달리기', 배움()),
      '## 시간 (TIME) — 1개', 지도줄글('time:폭탄쿨타임', '폭탄 쿨타임', 배움()),
      '## 규칙 (RULE) — 2개', 지도줄글('rule:겨울출현', '겨울 출현', 배움({ data: { 곳: 'stage:겨울' } })), 지도줄글('rule:뒤집힘', '뒤집힘', 배움({ belief: 'OVERTURNED' })),
      '## 신호 (SIGNAL) — 1개', 지도줄글('signal:미니맵', '미니맵', 배움()),
    ].join('\n'));
    const 고른 = { maps: [맵], players: [1] };
    expect(규칙커버걸림(설계본(), 줄들, 고른).join('\n')).toContain('규칙커버 에 지도 줄 2개가 없다');
    expect(규칙커버걸림(설계본(), 줄들, 고른).join('\n')).toContain(': input:달리기 · time:폭탄쿨타임');
    expect(규칙커버걸림(설계본({ 규칙커버: { 'input:달리기': '걷기속도에 달리기 배율을 곱한다', 'time:폭탄쿨타임': '아이템 폭탄 쿨타임' } }), 줄들, 고른)).toEqual([]);
    expect(규칙커버걸림(설계본(), 줄들, { maps: ['stage:겨울'], players: [1] }).join('\n')).toContain('rule:겨울출현');
  });
});

describe('출현 비교 (시뮬 시작 전)', () => {
  const 고른 = { maps: [맵], players: [1] };
  const 표설계 = (웨이브: { 마릿수: number; 초: number }[]) => 설계본({ 출현: { [맵]: { 웨이브, 근거: ['값파일:출현기#웨이브'] } } });
  it('세계 코드를 끝까지 실행해 웨이브마다 마릿수와 첫~마지막 출현 초를 잰다', () => {
    expect(출현재기(틀만들기(자료만들기(), 설계본(), 맵).m)).toEqual([{ 마릿수: 3, 초: 6 }]);
  });
  it('출현 표와 1마리 · 1초(또는 표의 5%) 안이면 Pass, 넘으면 맵 · 웨이브 · 두 값을 짚는다 — 소심한 눈사람 2웨이브가 게임 36초 · 시뮬 236초였다(#16839)', () => {
    expect(출현걸림(자료만들기(), 표설계([{ 마릿수: 4, 초: 6.9 }]), 고른)).toEqual([]);
    const 느린 = 바꾼자료({ 웨이브: [{ 이름: '1웨이브', 출현: [{ 종류: '슬라임', 수: 3, 간격: 30, 길: '가' }] }] });
    expect(출현걸림(느린, 설계본(), 고른).join('\n')).toContain(`${맵} 1웨이브: 출현 표 3마리 · 6초, 세계 코드 3마리 · 60초`);
    expect(출현걸림(자료만들기(), 표설계([{ 마릿수: 3, 초: 6 }, { 마릿수: 5, 초: 10 }]), 고른).join('\n')).toContain('웨이브 1개에서 적을 냈는데 출현 표는 2개다');
  });
  it('시작초로 정해진 시각에 나오는 웨이브는 앞 웨이브와 사이가 길어도 끝까지 잰다', () => {
    const 늦은 = 바꾼자료({ 웨이브: [{ 이름: '1웨이브', 쉬는초: 0, 출현: [{ 종류: '슬라임', 수: 3, 간격: 3, 길: '가' }] }, { 이름: '2웨이브', 쉬는초: 0, 시작초: 400, 출현: [{ 종류: '슬라임', 수: 2, 간격: 3, 길: '가' }] }] });
    expect(출현재기(틀만들기(늦은, 설계본(), 맵).m)).toEqual([{ 마릿수: 3, 초: 6 }, { 마릿수: 2, 초: 3 }]);
  });
});

describe('세션 전 파일 검사', () => {
  it('선택한 맵의 시뮬 입력 · 심기 지도가 없으면 그 맵을 돌려준다 — claude 를 부르기 전에 닫는다', () => {
    const d = 자료만들기();
    expect(파일없는맵(d, [맵])).toEqual([]);
    expect(파일없는맵(d, [맵, 'stage:없는곳'])).toEqual(['stage:없는곳']);
  });
});

describe('엔진 건강 검사', () => {
  it('공격이 늘 헛손질인 세계는 짚는다 — 12-08 CAT 헛손질 10연속', () => {
    const d = 자료만들기(기본세계글.replace('    공격(n, t, 캐x, 캐z) {', '    공격(n, t, 캐x, 캐z) {\n      if (n !== -1) return false;'), { 체력: 1000, 속도: 0.05 });
    expect(엔진걸림(d, 설계본(), { maps: [맵], players: [1] }).join('\n')).toContain('헛손질');
  });
  it('요구 전력 상한에서도 첫 웨이브를 못 넘기면 짚는다 — 근거 없는 값 · 세계 코드 오류', () => {
    const d = 자료만들기(기본세계글, { 체력: 1e9 });
    expect(엔진걸림(d, 설계본(), { maps: [맵], players: [1] }).join('\n')).toContain('첫 웨이브를 못 넘긴다');
  });
  it('2P 이상인데 세계 코드에 캐릭터 함수가 없으면 짚는다', () => {
    const d = 자료만들기();
    expect(엔진걸림(d, 설계본(), { maps: [맵], players: [1, 2] }).join('\n')).toContain('캐릭터(번호) 함수가 없다');
    expect(엔진걸림(d, 설계본(), { maps: [맵], players: [1] })).toEqual([]);
  });
});

/** 가짜 맵의 시뮬 입력에 값을 덧쓰고, 덧맵이 있으면 그 곳의 STAGE 줄(data.맵)을 게임 지도에 적는다 */
const 바꾼자료 = (입력덧: Record<string, unknown>, 덧맵?: Record<string, unknown>): string => {
  const d = 자료만들기();
  const 경로 = join(d, 'game-calc', 'm.json');
  writeFileSync(경로, JSON.stringify({ ...JSON.parse(readFileSync(경로, 'utf8')), ...입력덧 }));
  if (덧맵 !== undefined) {
    writeFileSync(join(d, 'game-map.txt'), '');
    writeFileSync(join(d, 'game-learned.json'), JSON.stringify({ elements: [{ kind: 'STAGE', key: 맵, name: 맵, learned: { text: 'ㄱ', belief: 'SEEN', data: { 맵: 덧맵 } } }] }));
  }
  return d;
};

describe('시뮬이 게임의 길찾기 · 아이템을 쓴다 (#1472)', () => {
  it('지도에 막힘이 있으면 시뮬 · 몬테카를로도 격자 길찾기로 걷는다 — 벽 너머 심을 칸 · 적 길에 곧게 걸어 가 이긴다고 보지 않는다', () => {
    const 걷기 = { 값: [[0, -2], [20, 8]] };
    // 캐릭터(10,6)와 적 길 · 심을 칸(y 0~1) 사이를 격자 범위 밖까지 벽으로 가른다
    const 열림 = 바꾼자료({ 캐릭터: { 자리: [10, 6], 걷기속도: 1 } }, { 걷기 });
    const 막힘 = 바꾼자료({ 캐릭터: { 자리: [10, 6], 걷기속도: 1 } }, { 걷기, 막힘: { 값: [{ 사각형: [[-30, 3], [50, 4]] }] } });
    const 판들 = [{ 맵, 행동들: [0.5, 0.6, 0.7].map((끝초) => ({ 초: 0, 행동: '놓기', 도착초: 0, 끝초 })) }];
    expect(맵시뮬(열림, 설계본(), 맵, [1]).칸들[0]!.팀들.some((t) => t.이김)).toBe(true);
    const 칸 = 맵시뮬(막힘, 설계본(), 맵, [1], undefined, 판들).칸들[0]!;
    expect(칸.팀들.some((t) => t.이김)).toBe(false);
    expect(칸.몬테!.이김).toBe(0);
  });

  it('작전 탐색은 모델의 아이템 · 회복 규칙도 쓴다 — 역할마다 정한 여섯 행동만 쓰면 Cats Go! 폭탄 없이 클리어율을 낸다', () => {
    const d = 바꾼자료({ 아이템: [{ 이름: '폭탄', 쿨타임: 5, 사거리: 3, 범위: 2, 피해: 10 }], 회복: [{ 이름: '물약', 대상: '지킬것', 값: 1, 양: 5 }], 재화: { 시작: 10 } });
    const t = 틀만들기(d, 설계본(), 맵);
    const s = 탐색기(t, '아이템');
    const 쓴 = new Set(Array.from({ length: 40 }, () => s.무작위작전(true)).flatMap((a) => a.순서.map((i) => t.규칙들[i]!.행동.무엇)));
    expect(쓴).toContain('아이템');
    expect(쓴).toContain('회복');
  });
});

describe('시뮬 · 결과 · 기준선 · 리포트', () => {
  const d = 자료만들기();
  const 설 = 설계본();
  const 결과 = 맵시뮬(d, 설, 맵, [1]);
  it('찾은 결과는 다시 실행해도 같고 무작위 최고 이상이다', () => {
    expect(결과.칸들[0]!.팀들[0]!.이김).toBe(true);
    expect(결과걸림(d, 설, [결과])).toEqual([]);
  });
  it('찾은 점수가 무작위 최고보다 낮거나 기록과 다시 실행이 다르면 짚는다', () => {
    const 칸 = 결과.칸들[0]!;
    const 낮춤: 맵결과 = { ...결과, 칸들: [{ ...칸, 팀들: 칸.팀들.map((t) => ({ ...t, 점: t.무작위최고점 - 1 })), 최선: { ...칸.최선!, 이김: !칸.최선!.이김 } }] };
    const 틀림 = 결과걸림(d, 설, [낮춤]).join('\n');
    expect(틀림).toContain('기준선');
    expect(틀림).toContain('다시 실행하니');
  });
  it('리포트는 서버 검사를 Pass 하고 칸마다 줄 하나 · 첫 웨이브에서 진 칸은 웨이브 막대가 없다', () => {
    const r = 리포트만들기([결과], 설, [{ key: 맵, name: '시험 맵', level: '쉬움' }], 'TST');
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    expect(r.stages.map((x) => x.key)).toEqual([`${맵}@1P`]);
    expect(r.stages[0]).toMatchObject({ level: '쉬움', power: 결과.칸들[0]!.팀들[0]!.배수 });
    expect(r.sim?.maps[0]).toMatchObject({ key: 맵, baseHp: 10, base: [20, 0] });
    expect(r.sim?.cells[0]).toMatchObject({ stage: `${맵}@1P`, waves: 결과.칸들[0]!.웨이브수, shared: null });
    expect(r.sim?.cells[0]?.teams[0]).toMatchObject({ result: 'clear', reached: 결과.칸들[0]!.웨이브수 });
    expect(r.sim?.cells[0]?.plants.length).toBe(결과.칸들[0]!.최선!.배치.length);
    expect(r.caveat).toContain('가정: 공격 간격 1초');
    const 진팀: 팀결과 = { ...결과.칸들[0]!.팀들[0]!, 이김: false, 견고: 0, 최선웨이브: 0 };
    const 진: 맵결과 = { ...결과, 칸들: [{ ...결과.칸들[0]!, 팀들: [진팀], 최선: { ...결과.칸들[0]!.최선!, 이김: false, 웨이브: [] } }] };
    const r2 = 리포트만들기([진], 설, [], 'TST');
    expect('리포트' in 리포트검사(r2, 'TST')).toBe(true);
    expect(r2.items.find((x) => x.name === '웨이브별 거점 HP (Base HP per Wave)')?.bars).toBeUndefined();
  });
  it('크기 상한을 넘으면 로그부터 빼고 그래도 넘으면 막대를 줄인다', () => {
    const r = 리포트만들기([결과], 설, [], 'TST');
    const 크기 = new TextEncoder().encode(JSON.stringify(r)).length;
    expect(상한맞추기(r, 크기)).toBe(r);
    const 로그없이 = 상한맞추기(r, 크기 - 1);
    expect(로그없이.items.every((x) => x.log === undefined)).toBe(true);
    expect(상한맞추기(r, 10).items.every((x) => (x.bars?.length ?? 0) <= 5)).toBe(true);
    expect(r.sim).toBeDefined();
    expect(상한맞추기(r, 10).sim).toBeUndefined();
  });
  it('1배에서 이긴 작전의 Required Power 는 엔진이 전력에 대해 단조가 아니어도 1배 이하다(#16824 가을 맵 0.8배 클리어 · 1배 패배 · 1.05배 클리어)', () => {
    const 지는간격 = (조건: string) => 기본세계글.replace('    끝내기(t) {', `    끝내기(t) {\n      if (Object.values(m.설치물종류).some((x) => ${조건})) return '짐';`);
    for (const 조건 of ['x.레벨[0].간격 > 0.7 && x.레벨[0].간격 < 0.95', '(x.레벨[0].간격 > 0.7 && x.레벨[0].간격 < 0.95) || x.레벨[0].간격 < 0.05']) {
      const d2 = 자료만들기(지는간격(조건));
      const s = 탐색기(틀만들기(d2, 설, 맵), '단조');
      const a = Array.from({ length: 50 }, () => [s.무작위작전(true)]).find((x) => s.실행(['가'], x).이김)!;
      expect(s.실행(['가'], a, 1.2).이김).toBe(false);
      expect(s.화력(['가'], [a])).toBeLessThanOrEqual(1);
    }
  });
  it('작은 인원이 견고하게 이긴 조합만 있는 칸은 항목 없이 이김(추정) 줄이다', () => {
    const 칸 = 결과.칸들[0]!;
    const 건너뜀: 맵결과 = { ...결과, 칸들: [{ ...칸, 인원: 2, 팀들: [{ ...칸.팀들[0]!, 인원: 2, 건너뜀: '가 가 이미 견고하게 이김' }], 식물: [], 최선: null }] };
    const r = 리포트만들기([건너뜀], 설, [], 'TST');
    expect('리포트' in 리포트검사(r, 'TST')).toBe(true);
    expect(r.stages[0]).toMatchObject({ plays: 0, cleared: 0 });
    expect(r.items).toEqual([]);
  });
});
