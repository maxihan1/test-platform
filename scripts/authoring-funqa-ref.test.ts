import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { 돌리기 } from '@platform/kit/gameplay';

import type { 시뮬배움 } from '../apps/admin/src/authoring/funQaSim.js';
import { 선택파일, 설계파일 } from './authoring-funqa-design.js';
import type { 측정기록 } from './authoring-funqa-learn.js';
import { 맵장면, 정답지비교, 정답지싱크재기, 정답지파일, 정답지싱크파일 } from './authoring-funqa-ref.js';
import { 틀만들기 } from './authoring-funqa-sim.js';
import { 맵, 설계본, 자료만들기, 자료지우기 } from './authoring-funqa.fixture.js';

afterAll(자료지우기);
afterEach(() => vi.unstubAllGlobals());

const 고른 = { maps: [맵], players: [1, 2] };
const 지도 = (data: unknown): string => ['## 스테이지 (STAGE) — 1개', `- ${맵} · 시험 · 배움 ${JSON.stringify({ text: '"시험"(쉬움)', belief: 'SEEN', data })}`].join('\n');
const 맵data = { 장면: 'SceneA', 맵: { 지킬것: { 값: [20, 0], 주소: '/Base', 칸: 'Base.HP.Value' } } };

describe('맵 장면 · 거점 HP 칸', () => {
  it('지도 STAGE 줄의 data.장면 과 data.맵.지킬것.칸 을 읽는다. 장면이 없으면 맞출 수 없다', () => {
    expect(맵장면(지도(맵data), 맵)).toEqual({ 장면: 'SceneA', hp: 'Base.HP.Value' });
    expect(맵장면(지도({ 장면: 'SceneA' }), 맵)).toEqual({ 장면: 'SceneA', hp: null });
    expect(맵장면(지도({}), 맵)).toBeNull();
    expect(맵장면(지도(맵data), 'stage:없는곳')).toBeNull();
  });
});

describe('정답지 비교 (결정 48)', () => {
  const d = 자료만들기();
  writeFileSync(설계파일(d), JSON.stringify(설계본()));
  writeFileSync(선택파일(d), JSON.stringify(고른));
  writeFileSync(join(d, 'game-map.txt'), 지도(맵data));
  const m = 틀만들기(d, 설계본(), 맵).m;
  const 시뮬 = 돌리기({ ...m, 손: { 행동초: 0 }, 볼값연결: { ...m.볼값연결, 지킬것: '지킬것' } }, m.정책들[0] ?? [], undefined, []);
  /** 사람 기록(real.ts 출력) — HP 는 게임 watch 이름으로, 시뮬과 같은 흐름 */
  const 사람: 측정기록 = {
    시작: 0, 맵: { 이름: '시험' }, 알림들: [],
    기록: { 행동기록: [], 다시계산: [], 시작때: 0, 걸린초: 시뮬.예상.at(-1)!.초 },
    변화: 시뮬.예상.map((x, k) => ({ seq: k + 1, prop: 'Base.HP.Value', value: x.값.지킬것 ?? m.지킬것.체력, before: null, occurredAt: new Date(x.초 * 1000).toISOString() })),
  };
  const 배움: 시뮬배움 = { rules: [], hand: [], maps: [{ map: 맵, sync: 0.97, why: null, refSync: null }], reference: [] };
  const 통로 = { 주소기지: 'http://admin', 토큰: 't', 번호: 7 };
  const 서버 = (몸: unknown, status = 200) => vi.stubGlobal('fetch', async () => Response.json(몸, { status }));

  it('같은 장면 사람 기록을 AI 세계 코드로 재현한 엔진 싱크와 칸마다 사람 최선 작전 클리어율을 달고, 받은 정답지 파일은 지운다', async () => {
    서버({
      plays: [{ id: 1, buildNo: 'b', scene: 'SceneA', data: 사람 }, { id: 2, buildNo: 'b', scene: 'SceneB', data: { 아무것: 1 } }],
      best: [{ scene: 'SceneA', players: 1, plan: '사람 작전', runs: 1000, clear: 0.7 }, { scene: 'SceneB', players: 2, plan: '다른 맵', runs: 10, clear: 1 }],
    });
    const r = await 정답지비교(통로, d, 고른, 배움, 지도(맵data), async () => 정답지싱크재기(d), () => undefined);
    expect(r.maps).toEqual([{ map: 맵, sync: 0.97, why: null, refSync: 1 }]);
    expect(r.reference).toEqual([{ stage: `${맵}@1P`, clear: 0.7, plan: '사람 작전' }]);
    expect(existsSync(정답지파일(d))).toBe(false);
    expect(existsSync(정답지싱크파일(d))).toBe(false);
  });

  it('지도에 HP 칸이 없으면 엔진 싱크는 비고 클리어율 비교만 한다', async () => {
    서버({ plays: [{ id: 1, buildNo: 'b', scene: 'SceneA', data: 사람 }], best: [{ scene: 'SceneA', players: 2, plan: '둘', runs: 5, clear: 0.2 }] });
    writeFileSync(join(d, 'game-map.txt'), 지도({ 장면: 'SceneA' }));
    const r = await 정답지비교(통로, d, 고른, 배움, 지도({ 장면: 'SceneA' }), async () => 정답지싱크재기(d), () => undefined);
    writeFileSync(join(d, 'game-map.txt'), 지도(맵data));
    expect(r.maps[0]!.refSync).toBeNull();
    expect(r.reference).toEqual([{ stage: `${맵}@2P`, clear: 0.2, plan: '둘' }]);
  });

  it('정답지를 못 받으면 알리고 배움 그대로 리포트로 간다', async () => {
    서버({ error: 'NOT_FUNQA' }, 400);
    const 알림: string[] = [];
    expect(await 정답지비교(통로, d, 고른, 배움, 지도(맵data), async () => [], (x) => void 알림.push(x))).toBe(배움);
    expect(알림[0]).toContain('정답지를 받지 못해');
    서버({ plays: [{ id: 1, buildNo: 'b', scene: 'SceneA', data: 사람 }], best: [{ scene: 'SceneA', players: 1, plan: 'x', runs: 0, clear: null }] });
    const 던짐 = await 정답지비교(통로, d, 고른, 배움, 지도(맵data), async () => { throw new Error('자식 실행 오류'); }, (x) => void 알림.push(x));
    expect(던짐).toEqual({ ...배움, reference: [] });
    expect(알림[1]).toContain('자식 실행 오류');
    expect(existsSync(정답지파일(d))).toBe(false);
  });
});
