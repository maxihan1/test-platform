import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 다른칸수, 맵에있게, 심어서레벨까지, 종류값읽기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "Blaster_Level1": {"PlantStatus.TypeData.Level":1,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":10,"PlantStatus.TypeData.ShotNum":1,"PlantStatus.TypeData.ColRange":1.4,"PlantStatus.TypeData.UIOffset":0.5,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.MaxMeatnum":5,"PlantStatus.TypeData.AttackRange":7,"PlantStatus.TypeData.ReturnMeatnum":5,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
  "Blaster_Level2": {"PlantStatus.TypeData.Level":2,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":20,"PlantStatus.TypeData.ShotNum":2,"PlantStatus.TypeData.ColRange":1.4,"PlantStatus.TypeData.UIOffset":1,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.MaxMeatnum":10,"PlantStatus.TypeData.AttackRange":8,"PlantStatus.TypeData.ReturnMeatnum":7,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":4},
  "Blaster_Level3": {"PlantStatus.TypeData.Level":3,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":30,"PlantStatus.TypeData.ShotNum":2,"PlantStatus.TypeData.ColRange":1.4,"PlantStatus.TypeData.UIOffset":1.1,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.MaxMeatnum":15,"PlantStatus.TypeData.AttackRange":10,"PlantStatus.TypeData.ReturnMeatnum":14,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":5},
  "Blaster_Level4": {"PlantStatus.TypeData.Level":4,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":40,"PlantStatus.TypeData.ShotNum":3,"PlantStatus.TypeData.ColRange":1.4,"PlantStatus.TypeData.UIOffset":0.5,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.MaxMeatnum":25,"PlantStatus.TypeData.AttackRange":10,"PlantStatus.TypeData.ReturnMeatnum":25,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
  "Blaster_Level5": {"PlantStatus.TypeData.Level":5,"PlantStatus.TypeData.MaxHP":5,"PlantStatus.TypeData.Damage":50,"PlantStatus.TypeData.ShotNum":3,"PlantStatus.TypeData.ColRange":1.4,"PlantStatus.TypeData.UIOffset":0.5,"PlantStatus.TypeData.TargetNum":0,"PlantStatus.TypeData.MaxMeatnum":0,"PlantStatus.TypeData.AttackRange":11,"PlantStatus.TypeData.ReturnMeatnum":42,"PlantStatus.TypeData.HPConsumeSpeed":0.05,"PlantStatus.TypeData.ConstructMeatnum":5,"PlantStatus.TypeData.SelectedCircleSize":2},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-PLANT-063',
  name: '소심한 눈사람 판 쌍둥이 꽃 레벨 1 값 읽기 시 요구사항 값과 다른 쌍둥이 꽃 레벨 1 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-PLANT-064',
  name: '소심한 눈사람 판 쌍둥이 꽃 레벨 2 값 읽기 시 요구사항 값과 다른 쌍둥이 꽃 레벨 2 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스3 = defineCase({
  tcId: 'CAT-FN-PLANT-065',
  name: '소심한 눈사람 판 쌍둥이 꽃 레벨 3 값 읽기 시 요구사항 값과 다른 쌍둥이 꽃 레벨 3 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스4 = defineCase({
  tcId: 'CAT-FN-PLANT-066',
  name: '소심한 눈사람 판 쌍둥이 꽃 레벨 4 값 읽기 시 요구사항 값과 다른 쌍둥이 꽃 레벨 4 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스5 = defineCase({
  tcId: 'CAT-FN-PLANT-067',
  name: '소심한 눈사람 판 쌍둥이 꽃 레벨 5 값 읽기 시 요구사항 값과 다른 쌍둥이 꽃 레벨 5 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-027',
  name: '소심한 눈사람 판에 쌍둥이 꽃을 골라 들어가 심고 레벨 5 까지 키우며 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2, 케이스3, 케이스4, 케이스5],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('소심한 눈사람 판 진입', async () => {
    await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["쌍둥이 꽃", "불 꽃", "눈 버섯"], true);
  });

  await test.case(케이스1, async () => {
    await test.step('쌍둥이 꽃 레벨 1 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["쌍둥이 꽃", "불 꽃", "눈 버섯"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Blaster', 1);
      const 기대 = 값['Blaster_Level1'];
      const 읽음 = await 종류값읽기(game, 'Blaster_Level1', 기대);
      if (읽음 === null) await verify.unread('쌍둥이 꽃 레벨 1 값 비교', 'Blaster_Level1 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('쌍둥이 꽃 레벨 1 값 비교', 'plant:Blaster_Level1', 읽음, 기대));
      await verify('요구사항 값과 다른 쌍둥이 꽃 레벨 1 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('쌍둥이 꽃 레벨 2 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["쌍둥이 꽃", "불 꽃", "눈 버섯"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Blaster', 2);
      const 기대 = 값['Blaster_Level2'];
      const 읽음 = await 종류값읽기(game, 'Blaster_Level2', 기대);
      if (읽음 === null) await verify.unread('쌍둥이 꽃 레벨 2 값 비교', 'Blaster_Level2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('쌍둥이 꽃 레벨 2 값 비교', 'plant:Blaster_Level2', 읽음, 기대));
      await verify('요구사항 값과 다른 쌍둥이 꽃 레벨 2 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스3, async () => {
    await test.step('쌍둥이 꽃 레벨 3 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["쌍둥이 꽃", "불 꽃", "눈 버섯"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Blaster', 3);
      const 기대 = 값['Blaster_Level3'];
      const 읽음 = await 종류값읽기(game, 'Blaster_Level3', 기대);
      if (읽음 === null) await verify.unread('쌍둥이 꽃 레벨 3 값 비교', 'Blaster_Level3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('쌍둥이 꽃 레벨 3 값 비교', 'plant:Blaster_Level3', 읽음, 기대));
      await verify('요구사항 값과 다른 쌍둥이 꽃 레벨 3 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스4, async () => {
    await test.step('쌍둥이 꽃 레벨 4 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["쌍둥이 꽃", "불 꽃", "눈 버섯"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Blaster', 4);
      const 기대 = 값['Blaster_Level4'];
      const 읽음 = await 종류값읽기(game, 'Blaster_Level4', 기대);
      if (읽음 === null) await verify.unread('쌍둥이 꽃 레벨 4 값 비교', 'Blaster_Level4 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('쌍둥이 꽃 레벨 4 값 비교', 'plant:Blaster_Level4', 읽음, 기대));
      await verify('요구사항 값과 다른 쌍둥이 꽃 레벨 4 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스5, async () => {
    await test.step('쌍둥이 꽃 레벨 5 값 읽기', async () => {
      await verify('소심한 눈사람 판이 열린다', await 맵에있게(game, '소심한 눈사람', 'BossRoom3', ["쌍둥이 꽃", "불 꽃", "눈 버섯"]), 'BossRoom3', { blocker: true });
      await 심어서레벨까지(game, 'Blaster', 5);
      const 기대 = 값['Blaster_Level5'];
      const 읽음 = await 종류값읽기(game, 'Blaster_Level5', 기대);
      if (읽음 === null) await verify.unread('쌍둥이 꽃 레벨 5 값 비교', 'Blaster_Level5 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('쌍둥이 꽃 레벨 5 값 비교', 'plant:Blaster_Level5', 읽음, 기대));
      await verify('요구사항 값과 다른 쌍둥이 꽃 레벨 5 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
