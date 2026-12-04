import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 다른칸수, 맵에있게, 심어서레벨까지, 종류값읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "Mushroom_Level1": {"PlantStatus.TypeData.Level":1,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":1,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.2,"PlantStatus.TypeData.UIOffset":0.5,"PlantStatus.TypeData.TargetNum":3,"PlantStatus.TypeData.MaxMeatnum":3,"PlantStatus.TypeData.AttackRange":8,"PlantStatus.TypeData.ReturnMeatnum":5,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
  "Mushroom_Level2": {"PlantStatus.TypeData.Level":2,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":2,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.2,"PlantStatus.TypeData.UIOffset":1,"PlantStatus.TypeData.TargetNum":4,"PlantStatus.TypeData.MaxMeatnum":5,"PlantStatus.TypeData.AttackRange":8,"PlantStatus.TypeData.ReturnMeatnum":6,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":3},
  "Mushroom_Level3": {"PlantStatus.TypeData.Level":3,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":3,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.2,"PlantStatus.TypeData.UIOffset":1.1,"PlantStatus.TypeData.TargetNum":5,"PlantStatus.TypeData.MaxMeatnum":7,"PlantStatus.TypeData.AttackRange":8,"PlantStatus.TypeData.ReturnMeatnum":9,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":4},
  "Mushroom_Level4": {"PlantStatus.TypeData.Level":4,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":4,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.2,"PlantStatus.TypeData.UIOffset":0.5,"PlantStatus.TypeData.TargetNum":6,"PlantStatus.TypeData.MaxMeatnum":15,"PlantStatus.TypeData.AttackRange":8,"PlantStatus.TypeData.ReturnMeatnum":14,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
  "Mushroom_Level5": {"PlantStatus.TypeData.Level":5,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":5,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.2,"PlantStatus.TypeData.UIOffset":0.5,"PlantStatus.TypeData.TargetNum":8,"PlantStatus.TypeData.MaxMeatnum":0,"PlantStatus.TypeData.AttackRange":8,"PlantStatus.TypeData.ReturnMeatnum":25,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-PLANT-048',
  name: '소심한 눈사람 판 눈 버섯 레벨 1 값 읽기 시 요구사항 값과 다른 눈 버섯 레벨 1 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-PLANT-049',
  name: '소심한 눈사람 판 눈 버섯 레벨 2 값 읽기 시 요구사항 값과 다른 눈 버섯 레벨 2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-PLANT-050',
  name: '소심한 눈사람 판 눈 버섯 레벨 3 값 읽기 시 요구사항 값과 다른 눈 버섯 레벨 3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-PLANT-051',
  name: '소심한 눈사람 판 눈 버섯 레벨 4 값 읽기 시 요구사항 값과 다른 눈 버섯 레벨 4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-PLANT-052',
  name: '소심한 눈사람 판 눈 버섯 레벨 5 값 읽기 시 요구사항 값과 다른 눈 버섯 레벨 5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-067',
  name: '소심한 눈사람 판에서 눈 버섯을 심고 레벨 5 까지 키우며 값을 읽는다',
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
    await test.step('눈 버섯 레벨 1 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Mushroom', 1);
      const 기대 = 값['Mushroom_Level1'];
      const 읽음 = await 종류값읽기(game, 'Mushroom_Level1', 기대);
      if (읽음 === null) await verify.unread('눈 버섯 레벨 1 값 비교', 'Mushroom_Level1 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('눈 버섯 레벨 1 값 비교', 'plant:Mushroom_Level1', 읽음, 기대));
      await verify('요구사항 값과 다른 눈 버섯 레벨 1 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('눈 버섯 레벨 2 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Mushroom', 2);
      const 기대 = 값['Mushroom_Level2'];
      const 읽음 = await 종류값읽기(game, 'Mushroom_Level2', 기대);
      if (읽음 === null) await verify.unread('눈 버섯 레벨 2 값 비교', 'Mushroom_Level2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('눈 버섯 레벨 2 값 비교', 'plant:Mushroom_Level2', 읽음, 기대));
      await verify('요구사항 값과 다른 눈 버섯 레벨 2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('눈 버섯 레벨 3 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Mushroom', 3);
      const 기대 = 값['Mushroom_Level3'];
      const 읽음 = await 종류값읽기(game, 'Mushroom_Level3', 기대);
      if (읽음 === null) await verify.unread('눈 버섯 레벨 3 값 비교', 'Mushroom_Level3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('눈 버섯 레벨 3 값 비교', 'plant:Mushroom_Level3', 읽음, 기대));
      await verify('요구사항 값과 다른 눈 버섯 레벨 3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('눈 버섯 레벨 4 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Mushroom', 4);
      const 기대 = 값['Mushroom_Level4'];
      const 읽음 = await 종류값읽기(game, 'Mushroom_Level4', 기대);
      if (읽음 === null) await verify.unread('눈 버섯 레벨 4 값 비교', 'Mushroom_Level4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('눈 버섯 레벨 4 값 비교', 'plant:Mushroom_Level4', 읽음, 기대));
      await verify('요구사항 값과 다른 눈 버섯 레벨 4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('눈 버섯 레벨 5 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["불 꽃", "눈 버섯", "독뿡이"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Mushroom', 5);
      const 기대 = 값['Mushroom_Level5'];
      const 읽음 = await 종류값읽기(game, 'Mushroom_Level5', 기대);
      if (읽음 === null) await verify.unread('눈 버섯 레벨 5 값 비교', 'Mushroom_Level5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('눈 버섯 레벨 5 값 비교', 'plant:Mushroom_Level5', 읽음, 기대));
      await verify('요구사항 값과 다른 눈 버섯 레벨 5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
