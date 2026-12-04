import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 나올때까지넘기기, 다른칸수, 맵에있게, 종류값읽기, 출현기, 칸들읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "MonsterSpawner@BossRoom3_2": {"MonsterSpawner.LaneCount":2,"MonsterSpawner.StartMeat":20,"MonsterSpawner.BreakTimes[0]":30,"MonsterSpawner.BreakTimes[1]":25,"MonsterSpawner.BreakTimes[2]":20,"MonsterSpawner.BreakTimes[3]":20,"MonsterSpawner.FixedSpawnLane":-1,"MonsterSpawner.StartMeatPerLane":10,"MonsterSpawner.k_PoolCapPerPrefab":60,"MonsterSpawner.k_PrewarmFrameBudgetMs":2,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnCount":10,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnDelay":1,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnCount":12,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnDelay":1,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnCount":5,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnDelay":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnCount":15,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnDelay":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnCount":3,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnDelay":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[2].SpawnCount":5,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[2].SpawnDelay":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[3].SpawnCount":2,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[3].SpawnDelay":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnCount":17,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnDelay":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnCount":3,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnDelay":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[2].SpawnCount":6,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[2].SpawnDelay":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnCount":20,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnDelay":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnCount":5,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnDelay":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[2].SpawnCount":2,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[2].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[3].SpawnCount":4,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[3].SpawnDelay":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnCount":20,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnDelay":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnCount":8,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnDelay":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[2].SpawnCount":4,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[2].SpawnDelay":0.4,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[3].SpawnCount":5,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[3].SpawnDelay":1,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[3].SpawnInverval":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[2].SpawnInverval":2,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[3].SpawnInverval":2,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[2].SpawnInverval":1,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[3].SpawnInverval":2},
  "B3_2_MonsterGhost_Wave1": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":30,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B3_2_MonsterGhost_Wave2": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":42,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterRedDevil_Wave2": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":28,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterGhost_Wave3": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":59,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterRangeDevil_Wave3": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":70,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":8,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterRedDevil_Wave3": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":39,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MiddleBoss_Wave4": {"MonsterAI.TypeData.Rad":1.2,"MonsterAI.TypeData.MaxHP":300,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterGhost_Wave4": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":83,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterRangeDevil_Wave4": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":98,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":8,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-147',
  name: '메리 크리스마스 판 메리 크리스마스 출현기 값 읽기 시 요구사항 값과 다른 메리 크리스마스 출현기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-148',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave1 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave1 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-149',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave2 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-150',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave2 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-151',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave3 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-152',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRangeDevil_Wave3 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRangeDevil_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-153',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave3 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스8 = defineCase({
  tcId: 'CAT-FN-STAGE-154',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MiddleBoss_Wave4 값 읽기 시 요구사항 값과 다른 악마 B3_2_MiddleBoss_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스9 = defineCase({
  tcId: 'CAT-FN-STAGE-155',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave4 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스10 = defineCase({
  tcId: 'CAT-FN-STAGE-156',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRangeDevil_Wave4 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRangeDevil_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-045',
  name: '메리 크리스마스 판에 들어가 웨이브를 넘기며 출현기 값과 1~4웨이브 악마 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5, 케이스6, 케이스7, 케이스8, 케이스9, 케이스10],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메리 크리스마스 판 진입', async () => {
    await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2', undefined, true);
  });

  await test.case(케이스1, async () => {
    await test.step('메리 크리스마스 출현기 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      const 기대 = 값['MonsterSpawner@BossRoom3_2'];
      const 읽음: Record<string, unknown> | null = await 칸들읽기(game, 출현기, 기대);
      if (읽음 === null) await verify.unread('메리 크리스마스 출현기 값 비교', 'MonsterSpawner@BossRoom3_2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('메리 크리스마스 출현기 값 비교', 'wave:MonsterSpawner@BossRoom3_2', 읽음, 기대));
      await verify('요구사항 값과 다른 메리 크리스마스 출현기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave1 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterGhost_Wave1']);
      const 기대 = 값['B3_2_MonsterGhost_Wave1'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterGhost_Wave1', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterGhost_Wave1 값 비교', 'B3_2_MonsterGhost_Wave1 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterGhost_Wave1 값 비교', 'monster:B3_2_MonsterGhost_Wave1', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave1 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave2 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterGhost_Wave2']);
      const 기대 = 값['B3_2_MonsterGhost_Wave2'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterGhost_Wave2', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterGhost_Wave2 값 비교', 'B3_2_MonsterGhost_Wave2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterGhost_Wave2 값 비교', 'monster:B3_2_MonsterGhost_Wave2', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave2 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRedDevil_Wave2']);
      const 기대 = 값['B3_2_MonsterRedDevil_Wave2'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRedDevil_Wave2', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRedDevil_Wave2 값 비교', 'B3_2_MonsterRedDevil_Wave2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRedDevil_Wave2 값 비교', 'monster:B3_2_MonsterRedDevil_Wave2', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave3 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterGhost_Wave3']);
      const 기대 = 값['B3_2_MonsterGhost_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterGhost_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterGhost_Wave3 값 비교', 'B3_2_MonsterGhost_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterGhost_Wave3 값 비교', 'monster:B3_2_MonsterGhost_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRangeDevil_Wave3 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRangeDevil_Wave3']);
      const 기대 = 값['B3_2_MonsterRangeDevil_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRangeDevil_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRangeDevil_Wave3 값 비교', 'B3_2_MonsterRangeDevil_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRangeDevil_Wave3 값 비교', 'monster:B3_2_MonsterRangeDevil_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRangeDevil_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave3 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRedDevil_Wave3']);
      const 기대 = 값['B3_2_MonsterRedDevil_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRedDevil_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRedDevil_Wave3 값 비교', 'B3_2_MonsterRedDevil_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRedDevil_Wave3 값 비교', 'monster:B3_2_MonsterRedDevil_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스8, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MiddleBoss_Wave4 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MiddleBoss_Wave4']);
      const 기대 = 값['B3_2_MiddleBoss_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MiddleBoss_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MiddleBoss_Wave4 값 비교', 'B3_2_MiddleBoss_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MiddleBoss_Wave4 값 비교', 'monster:B3_2_MiddleBoss_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MiddleBoss_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스9, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave4 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterGhost_Wave4']);
      const 기대 = 값['B3_2_MonsterGhost_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterGhost_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterGhost_Wave4 값 비교', 'B3_2_MonsterGhost_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterGhost_Wave4 값 비교', 'monster:B3_2_MonsterGhost_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스10, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRangeDevil_Wave4 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRangeDevil_Wave4']);
      const 기대 = 값['B3_2_MonsterRangeDevil_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRangeDevil_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRangeDevil_Wave4 값 비교', 'B3_2_MonsterRangeDevil_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRangeDevil_Wave4 값 비교', 'monster:B3_2_MonsterRangeDevil_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRangeDevil_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
