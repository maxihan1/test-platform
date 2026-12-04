import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 나올때까지넘기기, 다른칸수, 맵에있게, 종류값읽기, 출현기, 칸들읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "MonsterSpawner@BossRoom1_2": {"MonsterSpawner.LaneCount":3,"MonsterSpawner.StartMeat":30,"MonsterSpawner.BreakTimes[0]":50,"MonsterSpawner.BreakTimes[1]":40,"MonsterSpawner.BreakTimes[2]":30,"MonsterSpawner.BreakTimes[3]":30,"MonsterSpawner.FixedSpawnLane":-1,"MonsterSpawner.StartMeatPerLane":10,"MonsterSpawner.k_PoolCapPerPrefab":60,"MonsterSpawner.k_PrewarmFrameBudgetMs":2,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnCount":20,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[1].SpawnCount":5,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[1].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[2].SpawnCount":5,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[2].SpawnDelay":0.3,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnCount":25,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnCount":5,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnDelay":0.3,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[2].SpawnCount":10,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[2].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[3].SpawnCount":5,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[3].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnCount":30,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnCount":10,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnDelay":0.3,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[2].SpawnCount":15,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[2].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[3].SpawnCount":8,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[3].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[4].SpawnCount":2,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[4].SpawnDelay":0.8,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnCount":30,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnCount":15,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnDelay":0.3,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[2].SpawnCount":20,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[2].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[3].SpawnCount":10,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[3].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[4].SpawnCount":5,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[4].SpawnDelay":0.5,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnCount":35,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnCount":10,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnDelay":0.3,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[2].SpawnCount":15,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[2].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[3].SpawnCount":12,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[3].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[4].SpawnCount":5,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[4].SpawnDelay":0.5,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[5].SpawnCount":7,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[5].SpawnDelay":0.5,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnCount":30,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnCount":10,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnDelay":0.3,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[2].SpawnCount":10,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[2].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[3].SpawnCount":12,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[3].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[4].SpawnCount":10,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[4].SpawnDelay":0.5,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[5].SpawnCount":10,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[5].SpawnDelay":0.5,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[3].SpawnInverval":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[3].SpawnInverval":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[4].SpawnInverval":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnInverval":2,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[3].SpawnInverval":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[4].SpawnInverval":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnInverval":2,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[3].SpawnInverval":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[4].SpawnInverval":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[5].SpawnInverval":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnInverval":2,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[3].SpawnInverval":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[4].SpawnInverval":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[5].SpawnInverval":1},
  "B1_2_MonsterGhost_Wave1": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":65,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterRangeDevil_Wave1": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":80,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":8,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterRedDevil_Wave1": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":40,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":1,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterGhost_Wave2": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":91,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterRangeDevil_Wave2": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":100,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":8,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterRedDevil_Wave2": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":56,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":1,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterSlime_Wave2": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":100,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterGhost_Wave3": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":127,"MonsterAI.TypeData.MaxHP":127,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterRangeDevil_Wave3": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":140,"MonsterAI.TypeData.MaxHP":140,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-057',
  name: '고양이 마을 2 판 고양이 마을 2 출현기 값 읽기 시 요구사항 값과 다른 고양이 마을 2 출현기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-058',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterGhost_Wave1 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterGhost_Wave1 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-059',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterRangeDevil_Wave1 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterRangeDevil_Wave1 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-060',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterRedDevil_Wave1 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterRedDevil_Wave1 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-061',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterGhost_Wave2 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterGhost_Wave2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-062',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterRangeDevil_Wave2 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterRangeDevil_Wave2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-063',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterRedDevil_Wave2 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterRedDevil_Wave2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스8 = defineCase({
  tcId: 'CAT-FN-STAGE-064',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterSlime_Wave2 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterSlime_Wave2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스9 = defineCase({
  tcId: 'CAT-FN-STAGE-065',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterGhost_Wave3 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterGhost_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스10 = defineCase({
  tcId: 'CAT-FN-STAGE-066',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterRangeDevil_Wave3 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterRangeDevil_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-035',
  name: '고양이 마을 2 판에 들어가 웨이브를 넘기며 출현기 값과 1~3웨이브 악마 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5, 케이스6, 케이스7, 케이스8, 케이스9, 케이스10],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('고양이 마을 2 판 진입', async () => {
    await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2', undefined, true);
  });

  await test.case(케이스1, async () => {
    await test.step('고양이 마을 2 출현기 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      const 기대 = 값['MonsterSpawner@BossRoom1_2'];
      const 읽음: Record<string, unknown> | null = await 칸들읽기(game, 출현기, 기대);
      if (읽음 === null) await verify.unread('고양이 마을 2 출현기 값 비교', 'MonsterSpawner@BossRoom1_2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('고양이 마을 2 출현기 값 비교', 'wave:MonsterSpawner@BossRoom1_2', 읽음, 기대));
      await verify('요구사항 값과 다른 고양이 마을 2 출현기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterGhost_Wave1 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterGhost_Wave1']);
      const 기대 = 값['B1_2_MonsterGhost_Wave1'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterGhost_Wave1', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterGhost_Wave1 값 비교', 'B1_2_MonsterGhost_Wave1 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterGhost_Wave1 값 비교', 'monster:B1_2_MonsterGhost_Wave1', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterGhost_Wave1 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterRangeDevil_Wave1 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterRangeDevil_Wave1']);
      const 기대 = 값['B1_2_MonsterRangeDevil_Wave1'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterRangeDevil_Wave1', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterRangeDevil_Wave1 값 비교', 'B1_2_MonsterRangeDevil_Wave1 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterRangeDevil_Wave1 값 비교', 'monster:B1_2_MonsterRangeDevil_Wave1', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterRangeDevil_Wave1 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterRedDevil_Wave1 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterRedDevil_Wave1']);
      const 기대 = 값['B1_2_MonsterRedDevil_Wave1'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterRedDevil_Wave1', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterRedDevil_Wave1 값 비교', 'B1_2_MonsterRedDevil_Wave1 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterRedDevil_Wave1 값 비교', 'monster:B1_2_MonsterRedDevil_Wave1', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterRedDevil_Wave1 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterGhost_Wave2 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterGhost_Wave2']);
      const 기대 = 값['B1_2_MonsterGhost_Wave2'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterGhost_Wave2', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterGhost_Wave2 값 비교', 'B1_2_MonsterGhost_Wave2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterGhost_Wave2 값 비교', 'monster:B1_2_MonsterGhost_Wave2', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterGhost_Wave2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterRangeDevil_Wave2 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterRangeDevil_Wave2']);
      const 기대 = 값['B1_2_MonsterRangeDevil_Wave2'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterRangeDevil_Wave2', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterRangeDevil_Wave2 값 비교', 'B1_2_MonsterRangeDevil_Wave2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterRangeDevil_Wave2 값 비교', 'monster:B1_2_MonsterRangeDevil_Wave2', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterRangeDevil_Wave2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterRedDevil_Wave2 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterRedDevil_Wave2']);
      const 기대 = 값['B1_2_MonsterRedDevil_Wave2'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterRedDevil_Wave2', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterRedDevil_Wave2 값 비교', 'B1_2_MonsterRedDevil_Wave2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterRedDevil_Wave2 값 비교', 'monster:B1_2_MonsterRedDevil_Wave2', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterRedDevil_Wave2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스8, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterSlime_Wave2 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterSlime_Wave2']);
      const 기대 = 값['B1_2_MonsterSlime_Wave2'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterSlime_Wave2', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterSlime_Wave2 값 비교', 'B1_2_MonsterSlime_Wave2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterSlime_Wave2 값 비교', 'monster:B1_2_MonsterSlime_Wave2', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterSlime_Wave2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스9, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterGhost_Wave3 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterGhost_Wave3']);
      const 기대 = 값['B1_2_MonsterGhost_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterGhost_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterGhost_Wave3 값 비교', 'B1_2_MonsterGhost_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterGhost_Wave3 값 비교', 'monster:B1_2_MonsterGhost_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterGhost_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스10, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterRangeDevil_Wave3 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterRangeDevil_Wave3']);
      const 기대 = 값['B1_2_MonsterRangeDevil_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterRangeDevil_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterRangeDevil_Wave3 값 비교', 'B1_2_MonsterRangeDevil_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterRangeDevil_Wave3 값 비교', 'monster:B1_2_MonsterRangeDevil_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterRangeDevil_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
