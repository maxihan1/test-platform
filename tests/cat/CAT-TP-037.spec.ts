import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 나올때까지넘기기, 다른칸수, 맵에있게, 종류값읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "B1_2_MonsterRedDevil_Wave5": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":153,"MonsterAI.TypeData.MaxHP":153,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":8,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterSlime_Wave5": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":274,"MonsterAI.TypeData.MaxHP":274,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterGhostBig_Wave6": {"MonsterAI.MonsterRad":1.2,"MonsterAI.TypeData.Rad":1.2,"MonsterNetworkHP.MaxHP":686,"MonsterAI.TypeData.MaxHP":686,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterGhost_Wave6": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":349,"MonsterAI.TypeData.MaxHP":349,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterMimic_Wave 6": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":350,"MonsterAI.TypeData.MaxHP":350,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterRangeDevil_Wave6": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":384,"MonsterAI.TypeData.MaxHP":384,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterRedDevil_Wave6": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":214,"MonsterAI.TypeData.MaxHP":214,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":8,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
  "B1_2_MonsterSlime_Wave6": {"MonsterAI.MonsterRad":0.5,"MonsterAI.TypeData.Rad":0.5,"MonsterNetworkHP.MaxHP":384,"MonsterAI.TypeData.MaxHP":384,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":6,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MonsterAI.monsterEffectData.PoisonDamage":4},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-077',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterRedDevil_Wave5 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterRedDevil_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-078',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterSlime_Wave5 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterSlime_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-079',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterGhostBig_Wave6 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterGhostBig_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-080',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterGhost_Wave6 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterGhost_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-081',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterMimic_Wave 6 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterMimic_Wave 6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-082',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterRangeDevil_Wave6 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterRangeDevil_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-083',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterRedDevil_Wave6 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterRedDevil_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스8 = defineCase({
  tcId: 'CAT-FN-STAGE-084',
  name: '고양이 마을 2 판 웨이브를 넘겨 악마 B1_2_MonsterSlime_Wave6 값 읽기 시 요구사항 값과 다른 악마 B1_2_MonsterSlime_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['고양이 마을 2 판에 들어간 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-037',
  name: '고양이 마을 2 판에 들어가 웨이브를 넘기며 5~6웨이브 악마 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5, 케이스6, 케이스7, 케이스8],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('고양이 마을 2 판 진입', async () => {
    await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2');
  });

  await test.case(케이스1, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterRedDevil_Wave5 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterRedDevil_Wave5']);
      const 기대 = 값['B1_2_MonsterRedDevil_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterRedDevil_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterRedDevil_Wave5 값 비교', 'B1_2_MonsterRedDevil_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterRedDevil_Wave5 값 비교', 'monster:B1_2_MonsterRedDevil_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterRedDevil_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterSlime_Wave5 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterSlime_Wave5']);
      const 기대 = 값['B1_2_MonsterSlime_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterSlime_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterSlime_Wave5 값 비교', 'B1_2_MonsterSlime_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterSlime_Wave5 값 비교', 'monster:B1_2_MonsterSlime_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterSlime_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterGhostBig_Wave6 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterGhostBig_Wave6']);
      const 기대 = 값['B1_2_MonsterGhostBig_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterGhostBig_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterGhostBig_Wave6 값 비교', 'B1_2_MonsterGhostBig_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterGhostBig_Wave6 값 비교', 'monster:B1_2_MonsterGhostBig_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterGhostBig_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterGhost_Wave6 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterGhost_Wave6']);
      const 기대 = 값['B1_2_MonsterGhost_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterGhost_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterGhost_Wave6 값 비교', 'B1_2_MonsterGhost_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterGhost_Wave6 값 비교', 'monster:B1_2_MonsterGhost_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterGhost_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterMimic_Wave 6 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterMimic_Wave 6']);
      const 기대 = 값['B1_2_MonsterMimic_Wave 6'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterMimic_Wave 6', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterMimic_Wave 6 값 비교', 'B1_2_MonsterMimic_Wave 6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterMimic_Wave 6 값 비교', 'monster:B1_2_MonsterMimic_Wave 6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterMimic_Wave 6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterRangeDevil_Wave6 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterRangeDevil_Wave6']);
      const 기대 = 값['B1_2_MonsterRangeDevil_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterRangeDevil_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterRangeDevil_Wave6 값 비교', 'B1_2_MonsterRangeDevil_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterRangeDevil_Wave6 값 비교', 'monster:B1_2_MonsterRangeDevil_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterRangeDevil_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterRedDevil_Wave6 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterRedDevil_Wave6']);
      const 기대 = 값['B1_2_MonsterRedDevil_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterRedDevil_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterRedDevil_Wave6 값 비교', 'B1_2_MonsterRedDevil_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterRedDevil_Wave6 값 비교', 'monster:B1_2_MonsterRedDevil_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterRedDevil_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스8, async () => {
    await test.step('웨이브를 넘겨 악마 B1_2_MonsterSlime_Wave6 값 읽기', async () => {
      await verify('고양이 마을 2 판이 열린다', await 맵에있게(game, '고양이 마을 2', 'BossRoom1_2'), 'BossRoom1_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom1_2', ['B1_2_MonsterSlime_Wave6']);
      const 기대 = 값['B1_2_MonsterSlime_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B1_2_MonsterSlime_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B1_2_MonsterSlime_Wave6 값 비교', 'B1_2_MonsterSlime_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B1_2_MonsterSlime_Wave6 값 비교', 'monster:B1_2_MonsterSlime_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B1_2_MonsterSlime_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
