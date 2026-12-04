import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 나올때까지넘기기, 다른칸수, 맵에있게, 종류값읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "B4_2_MonsterRedDevil_Wave5": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":153,"MonsterAI.TypeData.MaxHP":153,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_MonsterSlime_Wave5": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":274,"MonsterAI.TypeData.MaxHP":274,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_MiddleBoss_6": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":1000,"MonsterAI.TypeData.MaxHP":1000,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":5,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_MonsterGhostBig_Wave7": {"MonsterAI.MonsterRad":1.2,"MonsterAI.TypeData.Rad":1.2,"MonsterNetworkHP.MaxHP":450,"MonsterAI.TypeData.MaxHP":450,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_MonsterGhost_Wave7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":349,"MonsterAI.TypeData.MaxHP":349,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_MonsterMimic_Wave 7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":390,"MonsterAI.TypeData.MaxHP":390,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_MonsterRangeDevil_Wave7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":384,"MonsterAI.TypeData.MaxHP":384,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_MonsterRedDevil_Wave7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":200,"MonsterAI.TypeData.MaxHP":200,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_MonsterSlime_Wave7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":384,"MonsterAI.TypeData.MaxHP":384,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_2_RabbitBoss": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":5000,"MonsterAI.TypeData.MaxHP":5000,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":0,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.TypeData.PlantStunSkill.MarkDuration":3},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-227',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MonsterRedDevil_Wave5 값 읽기 시 요구사항 값과 다른 악마 B4_2_MonsterRedDevil_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-228',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MonsterSlime_Wave5 값 읽기 시 요구사항 값과 다른 악마 B4_2_MonsterSlime_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-229',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MiddleBoss_6 값 읽기 시 요구사항 값과 다른 악마 B4_2_MiddleBoss_6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-230',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MonsterGhostBig_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_2_MonsterGhostBig_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-231',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MonsterGhost_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_2_MonsterGhost_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-232',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MonsterMimic_Wave 7 값 읽기 시 요구사항 값과 다른 악마 B4_2_MonsterMimic_Wave 7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-233',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MonsterRangeDevil_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_2_MonsterRangeDevil_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스8 = defineCase({
  tcId: 'CAT-FN-STAGE-234',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MonsterRedDevil_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_2_MonsterRedDevil_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스9 = defineCase({
  tcId: 'CAT-FN-STAGE-235',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_MonsterSlime_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_2_MonsterSlime_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스10 = defineCase({
  tcId: 'CAT-FN-STAGE-236',
  name: '고요한 유적지 2 판 웨이브를 넘겨 악마 B4_2_RabbitBoss 값 읽기 시 요구사항 값과 다른 악마 B4_2_RabbitBoss 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-053',
  name: '고요한 유적지 2 판에 들어가 웨이브를 넘기며 5웨이브 ~ 보스 악마 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5, 케이스6, 케이스7, 케이스8, 케이스9, 케이스10],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('고요한 유적지 2 판 진입', async () => {
    await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2');
  });

  await test.case(케이스1, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MonsterRedDevil_Wave5 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MonsterRedDevil_Wave5']);
      const 기대 = 값['B4_2_MonsterRedDevil_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MonsterRedDevil_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MonsterRedDevil_Wave5 값 비교', 'B4_2_MonsterRedDevil_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MonsterRedDevil_Wave5 값 비교', 'monster:B4_2_MonsterRedDevil_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MonsterRedDevil_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MonsterSlime_Wave5 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MonsterSlime_Wave5']);
      const 기대 = 값['B4_2_MonsterSlime_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MonsterSlime_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MonsterSlime_Wave5 값 비교', 'B4_2_MonsterSlime_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MonsterSlime_Wave5 값 비교', 'monster:B4_2_MonsterSlime_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MonsterSlime_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MiddleBoss_6 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MiddleBoss_6']);
      const 기대 = 값['B4_2_MiddleBoss_6'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MiddleBoss_6', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MiddleBoss_6 값 비교', 'B4_2_MiddleBoss_6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MiddleBoss_6 값 비교', 'monster:B4_2_MiddleBoss_6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MiddleBoss_6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MonsterGhostBig_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MonsterGhostBig_Wave7']);
      const 기대 = 값['B4_2_MonsterGhostBig_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MonsterGhostBig_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MonsterGhostBig_Wave7 값 비교', 'B4_2_MonsterGhostBig_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MonsterGhostBig_Wave7 값 비교', 'monster:B4_2_MonsterGhostBig_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MonsterGhostBig_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MonsterGhost_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MonsterGhost_Wave7']);
      const 기대 = 값['B4_2_MonsterGhost_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MonsterGhost_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MonsterGhost_Wave7 값 비교', 'B4_2_MonsterGhost_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MonsterGhost_Wave7 값 비교', 'monster:B4_2_MonsterGhost_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MonsterGhost_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MonsterMimic_Wave 7 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MonsterMimic_Wave 7']);
      const 기대 = 값['B4_2_MonsterMimic_Wave 7'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MonsterMimic_Wave 7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MonsterMimic_Wave 7 값 비교', 'B4_2_MonsterMimic_Wave 7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MonsterMimic_Wave 7 값 비교', 'monster:B4_2_MonsterMimic_Wave 7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MonsterMimic_Wave 7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MonsterRangeDevil_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MonsterRangeDevil_Wave7']);
      const 기대 = 값['B4_2_MonsterRangeDevil_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MonsterRangeDevil_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MonsterRangeDevil_Wave7 값 비교', 'B4_2_MonsterRangeDevil_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MonsterRangeDevil_Wave7 값 비교', 'monster:B4_2_MonsterRangeDevil_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MonsterRangeDevil_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스8, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MonsterRedDevil_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MonsterRedDevil_Wave7']);
      const 기대 = 값['B4_2_MonsterRedDevil_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MonsterRedDevil_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MonsterRedDevil_Wave7 값 비교', 'B4_2_MonsterRedDevil_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MonsterRedDevil_Wave7 값 비교', 'monster:B4_2_MonsterRedDevil_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MonsterRedDevil_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스9, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_MonsterSlime_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_MonsterSlime_Wave7']);
      const 기대 = 값['B4_2_MonsterSlime_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_2_MonsterSlime_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_MonsterSlime_Wave7 값 비교', 'B4_2_MonsterSlime_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_MonsterSlime_Wave7 값 비교', 'monster:B4_2_MonsterSlime_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_MonsterSlime_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스10, async () => {
    await test.step('웨이브를 넘겨 악마 B4_2_RabbitBoss 값 읽기', async () => {
      await verify('고요한 유적지 2 판이 열린다', await 맵에있게(game, '고요한 유적지 2', 'BossRoom4_2'), 'BossRoom4_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4_2', ['B4_2_RabbitBoss']);
      const 기대 = 값['B4_2_RabbitBoss'];
      const 읽음 = await 종류값읽기(game, 'B4_2_RabbitBoss', 기대);
      if (읽음 === null) await verify.unread('악마 B4_2_RabbitBoss 값 비교', 'B4_2_RabbitBoss 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_2_RabbitBoss 값 비교', 'monster:B4_2_RabbitBoss', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_2_RabbitBoss 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
