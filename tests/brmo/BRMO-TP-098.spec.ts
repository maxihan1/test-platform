import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM레벨, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 메인메뉴로, 장면 } from './helpers/scene.helper.js';

const 레벨1 = defineCase({
  tcId: 'BRMO-FN-CURVE-001',
  name: '로비 화면 GM 명령으로 레벨 1 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 100 · 공격배율 +0% · 방어율 0% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:1'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 레벨2 = defineCase({
  tcId: 'BRMO-FN-CURVE-002',
  name: '로비 화면 GM 명령으로 레벨 2 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 282 · 공격배율 +3% · 방어율 1% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:2'],
  params: null,
  expected: null,
});

const 레벨3 = defineCase({
  tcId: 'BRMO-FN-CURVE-003',
  name: '로비 화면 GM 명령으로 레벨 3 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 519 · 공격배율 +6% · 방어율 2% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:3'],
  params: null,
  expected: null,
});

const 레벨4 = defineCase({
  tcId: 'BRMO-FN-CURVE-004',
  name: '로비 화면 GM 명령으로 레벨 4 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 800 · 공격배율 +9% · 방어율 3% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:4'],
  params: null,
  expected: null,
});

const 레벨5 = defineCase({
  tcId: 'BRMO-FN-CURVE-005',
  name: '로비 화면 GM 명령으로 레벨 5 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 1,118 · 공격배율 +12% · 방어율 4% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:5'],
  params: null,
  expected: null,
});

const 레벨6 = defineCase({
  tcId: 'BRMO-FN-CURVE-006',
  name: '로비 화면 GM 명령으로 레벨 6 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 1,469 · 공격배율 +15% · 방어율 5% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:6'],
  params: null,
  expected: null,
});

const 레벨7 = defineCase({
  tcId: 'BRMO-FN-CURVE-007',
  name: '로비 화면 GM 명령으로 레벨 7 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 1,852 · 공격배율 +18% · 방어율 6% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:7'],
  params: null,
  expected: null,
});

const 레벨8 = defineCase({
  tcId: 'BRMO-FN-CURVE-008',
  name: '로비 화면 GM 명령으로 레벨 8 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 2,262 · 공격배율 +21% · 방어율 7% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:8'],
  params: null,
  expected: null,
});

const 레벨9 = defineCase({
  tcId: 'BRMO-FN-CURVE-009',
  name: '로비 화면 GM 명령으로 레벨 9 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 2,700 · 공격배율 +24% · 방어율 8% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:9'],
  params: null,
  expected: null,
});

const 레벨10 = defineCase({
  tcId: 'BRMO-FN-CURVE-010',
  name: '로비 화면 GM 명령으로 레벨 10 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 3,162 · 공격배율 +27% · 방어율 9% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:10'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-098',
  name: '로비에서 GM 으로 레벨 1 부터 10 까지 차례로 바꾸며 GM stat 의 다음 레벨 경험치 · 공격 배율 · 방어율을 레벨 곡선 표와 비교한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [레벨1, 레벨2, 레벨3, 레벨4, 레벨5, 레벨6, 레벨7, 레벨8, 레벨9, 레벨10],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  const 로비에서기 = async (): Promise<void> => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  };

  await test.cleanup('일반 회원 레벨을 기준 상태로 되돌린다', async () => {
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 로비 진입', async () => {
    await 메인메뉴로(game);
    await 계정되돌리기(admin, '일반 회원', 'base');
    await 로비에서기();
  });

  await test.case(레벨1, async () => {
    await test.step('GM 명령으로 레벨 1 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 1);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 100 으로 표시된다', 'level:1', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 100);
      const 공격 = await verify.element('GM stat 공격배율이 +0% 로 표시된다', 'level:1', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1);
      const 방어 = await verify.element('GM stat 방어율이 0% 로 표시된다', 'level:1', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0);
      await verify('GM stat 다음레벨 100 · 공격배율 +0% · 방어율 0% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨2, async () => {
    await test.step('GM 명령으로 레벨 2 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 2);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 282 로 표시된다', 'level:2', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 282);
      const 공격 = await verify.element('GM stat 공격배율이 +3% 로 표시된다', 'level:2', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.03);
      const 방어 = await verify.element('GM stat 방어율이 1% 로 표시된다', 'level:2', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.01);
      await verify('GM stat 다음레벨 282 · 공격배율 +3% · 방어율 1% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨3, async () => {
    await test.step('GM 명령으로 레벨 3 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 3);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 519 로 표시된다', 'level:3', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 519);
      const 공격 = await verify.element('GM stat 공격배율이 +6% 로 표시된다', 'level:3', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.06);
      const 방어 = await verify.element('GM stat 방어율이 2% 로 표시된다', 'level:3', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.02);
      await verify('GM stat 다음레벨 519 · 공격배율 +6% · 방어율 2% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨4, async () => {
    await test.step('GM 명령으로 레벨 4 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 4);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 800 으로 표시된다', 'level:4', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 800);
      const 공격 = await verify.element('GM stat 공격배율이 +9% 로 표시된다', 'level:4', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.09);
      const 방어 = await verify.element('GM stat 방어율이 3% 로 표시된다', 'level:4', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.03);
      await verify('GM stat 다음레벨 800 · 공격배율 +9% · 방어율 3% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨5, async () => {
    await test.step('GM 명령으로 레벨 5 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 5);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 1,118 로 표시된다', 'level:5', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 1118);
      const 공격 = await verify.element('GM stat 공격배율이 +12% 로 표시된다', 'level:5', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.12);
      const 방어 = await verify.element('GM stat 방어율이 4% 로 표시된다', 'level:5', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.04);
      await verify('GM stat 다음레벨 1,118 · 공격배율 +12% · 방어율 4% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨6, async () => {
    await test.step('GM 명령으로 레벨 6 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 6);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 1,469 로 표시된다', 'level:6', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 1469);
      const 공격 = await verify.element('GM stat 공격배율이 +15% 로 표시된다', 'level:6', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.15);
      const 방어 = await verify.element('GM stat 방어율이 5% 로 표시된다', 'level:6', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.05);
      await verify('GM stat 다음레벨 1,469 · 공격배율 +15% · 방어율 5% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨7, async () => {
    await test.step('GM 명령으로 레벨 7 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 7);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 1,852 로 표시된다', 'level:7', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 1852);
      const 공격 = await verify.element('GM stat 공격배율이 +18% 로 표시된다', 'level:7', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.18);
      const 방어 = await verify.element('GM stat 방어율이 6% 로 표시된다', 'level:7', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.06);
      await verify('GM stat 다음레벨 1,852 · 공격배율 +18% · 방어율 6% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨8, async () => {
    await test.step('GM 명령으로 레벨 8 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 8);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 2,262 로 표시된다', 'level:8', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 2262);
      const 공격 = await verify.element('GM stat 공격배율이 +21% 로 표시된다', 'level:8', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.21);
      const 방어 = await verify.element('GM stat 방어율이 7% 로 표시된다', 'level:8', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.07);
      await verify('GM stat 다음레벨 2,262 · 공격배율 +21% · 방어율 7% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨9, async () => {
    await test.step('GM 명령으로 레벨 9 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 9);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 2,700 으로 표시된다', 'level:9', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 2700);
      const 공격 = await verify.element('GM stat 공격배율이 +24% 로 표시된다', 'level:9', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.24);
      const 방어 = await verify.element('GM stat 방어율이 8% 로 표시된다', 'level:9', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.08);
      await verify('GM stat 다음레벨 2,700 · 공격배율 +24% · 방어율 8% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨10, async () => {
    await test.step('GM 명령으로 레벨 10 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 10);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 3,162 로 표시된다', 'level:10', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 3162);
      const 공격 = await verify.element('GM stat 공격배율이 +27% 로 표시된다', 'level:10', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.27);
      const 방어 = await verify.element('GM stat 방어율이 9% 로 표시된다', 'level:10', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.09);
      await verify('GM stat 다음레벨 3,162 · 공격배율 +27% · 방어율 9% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });
});
