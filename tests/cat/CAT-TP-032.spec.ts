import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 나올때까지넘기기, 다른칸수, 맵에있게, 종류값읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "B1_MonsterRangeDevil_Wave3": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":140,"MonsterAI.TypeData.MaxHP":140,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterRedDevil_Wave3": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":78,"MonsterAI.TypeData.MaxHP":78,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterSlimeMini_Wave3": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":70,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterSlime_Wave3": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":140,"MonsterAI.TypeData.MaxHP":140,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterGhostBig_Wave4": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":178,"MonsterAI.TypeData.MaxHP":178,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterGhost_Wave4": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":178,"MonsterAI.TypeData.MaxHP":178,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterRangeDevil_Wave4": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":196,"MonsterAI.TypeData.MaxHP":196,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterRedDevil_Wave4": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":109,"MonsterAI.TypeData.MaxHP":109,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterSlimeMini_Wave4": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":98,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"MonsterAI.TypeData.AttackRange":0,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_MonsterSlime_Wave4": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":196,"MonsterAI.TypeData.MaxHP":196,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-030',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterRangeDevil_Wave3 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterRangeDevil_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-031',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterRedDevil_Wave3 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterRedDevil_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-032',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterSlimeMini_Wave3 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterSlimeMini_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-033',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterSlime_Wave3 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterSlime_Wave3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-034',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterGhostBig_Wave4 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterGhostBig_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-035',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterGhost_Wave4 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterGhost_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-036',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterRangeDevil_Wave4 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterRangeDevil_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스8 = defineCase({
  tcId: 'CAT-FN-STAGE-037',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterRedDevil_Wave4 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterRedDevil_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스9 = defineCase({
  tcId: 'CAT-FN-STAGE-038',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterSlimeMini_Wave4 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterSlimeMini_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스10 = defineCase({
  tcId: 'CAT-FN-STAGE-039',
  name: '고양이 마을 판 웨이브를 넘겨 악마 B1_MonsterSlime_Wave4 값 읽기 시 요구사항 값과 다른 악마 B1_MonsterSlime_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 판에 들어간 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-032',
  name: '고양이 마을 판에 들어가 웨이브를 넘기며 3~4웨이브 악마 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5, 케이스6, 케이스7, 케이스8, 케이스9, 케이스10],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('고양이 마을 판 진입', async () => {
    await 맵에있게(game, '고양이 마을', 'BossRoom');
  });

  await test.case(케이스1, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterRangeDevil_Wave3 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterRangeDevil_Wave3']);
      const 기대 = 값['B1_MonsterRangeDevil_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterRangeDevil_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterRangeDevil_Wave3 값 비교', 'B1_MonsterRangeDevil_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterRangeDevil_Wave3 값 비교', 'monster:B1_MonsterRangeDevil_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterRangeDevil_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterRedDevil_Wave3 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterRedDevil_Wave3']);
      const 기대 = 값['B1_MonsterRedDevil_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterRedDevil_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterRedDevil_Wave3 값 비교', 'B1_MonsterRedDevil_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterRedDevil_Wave3 값 비교', 'monster:B1_MonsterRedDevil_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterRedDevil_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterSlimeMini_Wave3 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterSlimeMini_Wave3']);
      const 기대 = 값['B1_MonsterSlimeMini_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterSlimeMini_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterSlimeMini_Wave3 값 비교', 'B1_MonsterSlimeMini_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterSlimeMini_Wave3 값 비교', 'monster:B1_MonsterSlimeMini_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterSlimeMini_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterSlime_Wave3 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterSlime_Wave3']);
      const 기대 = 값['B1_MonsterSlime_Wave3'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterSlime_Wave3', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterSlime_Wave3 값 비교', 'B1_MonsterSlime_Wave3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterSlime_Wave3 값 비교', 'monster:B1_MonsterSlime_Wave3', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterSlime_Wave3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterGhostBig_Wave4 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterGhostBig_Wave4']);
      const 기대 = 값['B1_MonsterGhostBig_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterGhostBig_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterGhostBig_Wave4 값 비교', 'B1_MonsterGhostBig_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterGhostBig_Wave4 값 비교', 'monster:B1_MonsterGhostBig_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterGhostBig_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterGhost_Wave4 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterGhost_Wave4']);
      const 기대 = 값['B1_MonsterGhost_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterGhost_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterGhost_Wave4 값 비교', 'B1_MonsterGhost_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterGhost_Wave4 값 비교', 'monster:B1_MonsterGhost_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterGhost_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterRangeDevil_Wave4 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterRangeDevil_Wave4']);
      const 기대 = 값['B1_MonsterRangeDevil_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterRangeDevil_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterRangeDevil_Wave4 값 비교', 'B1_MonsterRangeDevil_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterRangeDevil_Wave4 값 비교', 'monster:B1_MonsterRangeDevil_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterRangeDevil_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스8, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterRedDevil_Wave4 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterRedDevil_Wave4']);
      const 기대 = 값['B1_MonsterRedDevil_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterRedDevil_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterRedDevil_Wave4 값 비교', 'B1_MonsterRedDevil_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterRedDevil_Wave4 값 비교', 'monster:B1_MonsterRedDevil_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterRedDevil_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스9, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterSlimeMini_Wave4 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterSlimeMini_Wave4']);
      const 기대 = 값['B1_MonsterSlimeMini_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterSlimeMini_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterSlimeMini_Wave4 값 비교', 'B1_MonsterSlimeMini_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterSlimeMini_Wave4 값 비교', 'monster:B1_MonsterSlimeMini_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterSlimeMini_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스10, async () => {
    await test.step('웨이브를 넘겨 악마 B1_MonsterSlime_Wave4 값 읽기', async () => {
      await verify('고양이 마을 판이 열린다', await 맵에있게(game, '고양이 마을', 'BossRoom'), 'BossRoom', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom', ['B1_MonsterSlime_Wave4']);
      const 기대 = 값['B1_MonsterSlime_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B1_MonsterSlime_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B1_MonsterSlime_Wave4 값 비교', 'B1_MonsterSlime_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_MonsterSlime_Wave4 값 비교', 'monster:B1_MonsterSlime_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_MonsterSlime_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
