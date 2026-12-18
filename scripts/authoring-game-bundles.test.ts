// 데이터 묶음 칸 읽기 · 값 파일 검사 — game-types.txt 표 읽기 · 점 경로로 읽기(두 단계 · 목록은 이름만) · 값 파일은 안 덮음 (게임 정보 먼저 쌓기)
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Game } from 'control-cli';
import { afterEach, describe, expect, it } from 'vitest';

import { 값파일이름, 값파일있나, 값파일쓰기, 객체값, 장면별종류, 넘겨본값다시읽을까, 목록원소상한, 펼침판, 목록읽기, 묶음읽기, 묶음타입, 읽기상한, 종류, 종류표만들기, 종류표읽기 } from './authoring-game-bundles.js';

let 폴더들: string[] = [];
afterEach(() => {
  for (const d of 폴더들) rmSync(d, { recursive: true, force: true });
  폴더들 = [];
});
const 새폴더 = (): string => {
  const d = mkdtempSync(join(tmpdir(), 'game-bundles-'));
  폴더들.push(d);
  return d;
};

const 표 = 종류표만들기(
  [
    'MonsterTypeData MaxHP:int Damage:float ItemDropData:PPtr<$ItemDropData> Sprite:PPtr<$Sprite> Waves:vector',
    'ItemDropData Weight:float Next:PPtr<$ItemDropData2>',
    'ItemDropData2 Deep:int',
    '',
  ].join('\n'),
);

describe('종류표', () => {
  it('한 줄이 한 타입이고 칸 이름과 칸 타입을 나눠 읽는다', () => {
    expect(표.get('MonsterTypeData')).toEqual([
      { 칸: 'MaxHP', 타입: 'int' },
      { 칸: 'Damage', 타입: 'float' },
      { 칸: 'ItemDropData', 타입: 'PPtr<$ItemDropData>' },
      { 칸: 'Sprite', 타입: 'PPtr<$Sprite>' },
      { 칸: 'Waves', 타입: 'vector' },
    ]);
    expect(표.size).toBe(3);
  });

  it('자료 폴더에 파일이 없으면 빈 표', () => {
    expect(종류표읽기(undefined).size).toBe(0);
    expect(종류표읽기(새폴더()).size).toBe(0);
    const d = 새폴더();
    writeFileSync(join(d, 'game-types.txt'), 'A x:int\n');
    expect(종류표읽기(d).get('A')).toEqual([{ 칸: 'x', 타입: 'int' }]);
  });

  it('이름표 없이 따라갈 객체 값은 엔진 밖 오브젝트(`이름 (타입)`)와 일반 클래스의 기본 글(`네임스페이스.타입`)뿐이다', () => {
    expect(객체값('CharacterClass', 'Archer (Unity.BossRoom.Gameplay.Configuration.CharacterClass)')).toBe(true);
    expect(객체값('', 'W0 (Ns.WaveData)')).toBe(true);
    expect(객체값('ActionConfig', 'Unity.BossRoom.Gameplay.Actions.ActionConfig')).toBe(true);
    expect(객체값('Sprite', 'icon (UnityEngine.Sprite)')).toBe(false);
    expect(객체값('Dictionary<String,Int32>', 'System.Collections.Generic.Dictionary`2[System.String,System.Int32]')).toBe(false);
    expect(객체값('String', 'Game.Level')).toBe(false);
    expect(객체값('Int32', 3)).toBe(false);
  });

  it('묶음 타입은 선언 타입이 표에 있으면 그것, 아니면 값 글의 타입', () => {
    expect(묶음타입('MonsterTypeData', null, 표)).toBe('MonsterTypeData');
    expect(묶음타입('Object', 'a (Game.Configuration.MonsterTypeData)', 표)).toBe('MonsterTypeData');
    expect(묶음타입('Object', 'a (Game.Other)', 표)).toBeNull();
    expect(묶음타입('Int32', 3, 표)).toBeNull();
  });
});

describe('묶음읽기', () => {
  const 게임 = (값: Record<string, unknown>, 못읽는 = ''): { game: Pick<Game, 'get' | 'members'>; 부름: string[] } => {
    const 부름: string[] = [];
    return {
      부름,
      game: {
        get: async (_주소: string, 칸: string) => {
          부름.push(칸);
          if (칸 === 못읽는) throw new Error('없다');
          return 값[칸];
        },
      } as unknown as Pick<Game, 'get' | 'members'>,
    };
  };

  it('칸 이름으로 점 경로를 읽고, 하위 묶음은 한 단계 더 따라가고, 길이를 못 읽는 목록은 이름만, 엔진 자산 칸은 건너뛴다', async () => {
    const g = 게임({ 'MonsterAI.TypeData.MaxHP': 30, 'MonsterAI.TypeData.Damage': 4, 'MonsterAI.TypeData.ItemDropData.Weight': 0.5 });
    const r = await 묶음읽기(g.game, '//*[@id=7]', 'MonsterAI.TypeData', 'MonsterTypeData', 표);
    expect(g.부름).toEqual(['MonsterAI.TypeData.MaxHP', 'MonsterAI.TypeData.Damage', 'MonsterAI.TypeData.ItemDropData.Weight', 'MonsterAI.TypeData.Waves.Count', 'MonsterAI.TypeData.Waves.Length']);
    expect(Object.fromEntries(r.값)).toEqual({ 'MonsterAI.TypeData.MaxHP': 30, 'MonsterAI.TypeData.Damage': 4, 'MonsterAI.TypeData.ItemDropData.Weight': 0.5 });
    expect(r.목록칸).toEqual(['MonsterAI.TypeData.Waves']);
    expect(r.못읽음).toEqual([]);
  });

  it('못 읽는 칸은 못읽음에 적고 나머지는 계속 읽는다', async () => {
    const g = 게임({ 'A.T.Damage': 4 }, 'A.T.MaxHP');
    const r = await 묶음읽기(g.game, '/a', 'A.T', 'MonsterTypeData', 표);
    expect(r.못읽음).toEqual(['A.T.MaxHP']);
    expect(r.값.get('A.T.Damage')).toBe(4);
  });

  it('그침(판이 끝나 세기를 그친 오류)은 칸마다 catch 가 삼키지 않고 그대로 던진다', async () => {
    class 그침 extends Error {}
    const 부름: string[] = [];
    const game = {
      get: async (_주소: string, 칸: string) => {
        부름.push(칸);
        if (칸 === 'A.T.Damage') throw new 그침();
        return 1;
      },
    } as unknown as Pick<Game, 'get' | 'members'>;
    await expect(묶음읽기(game, '/a', 'A.T', 'MonsterTypeData', 표, 1, undefined, (e) => e instanceof 그침)).rejects.toBeInstanceOf(그침);
    expect(부름).toEqual(['A.T.MaxHP', 'A.T.Damage']);
  });

  it('표에 없는 타입은 아무것도 안 읽는다', async () => {
    const g = 게임({});
    expect((await 묶음읽기(g.game, '/a', 'A.T', '없는타입', 표)).값.size).toBe(0);
    expect(g.부름).toEqual([]);
  });
});

describe('목록읽기', () => {
  const 웨이브표 = 종류표만들기(['WaveData Delay:float Spawns:vector IsVote:UInt8 Boss:PPtr<$Boss>', 'SpawnData Count:int Interval:float', ''].join('\n'));
  const 게임 = (값: Record<string, unknown>, 거절 = (_칸: string): string | null => null): { game: Pick<Game, 'get' | 'members'>; 부름: string[] } => {
    const 부름: string[] = [];
    return {
      부름,
      game: {
        get: async (_주소: string, 칸: string) => {
          부름.push(칸);
          const 왜 = 거절(칸);
          if (왜 !== null) throw new Error(왜);
          return 값[칸];
        },
      } as unknown as Pick<Game, 'get' | 'members'>,
    };
  };
  const 웨이브 = (i: number, 마리: number): Record<string, unknown> => ({
    [`S.Waves[${i}]`]: `W${i} (Ns.WaveData)`,
    [`S.Waves[${i}].Delay`]: i * 2,
    [`S.Waves[${i}].IsVote`]: 0,
    [`S.Waves[${i}].Spawns[0]`]: `W${i}S0 (Ns.SpawnData)`,
    [`S.Waves[${i}].Spawns[0].Count`]: 마리,
    [`S.Waves[${i}].Spawns[0].Interval`]: 1,
  });

  it('길이를 읽고 원소마다 [i] 로 내려가 참조 원소는 그 묶음 칸까지, 묶음 안 목록도 한 단계 더 읽는다 — 16122 웨이브 · 스폰 데이터', async () => {
    const g = 게임({ 'S.Waves.Length': 2, ...웨이브(0, 15), ...웨이브(1, 20), 'S.Waves[0].Spawns.Count': 1, 'S.Waves[1].Spawns.Count': 1 });
    const r = await 목록읽기(g.game, '/S', 'S.Waves', 웨이브표);
    expect(Object.fromEntries(r.값)).toEqual({ ...웨이브(0, 15), ...웨이브(1, 20) });
    expect(r.목록칸).toEqual([]);
    expect(g.부름).not.toContain('S.Waves[0].Boss');
  });

  it('숫자 · 글자 원소는 그대로 남긴다', async () => {
    const g = 게임({ 'A.Levels.Count': 3, 'A.Levels[0]': 10, 'A.Levels[1]': 20, 'A.Levels[2]': 30 });
    expect(Object.fromEntries((await 목록읽기(g.game, '/a', 'A.Levels', new Map())).값)).toEqual({ 'A.Levels[0]': 10, 'A.Levels[1]': 20, 'A.Levels[2]': 30 });
  });

  it('옛 SDK 가 [i] 를 거절하면 원소를 더 묻지 않고 이름과 이유만 남긴다', async () => {
    const g = 게임({ 'S.Waves.Length': 7 }, (칸) => (칸.includes('[') ? '칸이 없습니다' : null));
    const r = await 목록읽기(g.game, '/S', 'S.Waves', 웨이브표);
    expect(r.목록칸).toEqual(['S.Waves — 원소 [i] 를 못 읽음(옛 SDK 일 수 있다): 칸이 없습니다']);
    expect(g.부름.filter((x) => x.includes('['))).toEqual(['S.Waves[0]']);
    expect(Object.fromEntries(r.값)).toEqual({});
  });

  it('[0] 이 옛 SDK 글이 아닌 오류면 그 원소만 못읽음에 두고 다음 원소를 읽는다', async () => {
    const g = 게임({ 'A.L.Count': 2, 'A.L[1]': 7 }, (칸) => (칸 === 'A.L[0]' ? 'NullReferenceException' : null));
    const r = await 목록읽기(g.game, '/a', 'A.L', new Map());
    expect(r.못읽음).toEqual(['A.L[0]']);
    expect(Object.fromEntries(r.값)).toEqual({ 'A.L[1]': 7 });
    expect(r.목록칸).toEqual([]);
  });

  it('읽기 상한은 목록 안만 센다 — 목록이 상한을 다 써도 뒤 묶음 칸은 읽힌다', async () => {
    const 표2 = 종류표만들기(`Holder Big:vector Hp:int\nBig ${Array.from({ length: 50 }, (_, i) => `F${i}:int`).join(' ')}\n`);
    const g = 게임({ 'A.H.Big.Count': 목록원소상한, 'A.H.Hp': 99, ...Object.fromEntries(Array.from({ length: 목록원소상한 }, (_, i) => [`A.H.Big[${i}]`, `B${i} (Ns.Big)`])) });
    const r = await 묶음읽기(g.game, '/a', 'A.H', 'Holder', 표2);
    expect(r.값.get('A.H.Hp')).toBe(99);
    expect(r.목록칸.some((x) => x.startsWith('A.H.Big — 읽기'))).toBe(true);
  });

  it('원소 수 상한 · 읽기 수 상한을 넘으면 몇 개 중 몇 개만 읽었는지 남긴다', async () => {
    const 많은 = 목록원소상한 + 5;
    const g = 게임({ 'A.L.Count': 많은, ...Object.fromEntries(Array.from({ length: 많은 }, (_, i) => [`A.L[${i}]`, i])) });
    expect((await 목록읽기(g.game, '/a', 'A.L', new Map())).목록칸).toEqual([`A.L — ${많은}개 중 ${목록원소상한}개만`]);
    const 큰표 = 종류표만들기(`Big ${Array.from({ length: 50 }, (_, i) => `F${i}:int`).join(' ')}\n`);
    const 큰 = 게임({ 'A.B.Count': 목록원소상한, ...Object.fromEntries(Array.from({ length: 목록원소상한 }, (_, i) => [`A.B[${i}]`, `B${i} (Ns.Big)`])) });
    const r = await 목록읽기(큰.game, '/a', 'A.B', 큰표);
    expect(큰.부름.length).toBeLessThanOrEqual(읽기상한);
    expect(r.목록칸.at(-1)).toMatch(new RegExp(`^A\\.B — 읽기 ${읽기상한}번 상한에 닿아`));
  });
});

describe('값 파일', () => {
  it('장면별 종류는 <종류>@<장면> 이고 파일 이름에 그대로 남는다 — 출현기는 맵마다 웨이브가 다르다', () => {
    expect(장면별종류('/MonsterPath_bossroom3/MonsterSpawner', 'Stage3')).toBe('MonsterSpawner@Stage3');
    expect(값파일이름('MonsterSpawner@Stage3')).toBe('MonsterSpawner@Stage3.json');
  });

  it('종류 이름이 경로 글자를 품어도 폴더 밖으로 못 나간다', () => {
    expect(값파일이름('Ghost')).toBe('Ghost.json');
    for (const 나쁜 of ['../../etc/x', '..', '']) expect(값파일이름(나쁜)).toMatch(/^[\p{L}\p{N}_.-]+-[0-9a-f]{6}\.json$/u);
    expect(값파일이름('../../etc/x')).not.toContain('/');
    expect(종류('/Enemies/Ghost(Clone)[3]')).toBe('Ghost');
  });

  it('글자를 바꾸면 같아지는 다른 종류는 다른 파일이다', () => {
    expect(값파일이름('Enemy Fast')).not.toBe(값파일이름('Enemy_Fast'));
    expect(값파일이름('Enemy_Fast')).toBe('Enemy_Fast.json');
    const 긴 = 'K'.repeat(100);
    expect(값파일이름(`${긴}a`)).not.toBe(값파일이름(`${긴}b`));
  });

  it('값파일있나 도 같은 이름 규칙이다 — 접힌 이름의 다른 종류는 없는 것으로 본다', () => {
    const d = 새폴더();
    expect(값파일쓰기(d, { 종류: 'Enemy Fast', 장면: null, 읽은때: 't', 출처: '실행 중', 칸: {}, 목록칸: [] })).toBeNull();
    expect(값파일있나(d, 'Enemy Fast')).toBe(true);
    expect(값파일있나(d, 'Enemy_Fast')).toBe(false);
  });

  it('처음 쓴 값이 정본이라 다시 써도 안 덮는다', () => {
    const d = 새폴더();
    const 기록 = { 종류: 'Ghost', 장면: 'Stage', 읽은때: '2026-11-27T00:00:00.000Z', 출처: '실행 중' as const, 칸: { a: 1 }, 목록칸: [] };
    expect(값파일있나(d, 'Ghost')).toBe(false);
    expect(값파일쓰기(d, 기록)).toBeNull();
    expect(값파일있나(d, 'Ghost')).toBe(true);
    expect(값파일쓰기(d, { ...기록, 칸: { a: 2 } })).toBeNull();
    expect(JSON.parse(readFileSync(join(d, 'game-props', 'Ghost.json'), 'utf8')).칸).toEqual({ a: 1 });
  });

  it('펼침판이 없는 옛 펼치기에서 칸 없이 읽은 값은 다시 읽어 덮는다 — 12-13 전 엔진 구분이 Unity.BossRoom.* 게임 부품을 엔진으로 빼 BRMO 값 파일 87건 중 86건이 빈 채 남았다. 지금 펼침판에서 칸 없이 읽은 값은 다시 안 읽는다', () => {
    const d = 새폴더();
    const 빈 = { 종류: 'ServerCharacter', 장면: 'BossRoom', 읽은때: '2026-12-07T20:52:25.871Z', 출처: '실행 중' as const, 칸: {}, 목록칸: [], 칸없음: true as const };
    const 읽음 = (): { 칸: Record<string, unknown>; 칸없음?: true; 펼침판?: number } => JSON.parse(readFileSync(join(d, 'game-props', 'ServerCharacter.json'), 'utf8'));
    expect(값파일쓰기(d, 빈)).toBeNull();
    expect(넘겨본값다시읽을까(d, 'ServerCharacter', false)).toBe(true);
    expect(값파일쓰기(d, { 종류: 'ServerCharacter', 장면: 'BossRoom', 읽은때: 't', 출처: '실행 중', 칸: { m_HitPoints: 1000 }, 목록칸: [], 펼침판 })).toBeNull();
    expect(읽음()).toMatchObject({ 칸: { m_HitPoints: 1000 }, 펼침판 });
    expect(읽음().칸없음).toBeUndefined();

    const 다른 = 새폴더();
    expect(값파일쓰기(다른, { ...빈, 펼침판 })).toBeNull();
    expect(넘겨본값다시읽을까(다른, 'ServerCharacter', false)).toBe(false);
  });

  it('치트로 처음 본 값은 보통 판에서 읽은 값이 덮고, 보통 값은 치트 값이 안 덮는다', () => {
    const d = 새폴더();
    const 기록 = { 종류: 'Boss', 장면: 'Stage', 읽은때: 't', 출처: '실행 중' as const, 칸: { a: 1 }, 목록칸: [] };
    const 치트 = { ...기록, 치트: true as const, call: ['a|b'] };
    const 읽음 = (): { 칸: { a: number }; 치트?: true } => JSON.parse(readFileSync(join(d, 'game-props', 'Boss.json'), 'utf8'));
    expect(값파일쓰기(d, 치트)).toBeNull();
    expect(넘겨본값다시읽을까(d, 'Boss', false)).toBe(true);
    // 옛 정보 모으기가 치트를 단 값은 웨이브 넘기기도 다시 읽어 덮는다
    expect(넘겨본값다시읽을까(d, 'Boss', true)).toBe(true);
    expect(값파일쓰기(d, 치트)).toBeNull();
    expect(값파일쓰기(d, { ...기록, 칸: { a: 2 } })).toBeNull();
    expect(읽음()).toMatchObject({ 칸: { a: 2 } });
    expect(읽음().치트).toBeUndefined();
    expect(넘겨본값다시읽을까(d, 'Boss', false)).toBe(false);
    expect(값파일쓰기(d, { ...치트, 칸: { a: 3 } })).toBeNull();
    expect(읽음().칸.a).toBe(2);
  });

  it('웨이브 넘기기로 본 값(진행만)은 옛 치트 값을 덮고, 보통 판에서 읽은 값이 다시 덮는다', () => {
    const d = 새폴더();
    const 기록 = { 종류: 'Boss', 장면: 'Stage', 읽은때: 't', 출처: '실행 중' as const, 칸: { a: 1 }, 목록칸: [] };
    expect(값파일쓰기(d, { ...기록, 치트: true, call: ['a|b'] })).toBeNull();
    expect(값파일쓰기(d, { ...기록, 진행만: true, call: ['a|b'] })).toBeNull();
    expect(JSON.parse(readFileSync(join(d, 'game-props', 'Boss.json'), 'utf8'))).toMatchObject({ 진행만: true });
    expect(넘겨본값다시읽을까(d, 'Boss', true)).toBe(false);
    expect(넘겨본값다시읽을까(d, 'Boss', false)).toBe(true);
    expect(값파일쓰기(d, { ...기록, 칸: { a: 2 } })).toBeNull();
    expect(JSON.parse(readFileSync(join(d, 'game-props', 'Boss.json'), 'utf8'))).toEqual(expect.not.objectContaining({ 진행만: true }));
  });

  it('풀에서 꺼진 채 읽은 값(꺼진채)은 웨이브 넘기기 중 켜진 채 읽은 값이 덮고, 다시 꺼진 채 읽은 값은 안 덮는다', () => {
    const d = 새폴더();
    const 기록 = { 종류: 'Walker', 장면: 'Stage', 읽은때: 't', 출처: '실행 중' as const, 칸: { a: 1 }, 목록칸: [], 진행만: true as const, call: ['a|b'] };
    const 읽음 = (): { 칸: { a: number }; 꺼진채?: true; 만든길?: string[] } => JSON.parse(readFileSync(join(d, 'game-props', 'Walker.json'), 'utf8'));
    expect(값파일쓰기(d, { ...기록, 꺼진채: true })).toBeNull();
    expect(넘겨본값다시읽을까(d, 'Walker', true, true)).toBe(false);
    expect(값파일쓰기(d, { ...기록, 꺼진채: true, 칸: { a: 2 } })).toBeNull();
    expect(읽음().칸.a).toBe(1);
    expect(넘겨본값다시읽을까(d, 'Walker', true)).toBe(true);
    expect(값파일쓰기(d, { ...기록, 칸: { a: 3 }, 만든길: ['정보모으기(["Stage"])'] })).toBeNull();
    expect(읽음()).toMatchObject({ 칸: { a: 3 }, 만든길: ['정보모으기(["Stage"])'] });
    expect(읽음().꺼진채).toBeUndefined();
  });

  it('쓴 글에 가릴것을 적용하고, 못 쓰면 까닭을 돌려준다', () => {
    const d = 새폴더();
    expect(값파일쓰기(d, { 종류: 'X', 장면: null, 읽은때: 't', 출처: '실행 중', 칸: { pw: 'secret' }, 목록칸: [] }, (글) => 글.replace('secret', '***'))).toBeNull();
    expect(readFileSync(join(d, 'game-props', 'X.json'), 'utf8')).toContain('***');
    writeFileSync(join(d, 'file'), '');
    expect(값파일쓰기(join(d, 'file'), { 종류: 'X', 장면: null, 읽은때: 't', 출처: '실행 중', 칸: {}, 목록칸: [] })).not.toBeNull();
  });
});
