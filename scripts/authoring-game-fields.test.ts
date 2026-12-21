// 값 파일 필드 점검 — 숫자 칸마다 지도 줄 · 대봄 · 안옮김 · 빌드 데이터 펼침 · 속성 규칙 · 값 파일 통째 대봄 · 게임플레이 끝 조건
import { mkdirSync, mkdtempSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Game } from 'control-cli';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

import { 종류표읽기 } from './authoring-game-bundles.js';
import { 꺼진채남음, 빌드인스턴스, 속성빠짐, 안펼친데이터, 필드빠짐 } from './authoring-game-fields.js';
import { 펼쳐읽기 } from './authoring-game-props.js';
import { 값파일들, 지금원소거절 } from './authoring-game-values.js';
import { 지도읽기 } from './authoring-game-find.js';
import { type 판기록 } from './authoring-learn-check.js';
import { 대봄검사, 대봄판수 } from './authoring-learn-confirm.js';
import { 끝조건남은것, 남은목록글 } from './authoring-learn-left.js';

let 자료 = '';
beforeEach(() => {
  자료 = mkdtempSync(join(tmpdir(), 'game-fields-'));
});
afterEach(() => rmSync(자료, { recursive: true, force: true }));

const 쓰기 = (이름: string, 글: string) => writeFileSync(join(자료, 이름), 글);
const 지도글 = (줄들: [kind: string, key: string, learned: object][]) =>
  ['# 게임 지도', '', ...[...new Set(줄들.map((x) => x[0]))].flatMap((k) => [`## ${k} (${k}) — 1개`, ...줄들.filter((x) => x[0] === k).map(([, key, l]) => `- ${key} · ${key.split(':')[1]} · 배움 ${JSON.stringify(l)}`)])].join('\n');
const 영웅: 판기록 = { 이름: '값파일 Hero.json', 값파일: { 종류: 'Hero', 칸: { 'Stats.Speed': 5, 'Stats.Range': 2.5, 'Stats.Name': '용사', 'Stats.Ui': 0.5 } } };

describe('필드빠짐', () => {
  it('숫자 칸마다 값 줄의 같은 이름 칸 · 안옮김칸 · 대봄 자리를 본다 — 글 칸은 안 본다', () => {
    const 지도 = (data: object) => 지도읽기(지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data }]])).줄들;
    expect(필드빠짐(지도({ 'Stats.Speed': 5 }), [영웅])).toEqual(['Hero.Stats.Range', 'Hero.Stats.Ui']);
    expect(필드빠짐(지도({ 'Stats.Speed': 5, 'Stats.Range': 2.5, 안옮김칸: { 'Stats.Ui': '화면 배치 값' } }), [영웅])).toEqual([]);
    expect(필드빠짐(지도({ 안옮김: '연출 상수뿐' }), [영웅])).toEqual([]);
    expect(필드빠짐(지도({ 안옮김: '판 기록이 game-play 에 없어 다시 읽을 수 없다' }), [영웅])).toEqual(['Hero.Stats.Speed', 'Hero.Stats.Range', 'Hero.Stats.Ui']);
    const 대봄줄 = 지도읽기(지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data: { 'Stats.Speed': 5, 대봄: { 값: { 값파일: 'Hero', 칸: 'Stats.Range' }, 기대: [{ 값: 2.5 }] } } }], ['RULE', 'rule:속도', { text: 'ㄱ', belief: 'SEEN', data: { 대봄: { 값: { 값파일: 'Hero', 칸: 'Stats.Ui' }, 기대: [{ 값: 0.5 }] } } }]])).줄들;
    expect(필드빠짐(대봄줄, [영웅])).toEqual([]);
  });

  it('장면별 값 파일(<종류>@<장면>)은 그 장면 이름을 적은 줄만 덮는다 — 다른 맵 줄의 같은 칸으로 안 덮인다', () => {
    const 맵 = (장면: string, 마리: number): 판기록 => ({ 이름: `값파일 MonsterSpawner@${장면}.json`, 값파일: { 종류: `MonsterSpawner@${장면}`, 칸: { 'MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnCount': 마리 } } });
    const 줄들 = 지도읽기(지도글([['DATA', 'wave:둘째', { text: 'MonsterSpawner@Stage2 웨이브', belief: 'SEEN', data: { 'MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnCount': 15 } }]])).줄들;
    expect(필드빠짐(줄들, [맵('Stage2', 15), 맵('Stage3', 20)])).toEqual(['MonsterSpawner@Stage3.MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnCount']);
  });

  it('값 없는 대봄 { 값파일, 칸 } 은 덮은 것으로 안 치고, 다른 종류 줄의 통째 안옮김은 이 종류를 빼지 않는다', () => {
    const 맨위 = 지도읽기(지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data: { 'Stats.Speed': 5, 'Stats.Ui': 0.5, 대봄: { 값파일: 'Hero', 칸: 'Stats.Range' } } }]])).줄들;
    expect(필드빠짐(맨위, [영웅])).toEqual(['Hero.Stats.Range']);
    const 남의줄 = 지도읽기(지도글([['RULE', 'rule:속도', { text: 'Hero 의 속도', belief: 'SEEN', data: { 안옮김: '연출' } }]])).줄들;
    expect(필드빠짐(남의줄, [영웅])).toEqual(['Hero.Stats.Speed', 'Hero.Stats.Range', 'Hero.Stats.Ui']);
  });

  it('값 줄이 없는 종류는 숫자 칸이 다 빠짐이다', () => {
    expect(필드빠짐([], [영웅])).toEqual(['Hero.Stats.Speed', 'Hero.Stats.Range', 'Hero.Stats.Ui']);
  });
});

describe('안펼친데이터', () => {
  const 타입 = ['Stats Speed:float Name:string', 'WaveInfo Count:int', 'Tween Ease:float', 'Names Words:string', ''].join('\n');
  const 빌드 = { Stats: { Hero_L1: { Speed: 5 }, Hero_L2: { Speed: 6 } }, WaveInfo: { M1_Wave1: { Count: 3 }, M1_Wave2: { Count: 4 }, M2_Wave1: { Count: 5 } }, Tween: { Settings: { Ease: 1 } }, Names: { A: { Words: 'x' } } };
  const 펼친: 판기록 = { 이름: '값파일 Hero.json', 값파일: { 종류: 'Hero', 칸: { 'Unit.Stats': 'Hero_L1 (Game.Config.Stats)', 'Unit.Stats.Speed': 5, 'Unit.Wave': 'M1_Wave1 (Game.Config.WaveInfo)' } } };
  const 줄 = (안펼침: object) => 지도읽기(지도글([['PROBE', 'probe:펼치기', { text: '펼치기', belief: 'SEEN', data: { 안펼침 } }]])).줄들;

  it('숫자 칸이 있는 빌드 타입의 인스턴스마다 값 파일 참조 칸과 그 아래 숫자 칸을 본다 — 참조만 있고 안 펼친 것은 빠짐이다', () => {
    쓰기('game-types.txt', 타입);
    쓰기('game-build-data.json', JSON.stringify(빌드));
    expect(안펼친데이터(빌드인스턴스(자료), [], [펼친])).toEqual(['Stats/Hero_L2', 'WaveInfo/M1_Wave1', 'WaveInfo/M1_Wave2', 'WaveInfo/M2_Wave1', 'Tween/Settings']);
    expect(안펼친데이터(빌드인스턴스(join(자료, '없음')), [], [펼친])).toEqual([]);
  });

  it('펼치기가 목록 원소까지 읽은 값 파일이면 웨이브 · 스폰 데이터 인스턴스가 펼친 것으로 덮인다 — 16122 출현기 형태', async () => {
    쓰기('game-types.txt', 'WaveData Delay:float MonsterSpawnData:vector IsVoteWave:UInt8\nMonsterSpawnData SpawnCount:int SpawnInverval:float\n');
    쓰기('game-build-data.json', JSON.stringify({ WaveData: { B3_WaveData1: { Delay: 5 }, B3_WaveData2: { Delay: 6 } }, MonsterSpawnData: { B3_W1_S1: { SpawnCount: 15 }, B3_W2_S1: { SpawnCount: 20 } } }));
    const 값: Record<string, unknown> = { 'MonsterSpawner.WaveDatas.Length': 2 };
    for (const i of [0, 1]) {
      const w = `MonsterSpawner.WaveDatas[${i}]`;
      Object.assign(값, { [w]: `B3_WaveData${i + 1} (Crawler.Gameplay.Configuration.WaveData)`, [`${w}.Delay`]: 5 + i, [`${w}.IsVoteWave`]: false, [`${w}.MonsterSpawnData.Length`]: 1, [`${w}.MonsterSpawnData[0]`]: `B3_W${i + 1}_S1 (Crawler.Gameplay.Configuration.MonsterSpawnData)`, [`${w}.MonsterSpawnData[0].SpawnCount`]: 15 + i * 5, [`${w}.MonsterSpawnData[0].SpawnInverval`]: 1 });
    }
    const 출현기 = {
      components: async () => [{ name: 'MonsterSpawner', type: 'Crawler.MonsterSpawner' }],
      members: async () => ({ fields: [{ name: 'WaveDatas', type: 'WaveData[]', value: 'Crawler.Gameplay.Configuration.WaveData[]' }], properties: [], methods: [] }),
      get: async (_주소: string, 칸: string) => 값[칸],
    } as unknown as Game;
    const 펼침 = await 펼쳐읽기(출현기, '/MonsterPath_bossroom3/MonsterSpawner', 'MonsterSpawner', 종류표읽기(자료));
    const 기록: 판기록 = { 이름: '값파일 MonsterSpawner.json', 값파일: { 종류: 'MonsterSpawner', 칸: 펼침.값 } };
    expect(안펼친데이터(빌드인스턴스(자료), [], [기록])).toEqual([]);
    expect(안펼친데이터(빌드인스턴스(자료), [], [])).toHaveLength(4);
  });

  it('같은 이름 애셋(「이름#<path_id>」)은 이름 하나로 센다 — 실행 중 참조 글에는 이름만 나온다', () => {
    쓰기('game-types.txt', 'Stats Speed:float\n');
    쓰기('game-build-data.json', JSON.stringify({ Stats: { Hero_L1: { Speed: 5 }, 'Hero_L1#5678': { Speed: 5 } } }));
    expect(안펼친데이터(빌드인스턴스(자료), [], [펼친])).toEqual([]);
  });

  it('안펼침 이유 — 인스턴스 · 앞부분* 은 받고, 타입 통째는 게임 오브젝트가 참조하지 않는 타입만 받는다 · 판 기록 없음은 안 받는다', () => {
    쓰기('game-types.txt', 타입);
    쓰기('game-build-data.json', JSON.stringify(빌드));
    const 남은 = (안펼침: object) => 안펼친데이터(빌드인스턴스(자료), 줄(안펼침), [펼친], true);
    expect(남은({ Tween: '트윈 라이브러리 설정이라 규칙이 아니다', 'Stats/Hero_L2': 'L2 는 판 안에서만 생기는데 먹이를 못 모았다', 'WaveInfo/M1_*': '첫 맵 웨이브 목록은 목록칸이라 펼쳐지지 않는다' })).toEqual(['WaveInfo/M2_Wave1']);
    expect(남은({ WaveInfo: '웨이브는 많다', 'WaveInfo/*': '웨이브는 많다' })).toEqual(['Stats/Hero_L2', 'WaveInfo/M1_Wave1', 'WaveInfo/M1_Wave2', 'WaveInfo/M2_Wave1', 'Tween/Settings']);
    expect(남은({ 'Stats/Hero_L2': '이 값을 잰 판 기록이 game-play 에 없다' })).toContain('Stats/Hero_L2');
  });

  it('「목록 원소라 못 펼친다」 이유는 값 파일에 옛 SDK 거절 기록이 있을 때만 받는다 — 16123 은 SDK 0.14 빌드에서 옛 이유로 웨이브를 안 펼쳤다', () => {
    쓰기('game-types.txt', 타입);
    쓰기('game-build-data.json', JSON.stringify(빌드));
    const 안펼침 = { 'WaveInfo/M1_*': '출현기 Spawner.Waves 목록 원소라 CLI 로 못 펼친다 — get … Waves[0] 은 「칸이 없습니다」', 'WaveInfo/M2_*': '둘째 맵 Waves 배열 원소는 Waves[0] 이 「칸이 없습니다」', 'Stats/Hero_L2': 'HashSet 목록 원소는 차례 번호가 없다', Tween: '트윈 라이브러리 설정이라 규칙이 아니다', };
    expect(안펼친데이터(빌드인스턴스(자료), 줄(안펼침), [펼친])).toEqual(['WaveInfo/M1_Wave1', 'WaveInfo/M1_Wave2', 'WaveInfo/M2_Wave1']);
    expect(안펼친데이터(빌드인스턴스(자료), 줄(안펼침), [펼친], true)).toEqual([]);
  });

  it('옛 SDK 거절 기록은 지금 빌드(빌드 데이터를 꺼낸 뒤)에 읽은 값 파일 것만 센다 — 앞 작성에서 받아 온 기록으로 새 빌드의 목록 이유를 받지 않게', () => {
    쓰기('game-build-data.json', '{}');
    utimesSync(join(자료, 'game-build-data.json'), new Date('2026-11-30T00:00:00Z'), new Date('2026-11-30T00:00:00Z'));
    mkdirSync(join(자료, 'game-props'));
    const 값파일 = (읽은때: string) => writeFileSync(join(자료, 'game-props', 'M@S.json'), JSON.stringify({ 종류: 'M@S', 장면: 'S', 읽은때, 출처: '실행 중', 칸: { 'M.Delay': 1 }, 목록칸: ['M.Waves — 원소 [i] 를 못 읽음(옛 SDK 일 수 있다): 칸이 없습니다'] }));
    값파일('2026-11-29T00:00:00Z');
    expect(지금원소거절(자료)).toBe(false);
    값파일('2026-11-30T01:00:00Z');
    expect(지금원소거절(자료)).toBe(true);
  });
});

describe('속성빠짐', () => {
  const 미리보기: 판기록 = { 이름: '값파일 Seed.json', 값파일: { 종류: 'Seed', 칸: { 'Preview.IsPositionFree': true, 'Preview.HasEnoughGold': false, 'Preview.Visible': true, 'Preview.Type.BuildGold': 5, 'Preview.Type.Damage': 3 } } };
  const 지도 = (data: object, kind = 'RULE') => 지도읽기(지도글([[kind, `${kind.toLowerCase()}:가`, { text: '가', belief: 'SEEN', data }]])).줄들;

  it('판정 칸(Is · Has · Can 참거짓) · 심기 지도의 판정 칸 · 막는 물체 묶음 · 재화 단어가 든 비용 칸마다 규칙 줄을 바란다', () => {
    mkdirSync(join(자료, 'game-nav'));
    쓰기('game-nav/stage_가-1a2b3c4d.json', JSON.stringify({ 곳: 'stage:가', 못심음: [{ 중심: [0, 0], 반지름: 1, 이름: '/World/Rock (2)' }, { 중심: [1, 1], 반지름: 1, 이름: '/World/Rock (3)' }, { 중심: [2, 2], 반지름: 1, 이름: '/Paths/PathBlock_L3' }, { 중심: [3, 3], 반지름: 1 }] }));
    쓰기('game-nav/stage_가-1a2b3c4d-심기지도.json', JSON.stringify({ 곳: 'stage:가', 판정: 'Preview.IsOnGround' }));
    expect(속성빠짐(자료, [], [미리보기])).toEqual(['IsPositionFree', 'HasEnoughGold', 'IsOnGround', 'Rock', 'PathBlock_L', 'BuildGold']);
    expect(속성빠짐(자료, 지도({ 속성: ['World/Rock', 'PathBlock_L*', 'IsPositionFree', 'HasEnoughGold', 'IsOnGround', 'BuildGold'] }), [미리보기])).toEqual([]);
    expect(속성빠짐(자료, 지도({ 안옮김칸: { Rock: '장식이라 규칙이 아니다' }, 속성: ['PathBlock_L', 'IsPositionFree', 'HasEnoughGold', 'IsOnGround', 'BuildGold'] }), [미리보기])).toEqual([]);
  });

  it('재화 단어는 단어 머리에 와야 비용 칸이다 — 짧은 재화가 다른 칸에 걸리지 않는다', () => {
    const 행동: 판기록 = { 이름: '값파일 Hero.json', 값파일: { 종류: 'Hero', 칸: { 'Hero.HasEnoughAP': true, 'Hero.MapWidth': 3, 'Hero.MaxAP': 5, 'Hero.apCost': 2 } } };
    expect(속성빠짐(자료, [], [행동])).toEqual(['HasEnoughAP', 'MaxAP', 'apCost']);
  });

  it('data.속성 · 대봄 자리 · 안옮김칸 이유로 덮는다 — 값 줄에 같은 이름으로 적은 것은 안 친다', () => {
    expect(속성빠짐(자료, 지도({ 'Preview.IsPositionFree': true, 'Preview.HasEnoughGold': false, 'Preview.Type.BuildGold': 5 }, 'DATA'), [미리보기])).toEqual(['IsPositionFree', 'HasEnoughGold', 'BuildGold']);
    const 덮음 = [
      ...지도({ 속성: ['Preview.IsPositionFree', 'BuildGold'] }),
      ...지도읽기(지도글([['RULE', 'rule:재화', { text: '재화', belief: 'SEEN', data: { 대봄: { 값: { 주소: '/Seed', 칸: 'Preview.HasEnoughGold' }, 기대: [{ 값: false }] } } }]])).줄들,
    ];
    expect(속성빠짐(자료, 덮음, [미리보기])).toEqual([]);
    expect(속성빠짐(자료, 지도({ 안옮김칸: { 'Preview.IsPositionFree': '판 기록에 없어 못 잰다', 'Preview.HasEnoughGold': '쓰지 않는 칸이다', 'Preview.Type.BuildGold': '쓰지 않는 칸이다' } }), [미리보기])).toEqual(['IsPositionFree']);
  });
});

describe('대봄 { 값파일 } — 줄 data 칸을 값 파일과 통째로', () => {
  it('같은 이름 칸을 다 대조하고 맞으면 본 횟수 둘이다 — 다르거나 겹친 칸이 없거나 값 파일이 없으면 걸린다', () => {
    const 대봄 = { 값파일: 'Hero' };
    expect(대봄검사({ 'Stats.Speed': 5, 'Stats.Range': 2.5, 메모: 'x', 대봄 }, [영웅], { 종류: 'DATA' })).toEqual([]);
    expect(대봄판수({ 'Stats.Speed': 5, 대봄 }, [영웅], { 종류: 'DATA' })).toBe(2);
    expect(대봄검사({ 'Stats.Speed': 6, 대봄 }, [영웅], { 종류: 'DATA' })).toEqual(['값 파일 Hero 의 Stats.Speed 가 5 인데 6 로 적었다']);
    expect(대봄검사({ 속도: 5, 대봄 }, [영웅], { 종류: 'DATA' })[0]).toContain('같은 이름으로 적는다');
    expect(대봄검사({ 'Stats.Speed': 5, 대봄 }, [], { 종류: 'DATA' })[0]).toContain('값 파일 Hero 가 없다');
    expect(대봄판수({ 'Stats.Speed': 6, 대봄 }, [영웅], { 종류: 'DATA' })).toBeNull();
    expect(대봄검사({ 'Stats.Speed': 5, 대봄: { 값파일: 'Hero', 칸: 'Stats.Range' } }, [영웅], { 종류: 'DATA' })[0]).toContain('data.대봄 은');
  });
});

describe('남은목록글', () => {
  it('정리할 줄 · 빠진 필드 · 안 펼친 빌드 데이터 · 속성 규칙 빠짐을 찍는다', () => {
    mkdirSync(join(자료, 'game-props'));
    쓰기('game-props/Hero.json', JSON.stringify({ 종류: 'Hero', 장면: 'Map1', 읽은때: 'x', 출처: '실행 중', 칸: { 'Stats.Speed': 5 }, 목록칸: [] }));
    쓰기('game-types.txt', 'WaveInfo Count:int\n');
    쓰기('game-build-data.json', JSON.stringify({ WaveInfo: { Wave1: { Count: 3 } } }));
    쓰기('game-map.txt', 지도글([['RULE', 'rule:걷기', { text: '걷는다', belief: 'SEEN', data: { 걸음: 1 } }]]));
    const 글 = 남은목록글(자료);
    expect(글).toContain('# 덜 봄 · 추측 정리 1\nrule:걷기');
    expect(글).toContain('# 지도에 없는 값 파일 필드 1');
    expect(글).toContain('Hero.Stats.Speed');
    expect(글).toContain('# 안 펼친 빌드 데이터 1(WaveInfo 1/1)');
    expect(글).toContain('WaveInfo/Wave1');
    expect(글).toContain('# 속성 규칙 빠짐 0');
  });

  it('게임 배우기 끝 조건에 빠진 필드가 실린다 — 옛 게임플레이 단계도 같다', () => {
    mkdirSync(join(자료, 'game-props'));
    쓰기('game-props/Hero.json', JSON.stringify({ 종류: 'Hero', 장면: 'Map1', 읽은때: 'x', 출처: '실행 중', 칸: { 'Stats.Speed': 5 }, 목록칸: [] }));
    쓰기('game-map.txt', 지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data: { 안옮김칸: { 'Stats.Ui': 'x' } } }]]));
    const 지도 = 지도읽기(지도글([['DATA', 'hero:Hero', { text: 'Hero 수치', belief: 'SEEN', data: { 안옮김칸: { 'Stats.Ui': 'x' } } }]]));
    expect(끝조건남은것(자료, true, 지도, Date.UTC(2026, 10, 29))).toContain('지도에 없는 값 파일 필드 1(Hero.Stats.Speed)');
    expect(끝조건남은것(자료, false, 지도, Date.UTC(2026, 10, 29))).toContain('지도에 없는 값 파일 필드 1(Hero.Stats.Speed)');
  });
});

describe('꺼진채남음 — 풀에서 꺼진 채만 읽은 값 파일', () => {
  const 값 = (종류: string, 덧: object) => 쓰기(`game-props/${종류}.json`, JSON.stringify({ 종류, 장면: 'Map1', 읽은때: 'x', 출처: '실행 중', 칸: { 'Stats.Speed': 5 }, 목록칸: [], 진행만: true, call: ['a|b'], ...덧 }));

  it('켜진 채 다시 읽지 않은 꺼진채 파일만 남고 data.못만듦 이유로 닫힌다 — 빈 이유는 안 받는다', () => {
    mkdirSync(join(자료, 'game-props'));
    값('Walker_L2', { 꺼진채: true });
    값('Walker_L3', { 꺼진채: true });
    값('Walker_L1', { 만든길: ['들어가기("Map1")'] });
    expect(꺼진채남음(값파일들(자료), [])).toEqual(['Walker_L2', 'Walker_L3']);
    const 줄들 = 지도읽기(지도글([['DATA', 'data:가', { text: '가', belief: 'SEEN', data: { 못만듦: { Walker_L2: '레벨 2 는 먹이 아이템이 이 빌드에 없어 못 만든다', Walker_L3: ' ' } } }]])).줄들;
    expect(꺼진채남음(값파일들(자료), 줄들)).toEqual(['Walker_L3']);
  });

  it('게임 배우기 끝 조건과 남은 목록에 실린다', () => {
    mkdirSync(join(자료, 'game-props'));
    값('Walker_L2', { 꺼진채: true });
    쓰기('game-map.txt', 지도글([['DATA', 'walker:Walker_L2', { text: 'Walker_L2 수치', belief: 'SEEN', data: { 'Stats.Speed': 5 } }]]));
    const 지도 = 지도읽기(지도글([['DATA', 'walker:Walker_L2', { text: 'Walker_L2 수치', belief: 'SEEN', data: { 'Stats.Speed': 5 } }]]));
    expect(끝조건남은것(자료, false, 지도, Date.UTC(2026, 11, 3))).toContain('켜진 채 다시 읽을 값 1(Walker_L2)');
    expect(남은목록글(자료)).toContain('# 켜진 채 다시 읽을 값 1');
  });
});
