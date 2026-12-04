import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 나올때까지넘기기, 다른칸수, 맵에있게, 종류값읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "B3_2_MonsterRedDevil_Wave4": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":55,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterGhost_Wave5": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":116,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterRangeDevil_Wave5": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":137,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":8,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterRedDevil_Wave5": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":77,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterSlime_Wave5": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":140,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterGhost_Wave6": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":162,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterRangeDevil_Wave6": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":192,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":4,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":8,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":8,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterRedDevil_Wave6": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":108,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":7,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_MonsterSlime_Wave6": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":200,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":2,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":2,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1},
  "B3_2_Boss": {"MonsterAI.TypeData.Rad":0.5,"MonsterAI.TypeData.MaxHP":2750,"MonsterAI.TypeData.Damage":0,"MonsterAI.TypeData.AccSpeed":10,"MonsterAI.TypeData.MaxSpeed":5,"MonsterAI.TypeData.UIOffset":1,"ClientCharacter.k_SpeedParam":-823668238,"MonsterAI.TypeData.AttackTime":1,"ClientCharacter.HitStopSeconds":0.06,"MonsterAI.TypeData.AttackRange":0,"MonsterHitReaction.FlashSeconds":0.05,"MonsterHitReaction.ShakeSeconds":0.15,"MonsterHitReaction.ShakeDistance":0.1,"MonsterAI.TypeData.RangeAttackTime":0,"ClientCharacter.k_AnimatorKeepFrames":10,"ServerCharacter.k_BombServerCooldown":4.5,"MonsterAI.monsterEffectData.slowLevel1":0.6,"MonsterAI.monsterEffectData.slowLevel2":0.55,"MonsterAI.monsterEffectData.slowLevel3":0.5,"MonsterAI.monsterEffectData.slowLevel4":0.45,"MonsterAI.monsterEffectData.slowLevel5":0.4,"MinimapWorldObject.MinimapIconSortOrder":2,"MonsterAI.monsterEffectData.PoisonDamage":4,"MonsterAI.monsterEffectData.PoisonSubTime":3,"MonsterAI.monsterEffectData.PoisonDamageTime":1,"MonsterAI.TypeData.PlantStunSkill.MarkDuration":3},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-STAGE-157',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave4 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-STAGE-158',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave5 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-STAGE-159',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRangeDevil_Wave5 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRangeDevil_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-STAGE-160',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave5 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-STAGE-161',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterSlime_Wave5 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterSlime_Wave5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스6 = defineCase({
  tcId: 'CAT-FN-STAGE-162',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave6 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스7 = defineCase({
  tcId: 'CAT-FN-STAGE-163',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRangeDevil_Wave6 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRangeDevil_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스8 = defineCase({
  tcId: 'CAT-FN-STAGE-164',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave6 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스9 = defineCase({
  tcId: 'CAT-FN-STAGE-165',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_MonsterSlime_Wave6 값 읽기 시 요구사항 값과 다른 악마 B3_2_MonsterSlime_Wave6 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

const 케이스10 = defineCase({
  tcId: 'CAT-FN-STAGE-166',
  name: '메리 크리스마스 판 웨이브를 넘겨 악마 B3_2_Boss 값 읽기 시 요구사항 값과 다른 악마 B3_2_Boss 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['메리 크리스마스 판에 들어간 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-046',
  name: '메리 크리스마스 판에 들어가 웨이브를 넘기며 4웨이브 ~ 보스 악마 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5, 케이스6, 케이스7, 케이스8, 케이스9, 케이스10],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('메리 크리스마스 판 진입', async () => {
    await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2');
  });

  await test.case(케이스1, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave4 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRedDevil_Wave4']);
      const 기대 = 값['B3_2_MonsterRedDevil_Wave4'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRedDevil_Wave4', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRedDevil_Wave4 값 비교', 'B3_2_MonsterRedDevil_Wave4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRedDevil_Wave4 값 비교', 'monster:B3_2_MonsterRedDevil_Wave4', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave5 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterGhost_Wave5']);
      const 기대 = 값['B3_2_MonsterGhost_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterGhost_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterGhost_Wave5 값 비교', 'B3_2_MonsterGhost_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterGhost_Wave5 값 비교', 'monster:B3_2_MonsterGhost_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRangeDevil_Wave5 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRangeDevil_Wave5']);
      const 기대 = 값['B3_2_MonsterRangeDevil_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRangeDevil_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRangeDevil_Wave5 값 비교', 'B3_2_MonsterRangeDevil_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRangeDevil_Wave5 값 비교', 'monster:B3_2_MonsterRangeDevil_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRangeDevil_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave5 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRedDevil_Wave5']);
      const 기대 = 값['B3_2_MonsterRedDevil_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRedDevil_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRedDevil_Wave5 값 비교', 'B3_2_MonsterRedDevil_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRedDevil_Wave5 값 비교', 'monster:B3_2_MonsterRedDevil_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterSlime_Wave5 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterSlime_Wave5']);
      const 기대 = 값['B3_2_MonsterSlime_Wave5'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterSlime_Wave5', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterSlime_Wave5 값 비교', 'B3_2_MonsterSlime_Wave5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterSlime_Wave5 값 비교', 'monster:B3_2_MonsterSlime_Wave5', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterSlime_Wave5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스6, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterGhost_Wave6 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterGhost_Wave6']);
      const 기대 = 값['B3_2_MonsterGhost_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterGhost_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterGhost_Wave6 값 비교', 'B3_2_MonsterGhost_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterGhost_Wave6 값 비교', 'monster:B3_2_MonsterGhost_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterGhost_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스7, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRangeDevil_Wave6 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRangeDevil_Wave6']);
      const 기대 = 값['B3_2_MonsterRangeDevil_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRangeDevil_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRangeDevil_Wave6 값 비교', 'B3_2_MonsterRangeDevil_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRangeDevil_Wave6 값 비교', 'monster:B3_2_MonsterRangeDevil_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRangeDevil_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스8, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterRedDevil_Wave6 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterRedDevil_Wave6']);
      const 기대 = 값['B3_2_MonsterRedDevil_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterRedDevil_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterRedDevil_Wave6 값 비교', 'B3_2_MonsterRedDevil_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterRedDevil_Wave6 값 비교', 'monster:B3_2_MonsterRedDevil_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterRedDevil_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스9, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_MonsterSlime_Wave6 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_MonsterSlime_Wave6']);
      const 기대 = 값['B3_2_MonsterSlime_Wave6'];
      const 읽음 = await 종류값읽기(game, 'B3_2_MonsterSlime_Wave6', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_MonsterSlime_Wave6 값 비교', 'B3_2_MonsterSlime_Wave6 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_MonsterSlime_Wave6 값 비교', 'monster:B3_2_MonsterSlime_Wave6', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_MonsterSlime_Wave6 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스10, async () => {
    await test.step('웨이브를 넘겨 악마 B3_2_Boss 값 읽기', async () => {
      await verify('메리 크리스마스 판이 열린다', await 맵에있게(game, '메리 크리스마스', 'BossRoom3_2'), 'BossRoom3_2', { blocker: true });
      await 나올때까지넘기기(game, 'BossRoom3_2', ['B3_2_Boss']);
      const 기대 = 값['B3_2_Boss'];
      const 읽음 = await 종류값읽기(game, 'B3_2_Boss', 기대);
      if (읽음 === null) await verify.unread('악마 B3_2_Boss 값 비교', 'B3_2_Boss 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('악마 B3_2_Boss 값 비교', 'monster:B3_2_Boss', 읽음, 기대));
      await verify('요구사항 값과 다른 악마 B3_2_Boss 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
