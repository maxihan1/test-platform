import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 나올때까지넘기기, 다른칸수, 맵에있게, 종류값읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "B4_MonsterSlimeMini_Wave5": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":137,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterSlime_Wave5": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":274,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterBeholder_Wave 7": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":210,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterGhostBig_Wave7": {"MonsterAI.MonsterRad":1.2,"MonsterAI.TypeData.Rad":1.2,"MonsterNetworkHP.MaxHP":450,"MonsterAI.TypeData.MaxHP":450,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterGhost_Wave7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":349,"MonsterAI.TypeData.MaxHP":349,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterMimic_Wave 7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":390,"MonsterAI.TypeData.MaxHP":390,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterRangeDevil_Wave7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":384,"MonsterAI.TypeData.MaxHP":384,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":3,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterRedDevil_Wave7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":200,"MonsterAI.TypeData.MaxHP":200,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterSlimeMini_Wave7": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":192,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B4_MonsterSlime_Wave7": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":384,"MonsterAI.TypeData.MaxHP":384,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-197',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterSlimeMini_Wave5 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterSlimeMini_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-198',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterSlime_Wave5 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterSlime_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-199',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterBeholder_Wave 7 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterBeholder_Wave 7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-200',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterGhostBig_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterGhostBig_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-201',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterGhost_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterGhost_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-202',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterMimic_Wave 7 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterMimic_Wave 7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-203',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterRangeDevil_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterRangeDevil_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스8 = defineCase({
  tcId: 'CAT-FN-STAGE-204',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterRedDevil_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterRedDevil_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스9 = defineCase({
  tcId: 'CAT-FN-STAGE-205',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterSlimeMini_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterSlimeMini_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스10 = defineCase({
  tcId: 'CAT-FN-STAGE-206',
  name: '고요한 유적지 판 웨이브를 넘겨 악마 B4_MonsterSlime_Wave7 값 읽기 시 요구사항 값과 다른 악마 B4_MonsterSlime_Wave7 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고요한 유적지 판에 들어간 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-050',
  name: '고요한 유적지 판에 들어가 웨이브를 넘기며 5~7웨이브 악마 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5, 케이스6, 케이스7, 케이스8, 케이스9, 케이스10],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('고요한 유적지 판 진입', async () => {
    await 맵에있게(game, '고요한 유적지', 'BossRoom4');
  });

  await test.case(케이스1, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterSlimeMini_Wave5 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterSlimeMini_Wave5']);
      const 기대 = 값['B4_MonsterSlimeMini_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterSlimeMini_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterSlimeMini_Wave5 값 비교', 'B4_MonsterSlimeMini_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterSlimeMini_Wave5 값 비교', 'monster:B4_MonsterSlimeMini_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterSlimeMini_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterSlime_Wave5 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterSlime_Wave5']);
      const 기대 = 값['B4_MonsterSlime_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterSlime_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterSlime_Wave5 값 비교', 'B4_MonsterSlime_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterSlime_Wave5 값 비교', 'monster:B4_MonsterSlime_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterSlime_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterBeholder_Wave 7 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterBeholder_Wave 7']);
      const 기대 = 값['B4_MonsterBeholder_Wave 7'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterBeholder_Wave 7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterBeholder_Wave 7 값 비교', 'B4_MonsterBeholder_Wave 7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterBeholder_Wave 7 값 비교', 'monster:B4_MonsterBeholder_Wave 7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterBeholder_Wave 7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterGhostBig_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterGhostBig_Wave7']);
      const 기대 = 값['B4_MonsterGhostBig_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterGhostBig_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterGhostBig_Wave7 값 비교', 'B4_MonsterGhostBig_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterGhostBig_Wave7 값 비교', 'monster:B4_MonsterGhostBig_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterGhostBig_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterGhost_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterGhost_Wave7']);
      const 기대 = 값['B4_MonsterGhost_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterGhost_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterGhost_Wave7 값 비교', 'B4_MonsterGhost_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterGhost_Wave7 값 비교', 'monster:B4_MonsterGhost_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterGhost_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterMimic_Wave 7 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterMimic_Wave 7']);
      const 기대 = 값['B4_MonsterMimic_Wave 7'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterMimic_Wave 7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterMimic_Wave 7 값 비교', 'B4_MonsterMimic_Wave 7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterMimic_Wave 7 값 비교', 'monster:B4_MonsterMimic_Wave 7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterMimic_Wave 7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterRangeDevil_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterRangeDevil_Wave7']);
      const 기대 = 값['B4_MonsterRangeDevil_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterRangeDevil_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterRangeDevil_Wave7 값 비교', 'B4_MonsterRangeDevil_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterRangeDevil_Wave7 값 비교', 'monster:B4_MonsterRangeDevil_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterRangeDevil_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스8, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterRedDevil_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterRedDevil_Wave7']);
      const 기대 = 값['B4_MonsterRedDevil_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterRedDevil_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterRedDevil_Wave7 값 비교', 'B4_MonsterRedDevil_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterRedDevil_Wave7 값 비교', 'monster:B4_MonsterRedDevil_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterRedDevil_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스9, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterSlimeMini_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterSlimeMini_Wave7']);
      const 기대 = 값['B4_MonsterSlimeMini_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterSlimeMini_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterSlimeMini_Wave7 값 비교', 'B4_MonsterSlimeMini_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterSlimeMini_Wave7 값 비교', 'monster:B4_MonsterSlimeMini_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterSlimeMini_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스10, async () => {
    await test.step('웨이브를 넘겨 악마 B4_MonsterSlime_Wave7 값 읽기', async () => {
      await verify('고요한 유적지 판이 열린다', await 맵에있게(game, '고요한 유적지', 'BossRoom4'), 'BossRoom4', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom4', ['B4_MonsterSlime_Wave7']);
      const 기대 = 값['B4_MonsterSlime_Wave7'];
      const 읽음 = await 종류값읽기(game, 'B4_MonsterSlime_Wave7', 기대);
      if (읽음 === null) await verify.unread('악마 B4_MonsterSlime_Wave7 값 비교', 'B4_MonsterSlime_Wave7 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B4_MonsterSlime_Wave7 값 비교', 'monster:B4_MonsterSlime_Wave7', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B4_MonsterSlime_Wave7 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
