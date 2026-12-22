// fun QA 지도 업데이트 — 실제 플레이와 비교 · 저장 판단 · 서버에 저장하는 줄 (도메인/게임-플레이 "지도 업데이트" · 결정 49)
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';

import { type 행동, 기본세계글, 돌리기 } from '@platform/kit/gameplay';

import { type 지도수정, 선택파일, 설계파일 } from './authoring-funqa-design.js';
import { 측정파일 } from './authoring-funqa-learn.js';
import { 실측비교, 안저장, 지도업데이트 } from './authoring-funqa-map-put.js';
import { 틀만들기 } from './authoring-funqa-sim.js';
import { 지도읽기 } from './authoring-game-find.js';
import { 합치기 } from './authoring-learn-note.js';
import { 정리할줄 } from './authoring-learn-left.js';
import { 가르기 } from './authoring-learn-prd.js';
import { 게임자료쓰기, 맵, 자료만들기, 자료지우기, 지도본, 지도설계, 탑수정, 탑줄 } from './authoring-funqa.fixture.js';

afterAll(자료지우기);
afterEach(() => vi.unstubAllGlobals());

const 값만: 지도수정 = { ...탑수정, 근거: ['값파일:탑#Status.Data.Damage'] };
const 쓰기 = (수정들: 지도수정[] = [탑수정], 적덧: Record<string, unknown> = {}, 지도 = 지도본()): string => {
  const d = 자료만들기(기본세계글, 적덧);
  게임자료쓰기(d);
  mkdirSync(dirname(측정파일(d, 맵)), { recursive: true });
  writeFileSync(설계파일(d), JSON.stringify(지도설계(8.3, { 지도수정: 수정들 })));
  writeFileSync(선택파일(d), JSON.stringify({ maps: [맵], players: [1] }));
  writeFileSync(join(d, 'game-map.txt'), 지도);
  return d;
};

describe('실제 플레이와 비교', () => {
  it('게임 코드로 확인한 값은 실제 플레이가 이전 값에만 맞을 때 저장하지 않는다. 게임 코드가 없는 빌드의 값은 신규 값에 맞을 때만 저장한다', () => {
    const 저장 = (c: 지도수정, 이전: number, 신규: number): boolean => 안저장(c, { 이전, 신규 }) === null;
    expect([안저장(탑수정, null) === null, 저장(탑수정, 0.5, 0.97), 저장(탑수정, 0.5, 0.8), 저장(탑수정, 0.97, 0.97), 저장(탑수정, 0.97, 0.8)]).toEqual([true, true, true, true, false]);
    expect([안저장(값만, null) === null, 저장(값만, 0.5, 0.97), 저장(값만, 0.5, 0.8), 저장(값만, 0.97, 0.97), 저장(값만, 0.97, 0.8)]).toEqual([false, true, false, false, false]);
  });

  it('측정 기록을 이전 값 · 신규 값 설계로 각각 재현한 엔진 싱크를 낸다. 측정 기록이 없으면 비교하지 않는다', () => {
    const d = 쓰기([탑수정], { 속도: 3 });
    const 읽기 = (): unknown => JSON.parse(readFileSync(join(d, 'funqa-sim', '확인', '지도수정.json'), 'utf8'));
    expect(실측비교(d)).toEqual([]);
    expect(읽기()).toEqual([null]);
    // 실제 게임(8.3초)에서는 둘째 · 셋째 적이 지킬것에 닿아 진다. 지도의 4초로 재현하면 모두 잡아 마지막 비교(15초)가 어긋난다
    const 행동기록: 행동[] = [{ 초: 0, 행동: '놓기', 대상: '탑', 됨: true, 도착초: 1, 끝초: 2, 자리: [10, 1] }];
    const m = 틀만들기(d, 지도설계(8.3), 맵).m;
    const 실제 = 돌리기({ ...m, 손: { 행동초: 0 }, 볼값연결: { ...m.볼값연결, 지킬것: '지킬것' } }, m.정책들[0] ?? [], undefined, 행동기록);
    const 때 = (초: number): string => new Date(초 * 1000).toISOString();
    const 변화 = [
      { seq: 0, prop: '남은적', value: 3, before: 0, occurredAt: 때(0) },
      ...실제.예상.map((x, i) => ({ seq: i + 1, prop: '지킬것', value: x.값.지킬것!, before: 10, occurredAt: 때(x.초) })),
      { seq: 99, prop: '지킬것', value: 0, before: 5, occurredAt: 때(실제.짐!.초) },
    ];
    writeFileSync(측정파일(d, 맵), JSON.stringify({ 시작: 0, 맵: { 이름: 맵 }, 기록: { 행동기록, 다시계산: [], 시작때: 0, 걸린초: 20 }, 알림들: [], 변화 }));
    expect(실측비교(d)).toEqual([]);
    expect(읽기()).toEqual([{ 이전: 0.75, 신규: 1 }]);
  });
});

describe('지도 업데이트', () => {
  const 실행 = async (d: string, 덧: { 지도?: string | null; 실측?: unknown[]; 답?: () => Response; 비밀?: string[] } = {}) => {
    const 보낸: { 길: string; 방법?: string; elements: Record<string, unknown>[] }[] = [];
    const 알림: string[] = [];
    vi.stubGlobal('fetch', async (길: string, 옵션: { method?: string; body: string }) => {
      보낸.push({ 길, ...(옵션.method === undefined ? {} : { 방법: 옵션.method }), elements: (JSON.parse(옵션.body) as { elements: Record<string, unknown>[] }).elements });
      return 덧.답?.() ?? new Response(null, { status: 204 });
    });
    const 글 = await 지도업데이트({
      통로: { 주소기지: 'http://admin', 토큰: 't', 번호: 7 }, 자료: d, 비밀: 덧.비밀 ?? [], 빌드: '2.1.3', 알린다: (x) => void 알림.push(x),
      지도받기: async () => (덧.지도 === null ? { 이유: '서버 500' } : { 글: 덧.지도 ?? 지도본() }),
      비교: async () => { mkdirSync(join(d, 'funqa-sim', '확인'), { recursive: true }); writeFileSync(join(d, 'funqa-sim', '확인', '지도수정.json'), JSON.stringify(덧.실측 ?? [null])); return []; },
    });
    return { 글, 보낸, 알림 };
  };

  it('줄 글의 틀린 조각만 수정하고 이전 값 · 식 · 근거 · 빌드 · 요청 번호를 data.정정 에 쌓아 저장한다. 나머지 배운 것과 이름은 그대로고 기획서 값 · 요구사항 번호는 보내지 않는다', async () => {
    const 앞 = { 필드: '공격력', 앞: '피해 9', 뒤: '피해 10' };
    const 줄 = 탑줄({ data: { 대봄: { 값파일: '탑' }, 피해: 10, 정정: [앞] } });
    const { 글, 보낸 } = await 실행(쓰기(), { 지도: 지도본(줄), 실측: [{ 이전: 0.5, 신규: 1 }] });
    const { 필드, 앞: 이전, 뒤, 식, 근거 } = 탑수정;
    expect(보낸).toEqual([{
      길: 'http://admin/api/authoring/requests/7/game-elements', 방법: 'PUT',
      elements: [{ kind: 'DATA', key: 'tower:탑', name: '탑 · 레벨 1', learned: { ...줄, text: '탑 레벨 1 값: 공격 간격 8.3 · 사거리 3 · 피해 10 · 값 5', data: { 대봄: { 값파일: '탑' }, 피해: 10, 정정: [앞, { 필드, 앞: 이전, 뒤, 식, 근거, 실측: { 이전: 0.5, 신규: 1 }, 빌드: '2.1.3', 요청: 7 }] } } }],
    }]);
    expect(글).toBe('게임 지도에서 틀린 값이 적힌 1줄을 업데이트했습니다: 탑 · 레벨 1 공격 간격 4 → 공격 간격 8.3.');
  });

  it('이미 업데이트된 줄은 다시 보내지 않고, 지도수정 이 없으면 아무것도 하지 않는다', async () => {
    const 앞글 = await 실행(쓰기(), { 지도: 지도본(탑줄({ text: '공격 간격 8.3 · 사거리 3' })) });
    expect(앞글.보낸).toEqual([]);
    expect(앞글.글).toContain('1줄을 업데이트했습니다');
    const 없음 = await 실행(쓰기([]));
    expect([없음.글, 없음.보낸, 없음.알림]).toEqual(['', [], []]);
  });

  it('실제 플레이가 이전 값에 맞거나 게임 코드 없이 확인하지 못한 값은 저장하지 않고 이유를 리포트 주의에 적는다', async () => {
    for (const [수정, 실측, 왜] of [[탑수정, { 이전: 1, 신규: 0.5 }, '실제 플레이가 이전 값에 맞는다(엔진 싱크가 이전 값 100% · 신규 값 50% 다)'], [값만, null, '게임 코드가 없는 빌드인데 실제 플레이로 확인하지 못했다(실제 플레이와 비교한 기록이 없다)']] as const) {
      const r = await 실행(쓰기([수정]), { 실측: [실측] });
      expect([r.글, r.보낸]).toEqual([`게임 지도와 다른 값으로 시뮬레이션했지만 지도에 저장하지 않은 값이 있습니다: 공격 간격 4 → 공격 간격 8.3(${왜}).`, []]);
      expect(r.알림.join('\n')).toContain(왜);
    }
  });

  it('저장할 수 없는 줄은 그 줄만 빼고 이유를 알린다 — 지도에 없는 줄 · 사람이 정하는 줄 · 글이 변경된 줄 · 글자 상한을 넘는 줄', async () => {
    const 둘 = { ...탑수정, 키: ['tower:탑', 'tower:둔탑', 'tower:없음'] };
    const { 글, 보낸, 알림 } = await 실행(쓰기([둘]));
    expect(보낸.map((x) => x.elements.map((e) => e.key))).toEqual([['tower:탑']]);
    expect(글).toBe('게임 지도에서 틀린 값이 적힌 1줄을 업데이트했습니다: 탑 · 레벨 1 공격 간격 4 → 공격 간격 8.3. 업데이트하지 못한 줄이 있습니다: tower:둔탑(그 사이 줄 글이 변경됐다) · tower:없음(지도에 없다).');
    expect(알림[0]).toBe('fun QA 게임 지도에서 업데이트하지 못한 줄 2건: tower:둔탑(그 사이 줄 글이 변경됐다) · tower:없음(지도에 없다)');
    for (const [줄, 왜] of [[탑줄({ marks: ['HUMAN'] }), '사람이 정하는 줄'], [탑줄({ data: { 긴: '가'.repeat(9_900) } }), 'elements.0.learned']] as const) {
      const r = await 실행(쓰기(), { 지도: 지도본(줄) });
      expect(r.보낸).toEqual([]);
      expect(r.글).toMatch(/^업데이트하지 못한 줄이 있습니다: tower:탑\(/);
      expect([r.글, r.알림[0]]).toEqual([expect.stringContaining(왜), expect.stringContaining(왜)]);
    }
  });

  it('서버가 거절하거나 지도를 다시 받지 못하거나 비밀번호가 섞였으면 저장하지 않고, 측정은 계속하게 리포트 문장만 돌려준다', async () => {
    const 거절 = await 실행(쓰기(), { 답: () => Response.json({ error: 'BAD_ELEMENT', detail: 'elements.0.learned.text' }, { status: 400 }) });
    expect(거절.글).toBe('게임 지도에서 틀린 값을 찾았지만 업데이트하지 못했습니다(서버 400 elements.0.learned.text).');
    expect((await 실행(쓰기(), { 답: () => { throw new Error('연결이 끊겼다'); } })).글).toContain('연결이 끊겼다');
    expect((await 실행(쓰기(), { 지도: null })).글).toContain('지도를 다시 받지 못했다 · 서버 500');
    const 섞임 = await 실행(쓰기(), { 비밀: ['사거리'] });
    expect(섞임.글).toContain('테스트 계정 비밀번호가 들어 있다');
    expect(섞임.보낸).toEqual([]);
  });
});

describe('업데이트한 값 지키기', () => {
  const 정정 = [{ ...탑수정, 빌드: '2.1.3', 요청: 7 }];
  const 글 = '탑 레벨 1 값: 공격 간격 8.3 · 사거리 3 · 피해 10 · 값 5';
  const 서버 = 지도읽기(지도본(탑줄({ text: 글, data: { 대봄: { 값파일: '탑' }, 정정 } })));
  const 적기 = (text: string, data: Record<string, unknown> = {}) => 합치기(서버, [], { kind: 'DATA', key: 'tower:탑', name: '탑', learned: { text, belief: 'SEEN', data } });

  it('다음 게임 기능 작성이 같은 줄을 다시 적으면 정정 기록을 이어 붙이고, 이전 값을 다시 적으면 안 받는다', () => {
    expect(적기('공격 간격 8.3 · 값 6', { 값: 6 })).toMatchObject({ elements: [{ learned: { data: { 값: 6, 정정 } } }] });
    expect(적기('공격 간격 4 · 값 5')).toContain('tower:탑 — "공격 간격 4" 은 fun QA 측정이 확인해 "공격 간격 8.3" 로 수정한 값이다(근거 게임 코드:Game:IdleAction::.ctor');
    expect(typeof 합치기(서버, [], { kind: 'DATA', key: 'tower:탑', name: '탑', learned: null })).toBe('object');
  });

  it('이전 값은 앞 기록을 그대로 옮겨 적어도 안 받는다. 값이 달라진 근거를 더한 기록이면 받고, 그 뒤로는 더한 기록의 값을 지킨다', () => {
    for (const 앞기록만 of [정정, []]) expect(적기('공격 간격 4 · 값 5', { 정정: 앞기록만 })).toContain('수정한 값이다');
    for (const 덧 of [{ 앞: '', 근거: ['값파일:탑#Status.Data.AttackTime'] }, {}, { 근거: [] }]) expect(적기('공격 간격 4 · 값 5', { 정정: [...정정, { 앞: '공격 간격 8.3', 뒤: '공격 간격 4', ...덧 }] })).toContain('수정한 값이다');
    for (const [신규, 이전] of [['공격 간격 4', '공격 간격 8.3'], ['공격 간격 5.3', '공격 간격 8.3']] as const) {
      const 더한 = { 앞: '공격 간격 8.3', 뒤: 신규, 근거: ['값파일:탑#Status.Data.Damage'], 빌드: '2.2.0' };
      expect(적기(`${신규} · 값 5`, { 정정: [...정정, 더한] })).toMatchObject({ elements: [{ learned: { data: { 정정: [...정정, 더한] } } }] });
      const 다음 = 지도읽기(지도본(탑줄({ text: `${신규} · 값 5`, data: { 정정: [...정정, 더한] } })));
      const 다시 = (text: string) => 합치기(다음, [], { kind: 'DATA', key: 'tower:탑', name: '탑', learned: { text, belief: 'SEEN', data: {} } });
      expect(다시(`${신규} · 값 6`)).toMatchObject({ elements: [{ learned: { data: { 정정: [...정정, 더한] } } }] });
      expect(다시(`${이전} · 값 6`)).toContain(`"${이전}" 은`);
    }
  });

  it('수정한 값을 빼거나 한 줄의 다른 레벨에만 남긴 글도 안 받는다', () => {
    expect(적기('사거리 3 · 값 5')).toContain('수정한 값이다');
    expect(적기('레벨 1 공격 간격 4 · 레벨 2 공격 간격 8.3')).toContain('수정한 값이다');
  });

  it('계산해 수정한 값이 든 줄은 PRD 로 옮기지 않는다(테스트 기대 결과가 되지 않게). 게임에서 다시 읽을 줄로도 내밀지 않는다', () => {
    const 대봄 = { 값파일: '탑' };
    const 본줄 = (data: Record<string, unknown>, text = 글) => 지도본(탑줄({ text, data: { 대봄, 'Status.Data.AttackTime': 4, ...data } }));
    const 종류 = (data: Record<string, unknown>) => 가르기(지도읽기(본줄(data)).줄들.find((x) => x.key === 'tower:탑')!, '2.1.3', undefined, 2);
    expect(종류({})).toEqual({ 종류: '확인' });
    for (const 근거 of [탑수정.근거, ['값파일:탑#Status.Data.Damage']]) expect(종류({ 정정: [{ ...정정[0], 근거 }] })).toEqual({ 종류: '지도', 이유: 'fun QA 측정이 계산해 수정한 값이 든 줄 — PRD 로 옮기지 않는다' });
    // 글에 그 값이 없거나, 배우기 세션이 게임에서 다시 읽어 더한 기록(식이 없다)이면 옮긴다
    expect(종류({ 정정: [{ ...정정[0], 뒤: '공격 간격 9' }] })).toEqual({ 종류: '확인' });
    expect(종류({ 정정: [{ 앞: '공격 간격 4', 뒤: '공격 간격 8.3', 근거: ['값파일:탑#Status.Data.Damage'] }] })).toEqual({ 종류: '확인' });
    const 남은 = (지도: string): boolean => { const d = 쓰기([], {}, 지도); writeFileSync(join(d, 'game-build.txt'), '2.1.3'); return 정리할줄(d).includes('tower:탑'); };
    expect([남은(본줄({ 정정 })), 남은(본줄({ 정정, 'Status.Data.AttackTime': 5 })), 남은(본줄({}, '빌드 데이터 값: 공격 간격 8.3'))]).toEqual([false, true, true]);
  });
});
