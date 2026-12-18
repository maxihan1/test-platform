// 오브젝트 펼치기 — 값 · 묶음 · 목록 · 빈 칸 · 함수로 가르기, 네트워크 틀 거르기, 네트워크 값 읽기 (도메인/게임 §3.10 「오브젝트 펼치기」)
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

import type { Command, Game, Link } from 'control-cli';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { type 펼친것, 더읽을것, 펼쳐남기기, 펼쳐읽기, 펼친글, 실행 } from './authoring-game-props.js';
import { 종류표만들기 } from './authoring-game-bundles.js';
import { 치트표시쓰기 } from './authoring-game-cheat-mark.js';

let 자리들: string[] = [];
afterEach(() => {
  for (const d of 자리들) rmSync(d, { recursive: true, force: true });
  자리들 = [];
  vi.restoreAllMocks();
});

const 틀 = { fields: [{ name: 'm_NetworkManager', type: 'NetworkManager', value: 'NetworkManager (Unity.Netcode.NetworkManager)' }], properties: [{ name: 'IsOwner', type: 'Boolean', value: true }, { name: 'RpcTarget', type: 'RpcTarget', value: 'Unity.Netcode.RpcTarget' }], methods: [...Array.from({ length: 15 }, (_, i) => ({ name: `OnNetwork${i}`, args: [] })), { name: '__initializeRpcs', args: [] }] };
const 만들기 = (name: string, x: Partial<펼친것>): 펼친것 => ({ name, type: `Game.${name}`, fields: [...틀.fields, ...(x.fields ?? [])], properties: [...틀.properties, ...(x.properties ?? [])], methods: [...틀.methods, ...(x.methods ?? [])] });
const 악마 = [
  만들기('MonsterAI', {
    fields: [
      { name: 'TypeData', type: 'MonsterTypeData', value: 'GhostData_1 (Game.Configuration.MonsterTypeData)' },
      { name: 'DeathSpawns', type: 'GameObject[]', value: 'UnityEngine.GameObject[]' },
      { name: 'CurTarget', type: 'GameObject', value: null },
      { name: 'Poison', type: 'PoisonStacks', value: 'Game.PoisonStacks' },
      { name: 'Self', type: 'MonsterHP', value: 'Ghost(Clone) (Game.MonsterHP)' },
      { name: 'OnDie', type: 'Action`1', value: null },
      { name: 'State', type: 'ActionState', value: 'TODESTINATION' },
      { name: 'QuestMarker', type: 'Int32', value: 3 },
      { name: 'Hit', type: 'DamageHandler', value: 'Hit (Game.DamageHandler)' },
      { name: 'm_Load', type: 'ProfilerMarker', value: 'Unity.Profiling.ProfilerMarker' },
      { name: 'Label', type: 'String', value: '[Ghost] a.b' },
      { name: 'Rate', type: 'Single', value: 0.8, static: true },
    ],
    properties: [{ name: 'IsStunned', type: 'Boolean', value: false }],
    methods: [{ name: 'GetStun', args: ['Single'] }],
  }),
  만들기('MonsterHP', { fields: [{ name: 'HP', type: 'NetworkVariable`1', value: 'Unity.Netcode.NetworkVariable`1[System.Int32]' }, { name: 'MaxHP', type: 'Int32', value: 20 }] }),
  만들기('ServerCharacter', {}),
];

describe('펼친글', () => {
  it('값 · 묶음 · 목록 · 빈 칸 · 함수로 가르고 여러 컴포넌트가 물려받은 틀은 뺀다', () => {
    const 글 = 펼친글('/Pool/Ghost(Clone)[0]', 'Ghost(Clone)', 악마, ['Transform', 'Rigidbody'], new Map([['MonsterHP.HP.Value', 20]]));
    expect(글.slice(0, -1)).toEqual([
      '# /Pool/Ghost(Clone)[0]',
      '엔진 부품: Transform · Rigidbody',
      '■ MonsterAI',
      '  값 State=TODESTINATION · QuestMarker=3 · Label="[Ghost] a.b" · Rate(static)=0.8 · IsStunned=false',
      '  묶음 TypeData → GhostData_1 (MonsterTypeData) · Poison → (PoisonStacks) · Hit → Hit (DamageHandler)',
      '  목록 DeathSpawns',
      '  비어 있음 CurTarget',
      '  함수 GetStun(Single)',
      '■ MonsterHP',
      '  값 HP.Value=20 · MaxHP=20',
    ]);
    expect(글.at(-1)).toContain('static-get');
  });

  it('이름이 같은 값 칸은 컴포넌트가 여럿이어도 거르지 않고, 같은 컴포넌트가 여럿이면 한 번만 읽고 수를 단다', () => {
    const 칸 = { fields: [{ name: 'Damage', type: 'Int32', value: 5 }], properties: [], methods: [] };
    const 글 = 펼친글('/a', 'a', [{ name: 'A', type: 'G.A', ...칸 }, { name: 'B', type: 'G.B', ...칸 }, { name: 'Slot', type: 'G.Slot', ...칸, 수: 3 }], [], new Map());
    expect(글.slice(0, -1)).toEqual(['# /a', '■ A', '  값 Damage=5', '■ B', '  값 Damage=5', '■ Slot ×3 — 첫째만 읽힌다', '  값 Damage=5']);
  });

  it('네트워크 값은 .Value 로 더 읽고, 못 읽으면 이름만 남긴다', () => {
    expect(더읽을것(악마)).toEqual(['MonsterHP.HP.Value']);
    expect(펼친글('/a', 'a', 악마, [], new Map()).join('\n')).toContain('묶음 HP');
  });
});

describe('펼쳐읽기 · 묶음 칸', () => {
  const 표 = 종류표만들기('MonsterTypeData MaxHP:int Damage:float\n');
  const game = (읽음: string[]): Game =>
    ({
      components: async () => [{ name: 'MonsterAI', type: 'Game.MonsterAI' }],
      members: async () => ({ fields: [{ name: 'TypeData', type: 'MonsterTypeData', value: 'GhostData_1 (Game.Configuration.MonsterTypeData)' }, { name: 'Self', type: 'MonsterAI', value: 'Ghost(Clone) (Game.MonsterAI)' }, { name: 'Speed', type: 'Single', value: 3 }], properties: [], methods: [] }),
      get: async (_주소: string, 칸: string) => (읽음.push(칸), 칸.endsWith('MaxHP') ? 30 : 4),
    }) as unknown as Game;

  it('표에 있는 묶음 칸은 칸 이름으로 읽어 글에 `칸=값` 으로 넣고, 자기 컴포넌트를 가리키는 칸은 안 읽는다', async () => {
    const 읽음: string[] = [];
    const 펼침 = await 펼쳐읽기(game(읽음), '//*[@id=7]', 'Ghost(Clone)', 표);
    expect(읽음).toEqual(['MonsterAI.TypeData.MaxHP', 'MonsterAI.TypeData.Damage']);
    expect(펼침.글.join('\n')).toContain('TypeData.MaxHP=30 · TypeData.Damage=4');
    expect(펼침.값).toMatchObject({ 'MonsterAI.Speed': 3, 'MonsterAI.TypeData.MaxHP': 30, 'MonsterAI.TypeData.Damage': 4 });
  });

  it('컴포넌트의 목록 칸(배열 · List)은 원소까지 내려가 읽고, 원소를 못 세는 목록(Dictionary)은 안 묻는다 — 16122 출현기 웨이브 · 스폰', async () => {
    const 웨이브표 = 종류표만들기('WaveData Delay:float Spawns:vector\nSpawnData Count:int Interval:float\n');
    const 값: Record<string, unknown> = {
      'MonsterSpawner.WaveDatas.Length': 1,
      'MonsterSpawner.WaveDatas[0]': 'B3_WaveData1 (Crawler.Gameplay.Configuration.WaveData)',
      'MonsterSpawner.WaveDatas[0].Delay': 5,
      'MonsterSpawner.WaveDatas[0].Spawns.Count': 1,
      'MonsterSpawner.WaveDatas[0].Spawns[0]': 'B3_W1_S1 (Crawler.Gameplay.Configuration.SpawnData)',
      'MonsterSpawner.WaveDatas[0].Spawns[0].Count': 15,
      'MonsterSpawner.WaveDatas[0].Spawns[0].Interval': 1,
    };
    const 읽음: string[] = [];
    const 출현기 = {
      components: async () => [{ name: 'MonsterSpawner', type: 'Crawler.MonsterSpawner' }],
      members: async () => ({ fields: [{ name: 'WaveDatas', type: 'WaveData[]', value: 'Crawler.Gameplay.Configuration.WaveData[]' }, { name: 'Table', type: 'Dictionary`2', value: 'x' }], properties: [], methods: [] }),
      get: async (_주소: string, 칸: string) => (읽음.push(칸), 값[칸]),
    } as unknown as Game;
    const 펼침 = await 펼쳐읽기(출현기, '/MonsterPath/MonsterSpawner', 'MonsterSpawner', 웨이브표);
    const 길이키 = ['MonsterSpawner.WaveDatas.Length', 'MonsterSpawner.WaveDatas[0].Spawns.Count'];
    expect(펼침.값).toMatchObject(Object.fromEntries(Object.entries(값).filter(([k]) => !길이키.includes(k))));
    expect(Object.keys(펼침.값).filter((k) => 길이키.includes(k))).toEqual([]);
    expect(펼침.목록칸).toEqual([]);
    expect(읽음.some((x) => x.startsWith('MonsterSpawner.Table'))).toBe(false);
    expect(펼침.글.join('\n')).toContain('WaveDatas[0].Spawns[0].Count=15');
  });

  const 칸경로게임 = (옛SDK = false): { game: Game; 부름: string[] } => {
    const 칸 = (name: string, type: string, value: unknown) => ({ name, type, value });
    const 답: Record<string, { name: string; type: string; value: unknown }[]> = {
      MonsterAI: [칸('TypeData', 'MonsterTypeData', 'GhostData_1 (Game.Configuration.MonsterTypeData)'), 칸('Boss', 'MonsterTypeData', 'BossData (Game.Configuration.MonsterTypeData)'), 칸('Self', 'MonsterAI', 'Ghost(Clone) (Game.MonsterAI)'), 칸('Target', 'PlayerController', 'Hero (Game.PlayerController)'), 칸('Icon', 'Sprite', 'ghost (UnityEngine.Sprite)'), 칸('Speed', 'Single', 3), 칸('Stats', 'StatBlock', 'Game.StatBlock')],
      'MonsterAI.TypeData': [칸('MaxHP', 'Int32', 30), 칸('Config', 'AttackConfig', 'Game.Configuration.AttackConfig'), 칸('Drops', 'List<DropData>', 'System.Collections.Generic.List`1[Game.DropData]')],
      'MonsterAI.TypeData.Config': [칸('Range', 'Single', 2.5)],
      'MonsterAI.TypeData.Drops[0]': [칸('Weight', 'Single', 0.5)],
      'MonsterAI.Boss': [칸('MaxHP', 'Int32', 900)],
      'MonsterAI.Stats': [칸('Armor', 'Int32', 4)],
    };
    const 값: Record<string, unknown> = { 'MonsterAI.TypeData.Drops.Count': 1, 'MonsterAI.TypeData.Drops[0]': 'Drop_1 (Game.DropData)', 'MonsterAI.Target.gameObject': 'Hero (UnityEngine.GameObject)' };
    const 부름: string[] = [];
    const game = {
      components: async () => [{ name: 'MonsterAI', type: 'Game.MonsterAI' }],
      members: async (_주소: string, c: string) => {
        부름.push(c);
        if (옛SDK && c !== 'MonsterAI') throw new Error('컴포넌트가 없습니다 — 이 게임의 SDK 는 칸 펼치기(members 컴포넌트.칸)를 못 합니다. Unity SDK 0.14.0 · Godot SDK 0.2.0 이상으로 올립니다');
        return { fields: 답[c] ?? [], properties: [], methods: [] };
      },
      get: async (_주소: string, 칸이름: string) => {
        if (!(칸이름 in 값)) throw new Error(`${칸이름} 칸이 없습니다`);
        return 값[칸이름];
      },
    } as unknown as Game;
    return { game, 부름 };
  };

  it('표가 없는 빌드(IL2CPP)는 묶음 칸 · 목록 원소 안을 members 칸 경로로 펼친다. 다른 장면 오브젝트의 컴포넌트(gameObject 가 읽히는 것)는 살아 있는 값이라 안 펼친다', async () => {
    const g = 칸경로게임();
    const 펼침 = await 펼쳐읽기(g.game, '//*[@id=7]', 'Ghost(Clone)');
    expect(펼침.값).toMatchObject({ 'MonsterAI.Speed': 3, 'MonsterAI.TypeData.MaxHP': 30, 'MonsterAI.TypeData.Config.Range': 2.5, 'MonsterAI.TypeData.Drops[0].Weight': 0.5, 'MonsterAI.Boss.MaxHP': 900 });
    expect(g.부름).toEqual(['MonsterAI', 'MonsterAI.TypeData', 'MonsterAI.TypeData.Config', 'MonsterAI.TypeData.Drops[0]', 'MonsterAI.Boss', 'MonsterAI.Stats']);
    expect(펼침.글.join('\n')).toContain('Stats.Armor=4');
    expect(펼침.글.join('\n')).toContain('TypeData.Config.Range=2.5');
    expect(펼침.칸없음).toBe(false);
  });

  it('표가 있는 빌드(Mono)는 칸 경로로 펼치지 않고, 옛 SDK 는 이유만 남기고 그 오브젝트에서 더 부르지 않는다', async () => {
    const 표있음 = 칸경로게임();
    await 펼쳐읽기(표있음.game, '//*[@id=7]', 'Ghost(Clone)', 종류표만들기('Other x:int\n'));
    expect(표있음.부름).toEqual(['MonsterAI']);
    const 옛 = 칸경로게임(true);
    const 펼침 = await 펼쳐읽기(옛.game, '//*[@id=7]', 'Ghost(Clone)');
    expect(옛.부름).toEqual(['MonsterAI', 'MonsterAI.TypeData']);
    expect(펼침.목록칸).toEqual([expect.stringMatching(/^MonsterAI\.TypeData — .*SDK 0\.14\.0/)]);
    expect(펼침.값).toMatchObject({ 'MonsterAI.Speed': 3 });
  });

  it('게임 부품에 볼 칸이 하나도 없을 때만 칸없음이다 — 값을 못 읽은 네트워크 값은 칸이 있다', async () => {
    const 부품만 = { components: async () => [{ name: 'Transform', type: 'UnityEngine.Transform' }], members: async () => ({ fields: [], properties: [], methods: [] }), get: async () => 0 } as unknown as Game;
    expect((await 펼쳐읽기(부품만, '/MenuCamera')).칸없음).toBe(true);
    const 네트워크 = { components: async () => [{ name: 'MonsterHP', type: 'Game.MonsterHP' }], members: async () => ({ fields: [{ name: 'HP', type: 'NetworkVariable`1[Int32]', value: 'x' }], properties: [], methods: [] }), get: async () => { throw new Error('아직 없음'); } } as unknown as Game;
    const 펼침 = await 펼쳐읽기(네트워크, '/Ghost');
    expect(펼침.값).toEqual({});
    expect(펼침.칸없음).toBe(false);
  });

  it('테스트 도구 부품(ControlCli.ControlCliId)은 게임 값이 아니다 — 그것뿐이면 칸없음이다(CGP Lobby · MenuCamera 가 Id 하나로 값 줄을 요구받았다)', async () => {
    const 도구만 = {
      components: async () => [{ name: 'Transform', type: 'UnityEngine.Transform' }, { name: 'ControlCliId', type: 'ControlCli.ControlCliId' }],
      members: async () => ({ fields: [{ name: 'Id', type: 'String', value: '2022002159' }], properties: [], methods: [] }),
      get: async () => 0,
    } as unknown as Game;
    const 펼침 = await 펼쳐읽기(도구만, '/Lobby');
    expect(펼침.값).toEqual({});
    expect(펼침.칸없음).toBe(true);
  });
});

describe('펼쳐남기기 · 그침', () => {
  class 그침 extends Error {}
  const 게임 = (): Game =>
    ({
      components: async () => [{ name: 'MonsterHP', type: 'Game.MonsterHP' }],
      members: async () => ({ fields: [{ name: 'HP', type: 'NetworkVariable`1', value: 'Unity.Netcode.NetworkVariable`1[System.Int32]' }, { name: 'MaxHP', type: 'Int32', value: 20 }], properties: [], methods: [] }),
      get: async () => {
        throw new 그침();
      },
    }) as unknown as Game;

  it('네트워크 값을 읽다 그침이 나면 반쯤 읽은 값 파일을 쓰지 않고 그대로 던진다', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'game-props-stop-'));
    자리들.push(자료);
    await expect(펼쳐남기기(게임(), '/a', 'Ghost', { 종류: 'Ghost', 장면: null, 자료, 그침인가: (e) => e instanceof 그침 })).rejects.toBeInstanceOf(그침);
    expect(existsSync(join(자료, 'game-props'))).toBe(false);
  });

  it('그침이 아닌 읽기 실패는 이름만 남기고 값 파일은 쓴다', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'game-props-stop-'));
    자리들.push(자료);
    await 펼쳐남기기(게임(), '/a', 'Ghost', { 종류: 'Ghost', 장면: null, 자료, 그침인가: () => false });
    expect(existsSync(join(자료, 'game-props', 'Ghost.json'))).toBe(true);
  });

  it('값 파일에 그 장면의 판 기록 차례와 지금 부름을 만든길로 남긴다', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'game-props-stop-'));
    자리들.push(자료);
    mkdirSync(join(자료, 'game-play'));
    writeFileSync(join(자료, 'game-play', '20261203010000000-들어가기.json'), JSON.stringify({ 함수: '들어가기', 인자: ['S2'], 장면들: ['Menu', 'S2'] }));
    await 펼쳐남기기(게임(), '/a', 'Ghost', { 종류: 'Ghost', 장면: 'S2', 자료, 그침인가: () => false, 부름: '심기(1)' });
    expect(JSON.parse(readFileSync(join(자료, 'game-props', 'Ghost.json'), 'utf8')).만든길).toEqual(['들어가기("S2") · game-play/20261203010000000-들어가기.json', '심기(1)']);
  });
});

describe('실행', () => {
  const 트리 = (잡음 = true): string => {
    const t = mkdtempSync(join(tmpdir(), 'game-props-'));
    자리들.push(t);
    mkdirSync(join(t, '.control-cli'));
    if (잡음) writeFileSync(join(t, '.control-cli', 'held'), 'pc-pc1\n');
    return t;
  };
  const 가짜 = (명령: Record<string, unknown>[], 못찾음 = false): Link =>
    (async (c: Command) => {
      const cmd = c as unknown as Record<string, unknown>;
      명령.push(cmd);
      if (cmd.cmd === 'find') return 못찾음 ? { ok: true, found: false } : { ok: true, found: true, path: '/Pool/Ghost(Clone)[0]', id: 5 };
      if (cmd.cmd === 'components') return { ok: true, components: [{ name: 'Transform', type: 'UnityEngine.Transform' }, { name: 'MonsterHP', type: 'Game.MonsterHP' }] };
      if (cmd.cmd === 'members') return { ok: true, fields: 악마[1]!.fields, properties: [], methods: [] };
      if (cmd.cmd === 'get') return { ok: true, value: 7 };
      return { ok: true };
    }) as unknown as Link;

  it('게임 컴포넌트만 펼치고 읽기만 한다', async () => {
    const 명령: Record<string, unknown>[] = [];
    const 찍힘 = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 실행(['/Pool/Ghost(Clone)[0]'], 트리(), {}, 가짜(명령))).toBe(0);
    const 글 = 찍힘.mock.calls.flat().join('\n');
    expect(글).toContain('엔진 부품: Transform');
    expect(글).toContain('HP.Value=7 · MaxHP=20');
    expect(명령.map((x) => x.cmd).filter((x) => !['components', 'members', 'get', 'scenes', 'find'].includes(String(x)))).toEqual([]);
  });

  it('자료 폴더가 있으면 손으로 부른 펼치기도 값 파일을 남기고 대봄 자리를 알려 준다', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'game-props-data-'));
    자리들.push(자료);
    const 찍힘 = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 실행(['/Pool/Ghost(Clone)[0]'], 트리(), { AUTHORING_GAME_DIR: 자료 }, 가짜([]))).toBe(0);
    expect(찍힘.mock.calls.flat().join('\n')).toContain('— 이 값으로 확인 줄을 적으면 data.대봄 자리는 { "값파일": "Ghost", "칸": "<컴포넌트.칸>" }');
    const 파일 = JSON.parse(readFileSync(join(자료, 'game-props', 'Ghost.json'), 'utf8')) as { 종류: string; 출처: string; 칸: Record<string, unknown> };
    expect(파일).toMatchObject({ 종류: 'Ghost', 출처: '실행 중' });
    expect(파일.칸['MonsterHP.MaxHP']).toBe(20);
    찍힘.mockClear();
    expect(await 실행(['/Pool/Ghost(Clone)[0]'], 트리(), { AUTHORING_GAME_DIR: 자료 }, 가짜([]))).toBe(0);
    expect(찍힘.mock.calls.flat().join('\n')).toContain('앞서 읽은 것을 그대로 둔다 — 확인 줄은 그 파일(game-props/)의 값으로 적는다');
  });

  it('함수 부르기 뒤 같은 판에서 손으로 펼친 값 파일에도 진행만 표시와 부른 함수를 단다 (PR #1210 남은 것)', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'game-props-data-'));
    자리들.push(자료);
    치트표시쓰기(자료, 'Stage', ['/Shop|Shop.AddGold|100']);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 실행(['/Pool/Ghost(Clone)[0]'], 트리(), { AUTHORING_GAME_DIR: 자료 }, 가짜([]))).toBe(0);
    expect(JSON.parse(readFileSync(join(자료, 'game-props', 'Ghost.json'), 'utf8'))).toMatchObject({ 종류: 'Ghost', 진행만: true, call: ['/Shop|Shop.AddGold|100'] });
  });

  it('번호 주소(//*[@id=5])로 불러도 값 파일 종류는 오브젝트 실제 경로에서 만든다', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'game-props-data-'));
    자리들.push(자료);
    vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 실행(['//*[@id=5]'], 트리(), { AUTHORING_GAME_DIR: 자료 }, 가짜([]))).toBe(0);
    expect(readdirSync(join(자료, 'game-props'))).toEqual(['Ghost.json']);
  });

  it('주소로 오브젝트를 못 찾으면 값 파일을 안 쓴다', async () => {
    const 자료 = mkdtempSync(join(tmpdir(), 'game-props-data-'));
    자리들.push(자료);
    const 찍힘 = vi.spyOn(console, 'log').mockImplementation(() => {});
    expect(await 실행(['//*[@id=5]'], 트리(), { AUTHORING_GAME_DIR: 자료 }, 가짜([], true))).toBe(0);
    expect(existsSync(join(자료, 'game-props'))).toBe(false);
    expect(찍힘.mock.calls.flat().join('\n')).toContain('값 파일은 안 썼다');
  });

  it('주소가 없거나 잡은 디바이스가 없으면 2', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(await 실행([], 트리(), {}, 가짜([]))).toBe(2);
    expect(await 실행(['/a'], 트리(false), {}, 가짜([]))).toBe(2);
  });
});
