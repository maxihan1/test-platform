import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import {
  고기넉넉할때까지,
  고기를적게만들기,
  마지막심은이름,
  모서리자리,
  미리보기닫기,
  엑스두번시도,
  엑스두번심기,
  자리에서심기,
  카드넘기기,
  카드맞추기,
  카드열기,
  카드열렸나,
  카드이름,
  카운트다운심기,
  카운트다운중,
} from './helpers/case-plant.helper.js';
import { 판에들어가기 } from './helpers/flow.helper.js';

const 심기카운트다운 = defineCase({
  tcId: 'CGP-FN-803',
  name: '카운트다운 중에도 빈 자리에서 X 를 두 번 누르면 식물이 심긴다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지가 막 열려 카운트다운 중이다'],
  params: null,
  expected: null,
});

const 심기와고기 = defineCase({
  tcId: 'CGP-FN-663',
  name: '스테이지에서 X 를 누른 뒤 X 를 한 번 더 누르면 고양이 자리에 식물이 심긴다',
  platforms: ['windows'],
  precondition: ['첫 맵 스테이지에 고기가 5 넘게 있다'],
  params: null,
  expected: z.object({
    줄어드는고기: z.number().describe('식물 하나를 심으면 줄어드는 고기').default(5),
  }),
});

const 카드시작 = defineCase({
  tcId: 'CGP-FN-739',
  name: '식물을 심은 뒤 X 로 심기 카드를 열면 마지막에 심은 식물 카드에서 시작한다',
  platforms: ['windows'],
  precondition: ['불꽃이 아닌 식물을 방금 심었다'],
  params: null,
  expected: null,
});

const 카드넘기기케이스 = defineCase({
  tcId: 'CGP-FN-807',
  name: '심기 카드에서 E 를 치면 다음 식물로 넘어간다',
  platforms: ['windows'],
  precondition: ['심기 카드가 열려 있다', '심기 카드가 마지막 식물에 있다', '심기 카드가 첫 식물에 있다'],
  params: null,
  expected: z.object({
    칸순서: z.string().describe('심기 카드가 도는 식물 순서 — 식물 칸에 채운 차례대로 쉼표로 이은 이름 셋').default('불꽃,쌍둥이 꽃,아기별꽃'),
  }),
});

const 고기모자람 = defineCase({
  tcId: 'CGP-FN-799',
  name: '고기가 5 보다 적으면 빈 자리에서 X 를 두 번 눌러도 식물이 심기지 않는다',
  platforms: ['windows'],
  precondition: ['고기가 5 보다 적다'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-016',
  name: '식물 심기 — 심기 카드와 고기',
  platforms: ['windows'],
  precondition: [],
  cases: [심기카운트다운, 심기와고기, 카드시작, 카드넘기기케이스, 고기모자람],
});

test(procedure, async ({ game }) => {
  await test.cleanup('열려 있는 심기 미리보기를 닫는다', async () => {
    await 미리보기닫기(game);
  });

  let 마지막심은: string = '';

  await test.case(심기카운트다운, async () => {
    await test.step('카운트다운 중인 첫 맵 스테이지를 준비한다', async () => {
      await 판에들어가기(game);
      await verify('첫 맵 스테이지가 막 열려 카운트다운 중이다', await 카운트다운중(game), true, { blocker: true });
    });
    await test.step('카운트다운 동안 빈 자리에서 X 를 두 번 누른다', async () => {
      const 심김 = await 카운트다운심기(game, 모서리자리[0]!);
      await verify('카운트다운 중에도 빈 자리에서 X 를 두 번 누르면 식물이 심긴다', 심김, true);
    });
  });

  await test.case(심기와고기, async ({ expected }) => {
    await test.step('고기가 5 넘게 있는 첫 맵 스테이지를 준비한다', async () => {
      await 고기넉넉할때까지(game, 5, 10);
    });
    const 결과 = { 심김: false, 줄음: 0 };
    await test.step('빈 자리에서 X 를 누른 뒤 X 를 한 번 더 누른다', async () => {
      const 심음 = await 엑스두번심기(game, 모서리자리[1]!);
      결과.줄음 = 심음.고기앞 - 심음.고기뒤;
      결과.심김 = await verify('스테이지에서 X 를 누른 뒤 X 를 한 번 더 누르면 고양이 자리에 식물이 심긴다', 심음.고양이자리에심김, true);
    });
    await test.step('심기 전후 고기를 견준다', async () => {
      await verify('식물이 심긴 뒤 고기가 5 준다', 결과.줄음, expected.줄어드는고기);
    });
  });

  await test.case(카드시작, async () => {
    await test.step('불꽃이 아닌 식물을 방금 심은 상태를 준비한다', async () => {
      const 심음 = await 자리에서심기(game, 모서리자리[2]!, 'Blaster');
      마지막심은 = 마지막심은이름(심음.식물);
      await verify('불꽃이 아닌 식물을 방금 심었다', 마지막심은 !== '' && 마지막심은 !== '불꽃', true, { blocker: true });
    });
    await test.step('다음 빈 자리에서 X 로 심기 카드를 연다', async () => {
      await 미리보기닫기(game);
      const 카드 = await 카드열기(game, [13.8, 31.4]);
      await verify('식물을 심은 뒤 X 로 심기 카드를 열면 마지막에 심은 식물 카드에서 시작한다', 카드, 마지막심은);
    });
  });

  await test.case(카드넘기기케이스, async ({ expected }) => {
    const 칸 = expected.칸순서.split(',');
    const 첫째 = 칸[0] ?? '';
    const 마지막 = 칸[칸.length - 1] ?? '';
    const 다음 = (이름: string): string => 칸[(칸.indexOf(이름) + 1) % 칸.length] ?? '';
    const 앞 = (이름: string): string => 칸[(칸.indexOf(이름) - 1 + 칸.length) % 칸.length] ?? '';

    await test.step('심기 카드를 열어 준비한다', async () => {
      if (!(await 카드열렸나(game))) await 카드열기(game, [13.8, 31.4]);
      await verify('심기 카드가 열려 있다', await 카드열렸나(game), true, { blocker: true });
    });
    await test.step('심기 카드에서 E 를 친다', async () => {
      const 이전 = await 카드이름(game);
      const 뒤 = await 카드넘기기(game, 'E');
      await verify('심기 카드에서 E 를 치면 다음 식물로 넘어간다', 뒤, 다음(이전));
    });
    await test.step('심기 카드를 마지막 식물에 맞춰 준비한다', async () => {
      await verify('심기 카드가 마지막 식물에 있다', await 카드맞추기(game, 마지막, 'E'), true, { blocker: true });
    });
    await test.step('심기 카드 마지막 식물에서 E 를 친다', async () => {
      const 뒤 = await 카드넘기기(game, 'E');
      await verify('마지막 식물에서 E 를 친 뒤에는 첫 식물로 돈다', 뒤, 첫째);
    });
    await test.step('심기 카드에서 Q 를 친다', async () => {
      const 이전 = await 카드이름(game);
      const 뒤 = await 카드넘기기(game, 'Q');
      await verify('Q 를 친 뒤에는 앞 식물로 넘어간다', 뒤, 앞(이전));
    });
    await test.step('심기 카드를 첫 식물에 맞춰 준비한다', async () => {
      await verify('심기 카드가 첫 식물에 있다', await 카드맞추기(game, 첫째, 'Q'), true, { blocker: true });
    });
    await test.step('심기 카드 첫 식물에서 Q 를 친다', async () => {
      const 뒤 = await 카드넘기기(game, 'Q');
      await verify('첫 식물에서 Q 를 친 뒤에는 마지막 식물로 돈다', 뒤, 마지막);
    });
  });

  await test.case(고기모자람, async () => {
    await test.step('고기가 5 보다 적은 상태를 준비한다', async () => {
      const 남은고기 = await 고기를적게만들기(game, [모서리자리[3]!]);
      await verify('고기가 5 보다 적다', 남은고기 < 5, true, { blocker: true });
    });
    await test.step('고기가 5 보다 적을 때 빈 자리에서 X 를 두 번 누른다', async () => {
      const 시도 = await 엑스두번시도(game, [16.8, 29.9]);
      await verify('고기가 5 보다 적으면 빈 자리에서 X 를 두 번 눌러도 식물이 심기지 않는다', 시도.심음, false);
    });
  });
});
