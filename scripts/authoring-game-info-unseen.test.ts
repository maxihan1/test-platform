// 끝까지 넘긴 맵이라도 출현기가 부르는 프리팹 가운데 안 본 것이 있으면 웨이브 넘기기를 한 번 더 여는지 본다
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { 열림조건 } from './authoring-game-info.js';
import { type 펼친파일, 기다릴안본, 다시넘김기다리기, 다시넘김단계상한초, 더기다릴까, 안본프리팹, 웨이브데이터있나 } from './authoring-game-info-unseen.js';
import type { 판기록 } from './authoring-learn-check.js';
import { 끝조건남은것, 남은목록글, 정리남은것 } from './authoring-learn-left.js';
import { 지금지도 } from './authoring-game-find.js';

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

describe('웨이브데이터있나', () => {
  it('참조 표기 칸과 그 아래 칸이 있거나 웨이브 넘기기가 남긴 파일(진행만)이면 있다 · 숫자 칸만 있는 손 펼치기 파일은 없다', () => {
    const 참조: 펼친파일 = { 종류: 'SpawnerA@SceneX', 장면: 'SceneX', 칸: { 'SpawnerA.Waves[0]': 'WaveA (Game.WaveData)', 'SpawnerA.Waves[0].Count': 2 } };
    const 숫자만: 펼친파일 = { 종류: 'SpawnerA@SceneX', 장면: 'SceneX', 칸: { 'SpawnerA.Waves[0].Count': 2 } };
    expect(웨이브데이터있나([참조], ['SpawnerA'], 'SceneX')).toBe(true);
    expect(웨이브데이터있나([숫자만], ['SpawnerA'], 'SceneX')).toBe(false);
    expect(웨이브데이터있나([{ ...숫자만, 진행만: true }], ['SpawnerA'], 'SceneX')).toBe(true);
    expect(웨이브데이터있나([참조], ['/Pool/Walker'], 'SceneX')).toBe(false);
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
    expect(열림조건(줄들, [끝까지(1)], 'stage:둘째', 있음, 남음)).toEqual({ 열림: true, 끝웨이브: 3, 장면: 'S', 안본: ['Walker', 'Hero'] });
    expect(열림조건(줄들, [깬판], 'stage:둘째', 있음, 남음)).toEqual({ 열림: true, 끝웨이브: 3, 장면: 'S', 안본: ['Walker', 'Hero'] });
  });

  it('다 봤으면 지금처럼 닫는다', () => {
    expect(열림조건(줄들, [끝까지(1)], 'stage:둘째', 있음, () => [])).toEqual({ 열림: false, 까닭: expect.stringContaining('맵마다 한 번') });
  });

  it('한 번 더 넘겨 끝까지 간 기록이 있으면 안 본 프리팹이 남아도 닫고 남은 이름을 안펼침 이유로 옮기게 알린다', () => {
    expect(열림조건(줄들, [끝까지(1), 끝까지(2)], 'stage:둘째', 있음, 남음)).toMatchObject({ 열림: true });
    expect(열림조건(줄들, [깬판, 끝까지(1, ['Hero', 'Walker'])], 'stage:둘째', 있음, 남음)).toMatchObject({ 열림: false });
    const r = 열림조건(줄들, [끝까지(1), 끝까지(2, ['Walker', 'Hero'])], 'stage:둘째', 있음, 남음);
    expect(r).toEqual({ 열림: false, 까닭: expect.stringContaining('다시 넘겼는데도 안 본 프리팹 2건(Walker · Hero)') });
    expect(r).toEqual({ 열림: false, 까닭: expect.stringContaining('data.안펼침') });
  });

  it('마지막으로 다시 넘긴 기록에서 일부라도 펼쳤으면 남은 것으로 한 번 더 연다 · 그다음 다시 넘기기에서 펼친 것이 없으면 닫는다 · 새 값 파일 참조로 처음 나온 것이 있어도 연다', () => {
    const 진전 = [끝까지(1), 끝까지(2, ['Walker', 'Hero', 'Runner'])];
    expect(열림조건(줄들, 진전, 'stage:둘째', 있음, 남음)).toEqual({ 열림: true, 끝웨이브: 3, 장면: 'S', 안본: ['Walker', 'Hero'] });
    expect(열림조건(줄들, [끝까지(1), 끝까지(2, ['Walker'])], 'stage:둘째', 있음, 남음)).toEqual({ 열림: true, 끝웨이브: 3, 장면: 'S', 안본: ['Walker', 'Hero'] });
    const r = 열림조건(줄들, [...진전, 끝까지(3, ['Walker', 'Hero'])], 'stage:둘째', 있음, 남음);
    expect(r).toEqual({ 열림: false, 까닭: expect.stringContaining('다시 넘겼는데도 안 본 프리팹 2건(Walker · Hero)') });
  });
});

describe('더기다릴까 · 다시 넘길 때 한 웨이브', () => {
  const 나온 = (첫초: Record<string, number>, 센때: { 초: number; 수: Record<string, number> }[]) => ({ 처음: { '/Pool': 1 }, 첫초, 센때 });
  const 전부 = ['Walker', 'Runner', 'Hero'];
  const 안본 = ['Runner', 'Hero'];

  it('출현기 프리팹이 계속 나오는 동안은 기다리고, 같은 종류를 몇 초 간격으로 연달아 내도 늚으로 본다', () => {
    const 걷기 = 나온({ Walker: 2 }, [{ 초: 2, 수: { Walker: 1 } }, { 초: 5, 수: { Walker: 2 } }, { 초: 8, 수: { Walker: 3 } }]);
    expect(더기다릴까(걷기, 전부, 안본, 0, 15)).toBe(true);
    expect(더기다릴까(걷기, 전부, 안본, 0, 19)).toBe(false);
  });

  it('출현기 프리팹이 아닌 것(탄환 · 효과)이 늘어도 기다림을 늘리지 않는다', () => {
    const 탄환 = 나온({ Walker: 2 }, [{ 초: 2, 수: { Walker: 1 } }, { 초: 15, 수: { Walker: 1, Bullet: 4 } }]);
    expect(더기다릴까(탄환, 전부, 안본, 0, 16)).toBe(false);
  });

  it('이 단계에서 아직 아무것도 안 나왔으면 웨이브 시작 지연은 기다리되 30초에서 그친다', () => {
    expect(더기다릴까(나온({}, [{ 초: 20, 수: {} }]), 전부, 안본, 0, 20)).toBe(true);
    expect(더기다릴까(나온({ Walker: 2 }, [{ 초: 2, 수: { Walker: 1 } }]), 전부, 안본, 10, 39)).toBe(true);
    expect(더기다릴까(나온({}, [{ 초: 30, 수: {} }]), 전부, 안본, 0, 30)).toBe(false);
  });

  it('안 본 것을 다 봤거나 · 단계 상한에 닿으면 그친다', () => {
    expect(더기다릴까(나온({ Runner: 3, 'Hero(Clone)': 4 }, [{ 초: 4, 수: { Runner: 1, 'Hero(Clone)': 1 } }]), 전부, 안본, 0, 5)).toBe(false);
    expect(더기다릴까(나온({}, []), 전부, 안본, 0, 다시넘김단계상한초)).toBe(false);
    expect(더기다릴까(null, 전부, 안본, 0, 6)).toBe(false);
  });

  it('멈춘 채 펼친 종류는 기다릴 대상에서 뺀다', () => {
    expect(기다릴안본(['Runner', 'Hero'], ['Hero(Clone)'])).toEqual(['Runner']);
  });

  it('기다리는 동안 치우기 간격마다 한 바퀴 센 뒤 앞 call 로 치우고, 출현이 그치면 그친다', async () => {
    let 지금 = 0;
    const 센때: { 초: number; 수: Record<string, number> }[] = [];
    const 차례: string[] = [];
    vi.useFakeTimers();
    vi.setSystemTime(0);
    const 일 = 다시넘김기다리기({
      나온: () => 나온({ Walker: 1 }, 센때), 전부, 안본, 시작: 0, 단계시작: 0, 마감: 1_000_000,
      판중: async () => {
        지금 = Date.now();
        if (지금 <= 12_000) 센때.push({ 초: 지금 / 1000, 수: { Walker: 지금 / 1000 + 1 } });
        return true;
      },
      한바퀴: async () => { 차례.push(`셈${Date.now() / 1000}`); },
      치우기: async () => { 차례.push(`치움${Date.now() / 1000}`); },
      간격ms: 1_000, 치우기간격ms: 5_000,
    });
    await vi.runAllTimersAsync();
    await 일;
    vi.useRealTimers();
    expect(차례.slice(0, 4)).toEqual(['셈5', '치움5', '셈10', '치움10']);
    expect(지금).toBeGreaterThanOrEqual(21_000);
    expect(지금).toBeLessThan(23_000);
  });

  it('판이 끝났으면 바로 그친다', async () => {
    let 물음 = 0;
    await 다시넘김기다리기({ 나온: () => 나온({}, []), 전부, 안본, 시작: 0, 단계시작: Date.now(), 마감: Date.now() + 60_000, 판중: async () => { 물음 += 1; return false; }, 한바퀴: async () => {}, 치우기: null, 간격ms: 1_000, 치우기간격ms: 5_000 });
    expect(물음).toBe(1);
  });
});

describe('남은 일 목록 · 다시 넘길 맵', () => {
  let 자료 = '';
  beforeEach(() => {
    자료 = mkdtempSync(join(tmpdir(), 'game-reopen-'));
  });
  afterEach(() => rmSync(자료, { recursive: true, force: true }));
  const 쓰기 = (이름: string, 글: string) => writeFileSync(join(자료, 이름), 글);
  const 지도 = (안펼침: object) => ['# 게임 지도', '',
    '## STAGE (STAGE) — 1개', `- stage:둘째 · 둘째 · 배움 ${JSON.stringify({ text: '둘째 맵', belief: 'SEEN', data: { 상태: '가봄', 장면: 'SceneX', 끝웨이브: { 수: 3, 출처: '빌드 데이터' } } })}`,
    '## PROBE (PROBE) — 1개', `- probe:펼치기 · 펼치기 · 배움 ${JSON.stringify({ text: '펼치기', belief: 'SEEN', data: { 안펼침 } })}`].join('\n');
  const 모음 = (이름: string, 덧: object = {}) => 쓰기(`game-play/${이름}-정보모으기.json`, JSON.stringify({
    함수: '정보모으기', 인자: [자료, 'stage:둘째', '--wave', '/Root/SpawnerA|SpawnerA.Wave', '--call', '/Root/SpawnerA|SpawnerA.Skip'], 값: { 정보모으기: { 곳: 'stage:둘째', 단계: 3, 끝까지: true, ...덧 } }, 치트: true,
  }));
  const 자료만들기 = () => {
    mkdirSync(join(자료, 'game-props'));
    mkdirSync(join(자료, 'game-play'));
    쓰기('game-props/SpawnerA@SceneX.json', JSON.stringify({ 종류: 'SpawnerA@SceneX', 장면: 'SceneX', 진행만: true, 칸: { 'SpawnerA.Waves[0]': 'WaveA (Game.WaveData)', 'SpawnerA.Waves[0].Count': 2 } }));
    쓰기('game-props/Walker.json', JSON.stringify({ 종류: 'Walker', 장면: 'SceneX', 칸: { 'Walker.Speed': 1 } }));
    쓰기('game-types.txt', 'WaveData Count:int\nUnitStats Hp:int\n');
    쓰기('game-build-data.json', JSON.stringify({ WaveData: { WaveA: { Count: 2, Units: [{ 이름: 'GameObject/Walker' }, { 이름: 'GameObject/Runner' }, { 이름: 'GameObject/Hero' }] } }, UnitStats: { RunnerStats: { Hp: 3 }, HeroStats: { Hp: 9 } } }));
    쓰기('game-map.txt', 지도({ 'UnitStats/Runner*': '넘기기 명령이 끝까지 넘긴 맵을 다시 안 연다', 'UnitStats/Hero*': '넘기기 명령이 끝까지 넘긴 맵을 다시 안 연다' }));
  };

  it('끝까지 넘긴 맵에 안 본 프리팹이 남았으면 안펼침 이유와 상관없이 다시 넘길 맵으로 띄운다', () => {
    자료만들기();
    모음('20261202010000000');
    const 글 = 남은목록글(자료);
    expect(글).toContain('# 안 펼친 빌드 데이터 0');
    expect(글).toContain('# 다시 넘길 맵 1');
    expect(글).toContain('stage:둘째 는 출현기가 부르는 프리팹 2건(Hero · Runner)을 아직 못 봤다');
    expect(정리남은것(자료).join('\n')).toContain('다시 넘길 맵 1(stage:둘째)');
    // 게임플레이는 웨이브 넘기기를 거절하니 끝 조건에 다시 넘길 맵을 안 남긴다
    expect(끝조건남은것(자료, true, 지금지도(자료)!, Date.now()).join('\n')).not.toContain('다시 넘길 맵');
  });

  it('진행만 표시 없는 손 펼치기 출현기 파일이어도 웨이브 데이터 참조 칸이 있으면 펼치기만이 아니라 다시 넘길 맵이다', () => {
    자료만들기();
    쓰기('game-props/SpawnerA@SceneX.json', JSON.stringify({ 종류: 'SpawnerA@SceneX', 장면: 'SceneX', 칸: { 'SpawnerA.Waves[0]': 'WaveA (Game.WaveData)', 'SpawnerA.Waves[0].Count': 2 } }));
    모음('20261202010000000');
    expect(남은목록글(자료)).toContain('# 다시 넘길 맵 1');
  });

  it('웨이브 데이터 참조 칸이 빈 출현기 파일(목록 원소를 못 읽음)은 여전히 펼치기만이라 다시 넘길 맵이 아니다', () => {
    자료만들기();
    쓰기('game-props/SpawnerA@SceneX.json', JSON.stringify({ 종류: 'SpawnerA@SceneX', 장면: 'SceneX', 칸: { 'SpawnerA.Delay': 1 }, 목록칸: ['SpawnerA.Waves — 원소 [i] 를 못 읽음'] }));
    모음('20261202010000000');
    expect(남은목록글(자료)).toContain('# 다시 넘길 맵 0');
  });

  it('다시 넘겨 끝까지 간 기록이 생기면 목록에서 사라진다', () => {
    자료만들기();
    모음('20261202010000000');
    모음('20261202020000000', { 다시넘김: ['Hero', 'Runner'] });
    expect(남은목록글(자료)).toContain('# 다시 넘길 맵 0');
    expect(정리남은것(자료).join('\n')).not.toContain('다시 넘길 맵');
  });
});
