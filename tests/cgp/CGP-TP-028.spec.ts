import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

const 성장효과 = defineCase({
  tcId: 'CGP-FN-677',
  name: '아기별꽃이 성장하면 더 많은 악마를 공격한다',
  platforms: ['windows'],
  precondition: [
    '아기별꽃 레벨 1 과 레벨 2 를 견줄 수 있다',
    '독뿡이 레벨 1 과 레벨 2 를 견줄 수 있다',
    '쌍둥이 꽃 레벨 1 과 레벨 2 를 견줄 수 있다',
    '불꽃 레벨 1 과 레벨 2 를 견줄 수 있다',
    '눈 버섯 레벨 1 과 레벨 2 를 견줄 수 있다',
  ],
  held: '보류 — 식물 레벨마다 치는 악마 수 · 독 · 씨앗 수 · 터지는 크기 · 얼림을 읽는 칸을 모른다(해 본 것: 20261130004458647-빠진칸살펴보기.json · 풀의 식물 틀 묶음에는 PlantStatus 가 없고 아기별꽃 레벨 1 · 2 TargetNum 은 둘 다 1 이었음 1번)',
  params: z.object({
    칸자리: z.string().describe('레벨마다 성장 효과를 읽을 칸 — 「식물 주소 · 컴포넌트.칸」 꼴, 식물 주소의 레벨 자리는 {레벨}'),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-028',
  name: '식물 다섯 — 성장 효과',
  platforms: ['windows'],
  precondition: [],
  cases: [성장효과],
});

test(procedure, async ({ game }) => {
  await test.case(성장효과, async ({ params }) => {
    const [틀, 칸] = params.칸자리.split(' · ');
    const 값 = async (종류: string, 레벨: number): Promise<number> => Number(await game.get((틀 ?? '').replace('{종류}', 종류).replace('{레벨}', String(레벨)), 칸 ?? ''));
    await test.step('아기별꽃 레벨 1 과 레벨 2 가 치는 악마 수를 견준다', async () => {
      await verify('아기별꽃이 성장하면 더 많은 악마를 공격한다', (await 값('Sniper', 2)) > (await 값('Sniper', 1)), true);
    });
    await test.step('독뿡이 레벨 1 과 레벨 2 의 독을 견준다', async () => {
      await verify('독뿡이는 성장할수록 더 많은 독을 부여한다', (await 값('Poisoner', 2)) > (await 값('Poisoner', 1)), true);
    });
    await test.step('쌍둥이 꽃 레벨 1 과 레벨 2 의 씨앗 수를 견준다', async () => {
      await verify('쌍둥이 꽃은 성장할수록 더 많은 씨앗을 날린다', (await 값('Blaster', 2)) > (await 값('Blaster', 1)), true);
    });
    await test.step('불꽃 레벨 1 과 레벨 2 의 터지는 크기를 견준다', async () => {
      await verify('불꽃은 성장할수록 더 크게 터진다', (await 값('RedFlower', 2)) > (await 값('RedFlower', 1)), true);
    });
    await test.step('눈 버섯 레벨 1 과 레벨 2 의 얼림을 견준다', async () => {
      await verify('눈 버섯은 성장할수록 더 많은 악마를 더 느리게 만든다', (await 값('Mushroom', 2)) > (await 값('Mushroom', 1)), true);
    });
  });
});
