// fun QA 이어서 측정 — 앞 측정이 남긴 설계 · 배움 · 맵 결과를 다시 쓰고, 결과 · 기준선 검사에 걸려도 리포트를 올린다 (도메인/게임-플레이 "fun QA 작성" "이어서 측정" · #16824)
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';

import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { 선택파일, 설계파일 } from './authoring-funqa-design.js';
import { 배움만들기, 규칙파일 } from './authoring-funqa-learn.js';
import { 배움쓰기, 배움파일 } from './authoring-funqa-resume.js';
import { type 맵결과, 결과파일, 맵시뮬 } from './authoring-funqa-sim.js';
import { type 흐름손, 펀QA흐름 } from './authoring-funqa.js';
import { 맵, 설계본, 자료만들기, 자료지우기 } from './authoring-funqa.fixture.js';

// 검사 · 시뮬은 자식 프로세스다 — 에이전트처럼 tsx 를 싣고 띄운다(vitest 작업자는 execArgv 에 tsx 가 없다)
const 앞인자 = [...process.execArgv];
beforeAll(() => void process.execArgv.push('--import', 'tsx'));
afterAll(() => {
  process.execArgv.splice(0, process.execArgv.length, ...앞인자);
  자료지우기();
});
afterEach(() => vi.unstubAllGlobals());

const 고른 = { maps: [맵], players: [1] };
/** 앞 측정이 엔진 설계 · 규칙 확인 · 맵 시뮬까지 마친 작업 폴더 */
function 앞측정(): { d: string; 결과: 맵결과 } {
  const d = 자료만들기();
  writeFileSync(설계파일(d), JSON.stringify(설계본()));
  writeFileSync(선택파일(d), JSON.stringify(고른));
  writeFileSync(규칙파일(d), JSON.stringify([{ 맵, 내용: '웨이브 사이 쉬는 시간은 10초다', 근거: 'game-calc/m.json#웨이브', 상태: 'assumed' }]));
  배움쓰기(d, 배움만들기(d, 고른, new Map([[맵, { 왜: '[측정]에서 실제 플레이를 꺼 규칙 확인 측정을 하지 않았습니다' }]]), []));
  const 결과 = 맵시뮬(d, 설계본(), 맵, [1]);
  mkdirSync(dirname(결과파일(d, 맵)), { recursive: true });
  writeFileSync(결과파일(d, 맵), JSON.stringify(결과));
  return { d, 결과 };
}
function 손(d: string) {
  const 알림: string[] = [];
  const 설계부름: string[] = [];
  vi.stubGlobal('fetch', async (주소: string) => (주소.includes('/game-map') ? Response.json({ text: '## 캐릭터 (STAGE) — 1개\n- stage:캐릭터 · 가\n' }) : new Response('{}', { status: 404 })));
  const o: 흐름손<string> = {
    통로: { 주소기지: 'http://admin', 토큰: 't', 번호: 7 }, 자료: d, 임시: mkdtempSync(join(tmpdir(), 'funqa-임시-')), 접두사: 'TST', params: { funQa: true, ...고른, play: false }, 자식: null, 폴더: 'tst',
    실제세션: 'Windows PC 게임만 실제로 플레이합니다', 파일가져오기: () => undefined, 빌드데이터꺼내기: async () => undefined,
    설계세션: async (글) => { 설계부름.push(글); return '설계'; },
    그쳤나: () => false, 거두기: async () => true, 표지: async () => undefined, 동안: (일) => 일(new AbortController().signal), 알린다: (글) => void 알림.push(글),
  };
  return { o, 알림, 설계부름 };
}

describe('이어서 측정', () => {
  it('앞 측정의 설계 · 규칙 확인 · 완료된 맵 결과를 다시 쓰고 설계 세션 · 시뮬레이션을 다시 실행하지 않는다', async () => {
    const { d } = 앞측정();
    const { o, 알림, 설계부름 } = 손(d);
    const r = await 펀QA흐름(o);
    expect(설계부름).toEqual([]);
    expect(알림).toEqual(expect.arrayContaining(['fun QA 이어서 측정 — 앞 측정의 엔진 설계를 다시 쓴다', 'fun QA 이어서 측정 — 앞 측정의 규칙 확인 결과를 다시 쓴다', 'fun QA 이어서 측정 — 완료된 맵 1곳의 결과를 다시 쓴다']));
    expect(r).toMatchObject({ 띄움: null, 몸: { status: 'DONE' } });
  }, 60_000);

  it('결과 · 기준선 검사에 걸린 칸이 있어도 실패로 닫지 않고 리포트 주의에 적는다(#16824 7시간 반 시뮬레이션이 검사 하나로 사라짐)', async () => {
    const { d, 결과 } = 앞측정();
    const 칸 = 결과.칸들[0]!;
    const 걸린칸 = { ...칸, 팀들: 칸.팀들.map((t) => ({ ...t, 점: t.무작위최고점 - 1 })), 최선: { ...칸.최선!, 이김: !칸.최선!.이김 } };
    writeFileSync(결과파일(d, 맵), JSON.stringify({ ...결과, 칸들: [걸린칸] }));
    const { o } = 손(d);
    const r = await 펀QA흐름(o);
    expect(r.몸).toMatchObject({ status: 'DONE' });
    expect(((r.몸 as { result: { funQa: { caveat: string } } }).result.funQa.caveat)).toContain('결과 · 기준선 검사에 걸린 곳 2건이라 그 칸 값은 믿기 어렵습니다');
  }, 60_000);

  it('배움 파일을 남기기 전 버전의 측정은 규칙 확인을 다시 하지 않고 완료된 맵 결과를 그대로 쓴다', async () => {
    const { d } = 앞측정();
    rmSync(배움파일(d));
    const { o, 알림 } = 손(d);
    const r = await 펀QA흐름(o);
    expect(알림).toEqual(expect.arrayContaining(['fun QA 이어서 측정 — 완료된 맵 1곳의 결과를 다시 쓴다']));
    expect(((r.몸 as { result: { funQa: { caveat: string } } }).result.funQa.caveat)).toContain('앞 측정이 규칙 확인 결과를 남기지 않아 측정 없이 완료된 맵 결과를 다시 썼습니다');
  }, 60_000);

  it('결과 검사 프로세스가 죽으면 칸을 하나도 확인하지 못했으니 리포트 없이 실패로 닫는다', async () => {
    const { d, 결과 } = 앞측정();
    writeFileSync(결과파일(d, 맵), JSON.stringify({ ...결과, 칸들: null }));
    const { o } = 손(d);
    const r = await 펀QA흐름(o);
    expect(r.몸).toMatchObject({ status: 'FAILED', error: expect.stringMatching(/^결과 검사를 못 실행했다/) });
  }, 60_000);

  it('앞 설계가 없거나 검사를 못 넘으면 설계 세션을 다시 띄우고 그 설계로 낸 배움 · 맵 결과를 지운다', async () => {
    const { d } = 앞측정();
    writeFileSync(규칙파일(d), '[]');
    const { o, 설계부름 } = 손(d);
    await 펀QA흐름(o);
    expect(설계부름).toHaveLength(2);
    expect(existsSync(결과파일(d, 맵))).toBe(false);
    expect(existsSync(배움파일(d))).toBe(false);
  }, 60_000);
});
