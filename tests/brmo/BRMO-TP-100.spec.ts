import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM레벨, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 메인메뉴로, 장면 } from './helpers/scene.helper.js';

const 레벨21 = defineCase({
  tcId: 'BRMO-FN-CURVE-021',
  name: '로비 화면 GM 명령으로 레벨 21 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 9,623 · 공격배율 +60% · 방어율 20% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:21'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 레벨22 = defineCase({
  tcId: 'BRMO-FN-CURVE-022',
  name: '로비 화면 GM 명령으로 레벨 22 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 10,318 · 공격배율 +63% · 방어율 21% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:22'],
  params: null,
  expected: null,
});

const 레벨23 = defineCase({
  tcId: 'BRMO-FN-CURVE-023',
  name: '로비 화면 GM 명령으로 레벨 23 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 11,030 · 공격배율 +66% · 방어율 22% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:23'],
  params: null,
  expected: null,
});

const 레벨24 = defineCase({
  tcId: 'BRMO-FN-CURVE-024',
  name: '로비 화면 GM 명령으로 레벨 24 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 11,757 · 공격배율 +69% · 방어율 23% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:24'],
  params: null,
  expected: null,
});

const 레벨25 = defineCase({
  tcId: 'BRMO-FN-CURVE-025',
  name: '로비 화면 GM 명령으로 레벨 25 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 12,500 · 공격배율 +72% · 방어율 24% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:25'],
  params: null,
  expected: null,
});

const 레벨26 = defineCase({
  tcId: 'BRMO-FN-CURVE-026',
  name: '로비 화면 GM 명령으로 레벨 26 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 13,257 · 공격배율 +75% · 방어율 25% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:26'],
  params: null,
  expected: null,
});

const 레벨27 = defineCase({
  tcId: 'BRMO-FN-CURVE-027',
  name: '로비 화면 GM 명령으로 레벨 27 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 14,029 · 공격배율 +78% · 방어율 26% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:27'],
  params: null,
  expected: null,
});

const 레벨28 = defineCase({
  tcId: 'BRMO-FN-CURVE-028',
  name: '로비 화면 GM 명령으로 레벨 28 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 14,816 · 공격배율 +81% · 방어율 27% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:28'],
  params: null,
  expected: null,
});

const 레벨29 = defineCase({
  tcId: 'BRMO-FN-CURVE-029',
  name: '로비 화면 GM 명령으로 레벨 29 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 15,616 · 공격배율 +84% · 방어율 28% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:29'],
  params: null,
  expected: null,
});

const 레벨30 = defineCase({
  tcId: 'BRMO-FN-CURVE-030',
  name: '로비 화면 GM 명령으로 레벨 30 설정 후 GM stat 명령 입력 시 GM stat 다음레벨 0 · 공격배율 +87% · 방어율 29% 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  elements: ['level:30'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-100',
  name: '로비에서 GM 으로 레벨 21 부터 30 까지 차례로 바꾸며 GM stat 의 다음 레벨 경험치 · 공격 배율 · 방어율을 레벨 곡선 표와 비교한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [레벨21, 레벨22, 레벨23, 레벨24, 레벨25, 레벨26, 레벨27, 레벨28, 레벨29, 레벨30],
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

  await test.case(레벨21, async () => {
    await test.step('GM 명령으로 레벨 21 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 21);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 9,623 으로 표시된다', 'level:21', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 9623);
      const 공격 = await verify.element('GM stat 공격배율이 +60% 로 표시된다', 'level:21', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.6);
      const 방어 = await verify.element('GM stat 방어율이 20% 로 표시된다', 'level:21', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.2);
      await verify('GM stat 다음레벨 9,623 · 공격배율 +60% · 방어율 20% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨22, async () => {
    await test.step('GM 명령으로 레벨 22 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 22);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 10,318 로 표시된다', 'level:22', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 10318);
      const 공격 = await verify.element('GM stat 공격배율이 +63% 로 표시된다', 'level:22', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.63);
      const 방어 = await verify.element('GM stat 방어율이 21% 로 표시된다', 'level:22', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.21);
      await verify('GM stat 다음레벨 10,318 · 공격배율 +63% · 방어율 21% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨23, async () => {
    await test.step('GM 명령으로 레벨 23 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 23);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 11,030 으로 표시된다', 'level:23', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 11030);
      const 공격 = await verify.element('GM stat 공격배율이 +66% 로 표시된다', 'level:23', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.66);
      const 방어 = await verify.element('GM stat 방어율이 22% 로 표시된다', 'level:23', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.22);
      await verify('GM stat 다음레벨 11,030 · 공격배율 +66% · 방어율 22% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨24, async () => {
    await test.step('GM 명령으로 레벨 24 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 24);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 11,757 로 표시된다', 'level:24', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 11757);
      const 공격 = await verify.element('GM stat 공격배율이 +69% 로 표시된다', 'level:24', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.69);
      const 방어 = await verify.element('GM stat 방어율이 23% 로 표시된다', 'level:24', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.23);
      await verify('GM stat 다음레벨 11,757 · 공격배율 +69% · 방어율 23% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨25, async () => {
    await test.step('GM 명령으로 레벨 25 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 25);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 12,500 으로 표시된다', 'level:25', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 12500);
      const 공격 = await verify.element('GM stat 공격배율이 +72% 로 표시된다', 'level:25', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.72);
      const 방어 = await verify.element('GM stat 방어율이 24% 로 표시된다', 'level:25', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.24);
      await verify('GM stat 다음레벨 12,500 · 공격배율 +72% · 방어율 24% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨26, async () => {
    await test.step('GM 명령으로 레벨 26 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 26);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 13,257 로 표시된다', 'level:26', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 13257);
      const 공격 = await verify.element('GM stat 공격배율이 +75% 로 표시된다', 'level:26', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.75);
      const 방어 = await verify.element('GM stat 방어율이 25% 로 표시된다', 'level:26', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.25);
      await verify('GM stat 다음레벨 13,257 · 공격배율 +75% · 방어율 25% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨27, async () => {
    await test.step('GM 명령으로 레벨 27 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 27);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 14,029 로 표시된다', 'level:27', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 14029);
      const 공격 = await verify.element('GM stat 공격배율이 +78% 로 표시된다', 'level:27', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.78);
      const 방어 = await verify.element('GM stat 방어율이 26% 로 표시된다', 'level:27', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.26);
      await verify('GM stat 다음레벨 14,029 · 공격배율 +78% · 방어율 26% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨28, async () => {
    await test.step('GM 명령으로 레벨 28 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 28);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 14,816 으로 표시된다', 'level:28', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 14816);
      const 공격 = await verify.element('GM stat 공격배율이 +81% 로 표시된다', 'level:28', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.81);
      const 방어 = await verify.element('GM stat 방어율이 27% 로 표시된다', 'level:28', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.27);
      await verify('GM stat 다음레벨 14,816 · 공격배율 +81% · 방어율 27% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨29, async () => {
    await test.step('GM 명령으로 레벨 29 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 29);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 15,616 으로 표시된다', 'level:29', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 15616);
      const 공격 = await verify.element('GM stat 공격배율이 +84% 로 표시된다', 'level:29', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.84);
      const 방어 = await verify.element('GM stat 방어율이 28% 로 표시된다', 'level:29', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.28);
      await verify('GM stat 다음레벨 15,616 · 공격배율 +84% · 방어율 28% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });

  await test.case(레벨30, async () => {
    await test.step('GM 명령으로 레벨 30 설정 후 GM stat 명령 입력', async () => {
      await 로비에서기();
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await GM레벨(game, 30);
      const 줄들 = await GM읽기(game, 'stat');
      const 다음 = await verify.element('GM stat 다음레벨이 0 으로 표시된다', 'level:30', Number(값꺼내기(줄들, '다음레벨') ?? Number.NaN), 0);
      const 공격 = await verify.element('GM stat 공격배율이 +87% 로 표시된다', 'level:30', Number(값꺼내기(줄들, '공격배율') ?? Number.NaN), 1.87);
      const 방어 = await verify.element('GM stat 방어율이 29% 로 표시된다', 'level:30', Number(값꺼내기(줄들, '방어율') ?? Number.NaN), 0.29);
      await verify('GM stat 다음레벨 0 · 공격배율 +87% · 방어율 29% 가 표시된다', 다음 && 공격 && 방어, true);
    });
  });
});
