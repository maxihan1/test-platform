import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 다른칸수, 맵에있게, 심어서레벨까지, 종류값읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "RedFlower_Level1": {"PlantStatus.MaxHP":5,"PlantStatus.MaxMeatnum":5,"PlantStatus.PlantLevel":1,"PlantStatus.HPConsumeSpeed":0.05,"PlantStatus.TypeData.Level":1,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.AuraDamageBonus":0.2,"PlantStatus.HealFirstHPRate":0.8,"PlantStatus.TypeData.Damage":30,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.1,"PlantStatus.TypeData.UIOffset":0.5,"ClientCharacter.HitStopSeconds":0.06,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.AttackTime":5,"PlantStatus.TypeData.MaxMeatnum":5,"PlantStatus.TypeData.AttackRange":7,"PlantStatus.TypeData.ReturnMeatnum":5,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"ServerCharacter.k_BombServerCooldown":4.5,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
  "RedFlower_Level2": {"PlantStatus.TypeData.Level":2,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":50,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.1,"PlantStatus.TypeData.UIOffset":1,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.MaxMeatnum":10,"PlantStatus.TypeData.AttackRange":7,"PlantStatus.TypeData.ReturnMeatnum":7,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
  "RedFlower_Level3": {"PlantStatus.TypeData.Level":3,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":70,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.1,"PlantStatus.TypeData.UIOffset":1.1,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.MaxMeatnum":15,"PlantStatus.TypeData.AttackRange":7,"PlantStatus.TypeData.ReturnMeatnum":14,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":3},
  "RedFlower_Level4": {"PlantStatus.TypeData.Level":4,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":90,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.1,"PlantStatus.TypeData.UIOffset":0.5,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.MaxMeatnum":25,"PlantStatus.TypeData.AttackRange":7,"PlantStatus.TypeData.ReturnMeatnum":25,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
  "RedFlower_Level5": {"PlantStatus.MaxHP":5,"PlantStatus.MaxMeatnum":0,"PlantStatus.PlantLevel":5,"PlantStatus.HPConsumeSpeed":0.05,"PlantStatus.TypeData.Level":5,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.AuraDamageBonus":0.2,"PlantStatus.HealFirstHPRate":0.8,"PlantStatus.TypeData.Damage":140,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.1,"PlantStatus.TypeData.UIOffset":0.5,"ClientCharacter.HitStopSeconds":0.06,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.AttackTime":5,"PlantStatus.TypeData.MaxMeatnum":0,"PlantStatus.TypeData.AttackRange":7,"PlantStatus.TypeData.ReturnMeatnum":42,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"ServerCharacter.k_BombServerCooldown":4.5,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-PLANT-043',
  name: '소심한 눈사람 판 불 꽃 레벨 1 값 읽기 시 요구사항 값과 다른 불 꽃 레벨 1 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-PLANT-044',
  name: '소심한 눈사람 판 불 꽃 레벨 2 값 읽기 시 요구사항 값과 다른 불 꽃 레벨 2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-PLANT-045',
  name: '소심한 눈사람 판 불 꽃 레벨 3 값 읽기 시 요구사항 값과 다른 불 꽃 레벨 3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-PLANT-046',
  name: '소심한 눈사람 판 불 꽃 레벨 4 값 읽기 시 요구사항 값과 다른 불 꽃 레벨 4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-PLANT-047',
  name: '소심한 눈사람 판 불 꽃 레벨 5 값 읽기 시 요구사항 값과 다른 불 꽃 레벨 5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-025',
  name: '소심한 눈사람 판에서 불 꽃을 심고 레벨 5 까지 키우며 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판 진입', async () => {
    await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"], true);
  });

  await test.case(케이스1, async () => {
    await test.step('불 꽃 레벨 1 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'RedFlower', 1);
      const 기대 = 값['RedFlower_Level1'];
      const 읽음 = await 종류값읽기(game, 'RedFlower_Level1', 기대);
      if (읽음 === null) await verify.unread('불 꽃 레벨 1 값 비교', 'RedFlower_Level1 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('불 꽃 레벨 1 값 비교', 'plant:RedFlower_Level1', 읽음, 기대));
      await verify('요구사항 값과 다른 불 꽃 레벨 1 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('불 꽃 레벨 2 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'RedFlower', 2);
      const 기대 = 값['RedFlower_Level2'];
      const 읽음 = await 종류값읽기(game, 'RedFlower_Level2', 기대);
      if (읽음 === null) await verify.unread('불 꽃 레벨 2 값 비교', 'RedFlower_Level2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('불 꽃 레벨 2 값 비교', 'plant:RedFlower_Level2', 읽음, 기대));
      await verify('요구사항 값과 다른 불 꽃 레벨 2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('불 꽃 레벨 3 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'RedFlower', 3);
      const 기대 = 값['RedFlower_Level3'];
      const 읽음 = await 종류값읽기(game, 'RedFlower_Level3', 기대);
      if (읽음 === null) await verify.unread('불 꽃 레벨 3 값 비교', 'RedFlower_Level3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('불 꽃 레벨 3 값 비교', 'plant:RedFlower_Level3', 읽음, 기대));
      await verify('요구사항 값과 다른 불 꽃 레벨 3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('불 꽃 레벨 4 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'RedFlower', 4);
      const 기대 = 값['RedFlower_Level4'];
      const 읽음 = await 종류값읽기(game, 'RedFlower_Level4', 기대);
      if (읽음 === null) await verify.unread('불 꽃 레벨 4 값 비교', 'RedFlower_Level4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('불 꽃 레벨 4 값 비교', 'plant:RedFlower_Level4', 읽음, 기대));
      await verify('요구사항 값과 다른 불 꽃 레벨 4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('불 꽃 레벨 5 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'RedFlower', 5);
      const 기대 = 값['RedFlower_Level5'];
      const 읽음 = await 종류값읽기(game, 'RedFlower_Level5', 기대);
      if (읽음 === null) await verify.unread('불 꽃 레벨 5 값 비교', 'RedFlower_Level5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('불 꽃 레벨 5 값 비교', 'plant:RedFlower_Level5', 읽음, 기대));
      await verify('요구사항 값과 다른 불 꽃 레벨 5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
