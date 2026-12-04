import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 다른칸수, 종류값읽기, 출현기, 칸들읽기, 판미리보기까지, 튜토리얼심기단계까지, 튜토리얼에있게, 튜토리얼진행기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "MonsterSpawner@Tutorial": {"MonsterSpawner.PreTime":15,"MonsterSpawner.LaneCount":1,"MonsterSpawner.StartMeat":10,"MonsterSpawner.BreakTimes[0]":15,"MonsterSpawner.BreakTimes[1]":10,"MonsterSpawner.BreakTimes[2]":10,"MonsterSpawner.BreakTimes[3]":10,"MonsterSpawner.FixedSpawnLane":1,"MonsterSpawner.StartMeatPerLane":10,"MonsterSpawner.k_PoolCapPerPrefab":60,"MonsterSpawner.k_PrewarmFrameBudgetMs":2,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnCount":20,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[1].SpawnCount":10,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[1].SpawnDelay":1.5,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[0].SpawnInverval":3,"MonsterSpawner.WaveDatas[0].MonsterSpawnData[1].SpawnInverval":2},
  "TutorialDirector": {"TutorialDirector.GhostLane":1,"TutorialDirector.m_HealMeat":4,"TutorialDirector.m_FinalMeat":100,"TutorialDirector.m_GhostLane":1,"TutorialDirector.TargetRadius":3,"TutorialDirector.m_UpgradeMeat":55,"TutorialDirector.m_TargetRadius":3,"TutorialDirector.m_MaxPlantLevel":5,"TutorialDirector.m_PlantSeedMeat":4,"TutorialDirector.m_HealStartHPRate":0.2,"TutorialDirector.m_MeatSearchRadius":8,"TutorialDirector.m_PlantTrackRadius":0.5,"TutorialDirector.m_DevilCutoutMargin":0.2,"TutorialDirector.m_FinalMessageSeconds":5,"TutorialDirector.m_HudInputLockSeconds":0.8,"TutorialDirector.m_FinalCountdownSeconds":10},
  "Tutorial_MonsterGhostBig_boss": {"MonsterAI.TypeData.Rad":1.2,"MonsterAI.TypeData.MaxHP":100,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "Tutorial_MonsterRedDevil": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":20,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "Tutorial_MonsterGhost_Stationary": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":60,"MonsterAI.TypeData.MaxHP":60,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":0,"MonsterAI.TypeData.MaxSpeed":0,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "RedFlower_Level_1_Preview": {"PlantPreview.TypeData.Level":1,"PlantPreview.TypeData.MaxHP":5,"PlantPreview.TypeData.Damage":30,"PlantPreview.TypeData.ShotNum":1,"PlantPreview.TypeData.ColRange":1.1,"PlantPreview.TypeData.UIOffset":0.5,"PlantPreview.TypeData.TargetNum":0,"PlantPreview.TypeData.AttackTime":5,"PlantPreview.TypeData.MaxMeatnum":5,"PlantPreview.TypeData.AttackRange":7,"PlantPreview.TypeData.ReturnMeatnum":5,"PlantPreview.TypeData.HPConsumeSpeed":0.05,"PlantPreview.TypeData.ConstructMeatnum":5,"PlantPreview.TypeData.SelectedCircleSize":2},
  "Blaster_Level_1_Preview": {"PlantPreview.TypeData.Level":1,"PlantPreview.TypeData.MaxHP":5,"PlantPreview.TypeData.Damage":10,"PlantPreview.TypeData.ShotNum":1,"PlantPreview.TypeData.ColRange":1.4,"PlantPreview.TypeData.UIOffset":0.5,"PlantPreview.TypeData.TargetNum":0,"PlantPreview.TypeData.AttackTime":3,"PlantPreview.TypeData.MaxMeatnum":5,"PlantPreview.TypeData.AttackRange":7,"PlantPreview.TypeData.ReturnMeatnum":5,"PlantPreview.TypeData.HPConsumeSpeed":0.05,"PlantPreview.TypeData.ConstructMeatnum":5,"PlantPreview.TypeData.SelectedCircleSize":2},
  "Mushroom_Level_1_Preview": {"PlantPreview.TypeData.Level":1,"PlantPreview.TypeData.MaxHP":5,"PlantPreview.TypeData.Damage":1,"PlantPreview.TypeData.ShotNum":1,"PlantPreview.TypeData.ColRange":1.2,"PlantPreview.TypeData.UIOffset":0.5,"PlantPreview.TypeData.TargetNum":3,"PlantPreview.TypeData.AttackTime":4,"PlantPreview.TypeData.MaxMeatnum":3,"PlantPreview.TypeData.AttackRange":8,"PlantPreview.TypeData.ReturnMeatnum":5,"PlantPreview.TypeData.HPConsumeSpeed":0.05,"PlantPreview.TypeData.ConstructMeatnum":5,"PlantPreview.TypeData.SelectedCircleSize":2},
  "Poisoner_Level_1_Preview": {"PlantPreview.TypeData.Level":1,"PlantPreview.TypeData.MaxHP":5,"PlantPreview.TypeData.Damage":1,"PlantPreview.TypeData.ShotNum":1,"PlantPreview.TypeData.ColRange":1.2,"PlantPreview.TypeData.UIOffset":0.5,"PlantPreview.TypeData.TargetNum":6,"PlantPreview.TypeData.AttackTime":4,"PlantPreview.TypeData.MaxMeatnum":5,"PlantPreview.TypeData.AttackRange":5,"PlantPreview.TypeData.ReturnMeatnum":5,"PlantPreview.TypeData.HPConsumeSpeed":0.05,"PlantPreview.TypeData.ConstructMeatnum":5,"PlantPreview.TypeData.SelectedCircleSize":2},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-291',
  name: '튜토리얼 튜토리얼 출현기 값 읽기 시 요구사항 값과 다른 튜토리얼 출현기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 시작 직후'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-293',
  name: '튜토리얼 튜토리얼 진행기 값 읽기 시 요구사항 값과 다른 튜토리얼 진행기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 시작 직후'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-294',
  name: '튜토리얼 악마 Tutorial_MonsterGhostBig_boss 값 읽기 시 요구사항 값과 다른 악마 Tutorial_MonsterGhostBig_boss 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 시작 직후'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-296',
  name: '튜토리얼 악마 Tutorial_MonsterRedDevil 값 읽기 시 요구사항 값과 다른 악마 Tutorial_MonsterRedDevil 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 시작 직후'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-295',
  name: '튜토리얼 악마 Tutorial_MonsterGhost_Stationary 값 읽기 시 요구사항 값과 다른 악마 Tutorial_MonsterGhost_Stationary 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 심기 단계'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-297',
  name: '튜토리얼 불 꽃 레벨 1 심기 미리보기 값 읽기 시 요구사항 값과 다른 불 꽃 레벨 1 심기 미리보기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 심기 단계'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-298',
  name: '튜토리얼 쌍둥이 꽃 레벨 1 심기 미리보기 값 읽기 시 요구사항 값과 다른 쌍둥이 꽃 레벨 1 심기 미리보기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 심기 단계'],
  params: null,
  expected: null,
});

const 케이스8 = defineCase({
  tcId: 'CAT-FN-STAGE-299',
  name: '튜토리얼 눈 버섯 레벨 1 심기 미리보기 값 읽기 시 요구사항 값과 다른 눈 버섯 레벨 1 심기 미리보기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['튜토리얼 심기 단계'],
  params: null,
  expected: null,
});

const 케이스9 = defineCase({
  tcId: 'CAT-FN-STAGE-300',
  name: '튜토리얼 독뿡이 레벨 1 심기 미리보기 값 읽기 시 요구사항 값과 다른 독뿡이 레벨 1 심기 미리보기 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 · 독뿡이 카드'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-060',
  name: '튜토리얼을 시작해 출현기 · 진행기 · 악마 · 심기 미리보기 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스5, 케이스6, 케이스7, 케이스8, 케이스4, 케이스3, 케이스9],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('튜토리얼 진입', async () => {
    await 튜토리얼에있게(game);
  });

  await test.case(케이스1, async () => {
    await test.step('튜토리얼 출현기 값 읽기', async () => {
      await verify('튜토리얼이 열린다', await 튜토리얼에있게(game), 'Tutorial', { blocker: true });
      const 기대 = 값['MonsterSpawner@Tutorial'];
      const 읽음: Record<string, unknown> | null = await 칸들읽기(game, 출현기, 기대);
      if (읽음 === null) await verify.unread('튜토리얼 출현기 값 비교', 'MonsterSpawner@Tutorial 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('튜토리얼 출현기 값 비교', 'wave:MonsterSpawner@Tutorial', 읽음, 기대));
      await verify('요구사항 값과 다른 튜토리얼 출현기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('튜토리얼 진행기 값 읽기', async () => {
      await verify('튜토리얼이 열린다', await 튜토리얼에있게(game), 'Tutorial', { blocker: true });
      const 기대 = 값['TutorialDirector'];
      const 읽음: Record<string, unknown> | null = await 칸들읽기(game, 튜토리얼진행기, 기대);
      if (읽음 === null) await verify.unread('튜토리얼 진행기 값 비교', 'TutorialDirector 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('튜토리얼 진행기 값 비교', 'data:TutorialDirector', 읽음, 기대));
      await verify('요구사항 값과 다른 튜토리얼 진행기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('악마 Tutorial_MonsterGhost_Stationary 값 읽기', async () => {
      await verify('튜토리얼이 열린다', await 튜토리얼에있게(game), 'Tutorial', { blocker: true });
      await 튜토리얼심기단계까지(game, 'Tutorial_MonsterGhost_Stationary');
      const 기대 = 값['Tutorial_MonsterGhost_Stationary'];
      const 읽음 = await 종류값읽기(game, 'Tutorial_MonsterGhost_Stationary', 기대);
      if (읽음 === null) await verify.unread('악마 Tutorial_MonsterGhost_Stationary 값 비교', 'Tutorial_MonsterGhost_Stationary 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 Tutorial_MonsterGhost_Stationary 값 비교', 'monster:Tutorial_MonsterGhost_Stationary', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 Tutorial_MonsterGhost_Stationary 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('불 꽃 레벨 1 심기 미리보기 값 읽기', async () => {
      await verify('튜토리얼이 열린다', await 튜토리얼에있게(game), 'Tutorial', { blocker: true });
      await 튜토리얼심기단계까지(game, 'RedFlower_Level_1_Preview');
      const 기대 = 값['RedFlower_Level_1_Preview'];
      const 읽음 = await 종류값읽기(game, 'RedFlower_Level_1_Preview', 기대);
      if (읽음 === null) await verify.unread('불 꽃 레벨 1 심기 미리보기 값 비교', 'RedFlower_Level_1_Preview 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('불 꽃 레벨 1 심기 미리보기 값 비교', 'plant:RedFlower_Level_1_Preview', 읽음, 기대));
      await verify('요구사항 값과 다른 불 꽃 레벨 1 심기 미리보기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('쌍둥이 꽃 레벨 1 심기 미리보기 값 읽기', async () => {
      await verify('튜토리얼이 열린다', await 튜토리얼에있게(game), 'Tutorial', { blocker: true });
      await 튜토리얼심기단계까지(game, 'Blaster_Level_1_Preview');
      const 기대 = 값['Blaster_Level_1_Preview'];
      const 읽음 = await 종류값읽기(game, 'Blaster_Level_1_Preview', 기대);
      if (읽음 === null) await verify.unread('쌍둥이 꽃 레벨 1 심기 미리보기 값 비교', 'Blaster_Level_1_Preview 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('쌍둥이 꽃 레벨 1 심기 미리보기 값 비교', 'plant:Blaster_Level_1_Preview', 읽음, 기대));
      await verify('요구사항 값과 다른 쌍둥이 꽃 레벨 1 심기 미리보기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스8, async () => {
    await test.step('눈 버섯 레벨 1 심기 미리보기 값 읽기', async () => {
      await verify('튜토리얼이 열린다', await 튜토리얼에있게(game), 'Tutorial', { blocker: true });
      await 튜토리얼심기단계까지(game, 'Mushroom_Level_1_Preview');
      const 기대 = 값['Mushroom_Level_1_Preview'];
      const 읽음 = await 종류값읽기(game, 'Mushroom_Level_1_Preview', 기대);
      if (읽음 === null) await verify.unread('눈 버섯 레벨 1 심기 미리보기 값 비교', 'Mushroom_Level_1_Preview 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('눈 버섯 레벨 1 심기 미리보기 값 비교', 'plant:Mushroom_Level_1_Preview', 읽음, 기대));
      await verify('요구사항 값과 다른 눈 버섯 레벨 1 심기 미리보기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('악마 Tutorial_MonsterRedDevil 값 읽기', async () => {
      await 튜토리얼심기단계까지(game, 'Tutorial_MonsterRedDevil');
      await verify('튜토리얼이 열린다', await 튜토리얼에있게(game), 'Tutorial', { blocker: true });
      const 기대 = 값['Tutorial_MonsterRedDevil'];
      const 읽음 = await 종류값읽기(game, 'Tutorial_MonsterRedDevil', 기대);
      if (읽음 === null) await verify.unread('악마 Tutorial_MonsterRedDevil 값 비교', 'Tutorial_MonsterRedDevil 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 Tutorial_MonsterRedDevil 값 비교', 'monster:Tutorial_MonsterRedDevil', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 Tutorial_MonsterRedDevil 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('악마 Tutorial_MonsterGhostBig_boss 값 읽기', async () => {
      await 튜토리얼심기단계까지(game, 'Tutorial_MonsterGhostBig_boss');
      await verify('튜토리얼이 열린다', await 튜토리얼에있게(game), 'Tutorial', { blocker: true });
      const 기대 = 값['Tutorial_MonsterGhostBig_boss'];
      const 읽음 = await 종류값읽기(game, 'Tutorial_MonsterGhostBig_boss', 기대);
      if (읽음 === null) await verify.unread('악마 Tutorial_MonsterGhostBig_boss 값 비교', 'Tutorial_MonsterGhostBig_boss 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 Tutorial_MonsterGhostBig_boss 값 비교', 'monster:Tutorial_MonsterGhostBig_boss', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 Tutorial_MonsterGhostBig_boss 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스9, async () => {
    await test.step('독뿡이 레벨 1 심기 미리보기 값 읽기', async () => {
      await verify('독뿡이 카드가 있는 판이 열린다', await 판미리보기까지(game, 'Poisoner_Level_1_Preview'), true, { blocker: true });
      const 기대 = 값['Poisoner_Level_1_Preview'];
      const 읽음 = await 종류값읽기(game, 'Poisoner_Level_1_Preview', 기대);
      if (읽음 === null) await verify.unread('독뿡이 레벨 1 심기 미리보기 값 비교', 'Poisoner_Level_1_Preview 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('독뿡이 레벨 1 심기 미리보기 값 비교', 'plant:Poisoner_Level_1_Preview', 읽음, 기대));
      await verify('요구사항 값과 다른 독뿡이 레벨 1 심기 미리보기 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
