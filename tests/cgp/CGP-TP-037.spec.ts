import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  마지막웨이브시작까지,
  미리보기닫기,
  보스에폭탄던지기,
  불꽃심기,
  불꽃키우고서기,
  새튜토리얼에들어가기,
  첫악마자리기다리기,
} from './helpers/case-tutorial.helper.js';
import { 거리, 위치 } from './helpers/stage.helper.js';
import { 튜토리얼화면 } from './pages/tutorial.page.js';

const 마지막길 = defineCase({
  tcId: 'CGP-FN-766',
  name: '튜토리얼 마지막 웨이브가 시작되면 악마가 출현 지점 한 곳에서 나와 길 하나로 세계수까지 온다',
  platforms: ['windows'],
  precondition: ['튜토리얼 마지막 웨이브가 시작됐다'],
  params: null,
  expected: z.object({
    길수: z.number().describe('마지막 웨이브의 길 수').default(1),
    거리한도: z.number().describe('악마와 출현 지점 · 길 끝과 세계수가 떨어져도 되는 거리 — 5 이상').default(5),
  }),
});

const 보스폭탄 = defineCase({
  tcId: 'CGP-FN-660',
  name: '튜토리얼 보스 큰 유령에게 폭탄을 던지면 보스가 기절하지 않는다',
  platforms: ['windows'],
  precondition: ['튜토리얼 보스 큰 유령이 나왔다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-037',
  name: '튜토리얼 마지막 웨이브 — 길 하나와 보스',
  platforms: ['windows'],
  precondition: [],
  cases: [마지막길, 보스폭탄],
});

test(procedure, async ({ game }) => {
  const 화면 = 튜토리얼화면.잡기(game);

  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  await test.case(마지막길, async ({ expected }) => {
    await test.step('튜토리얼 마지막 웨이브를 시작한다', async () => {
      await 새튜토리얼에들어가기(game);
      await 마지막웨이브시작까지(game);
      await verify('튜토리얼 마지막 웨이브가 시작됐다', await 화면.과제이름(), 'DefendLumikantle', { blocker: true });
      await 불꽃심기(game, [[27.3, 8.1], [28, 15]]);
    });
    await test.step('마지막 웨이브에서 악마가 나오는 위치와 길을 확인한다', async () => {
      const 출현자리 = (await 화면.출현지점들())[await 화면.고정길번호()];
      const 길들 = await 화면.길점들();
      const 쓰는길 = 길들[`길${(await 화면.고정길번호()) + 1}`] ?? [];
      const 길끝 = 쓰는길[쓰는길.length - 1];
      const 세계수자리 = await 위치(game, '/Lumikantle');
      const 첫악마거리 = 출현자리 === undefined ? NaN : await 첫악마자리기다리기(화면, 출현자리);
      const 길끝거리 = 길끝 === undefined ? NaN : 거리(길끝, 세계수자리);
      const 길하나 = await verify('마지막 웨이브에 악마가 오는 길이 1개다', await 화면.길수(), expected.길수);
      const 출현곁 = await verify('처음 나온 악마가 출현 지점에서 거리 5 이내에 있다', 첫악마거리 <= expected.거리한도, true);
      const 세계수곁 = await verify('악마가 오는 길의 끝이 세계수에서 거리 5 이내에 있다', 길끝거리 <= expected.거리한도, true);
      await verify('악마가 출현 지점 한 곳에서 나와 길 하나로 세계수까지 온다', 길하나 && 출현곁 && 세계수곁, true);
    });
  });

  await test.case(보스폭탄, async () => {
    await test.step('튜토리얼에서 보스 큰 유령이 나올 때까지 기다린다', async () => {
      await 불꽃키우고서기(game, 3, [26, 3.8]);
      await 화면.보스나올때까지(150_000);
    });
    await test.step('보스에게 폭탄을 던진다', async () => {
      const 결과 = await 보스에폭탄던지기(game, 화면, 8, 12);
      const 던짐 = await verify('보스 쪽으로 폭탄이 날아간다', 결과.던졌다, true);
      const 읽음 = await verify('폭탄을 던진 뒤 보스 기절 값이 읽힌다', 결과.읽은횟수 > 0, true);
      await verify('보스가 기절하지 않는다', !결과.기절했다 && 던짐 && 읽음, true);
    });
  });
});
