import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 나올때까지넘기기, 다른칸수, 맵에있게, 종류값읽기, 출현기, 칸들읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "MonsterSpawner@BossRoom3": {"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnCount":15,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnCount":20,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnCount":5,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnCount":25,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnCount":10,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnCount":30,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnCount":13,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnCount":35,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnCount":15,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnCount":40,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnCount":20,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnInverval":1,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[1].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[2].MonsterSpawnData[1].SpawnInverval":1,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[3].MonsterSpawnData[1].SpawnInverval":2,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[4].MonsterSpawnData[1].SpawnInverval":2,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[6].MonsterSpawnData[1].SpawnInverval":2},
  "B3_MonsterGhost_Wave1": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":20,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B3_MonsterGhost_Wave2": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":28,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_MonsterRedDevil_Wave2": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":14,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_MonsterGhost_Wave3": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":39,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_MonsterRedDevil_Wave3": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":20,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_MonsterGhost_Wave4": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":55,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-134',
  name: '소심한 눈사람 판 소심한 눈사람 출현기 값 읽기 시 요구사항 값과 다른 소심한 눈사람 출현기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-135',
  name: '소심한 눈사람 판 웨이브를 넘겨 악마 B3_MonsterGhost_Wave1 값 읽기 시 요구사항 값과 다른 악마 B3_MonsterGhost_Wave1 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-136',
  name: '소심한 눈사람 판 웨이브를 넘겨 악마 B3_MonsterGhost_Wave2 값 읽기 시 요구사항 값과 다른 악마 B3_MonsterGhost_Wave2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-137',
  name: '소심한 눈사람 판 웨이브를 넘겨 악마 B3_MonsterRedDevil_Wave2 값 읽기 시 요구사항 값과 다른 악마 B3_MonsterRedDevil_Wave2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-138',
  name: '소심한 눈사람 판 웨이브를 넘겨 악마 B3_MonsterGhost_Wave3 값 읽기 시 요구사항 값과 다른 악마 B3_MonsterGhost_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-139',
  name: '소심한 눈사람 판 웨이브를 넘겨 악마 B3_MonsterRedDevil_Wave3 값 읽기 시 요구사항 값과 다른 악마 B3_MonsterRedDevil_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-140',
  name: '소심한 눈사람 판 웨이브를 넘겨 악마 B3_MonsterGhost_Wave4 값 읽기 시 요구사항 값과 다른 악마 B3_MonsterGhost_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판에 들어간 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-043',
  name: '소심한 눈사람 판에 들어가 웨이브를 넘기며 출현기 값과 1~4웨이브 악마 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5, 케이스6, 케이스7],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판 진입', async () => {
    await 맵에있게(game, '소심한 눈사람', 'BossRoom3', undefined, true);
  });

  await test.case(케이스1, async () => {
    await test.step('소심한 눈사람 출현기 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3'), 'BossRoom3', { blocker: true });
      const 기대 = 값['MonsterSpawner@BossRoom3'];
      const 읽음: Record<string, unknown> | null = await 칸들읽기(game, 출현기, 기대);
      if (읽음 === null) await verify.unread('소심한 눈사람 출현기 값 비교', 'MonsterSpawner@BossRoom3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('소심한 눈사람 출현기 값 비교', 'wave:MonsterSpawner@BossRoom3', 읽음, 기대));
      await verify('요구사항 값과 다른 소심한 눈사람 출현기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('웨이브를 넘겨 악마 B3_MonsterGhost_Wave1 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3'), 'BossRoom3', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3', ['B3_MonsterGhost_Wave1']);
      const 기대 = 값['B3_MonsterGhost_Wave1'];
      const 읽음 = await 종류값읽기(game, 'B3_MonsterGhost_Wave1', 기대);
      if (읽음 === null) await verify.unread('악마 B3_MonsterGhost_Wave1 값 비교', 'B3_MonsterGhost_Wave1 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_MonsterGhost_Wave1 값 비교', 'monster:B3_MonsterGhost_Wave1', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_MonsterGhost_Wave1 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('웨이브를 넘겨 악마 B3_MonsterGhost_Wave2 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3'), 'BossRoom3', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3', ['B3_MonsterGhost_Wave2']);
      const 기대 = 값['B3_MonsterGhost_Wave2'];
      const 읽음 = await 종류값읽기(game, 'B3_MonsterGhost_Wave2', 기대);
      if (읽음 === null) await verify.unread('악마 B3_MonsterGhost_Wave2 값 비교', 'B3_MonsterGhost_Wave2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_MonsterGhost_Wave2 값 비교', 'monster:B3_MonsterGhost_Wave2', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_MonsterGhost_Wave2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('웨이브를 넘겨 악마 B3_MonsterRedDevil_Wave2 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3'), 'BossRoom3', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3', ['B3_MonsterRedDevil_Wave2']);
      const 기대 = 값['B3_MonsterRedDevil_Wave2'];
      const 읽음 = await 종류값읽기(game, 'B3_MonsterRedDevil_Wave2', 기대);
      if (읽음 === null) await verify.unread('악마 B3_MonsterRedDevil_Wave2 값 비교', 'B3_MonsterRedDevil_Wave2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_MonsterRedDevil_Wave2 값 비교', 'monster:B3_MonsterRedDevil_Wave2', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_MonsterRedDevil_Wave2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('웨이브를 넘겨 악마 B3_MonsterGhost_Wave3 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3'), 'BossRoom3', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3', ['B3_MonsterGhost_Wave3']);
      const 기대 = 값['B3_MonsterGhost_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B3_MonsterGhost_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B3_MonsterGhost_Wave3 값 비교', 'B3_MonsterGhost_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_MonsterGhost_Wave3 값 비교', 'monster:B3_MonsterGhost_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_MonsterGhost_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('웨이브를 넘겨 악마 B3_MonsterRedDevil_Wave3 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3'), 'BossRoom3', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3', ['B3_MonsterRedDevil_Wave3']);
      const 기대 = 값['B3_MonsterRedDevil_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B3_MonsterRedDevil_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B3_MonsterRedDevil_Wave3 값 비교', 'B3_MonsterRedDevil_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_MonsterRedDevil_Wave3 값 비교', 'monster:B3_MonsterRedDevil_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_MonsterRedDevil_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('웨이브를 넘겨 악마 B3_MonsterGhost_Wave4 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3'), 'BossRoom3', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3', ['B3_MonsterGhost_Wave4']);
      const 기대 = 값['B3_MonsterGhost_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B3_MonsterGhost_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B3_MonsterGhost_Wave4 값 비교', 'B3_MonsterGhost_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_MonsterGhost_Wave4 값 비교', 'monster:B3_MonsterGhost_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_MonsterGhost_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
