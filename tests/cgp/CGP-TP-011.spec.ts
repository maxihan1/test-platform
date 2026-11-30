import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 다시판에들어가기, 패배까지걸린초 } from './helpers/case-stage.helper.js';
import { 불꽃심기 } from './helpers/recheck3.helper.js';
import { 심긴식물 } from './helpers/stage.helper.js';
import { 결과창 } from './pages/result.page.js';
import { 스테이지화면 } from './pages/stage.page.js';
import { 된때 } from './helpers/case-stage.helper.js';

const 체력아래 = defineCase({
  tcId: 'CGP-FN-758',
  name: '악마를 막지 않고 두면 세계수 체력이 0 에서 멈추지 않고 0 아래로도 내려간다',
  platforms: ['windows'],
  precondition: ['첫 맵에 불꽃 하나를 심고 악마를 막지 않는다'],
  params: null,
  expected: null,
});

const 패배조건 = defineCase({
  tcId: 'CGP-FN-646',
  name: '세계수의 체력이 다 닳으면 패배한다',
  platforms: ['windows'],
  precondition: ['세계수 체력이 0 에 가깝다'],
  params: null,
  expected: null,
});

const 진판시간 = defineCase({
  tcId: 'CGP-FN-794',
  name: '첫 맵 1P 에서 아무것도 막지 않으면 클리어 타임 약 55초에 진다',
  platforms: ['windows'],
  precondition: ['첫 맵 1P 에서 아무것도 막지 않았다'],
  params: z.object({
    허용오차초: z.number().min(0).max(30).describe('진 판 클리어 타임의 허용 오차 — 바꿔도 같은 결과가 나오는 범위 5~15 초').default(11),
  }),
  expected: z.object({
    초: z.number().describe('아무것도 막지 않은 판의 클리어 타임').default(55),
  }),
});

const 끝연출 = defineCase({
  tcId: 'CGP-FN-780',
  name: '세계수가 쓰러지면 끝 연출에 고양이가 단 위에 선다',
  platforms: ['windows'],
  precondition: ['세계수가 쓰러졌다'],
  params: null,
  expected: z.object({
    안내글: z.string().describe('끝 연출 계속 안내').default('Enter 계속'),
  }),
});

const 끝난뒤회수 = defineCase({
  tcId: 'CGP-FN-805',
  name: '판이 끝난 뒤 식물 옆에서 F 를 누르면 식물이 회수되지 않는다',
  platforms: ['windows'],
  precondition: ['판이 끝나 끝 연출이 떠 있다'],
  params: null,
  expected: z.object({
    회수된식물: z.number().describe('F 를 눌러 회수된 식물 수').default(0),
  }),
});

const 등수 = defineCase({
  tcId: 'CGP-FN-683',
  name: '판이 끝나면 처치 점수로 등수를 매겨 1P 받침대에 1등이 보인다',
  platforms: ['windows'],
  precondition: ['판이 끝나 끝 연출이 떠 있다'],
  params: null,
  expected: z.object({
    등수: z.string().describe('1P 받침대 등수').default('1'),
  }),
});

const 패배결과창 = defineCase({
  tcId: 'CGP-FN-727',
  name: '스테이지에서 지면 끝 연출 뒤 Enter 를 누르면 결과 창에 「패 배」가 보인다',
  platforms: ['windows'],
  precondition: ['판이 끝나 끝 연출이 떠 있다'],
  params: null,
  expected: z.object({
    결과글: z.string().describe('결과 창 글').default('패 배'),
  }),
});

const 결과칸 = defineCase({
  tcId: 'CGP-FN-779',
  name: '스테이지에서 지면 결과 창에 「직접 처치」 · 「식물 처치」 · 「중간 보스」 · 「보스」 · 「총점」 칸과 「클리어 타임」 · 「내 순위」 · 「최고 기록」 · 「Enter 계속」이 보인다',
  platforms: ['windows'],
  precondition: ['결과 창이 떠 있다'],
  params: null,
  expected: z.object({
    칸들: z.string().describe('결과 창 칸과 안내').default('직접 처치 · 식물 처치 · 중간 보스 · 보스 · 총점 · 클리어 타임 · 내 순위 · 최고 기록 · Enter 계속'),
  }),
});

const 스팀없는순위 = defineCase({
  tcId: 'CGP-FN-782',
  name: 'Steam 없이 켠 게임에서 판을 지면 결과 창 「내 순위」는 「-」로 보인다',
  platforms: ['windows'],
  precondition: ['결과 창이 떠 있다'],
  params: null,
  expected: z.object({
    내순위: z.string().describe('내 순위 칸').default('-'),
    최고기록: z.string().describe('최고 기록 칸').default('--:--.--'),
  }),
});

export const procedure = defineProcedure({
  procId: 'CGP-TP-011',
  name: '세계수가 쓰러지는 판 — 끝 연출과 결과 창',
  platforms: ['windows'],
  precondition: [],
  cases: [체력아래, 패배조건, 진판시간, 끝연출, 끝난뒤회수, 등수, 패배결과창, 결과칸, 스팀없는순위],
});

const 가까운수 = (값: number, 기대: number, 허용: number): number => (Math.abs(값 - 기대) <= 허용 ? 기대 : Math.round(값 * 10) / 10);

test(procedure, async ({ game }) => {
  const 판 = new 스테이지화면(game);
  const 결과 = new 결과창(game);

  await test.cleanup('치울 것이 없다', async () => undefined);

  await test.case(체력아래, async () => {
    let 열린때 = 0;
    await test.step('첫 맵에 불꽃 하나를 심는다', async () => {
      await 다시판에들어가기(game);
      열린때 = Date.now();
      const 심음 = (await 불꽃심기(game, [28, 34.3])).재불심.심음;
      await verify('첫 맵에 불꽃 하나가 심겨 있다', 심음, 'true', { blocker: true });
    });
    await test.step('세계수 체력이 0 이 될 때까지 기다린다', async () => {
      await 패배까지걸린초(game, 열린때, 90);
      await verify('악마를 막지 않고 두면 세계수 체력이 0 에서 멈추지 않고 0 아래로도 내려간다', (await 판.세계수체력().catch(() => NaN)) < 0, true);
    });
  });

  await test.case(패배조건, async () => {
    await test.step('세계수 체력이 다 닳는 순간을 확인한다', async () => {
      await verify('세계수의 체력이 다 닳으면 패배한다', await 판.졌나().catch(() => false), true);
    });
  });

  await test.case(진판시간, async ({ params, expected }) => {
    let 열린때 = 0;
    await test.step('첫 맵 스테이지를 다시 연다', async () => {
      await 다시판에들어가기(game);
      열린때 = Date.now();
      await verify('첫 맵 스테이지가 열려 있다', await 판.열렸나(5_000), true, { blocker: true });
    });
    await test.step('진 판의 클리어 타임을 확인한다', async () => {
      const 걸린초 = await 패배까지걸린초(game, 열린때, 100, true);
      const 읽은초 = await 판.판시간ms().then((v) => v / 1000, () => NaN);
      const 초 = 읽은초 > 1 ? 읽은초 : 걸린초;
      await verify('첫 맵 1P 에서 아무것도 막지 않으면 클리어 타임 약 55초에 진다', 가까운수(초, expected.초, params.허용오차초), expected.초);
    });
  });

  await test.case(끝연출, async ({ expected }) => {
    await test.step('끝 연출이 뜰 때까지 기다린다', async () => {
      if (!(await 결과.끝연출떴나(30_000))) throw new Error('세계수가 쓰러졌는데 30초 안에 끝 연출이 뜨지 않았습니다');
    });
    await test.step('끝 연출의 고양이를 확인한다', async () => {
      await verify('세계수가 쓰러지면 끝 연출에 고양이가 단 위에 선다', await 결과.끝연출받침대있나(0).catch(() => false), true);
    });
    await test.step('끝 연출의 처치 점수를 확인한다', async () => {
      const 점수들 = await 결과.끝연출점수들().catch(() => []);
      await verify('끝 연출에 처치 점수가 보인다', 점수들.length > 0, true);
    });
    await test.step('끝 연출의 「Enter 계속」을 확인한다', async () => {
      await verify('끝 연출에 「Enter 계속」이 보인다', await 결과.끝연출계속안내글().catch(() => ''), expected.안내글);
    });
  });

  await test.case(끝난뒤회수, async ({ expected }) => {
    await test.step('끝 연출에서 F 를 누른다', async () => {
      const 앞 = (await 심긴식물(game)).length;
      await game.key('F');
      await 된때(async () => (await 심긴식물(game)).length < 앞, 2);
      const 회수됨 = 앞 - (await 심긴식물(game)).length;
      await verify('판이 끝난 뒤 식물 옆에서 F 를 누르면 식물이 회수되지 않는다', 앞 > 0 ? 회수됨 : NaN, expected.회수된식물);
    });
  });

  await test.case(등수, async ({ expected }) => {
    await test.step('끝 연출의 등수를 확인한다', async () => {
      await verify('판이 끝나면 처치 점수로 등수를 매겨 1P 받침대에 1등이 보인다', (await 결과.받침대등수(0).catch(() => null)) ?? '', expected.등수);
    });
  });

  await test.case(패배결과창, async ({ expected }) => {
    await test.step('끝 연출에서 Enter 를 친다', async () => {
      await 결과.끝연출에서엔터().catch(() => undefined);
      await verify('스테이지에서 지면 끝 연출 뒤 Enter 를 누르면 결과 창에 「패 배」가 보인다', await 결과.결과글().catch(() => ''), expected.결과글);
    });
  });

  await test.case(결과칸, async ({ expected }) => {
    await test.step('결과 창의 칸을 확인한다', async () => {
      const 글들 = await Promise.all([결과.칸이름들(), 결과.클리어타임칸이름(), 결과.내순위칸이름(), 결과.최고기록칸이름(), 결과.계속안내글()])
        .then(([칸, 클리어, 순위, 최고, 계속]) => [...칸, 클리어, 순위, 최고, 계속].join(' · '))
        .catch(() => '');
      await verify('스테이지에서 지면 결과 창에 「직접 처치」 · 「식물 처치」 · 「중간 보스」 · 「보스」 · 「총점」 칸과 「클리어 타임」 · 「내 순위」 · 「최고 기록」 · 「Enter 계속」이 보인다', 글들, expected.칸들);
    });
  });

  await test.case(스팀없는순위, async ({ expected }) => {
    await test.step('결과 창의 「내 순위」를 확인한다', async () => {
      await verify('Steam 없이 켠 게임에서 판을 지면 결과 창 「내 순위」는 「-」로 보인다', await 결과.내순위값().catch(() => ''), expected.내순위);
    });
    await test.step('결과 창의 「최고 기록」을 확인한다', async () => {
      await verify('Steam 없이 켠 게임의 진 판 결과 창에서 「최고 기록」은 「--:--.--」로 보인다', await 결과.최고기록값().catch(() => ''), expected.최고기록);
    });
  });
});
