// 끝까지 넘긴 맵이라도 출현기가 부르는 프리팹 가운데 안 본 것이 있으면 웨이브 넘기기를 한 번 더 여는지 본다
import { describe, expect, it } from 'vitest';

import { 열림조건 } from './authoring-game-info.js';
import { type 펼친파일, 안본프리팹 } from './authoring-game-info-unseen.js';
import type { 판기록 } from './authoring-learn-check.js';

describe('안본프리팹', () => {
  const 출현기: 펼친파일 = { 종류: 'SpawnerA@SceneX', 장면: 'SceneX', 칸: { 'SpawnerA.Count': 3, 'SpawnerA.Waves[0]': 'WaveA (Game.Config.WaveData)', 'SpawnerA.Waves[0].Spawns[0]': 'SpawnA (Game.Config.SpawnData)' } };
  const 빌드 = {
    WaveData: { WaveA: { Spawns: [{ m_PathID: 1, 이름: 'SpawnData/SpawnA' }, { m_PathID: 2, 이름: 'SpawnData/SpawnB' }], Boss: { m_PathID: 3, 이름: 'GameObject/Hero Boss 2' }, Next: { 이름: 'WaveData/WaveA' } } },
    SpawnData: { SpawnA: { Unit: { 이름: 'GameObject/Walker' } }, 'SpawnB#77': { Unit: { 이름: 'GameObject/Runner' } } },
  };

  it('출현기 참조에서 빌드 데이터 참조를 따라가 모은 프리팹 가운데 값 파일 종류와 안 맞는 것만 돌려준다', () => {
    const 본것: 펼친파일[] = [{ 종류: 'Walker', 장면: 'SceneX', 칸: {} }];
    expect(안본프리팹([출현기, ...본것], 빌드, ['SpawnerA'], 'SceneX')).toEqual(['Hero Boss 2', 'Runner']);
  });

  it('값 파일 종류의 장면 꼬리 · (Clone) · [0] 순번은 떼고 비교한다', () => {
    const 본것: 펼친파일[] = [{ 종류: 'Walker(Clone)@SceneX', 장면: 'SceneX', 칸: {} }, { 종류: 'Runner[0]', 장면: 'SceneX', 칸: {} }, { 종류: 'Hero Boss 2', 장면: 'SceneY', 칸: {} }];
    expect(안본프리팹([출현기, ...본것], 빌드, ['SpawnerA'], 'SceneX')).toEqual([]);
  });

  it('다른 장면의 출현기 값 파일 · 출현기가 아닌 오브젝트의 참조에서는 시작하지 않는다', () => {
    expect(안본프리팹([출현기], 빌드, ['SpawnerA'], 'SceneY')).toEqual([]);
    expect(안본프리팹([출현기], 빌드, ['/Pool/Other'], 'SceneX')).toEqual([]);
    expect(안본프리팹([{ ...출현기, 종류: 'SpawnerA' }], 빌드, ['SpawnerA'], 'SceneX')).toEqual(['Hero Boss 2', 'Runner', 'Walker']);
    expect(안본프리팹([{ ...출현기, 장면: null }], 빌드, ['SpawnerA'], 'SceneX')).toEqual(['Hero Boss 2', 'Runner', 'Walker']);
  });

  it('출현기 값 파일이 프리팹을 바로 가리키면 그 프리팹도 센다', () => {
    const 바로: 펼친파일 = { 종류: 'SpawnerA@SceneX', 장면: 'SceneX', 칸: { 'SpawnerA.BossPrefab': 'Hero (UnityEngine.GameObject)' } };
    expect(안본프리팹([바로], {}, ['SpawnerA'], 'SceneX')).toEqual(['Hero']);
  });

  it('같은 이름 애셋은 참조의 m_PathID 로 고른다', () => {
    const 두개 = { WaveData: { WaveA: { Spawns: [{ m_PathID: 20, 이름: 'SpawnData/Spawn' }] } }, SpawnData: { 'Spawn#10': { Unit: { 이름: 'GameObject/Walker' } }, 'Spawn#20': { Unit: { 이름: 'GameObject/Hero' } } } };
    expect(안본프리팹([출현기], 두개, ['SpawnerA'], 'SceneX')).toEqual(['Hero']);
  });
});

describe('열림조건 · 안 본 프리팹', () => {
  const 곳줄 = { kind: 'STAGE', key: 'stage:둘째', name: 's', line: '', learned: { text: 'ㄱ', belief: 'SEEN', data: { 상태: '가봄', 장면: 'S', 결과: { 주소: 'ResultText', 깸: '승 리', 짐: '패 배' }, 끝웨이브: { 수: 3, 출처: '빌드 데이터' } } } };
  const 계획줄 = { kind: 'TRIAL', key: 'trial:둘째', name: 't', line: '', learned: { text: 'ㄱ', belief: 'SEEN', data: { 곳: 'stage:둘째' } } };
  const 줄들 = [곳줄, 계획줄] as never;
  const 끝까지 = (n: number, 다시넘김?: string[]): 판기록 => ({ 이름: `2026112607000000${n}-정보모으기`, 값: { 정보모으기: { 곳: 'stage:둘째', 단계: 3, 끝까지: true, ...(다시넘김 === undefined ? {} : { 다시넘김 }) } }, 치트: true });
  const 깬판: 판기록 = { 이름: '20261127000000099-판', 값기록: { 계획: 'trial:둘째', 볼값: [], 간격ms: 2000, 때: [], 어긋남: null, 화면다름: [] }, 끝글: [{ 주소: 'ResultText', 경로: '/Canvas/ResultText', 글: '승 리' }] };
  const 있음 = (): boolean => true;
  const 남음 = (): string[] => ['Walker', 'Hero'];

  it('끝까지 넘겼거나 깬 맵이어도 출현기가 부르는 프리팹 가운데 안 본 것이 있으면 처음부터 다시 넘기게 연다', () => {
    expect(열림조건(줄들, [끝까지(1)], 'stage:둘째', 있음, 남음)).toEqual({ 열림: true, 끝웨이브: 3, 안본: ['Walker', 'Hero'] });
    expect(열림조건(줄들, [깬판], 'stage:둘째', 있음, 남음)).toEqual({ 열림: true, 끝웨이브: 3, 안본: ['Walker', 'Hero'] });
  });

  it('다 봤으면 지금처럼 닫는다', () => {
    expect(열림조건(줄들, [끝까지(1)], 'stage:둘째', 있음, () => [])).toEqual({ 열림: false, 까닭: expect.stringContaining('맵마다 한 번') });
  });

  it('한 번 더 넘겨 끝까지 간 기록이 있으면 안 본 프리팹이 남아도 닫고 남은 이름을 안펼침 이유로 옮기게 알린다', () => {
    expect(열림조건(줄들, [끝까지(1), 끝까지(2)], 'stage:둘째', 있음, 남음)).toMatchObject({ 열림: true });
    expect(열림조건(줄들, [깬판, 끝까지(1, ['Walker'])], 'stage:둘째', 있음, 남음)).toMatchObject({ 열림: false });
    const r = 열림조건(줄들, [끝까지(1), 끝까지(2, ['Walker', 'Hero'])], 'stage:둘째', 있음, 남음);
    expect(r).toEqual({ 열림: false, 까닭: expect.stringContaining('다시 넘겼는데도 안 본 프리팹 2건(Walker · Hero)') });
    expect(r).toEqual({ 열림: false, 까닭: expect.stringContaining('data.안펼침') });
  });
});
