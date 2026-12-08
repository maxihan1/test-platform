import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 던전다시들어가기, 패배결과화면으로 } from './helpers/dungeon.helper.js';
import { GM모두처치, GM부르기, GM쓰러지기, GM체력, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';
import { 결과화면 } from './pages/result.page.js';

const 맞아쓰러짐 = defineCase({
  tcId: 'BRMO-FN-FAINT-001',
  name: '던전 화면 체력 5 상태 임프에게 맞을 때까지 대기 시 내 영웅이 쓰러진 상태로 변경된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 5 · 내 앞에 임프 1마리 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 체력0 = defineCase({
  tcId: 'BRMO-FN-DMG-001',
  name: '던전 화면 체력 5 상태 임프 피해 8 받기 시 내 영웅 체력이 0 으로 표시된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 체력 5 · 내 앞에 임프 1마리 상태'],
  params: null,
  expected: null,
});

const 패배결과시간 = defineCase({
  tcId: 'BRMO-FN-FAINT-007',
  name: '혼자 입장 · 내 영웅 쓰러짐 상태 던전 안 모두 쓰러짐 뒤 대기 시 2.5초 뒤 결과 화면에 "다시 도전" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['던전 화면 · 혼자 입장 · 내 영웅 쓰러짐 상태'],
  params: null,
  expected: null,
});

const 패배결과장면 = defineCase({
  tcId: 'BRMO-FN-SCREEN-019',
  name: '혼자 던전 입장 · 내 영웅 쓰러짐 상태 패배 결과 대기 시 결과 장면에 결과 화면이 노출된다',
  platforms: ['android'],
  precondition: ['혼자 던전 입장 · 내 영웅 쓰러짐 상태'],
  params: null,
  expected: null,
});

const 로비안내문구 = defineCase({
  tcId: 'BRMO-FN-RESULT-002',
  name: '패배 결과 화면 진입 시 "잠시 뒤 로비로 돌아갑니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['패배 결과 화면'],
  params: null,
  expected: null,
});

const 로비복귀 = defineCase({
  tcId: 'BRMO-FN-FAINT-010',
  name: '패배 결과 화면 진입 직후 12초 대기 시 [로비] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['패배 결과 화면 진입 직후 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-034',
  name: '혼자 던전에서 체력을 낮춰 임프에게 맞아 쓰러진 뒤 패배 결과 화면에서 로비로 돌아간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 혼자 던전 입장 상태'],
  cases: [맞아쓰러짐, 체력0, 패배결과시간, 패배결과장면, 로비안내문구, 로비복귀],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(적 처치로 오른 레벨)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 탱커로 혼자 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 던전다시들어가기(game, admin, 0);
  });

  const 체력5로맞추기 = async (): Promise<number> => {
    if ((await 장면(game)) !== 'BossRoom') await 던전다시들어가기(game, admin, 0);
    await GM모두처치(game);
    await GM체력(game, 5);
    return 화면.체력();
  };

  await test.case(맞아쓰러짐, async () => {
    await test.step('임프에게 맞을 때까지 대기', async () => {
      await verify('내 영웅 체력이 5 로 표시된다', await 체력5로맞추기(), 5, {
        blocker: true,
      });
      await GM부르기(game, 'imp');
      const 쓰러짐 = await 화면.쓰러질때까지(30_000).then(
        (상태) => 상태 !== 'Alive',
        () => false,
      );
      await verify('내 영웅이 쓰러진 상태로 변경된다', 쓰러짐, true);
    });
  });

  await test.case(체력0, async () => {
    await test.step('임프 피해 8 받기', async () => {
      await 던전다시들어가기(game, admin, 0);
      await verify('내 영웅 체력이 5 로 표시된다', await 체력5로맞추기(), 5, {
        blocker: true,
      });
      await GM부르기(game, 'imp');
      await 화면.내체력바뀔때까지(5, 30_000);
      await verify('내 영웅 체력이 0 으로 표시된다', await 화면.체력(), 0);
    });
  });

  await test.case(패배결과시간, async () => {
    await test.step('던전 안 모두 쓰러짐 뒤 대기', async () => {
      await 던전다시들어가기(game, admin, 0);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      const 앞 = Date.now();
      await GM쓰러지기(game);
      const 뒤 = Date.now();
      const 뜸 = await 결과화면.뜰때까지(game, 30_000).then(
        (r) => ({ 화면: r.화면, 때: 뒤 + r.걸린ms }),
        () => null,
      );
      const 이른가 = 뜸 === null || 뜸.때 - 앞 < 2_500;
      const 늦은가 = 뜸 === null || 뜸.때 - 뒤 > 4_000;
      const 안이름 = await verify('쓰러지고 2.5초가 되기 전에는 결과 화면이 노출되지 않는다', 이른가, false);
      const 안늦음 = await verify('쓰러지고 4초 안에 결과 화면이 노출된다', 늦은가, false);
      const 글 = await verify('결과 화면에 "다시 도전" 문구가 노출된다', 뜸 === null ? '' : await 뜸.화면.결과글(), '다시 도전');
      await verify('2.5초 뒤 결과 화면에 "다시 도전" 문구가 노출된다', 안이름 && 안늦음 && 글, true);
    });
  });

  await test.case(패배결과장면, async () => {
    await test.step('패배 결과 대기', async () => {
      await 던전다시들어가기(game, admin, 0);
      await verify('던전 장면이 노출된다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      await GM쓰러지기(game);
      const 떴다 = await 결과화면.뜰때까지(game, 30_000).then(
        () => true,
        () => false,
      );
      await verify('결과 장면에 결과 화면이 노출된다', 떴다, true);
    });
  });

  await test.case(로비안내문구, async () => {
    await test.step('결과 화면 진입', async () => {
      await 패배결과화면으로(game, admin);
      await verify('결과 장면이 노출된다', await 장면(game), 'PostGame', {
        blocker: true,
      });
      const 결과 = (await 결과화면.뜰때까지(game, 10_000)).화면;
      await verify('"잠시 뒤 로비로 돌아갑니다" 문구가 노출된다', (await 결과.대기글()).includes('잠시 뒤 로비로 돌아갑니다'), true);
    });
  });

  await test.case(로비복귀, async () => {
    await test.step('12초 대기', async () => {
      await 던전다시들어가기(game, admin, 0);
      await GM쓰러지기(game);
      const 앞 = Date.now();
      const 뜸 = await 결과화면.뜰때까지(game, 30_000);
      const 결과때 = 앞 + 뜸.걸린ms;
      await verify('결과 장면이 노출된다', await 장면(game), 'PostGame', {
        blocker: true,
      });
      const 기다림앞 = Date.now();
      const 로비때 = await 뜸.화면.로비로돌아갈때까지(20_000).then(
        (ms) => 기다림앞 + ms,
        () => null,
      );
      const 안이름 = await verify('결과 화면이 뜨고 12초가 되기 전에는 [로비] 화면으로 이동하지 않는다', 로비때 === null || 로비때 - 앞 < 12_000, false);
      const 안늦음 = await verify('결과 화면이 뜨고 14초 안에 [로비] 화면으로 이동한다', 로비때 === null || 로비때 - 결과때 > 14_000, false);
      await verify('[로비] 화면으로 이동한다', 안이름 && 안늦음, true);
    });
  });
});
