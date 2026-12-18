// 게임플레이 진행 조건 — 시뮬 줄 · 이김 · 입력 해시 · 끝 웨이브 · 다시 돌리기 · 따라갈 순서 · 손 시간 · 행동기록 · 기계가 넣는 기대 · 시뮬불가(재현 비교 · 숫자 맞추기 · 게임 세계 코드는 authoring-learn-sim-replay.test.ts)
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { 시뮬 } from './authoring-game-calc.js';
import { 심기지도파일, 심기파일, 훑기파일 } from './authoring-game-nav-file.js';
import { 판기록들 } from './authoring-learn-check.js';
import { 곳글, 곳셈, 남은깰곳, 놀이막기 } from './authoring-learn-play.js';
import { 시뮬막기, 시뮬불가검사 } from './authoring-learn-sim.js';
import { 계산줄, 계획, 계획줄, 곳, 곳줄, 기록들, 막기, 웨, 입력, 자료, 정책, 줄, 지도쓰기, 판쓰기 } from './authoring-learn-sim-fake.js';


describe('시뮬로 이기는 안이 있어야 판이 돈다', () => {
  it('이긴 시뮬 줄 · 같은 입력이면 웨이브마다 기대와 조작 도우미가 따라갈 순서를 내고, 시뮬 줄이 없으면 막는다', async () => {
    const c = 계산줄('가', 입력());
    const 들 = [곳줄(), 계획줄, c];
    expect(막기({ ...계획, 쓸것: [] }, 들, 자료, [])).toMatchObject({ 막음: expect.stringContaining('시뮬레이션으로 이기는 안이 있어야') });
    const r = 막기(계획, 들, 자료, await 기록들());
    expect(r).toMatchObject({ 기대: [1, 2, 3].map((k) => ({ 값: '세계수', 비교: '>=', 기준: 4, 부터: { 값: '웨이브', 기준: k }, 까지: { 값: '웨이브', 기준: k } })), 따라갈: { 정책: 정책(c), 버금: expect.any(Array), 모델: { 곳, 손: { 행동초: 0.5 } } } });
    expect(막기(계획, [곳줄({ 맵: { 적: { 없음: '적이 안 온다' } } }), 계획줄], 자료, [])).toBeNull();
  });

  it('이기는 안이 없다고 나온 줄 · 다시 돌리니 지는 줄은 맞추기 판으로 열고, 입력이 바뀐 줄 · 입력 규칙이 아닌 정책은 막는다', () => {
    const 짐 = 계산줄('가', 입력({ 지킬것: { 체력: 4, 자리: [10, 0] }, 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 0, 사거리: 3, 공격력: 1, 간격: 2 }] }] }));
    expect(막기(계획, [곳줄(), 계획줄, 짐], 자료, [])).toMatchObject({ 따라갈: { 맞추기판: expect.stringContaining('이기는 안이 없다') } });
    const 고친 = { ...짐, learned: { ...짐.learned!, data: { ...짐.learned!.data, 결과: { ...(짐.learned!.data.결과 as object), 이김: true } } } };
    expect(막기(계획, [곳줄(), 계획줄, 고친], 자료, [])).toMatchObject({ 따라갈: { 맞추기판: expect.stringContaining('다시 돌리니') } });
    const 이김줄 = 계산줄('가', 입력());
    const 손지어냄 = 입력({ 손: { 행동초: 9 } });
    const 느림 = 계산줄('가', 손지어냄);
    expect(느림.learned!.data.결과).toMatchObject({ 이김: false });
    const 빠른손 = { ...느림, learned: { ...느림.learned!, data: { ...느림.learned!.data, 결과: { ...(이김줄.learned!.data.결과 as object) } } } };
    expect(막기(계획, [곳줄(), 계획줄, 빠른손], 자료, [])).toMatchObject({ 따라갈: { 맞추기판: expect.stringContaining('다시 돌리니') } });
    const 지은정책 = [{ 조건: [], 행동: { 무엇: '놓기', 대상: '탑' } }, { 조건: [], 행동: { 무엇: '줍기' } }];
    const 정책바꿈 = { ...이김줄, learned: { ...이김줄.learned!, data: { ...이김줄.learned!.data, 결과: { ...(이김줄.learned!.data.결과 as object), 정책: 지은정책 } } } };
    writeFileSync(join(자료, 'game-calc', '가.json'), JSON.stringify(입력()));
    expect(막기(계획, [곳줄(), 계획줄, 정책바꿈], 자료, [])).toMatchObject({ 막음: expect.stringContaining('입력 파일의 규칙으로 만든 것이 아니다') });
    const c = 계산줄('가', 입력());
    writeFileSync(join(자료, 'game-calc', '가.json'), JSON.stringify(입력({ 재화: { 시작: 1 } })));
    expect(막기(계획, [곳줄(), 계획줄, c], 자료, [])).toMatchObject({ 막음: expect.stringContaining('바뀌었다') });
  });

  it('플레이에서 닿고도 놓기가 안 된 자리가 늘면 다시 계산하라고 막고, 시간 한도로 멈춘 플레이를 이어 부를 때는 안 막고 그 자리를 뺀 모델로 잇는다 · 끝낸 시간이 있는 안 된 놓기는 손 시간이라 그 판 뒤 다시 계산부터 막는다(#1472)', async () => {
    writeFileSync(심기파일(자료, 곳), JSON.stringify({ 곳, 답: [[5, 1], [6, 1]].map((자리) => ({ 자리, 됨: true, 미리보기: '탑', 때: 'ㄱ' })) }));
    const c = 계산줄('가', 입력({ 자리후보: [[5, 1], [6, 1]] }));
    const 들 = [곳줄(), 계획줄, c];
    지도쓰기(들);
    const 안된놓기 = { 초: 0, 행동: '놓기', 대상: '탑', 자리: [6, 1], 됨: false, 왜: '미리보기가 안 맞음' };
    판쓰기('20261205000000000-판', [안된놓기], { 'calc:가': JSON.stringify(c.learned!.data) });
    expect(막기(계획, 들, 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('판에서 닿고도 놓기가 안 된 자리가 늘었다') });
    expect(시뮬막기(계획, 들 as never, 자료, await 기록들(), true)).toMatchObject({ 따라갈: { 모델: { 자리후보: [[5, 1]] } } });
    판쓰기('20261205000000000-판', [{ ...안된놓기, 도착초: 0, 끝초: 2 }], { 'calc:가': JSON.stringify(c.learned!.data) });
    expect(막기(계획, 들, 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('20261205000000000-판 을 돈 뒤 다시 안 돌렸다') });
  });

  it('게임에 안 물은 자리후보가 있으면 막고, 게임이 못 심는다고 답하면 그 자리를 빼고 다시 계산하라고 한다(16114 다리 · 물 자리)', async () => {
    const 둘 = 입력({ 자리후보: [[5, 1], [6, 1]] });
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 둘)], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('자리후보 1개((6,1))를 게임에 안 물었다') });
    const 답 = (됨: boolean) => ({ 곳, 답: [{ 자리: [5, 1], 됨: true, 미리보기: '탑', 때: 'ㄱ' }, { 자리: [6, 1], 됨, 미리보기: '탑', 때: 'ㄱ' }] });
    writeFileSync(심기파일(자료, 곳), JSON.stringify(답(true)));
    const c = 계산줄('가', 둘);
    expect(막기(계획, [곳줄(), 계획줄, c], 자료, await 기록들())).toMatchObject({ 따라갈: { 모델: { 자리후보: [[5, 1], [6, 1]] } } });
    writeFileSync(심기파일(자료, 곳), JSON.stringify(답(false)));
    expect(막기(계획, [곳줄(), 계획줄, c], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('게임에 물은 심기 답이 바뀌었다') });
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 둘)], 자료, await 기록들())).toMatchObject({ 따라갈: { 모델: { 자리후보: [[5, 1]] } } });
    // 뺀 수는 같아도 다른 자리가 막히면 다시 계산하라고 한다
    const 셋 = 입력({ 자리후보: [[5, 1], [6, 1], [7, 1]] });
    const 답셋 = (막힌: number) => ({ 곳, 답: [5, 6, 7].map((x) => ({ 자리: [x, 1], 됨: x !== 막힌, 미리보기: '탑', 때: 'ㄱ' })) });
    writeFileSync(심기파일(자료, 곳), JSON.stringify(답셋(6)));
    const 셋줄 = 계산줄('가', 셋);
    writeFileSync(심기파일(자료, 곳), JSON.stringify(답셋(7)));
    expect(막기(계획, [곳줄(), 계획줄, 셋줄], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('게임에 물은 심기 답이 바뀌었다') });
  });

  it('설치물 종류가 둘이면 자리마다 서로 다른 미리보기 둘로 물어야 열리고, 맵 훑기도 심기 답도 없는 곳(2D · 미리보기 없는 게임)은 안 막는다', async () => {
    const 두종류 = 입력({ 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 0, 사거리: 3, 공격력: 5, 간격: 2 }] }, { 이름: '큰탑', 레벨: [{ 값: 0, 사거리: 3, 공격력: 5, 간격: 2 }] }] });
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 두종류)], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('게임에 안 물었다') });
    writeFileSync(심기파일(자료, 곳), JSON.stringify({ 곳, 답: ['탑', '큰탑'].map((미리보기) => ({ 자리: [5, 1], 됨: true, 미리보기, 때: 'ㄱ' })) }));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 두종류)], 자료, await 기록들())).toMatchObject({ 따라갈: expect.anything() });
    rmSync(심기파일(자료, 곳));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 따라갈: expect.anything() });
  });

  it('맵 훑기를 한 게임은 곳마다 게임에 물은 심기 지도가 끊기지 않고 있어야 열리고, 지도에서 못 심음인 칸 가까운 자리후보는 뺀다(16116 둘째 맵)', async () => {
    rmSync(심기파일(자료, 곳), { force: true });
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 따라갈: expect.anything() });
    const 남 = 훑기파일(자료, 'stage:다른');
    mkdirSync(dirname(남), { recursive: true });
    writeFileSync(남, JSON.stringify({ 곳: 'stage:다른', 칸크기: 1, 열림: [], 막힘: [], 끊김: false, 못심음: [], 캐릭터: '/Player', 때: 'ㄱ' }));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('심기 지도가 없다') });
    const 지도 = (끊김: boolean, 칸들: Array<[number, number, boolean]>) => JSON.stringify({ 곳, 칸크기: 1, 간격: 2, 미리보기: '탑', 판정: 'ㄴ', 칸들, 끊김, 때: 'ㄱ' });
    writeFileSync(심기지도파일(자료, 곳), 지도(true, [[5, 1, true]]));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('끊겼다') });
    writeFileSync(심기지도파일(자료, 곳), 지도(false, [[5, 1, true]]));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 따라갈: expect.anything() });
    writeFileSync(심기지도파일(자료, 곳), 지도(false, [[5, 1, true], [8, 1, false]]));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력({ 자리후보: [[5, 1], [8.4, 1.2]] }))], 자료, await 기록들())).toMatchObject({ 따라갈: { 모델: { 자리후보: [[5, 1]] } } });
    // 그 자리에 바로 물은 답이 심을 수 있다면 거친 지도보다 그 답을 믿는다
    writeFileSync(심기파일(자료, 곳), JSON.stringify({ 곳, 답: [5, 8.4].map((x) => ({ 자리: [x, x === 5 ? 1 : 1.2], 됨: true, 미리보기: '탑', 때: 'ㄱ' })) }));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력({ 자리후보: [[5, 1], [8.4, 1.2]] }))], 자료, await 기록들())).toMatchObject({ 따라갈: { 모델: { 자리후보: [[5, 1], [8.4, 1.2]] } } });
    rmSync(심기파일(자료, 곳));
    // 이 곳의 맵 훑기가 끊겼거나, 훑기가 늘어 심기 지도에 안 물은 묶음이 남았으면 막는다
    const 이곳 = 훑기파일(자료, 곳);
    const 훑기 = (끊김: boolean, 열림: Array<[number, number]>) => JSON.stringify({ 곳, 칸크기: 1, 열림, 막힘: [], 끊김, 못심음: [], 캐릭터: '/Player', 때: 'ㄱ' });
    writeFileSync(심기지도파일(자료, 곳), 지도(false, [[5, 1, true]]));
    writeFileSync(심기파일(자료, 곳), JSON.stringify({ 곳, 답: [{ 자리: [5, 1], 됨: true, 미리보기: '탑', 때: 'ㄱ' }] }));
    writeFileSync(이곳, 훑기(true, [[5, 1]]));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('맵 훑기가 끊겼') });
    writeFileSync(이곳, 훑기(false, [[5, 1], [9, 1]]));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('안 물은 칸') });
    writeFileSync(이곳, 훑기(false, [[5, 1]]));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 따라갈: expect.anything() });
    // 칸 크기가 다르거나, 맵을 처음부터 다시 훑어 심기 지도가 그보다 먼저 만들어졌으면 막는다
    writeFileSync(심기지도파일(자료, 곳), JSON.stringify({ 곳, 칸크기: 2, 간격: 2, 미리보기: '탑', 판정: 'ㄴ', 칸들: [[2, 0, true]], 끊김: false, 때: '2026-11-29T00:00:00Z' }));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('칸 크기') });
    writeFileSync(심기지도파일(자료, 곳), JSON.stringify({ 곳, 칸크기: 1, 간격: 2, 미리보기: '탑', 판정: 'ㄴ', 칸들: [[5, 1, true]], 끊김: false, 때: '2026-11-29T00:00:00Z' }));
    writeFileSync(이곳, JSON.stringify({ 곳, 칸크기: 1, 열림: [[5, 1]], 막힘: [], 끊김: false, 못심음: [], 캐릭터: '/Player', 때: '2026-11-29T02:00:00Z', 처음때: '2026-11-29T01:00:00Z' }));
    expect(막기(계획, [곳줄(), 계획줄, 계산줄('가', 입력())], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('낡았다') });
    rmSync(이곳);
    rmSync(심기파일(자료, 곳));
    rmSync(남);
    rmSync(심기지도파일(자료, 곳));
  });

  it('끝 웨이브 · 보스까지 넣어야 한다 — 보스가 없으면 STAGE 끝웨이브 수만큼', () => {
    const 보스없음 = 계산줄('가', 입력({ 웨이브: [웨(), 웨()] }));
    expect(막기(계획, [곳줄(), 계획줄, 보스없음], 자료, [])).toMatchObject({ 막음: expect.stringContaining('보스 웨이브') });
    expect(막기(계획, [곳줄({ 끝웨이브: { 수: 2, 출처: '빌드 데이터' } }), 계획줄, 보스없음], 자료, [])).toHaveProperty('기대');
    expect(막기(계획, [곳줄({ 끝웨이브: { 수: 6, 출처: '빌드 데이터' } }), 계획줄, 보스없음], 자료, [])).toMatchObject({ 막음: expect.stringContaining('끝웨이브 6') });
  });

  it('판을 하나 더 돌면 그 판 손 시간으로 다시 시뮬해야 하고, 판에 행동기록이 없으면 막는다', async () => {
    const c = 계산줄('가', 입력());
    지도쓰기([곳줄(), 계획줄, c]);
    판쓰기('20261128000000000-판', [{ 초: 0, 행동: '놓기', 대상: '탑', 자리: [5, 1], 도착초: 0, 끝초: 1.5 }], { 'calc:가': JSON.stringify(c.learned!.data) });
    expect(막기(계획, [곳줄(), 계획줄, c], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('다시 안 돌렸다') });
    const 다시 = 계산줄('가', 입력());
    expect((다시.learned!.data.결과 as { 손: unknown }).손).toEqual({ 행동초: 1.5, 기록: '20261128000000000-판' });
    expect(막기(계획, [곳줄(), 계획줄, 다시], 자료, await 기록들())).toHaveProperty('기대');
    판쓰기('20261128000100000-판', [], { 'calc:가': JSON.stringify(다시.learned!.data) });
    expect(막기(계획, [곳줄(), 계획줄, 다시], 자료, await 기록들())).toMatchObject({ 막음: expect.stringContaining('에 행동기록이 없다') });
  });

  it('행동기록은 조작 도우미가 남긴 것(따라감)을 먼저 읽고, 버금 순서는 입력 규칙으로 만든 것만 따라갈 것에 싣는다', async () => {
    const { 판행동기록, 행동기록읽기 } = await import('./authoring-game-sim-run.js');
    const 옛 = [{ 초: 0, 행동: '놓기', 대상: '탑', 자리: [5, 1], 끝초: 1 }];
    const 새 = [{ 초: 0, 행동: '줍기', 자리: [8, 1], 자리들: [[6, 1], [8, 1]], 시작초: 0.2, 도착초: 2, 끝초: 2, 됨: true, 걸음: 3 }];
    expect(행동기록읽기({ 이름: 'ㄱ', 값: { 행동기록: 옛 } })).toEqual(옛);
    expect(행동기록읽기({ 이름: 'ㄱ', 값: { 행동기록: 옛 }, 따라감: { 행동기록: 새 } })).toEqual(새);
    expect(행동기록읽기({ 이름: 'ㄱ', 값: { 이김: true } })).toBeNull();
    // 시간 한도를 넘어 이어 한 판은 앞 기록의 행동부터 읽는다
    const 이은판들 = [{ 이름: '20261128000000000-판', 따라감: { 행동기록: 옛 } }, { 이름: '20261128000700000-판', 따라감: { 행동기록: 새, 이어: '20261128000000000-판' } }];
    expect(판행동기록(이은판들, 이은판들[1]!)!.map((x) => x.행동)).toEqual(['놓기', '줍기']);
    expect(판행동기록(이은판들, 이은판들[0]!)!.map((x) => x.행동)).toEqual(['놓기']);
    const c = 계산줄('가', 입력());
    const 놓기 = { 조건: [], 행동: { 무엇: '놓기', 대상: '탑' } };
    const 버금넣음 = { ...c, learned: { ...c.learned!, data: { ...c.learned!.data, 결과: { ...(c.learned!.data.결과 as object), 버금: [[놓기], [{ 조건: [], 행동: { 무엇: '줍기' } }], '틀린 것'] } } } };
    expect(막기(계획, [곳줄(), 계획줄, 버금넣음], 자료, [])).toMatchObject({ 따라갈: { 버금: [[놓기]] } });
    // 맵 걷기 값이 있어 격자를 지으면 조작 도우미가 손을 같은 길로 걷게 거쳐 갈 점도 싣는다(2026-11-29 · kit followWalk)
    const 걷는곳 = 곳줄({ 맵: { 적: { 주소: '/s', 값: [[0, 0]], 본때: 'a' }, 걷기: { 값: [[0, 0], [10, 2]] } } });
    지도쓰기([걷는곳, 계획줄, 버금넣음]);
    const 길 = (막기(계획, [걷는곳, 계획줄, 버금넣음], 자료, []) as { 따라갈: { 길?: (a: number[], b: number[]) => unknown } }).따라갈.길;
    const 점들 = 길?.([0.5, 0.5], [9.5, 1.5]) as number[][];
    expect([점들[0], 점들.at(-1)]).toEqual([[0.5, 0.5], [9.5, 1.5]]);
  });

  it('설치물둘레 근거도 지도 · 빌드 데이터에 없으면 받지 않고, 빌드 데이터 근거는 지도 없이도 본다', () => {
    const 경로 = join(자료, 'game-calc', '둘레.json');
    const 둘레입력 = (근거: string) => 입력({ 설치물둘레: { 반경: 1.8, 근거 } });
    const 글 = (x: Record<string, unknown>) => (writeFileSync(경로, JSON.stringify(x)), JSON.stringify(x));
    expect(시뮬(둘레입력('빌드 데이터:PlaceData'), { 경로, 글: 글(둘레입력('빌드 데이터:PlaceData')) })).not.toHaveProperty('틀림');
    expect(시뮬(둘레입력('rule:식물 둘레'), { 경로, 글: 글(둘레입력('rule:식물 둘레')) })).toMatchObject({ 틀림: expect.stringContaining('지도를 못 읽어') });
    지도쓰기([곳줄(), 계획줄, 줄('RULE', 'rule:식물 둘레', { 곳 })]);
    expect(시뮬(둘레입력('rule:식물 둘레'), { 경로, 글: 글(둘레입력('rule:식물 둘레')) })).not.toHaveProperty('틀림');
    expect(시뮬(둘레입력('rule:없는 줄'), { 경로, 글: 글(둘레입력('rule:없는 줄')) })).toMatchObject({ 틀림: expect.stringContaining('근거 rule:없는 줄') });
    rmSync(join(자료, 'game-build-data.json'));
    expect(시뮬(둘레입력('빌드 데이터:PlaceData'), { 경로, 글: 글(둘레입력('빌드 데이터:PlaceData')) })).toMatchObject({ 틀림: expect.stringContaining('잰 값의 출처가 아니다') });
  });

  it('유지 근거가 지도에 없는 열쇠면 계산이 받지 않는다 — 지침 예시 숫자를 베낀 값을 막는다(16102)', () => {
    const 유지입력 = (근거: string) => 입력({ 설치물종류: [{ 이름: '탑', 유지: { 체력: 50, 초당감소: 0.01, 다하면: '멈춤', 근거 }, 레벨: [{ 값: 0, 사거리: 3, 공격력: 5, 간격: 2 }] }] });
    지도쓰기([곳줄(), 계획줄, 줄('RULE', 'rule:식물 유지', { 곳 })]);
    const 경로 = join(자료, 'game-calc', '유.json');
    const 글 = (x: Record<string, unknown>) => (writeFileSync(경로, JSON.stringify(x)), JSON.stringify(x));
    expect(시뮬(유지입력('rule:없는 줄'), { 경로, 글: 글(유지입력('rule:없는 줄')) })).toMatchObject({ 틀림: expect.stringContaining('rule:없는 줄') });
    expect(시뮬(유지입력('rule:식물 유지'), { 경로, 글: 글(유지입력('rule:식물 유지')) })).not.toHaveProperty('틀림');
    expect(시뮬(유지입력(곳), { 경로, 글: 글(유지입력(곳)) })).toMatchObject({ 틀림: expect.stringContaining('잰 값의 출처가 아니다') });
    writeFileSync(join(자료, 'game-build-data.json'), JSON.stringify({ PlantData: { Upkeep: 50 }, PlaceData: { Radius: 0.5 } }));
    expect(시뮬(유지입력('빌드 데이터:PlantData'), { 경로, 글: 글(유지입력('빌드 데이터:PlantData')) })).not.toHaveProperty('틀림');
    expect(시뮬(유지입력('빌드 데이터:없는타입'), { 경로, 글: 글(유지입력('빌드 데이터:없는타입')) })).toMatchObject({ 틀림: expect.any(String) });
  });

  it('캐릭터 근거는 빌드 데이터에 그 이름의 타입이 있고 걷기속도가 그 타입의 값일 때만 받는다 — 빌드 데이터 근거는 판에서 잰 걷기속도로 안 덮여 지어낸 값을 막아야 한다', () => {
    const 캐입력 = (근거: string, 걷기속도 = 8) => 입력({ 캐릭터: { 자리: [5, 1], 걷기속도, 근거 } });
    writeFileSync(join(자료, 'game-build-data.json'), JSON.stringify({ PlayerData: { CatfyData: { WalkSpeed: 8 } }, PlaceData: { Radius: 0.5 } }));
    const 경로 = join(자료, 'game-calc', '캐.json');
    const 글 = (x: Record<string, unknown>) => (writeFileSync(경로, JSON.stringify(x)), JSON.stringify(x));
    const 돌림 = (x: Record<string, unknown>) => 시뮬(x, { 경로, 글: 글(x) });
    expect(돌림(캐입력('빌드 데이터:CatfyData'))).not.toHaveProperty('틀림');
    expect(돌림(캐입력('빌드 데이터:없는타입'))).toMatchObject({ 틀림: expect.stringContaining('캐릭터 근거') });
    expect(돌림(캐입력('빌드 데이터:Speed'))).toMatchObject({ 틀림: expect.stringContaining('캐릭터 근거') });
    expect(돌림(캐입력('빌드 데이터:CatfyData', 20))).toMatchObject({ 틀림: expect.stringContaining('걷기속도 20') });
  });

  it('판에서 깬 적이 있는 곳의 진 시뮬 줄은 시뮬불가가 아니라 「값을 다시 재라」를 맞추기 판의 이유로 단다(16102 첫 맵)', () => {
    const 결과 = { 주소: '/결과', 깸: '승리', 짐: '패배' };
    const 짐 = 계산줄('가', 입력({ 지킬것: { 체력: 4, 자리: [10, 0] }, 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 0, 사거리: 3, 공격력: 1, 간격: 2 }] }] }));
    const 들 = [곳줄({ 결과 }), 계획줄, 짐];
    expect(막기(계획, 들, 자료, [])).toMatchObject({ 따라갈: { 맞추기판: expect.stringContaining('맞추기 판 기록으로 재현') } });
    writeFileSync(join(자료, 'game-play', '20261127000000000-판.json'), JSON.stringify({ 값기록: { 계획: 'trial:가', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, 끝글: [{ 주소: '/결과', 경로: '', 글: '승리' }] }));
    expect(막기(계획, 들, 자료, [])).toMatchObject({ 따라갈: { 맞추기판: expect.stringContaining('1판 깬 적이 있다') } });
  });

  it('맞추기 판은 깬 것만 곳마다 판 수(10판 상한)에 센다 — 깸이 판 수보다 많지 않게', () => {
    const 결과 = { 주소: '/결과', 깸: '승리', 짐: '패배' };
    const 판 = (이름: string, 글: string, 맞추기?: string) => writeFileSync(join(자료, 'game-play', `${이름}.json`), JSON.stringify({ 값기록: { 계획: 'trial:가', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, 끝글: [{ 주소: '/결과', 경로: '', 글 }], ...(맞추기 === undefined ? {} : { 따라감: { 행동기록: [], 다시계산: [], 맞추기판: 맞추기 } }) }));
    판('20261128000000000-판', '패배');
    판('20261128000100000-판', '패배', '이기는 안 없음');
    판('20261128000200000-판', '승리', '재현 어긋남');
    expect(곳셈([곳줄({ 결과 }), 계획줄] as never, 판기록들(자료)).find((x) => x.열쇠 === 곳)).toMatchObject({ 판: 2, 깸: 1 });
  });

  it('판에 못 들어간 계획 판(행동기록이 비고 값이 한 번도 안 움직임)은 마지막 판으로 안 쳐 그 곳을 잠그지 않는다(16100 첫 맵 · 둘째 맵)', async () => {
    const c = 계산줄('가', 입력());
    지도쓰기([곳줄(), 계획줄, c]);
    판쓰기('20261128000000000-판', [{ 초: 0, 행동: '놓기', 대상: '탑', 자리: [5, 1], 도착초: 0, 끝초: 1.5 }], { 'calc:가': JSON.stringify(c.learned!.data) });
    const 다시 = 계산줄('가', 입력());
    판쓰기('20261128000100000-정책판', [], { 'calc:가': JSON.stringify(다시.learned!.data) }, null, 1);
    expect(막기(계획, [곳줄(), 계획줄, 다시], 자료, await 기록들())).toHaveProperty('기대');
  });

});

describe('시뮬불가 — 실제로 한 번은 해 보고, 다른 맵을 다 돈 뒤 한 번 다시 본다', () => {
  const 결과 = { 주소: '/결과', 깸: '승리', 짐: '패배' };
  const 불가곳 = (짐: 줄, 다시봄?: true) => 곳줄({ 결과, 시뮬불가: { 계산: 짐.key, 웨이브: '1웨이브', 모자람: '초당 피해 3 모자람', ...(다시봄 ? { 다시봄 } : {}) } });

  it('적는 명령은 그 곳의 진 시뮬 줄을 가리켜야 받는다', () => {
    const 짐 = 계산줄('가', 입력({ 지킬것: { 체력: 4, 자리: [10, 0] }, 설치물종류: [{ 이름: '탑', 레벨: [{ 값: 0, 사거리: 3, 공격력: 1, 간격: 2 }] }] }));
    const 이김 = 계산줄('나', 입력());
    const 찾기 = (k: string) => [짐, 이김].find((x) => x.key === k) as never;
    expect(시뮬불가검사(곳, 불가곳(짐).learned!.data, 찾기)).toBeNull();
    expect(시뮬불가검사(곳, 불가곳(짐).learned!.data, 찾기, 2)).toContain('판에서 2판 깬 적이 있다');
    expect(시뮬불가검사(곳, 불가곳(이김).learned!.data, 찾기)).toContain('이기는 안이 있다');
    expect(시뮬불가검사('stage:다른', 불가곳(짐).learned!.data, 찾기)).toContain('시뮬 CALC 줄이 아니다');
    expect(시뮬불가검사(곳, { 시뮬불가: { 계산: 'calc:가' } }, 찾기)).toContain('data.시뮬불가 는');
    expect(시뮬불가검사(곳, { 끝웨이브: { 수: 6 } }, 찾기)).toContain('data.끝웨이브');
  });

  it('한 번도 안 해 본 시뮬불가 곳은 막지 않고 남은 것으로 센다 — 해 봤으면 다른 깰 곳이 남았을 때 막고, 다 돌았으면 다시 시뮬 남은 곳으로 열고, 다시봄이면 닫는다', () => {
    const 짐 = 계산줄('가', 입력({ 지킬것: { 체력: 4, 자리: [10, 0] } }));
    const 다른 = 줄('STAGE', 'stage:다른', { 결과 });
    const 들 = [불가곳(짐), 다른, 계획줄, 짐];
    // 시뮬이 틀렸으면 실제 판이 아니고는 고칠 자료가 안 들어온다(리서치 제안 4)
    expect(남은깰곳(들 as never, [])).toEqual(['아직 못 깬 곳 1(stage:다른 0판)', expect.stringContaining('시뮬레이션상 불가인데 실제로 한 번도 안 해 본 곳 1(stage:시험)')]);
    expect(놀이막기({ 곳, 쓸것: ['calc:가', `${곳}#적`] }, 들 as never, [])).toBeNull();
    // 맞추기 판에서 진 판도 해 본 판이다
    const 진판 = [{ 이름: '20261128000000000-판', 값기록: { 계획: 'trial:가', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, 끝글: [{ 주소: '/결과', 경로: '', 글: '패배' }], 따라감: { 행동기록: [], 다시계산: [], 맞추기판: '이기는 안 없음' } }];
    expect(곳셈(들 as never, 진판).find((x) => x.열쇠 === 곳)).toMatchObject({ 판: 0, 놀이: 1 });
    expect(남은깰곳(들 as never, 진판)).toEqual(['아직 못 깬 곳 1(stage:다른 0판)']);
    expect(놀이막기({ 곳, 쓸것: ['calc:가'] }, 들 as never, 진판)).toContain('다른 맵을 다 돈 뒤에');
    const 깬다른 = 줄('STAGE', 'stage:다른', { 결과, 상태: '못깸', 까닭: 'ㄱ' });
    const 다돎 = [불가곳(짐), 깬다른, 계획줄, 짐];
    expect(남은깰곳(다돎 as never, 진판)).toEqual([expect.stringContaining('다시 시뮬 남은 곳 1(stage:시험)')]);
    expect(놀이막기({ 곳, 쓸것: ['calc:가', `${곳}#적`] }, 다돎 as never, 진판)).toBeNull();
    const 닫음 = [불가곳(짐, true), 깬다른, 계획줄, 짐];
    expect(남은깰곳(닫음 as never, 진판)).toEqual([]);
    expect(놀이막기({ 곳, 쓸것: ['calc:가'] }, 닫음 as never, 진판)).toContain('다시 시뮬해도');
    expect(남은깰곳(닫음 as never, [])).toEqual([expect.stringContaining('실제로 한 번도 안 해 본 곳 1(stage:시험)')]);
    // 결과 없이 끝난 맞추기 판도 해 본 판이다 — 맞추기 판 2판을 다 쓴 곳이 끝 조건에 영영 남지 않게
    const 결과없는 = [0, 1].map((i) => ({ 이름: `2026112800000${i}000-판`, 값기록: { 계획: 'trial:가', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, 따라감: { 행동기록: [], 다시계산: [], 맞추기판: '이기는 안 없음', 나감: {} } }));
    expect(곳셈(닫음 as never, 결과없는).find((x) => x.열쇠 === 곳)).toMatchObject({ 놀이: 0, 시도: 2 });
    expect(남은깰곳(닫음 as never, 결과없는)).toEqual([]);
    expect(곳글(곳셈(닫음 as never, []).find((x) => x.열쇠 === 곳)!)).toBe('stage:시험 시뮬레이션상 불가(1웨이브 · 초당 피해 3 모자람 · 다시 봐도 불가)');
  });

  it('열 판을 해 보고 시뮬불가로 넘긴 곳은 다시 시뮬 남은 곳으로 열린다', () => {
    const 짐 = 계산줄('가', 입력({ 지킬것: { 체력: 4, 자리: [10, 0] } }));
    const 판들 = Array.from({ length: 10 }, (_, i) => ({ 이름: `2026112800000${i}000-판`, 값기록: { 계획: 'trial:가', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, 끝글: [{ 주소: '/결과', 경로: '', 글: '패배' }] }));
    const 들 = [불가곳(짐), 줄('STAGE', 'stage:다른', { 결과, 상태: '못깸', 까닭: 'ㄱ' }), 계획줄, 짐];
    expect(곳셈(들 as never, 판들).find((x) => x.열쇠 === 곳)).toMatchObject({ 판: 10, 깸: 0 });
    expect(남은깰곳(들 as never, 판들)).toEqual([expect.stringContaining('다시 시뮬 남은 곳 1(stage:시험)')]);
  });
});

describe('다른 장면의 맵 좌표를 쓴 입력', () => {
  const 둘째 = 'stage:둘째';
  const 장면들 = (첫: string, 둘: string) => [곳줄({ 장면: 첫 }), 줄('STAGE', 둘째, { 장면: 둘 }), 계획줄];
  const 계산 = (덧: Record<string, unknown> = {}) => {
    const x = 입력(덧);
    const 글 = JSON.stringify(x);
    const 경로 = join(자료, 'game-calc', '가.json');
    writeFileSync(경로, 글);
    return 시뮬(x, { 경로, 글 });
  };

  it('다른 장면 곳의 계산 줄 입력과 지킬것 자리 · 길이 같으면 계산기가 막고, 같은 장면 · 맵같음 이유 · 다른 좌표면 받는다(#16192 유적지 2 가 유적지 1 좌표로 처치 0)', () => {
    const 둘째줄 = 계산줄('둘째', 입력({ 곳: 둘째 }));
    지도쓰기([...장면들('Map1', 'Map2'), 둘째줄]);
    expect(계산()).toMatchObject({ 틀림: expect.stringContaining(`다른 장면(Map2)의 곳 stage:둘째 계산 줄 ${둘째줄.key} 의 입력 game-calc/둘째.json 과 같다`) });
    expect(계산({ 맵같음: '같은 배치를 낮 · 밤 장면으로 나눈 맵이다' })).not.toHaveProperty('틀림');
    지도쓰기([...장면들('Map1', 'Map1'), 둘째줄]);
    expect(계산()).not.toHaveProperty('틀림');
    지도쓰기([...장면들('Map1', 'Map2'), 계산줄('둘째', 입력({ 곳: 둘째, 길: { 가: [[0, 2], [10, 2]] } }))]);
    expect(계산()).not.toHaveProperty('틀림');
  });

  it('지도에 안 올라간 파일(옛 초안 · 버린 작전)은 안 본다', () => {
    writeFileSync(join(자료, 'game-calc', '둘째-옛.json'), JSON.stringify(입력({ 곳: 둘째 })));
    지도쓰기(장면들('Map1', 'Map2'));
    expect(계산()).not.toHaveProperty('틀림');
  });

  it('계산 줄을 낸 뒤 다른 장면 계산 줄과 좌표가 같아졌으면 플레이 전 검사가 막고, 이어 부르는 플레이는 안 막는다', () => {
    const 들 = [...장면들('Map1', 'Map2'), 계산줄('가', 입력()), 계산줄('둘째', 입력({ 곳: 둘째 }))];
    expect(막기(계획, 들, 자료, [])).toMatchObject({ 막음: expect.stringContaining('다른 장면(Map2)') });
    expect(시뮬막기(계획, 들 as never, 자료, [], true)).not.toHaveProperty('막음');
  });
});
