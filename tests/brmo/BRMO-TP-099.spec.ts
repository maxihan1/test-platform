import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM레벨, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 메인메뉴로, 장면 } from './helpers/scene.helper.js';

const 레벨11 = defineCase({
  tcId: 'BRMO-FN-CURVE-011',
  name: '로비 화면 GM 명령으로 레벨 11 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 3,648 · 공격배율 +30% · 방어율 10% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:11'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 레벨12 = defineCase({
  tcId: 'BRMO-FN-CURVE-012',
  name: '로비 화면 GM 명령으로 레벨 12 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 4,156 · 공격배율 +33% · 방어율 11% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:12'],
  params: null,
  expected: null,
});

const 레벨13 = defineCase({
  tcId: 'BRMO-FN-CURVE-013',
  name: '로비 화면 GM 명령으로 레벨 13 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 4,687 · 공격배율 +36% · 방어율 12% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:13'],
  params: null,
  expected: null,
});

const 레벨14 = defineCase({
  tcId: 'BRMO-FN-CURVE-014',
  name: '로비 화면 GM 명령으로 레벨 14 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 5,238 · 공격배율 +39% · 방어율 13% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:14'],
  params: null,
  expected: null,
});

const 레벨15 = defineCase({
  tcId: 'BRMO-FN-CURVE-015',
  name: '로비 화면 GM 명령으로 레벨 15 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 5,809 · 공격배율 +42% · 방어율 14% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:15'],
  params: null,
  expected: null,
});

const 레벨16 = defineCase({
  tcId: 'BRMO-FN-CURVE-016',
  name: '로비 화면 GM 명령으로 레벨 16 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 6,400 · 공격배율 +45% · 방어율 15% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:16'],
  params: null,
  expected: null,
});

const 레벨17 = defineCase({
  tcId: 'BRMO-FN-CURVE-017',
  name: '로비 화면 GM 명령으로 레벨 17 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 7,009 · 공격배율 +48% · 방어율 16% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:17'],
  params: null,
  expected: null,
});

const 레벨18 = defineCase({
  tcId: 'BRMO-FN-CURVE-018',
  name: '로비 화면 GM 명령으로 레벨 18 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 7,636 · 공격배율 +51% · 방어율 17% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:18'],
  params: null,
  expected: null,
});

const 레벨19 = defineCase({
  tcId: 'BRMO-FN-CURVE-019',
  name: '로비 화면 GM 명령으로 레벨 19 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 8,281 · 공격배율 +54% · 방어율 18% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:19'],
  params: null,
  expected: null,
});

const 레벨20 = defineCase({
  tcId: 'BRMO-FN-CURVE-020',
  name: '로비 화면 GM 명령으로 레벨 20 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 8,944 · 공격배율 +57% · 방어율 19% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:20'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-099',
  name: '로비에서 GM 으로 레벨 11 부터 20 까지 차례로 바꾸며 GM stat 의 다음 레벨 경험치 · 공격 배율 · 방어율을 레벨 곡선 표와 비교한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [레벨11, 레벨12, 레벨13, 레벨14, 레벨15, 레벨16, 레벨17, 레벨18, 레벨19, 레벨20],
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

  await test.case(레벨11, async () => {
    await test.step('GM 명령으로 레벨 11 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 11);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 3,648 로 표시된다', 'level:11', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 3648);
      const 공격 = await verify.element('GM stat 공격배율이 +30% 로 표시된다', 'level:11', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.3);
      const 방어 = await verify.element('GM stat 방어율이 10% 로 표시된다', 'level:11', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.1);
      await verify('GM stat 다음레벨 3,648 · 공격배율 +30% · 방어율 10% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨12, async () => {
    await test.step('GM 명령으로 레벨 12 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 12);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 4,156 으로 표시된다', 'level:12', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 4156);
      const 공격 = await verify.element('GM stat 공격배율이 +33% 로 표시된다', 'level:12', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.33);
      const 방어 = await verify.element('GM stat 방어율이 11% 로 표시된다', 'level:12', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.11);
      await verify('GM stat 다음레벨 4,156 · 공격배율 +33% · 방어율 11% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨13, async () => {
    await test.step('GM 명령으로 레벨 13 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 13);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 4,687 로 표시된다', 'level:13', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 4687);
      const 공격 = await verify.element('GM stat 공격배율이 +36% 로 표시된다', 'level:13', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.36);
      const 방어 = await verify.element('GM stat 방어율이 12% 로 표시된다', 'level:13', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.12);
      await verify('GM stat 다음레벨 4,687 · 공격배율 +36% · 방어율 12% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨14, async () => {
    await test.step('GM 명령으로 레벨 14 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 14);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 5,238 로 표시된다', 'level:14', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 5238);
      const 공격 = await verify.element('GM stat 공격배율이 +39% 로 표시된다', 'level:14', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.39);
      const 방어 = await verify.element('GM stat 방어율이 13% 로 표시된다', 'level:14', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.13);
      await verify('GM stat 다음레벨 5,238 · 공격배율 +39% · 방어율 13% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨15, async () => {
    await test.step('GM 명령으로 레벨 15 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 15);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 5,809 로 표시된다', 'level:15', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 5809);
      const 공격 = await verify.element('GM stat 공격배율이 +42% 로 표시된다', 'level:15', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.42);
      const 방어 = await verify.element('GM stat 방어율이 14% 로 표시된다', 'level:15', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.14);
      await verify('GM stat 다음레벨 5,809 · 공격배율 +42% · 방어율 14% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨16, async () => {
    await test.step('GM 명령으로 레벨 16 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 16);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 6,400 으로 표시된다', 'level:16', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 6400);
      const 공격 = await verify.element('GM stat 공격배율이 +45% 로 표시된다', 'level:16', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.45);
      const 방어 = await verify.element('GM stat 방어율이 15% 로 표시된다', 'level:16', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.15);
      await verify('GM stat 다음레벨 6,400 · 공격배율 +45% · 방어율 15% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨17, async () => {
    await test.step('GM 명령으로 레벨 17 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 17);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 7,009 로 표시된다', 'level:17', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 7009);
      const 공격 = await verify.element('GM stat 공격배율이 +48% 로 표시된다', 'level:17', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.48);
      const 방어 = await verify.element('GM stat 방어율이 16% 로 표시된다', 'level:17', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.16);
      await verify('GM stat 다음레벨 7,009 · 공격배율 +48% · 방어율 16% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨18, async () => {
    await test.step('GM 명령으로 레벨 18 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 18);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 7,636 으로 표시된다', 'level:18', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 7636);
      const 공격 = await verify.element('GM stat 공격배율이 +51% 로 표시된다', 'level:18', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.51);
      const 방어 = await verify.element('GM stat 방어율이 17% 로 표시된다', 'level:18', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.17);
      await verify('GM stat 다음레벨 7,636 · 공격배율 +51% · 방어율 17% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨19, async () => {
    await test.step('GM 명령으로 레벨 19 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 19);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 8,281 로 표시된다', 'level:19', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 8281);
      const 공격 = await verify.element('GM stat 공격배율이 +54% 로 표시된다', 'level:19', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.54);
      const 방어 = await verify.element('GM stat 방어율이 18% 로 표시된다', 'level:19', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.18);
      await verify('GM stat 다음레벨 8,281 · 공격배율 +54% · 방어율 18% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨20, async () => {
    await test.step('GM 명령으로 레벨 20 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 20);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 8,944 로 표시된다', 'level:20', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 8944);
      const 공격 = await verify.element('GM stat 공격배율이 +57% 로 표시된다', 'level:20', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.57);
      const 방어 = await verify.element('GM stat 방어율이 19% 로 표시된다', 'level:20', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.19);
      await verify('GM stat 다음레벨 8,944 · 공격배율 +57% · 방어율 19% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });
});
