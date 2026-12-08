import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { GM골드, GM레벨, GM읽기, 값꺼내기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 가방창 } from './pages/bag.page.js';
import { 상점창 } from './pages/shop.page.js';

const 레벨7다음레벨 = defineCase({
  tcId: 'BRMO-FN-LEVEL-002',
  name: '로비 화면 GM 명령으로 레벨 7 설정 후 GM stat 명령 입력 시 GM stat 다음레벨이 1,852 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 레벨30다음레벨 = defineCase({
  tcId: 'BRMO-FN-LEVEL-003',
  name: '로비 화면 GM 명령으로 레벨 30 설정 후 GM stat 명령 입력 시 GM stat 다음레벨이 0 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  params: null,
  expected: null,
});

const 레벨5공격배율 = defineCase({
  tcId: 'BRMO-FN-LEVEL-006',
  name: '로비 화면 GM 명령으로 레벨 5 설정 후 GM stat 공격배율 읽기 시 GM stat 공격배율이 1.12 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  params: null,
  expected: null,
});

const 레벨5방어율 = defineCase({
  tcId: 'BRMO-FN-LEVEL-007',
  name: '로비 화면 GM 명령으로 레벨 5 설정 후 GM stat 방어율 읽기 시 GM stat 방어율이 0.04 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장비 없음 상태'],
  params: null,
  expected: null,
});

const 롱소드공격배율 = defineCase({
  tcId: 'BRMO-FN-STAT-001',
  name: '로비 화면 강철 롱소드 장착 후 GM stat 공격배율 읽기 시 GM stat 공격배율이 1.24 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 5 상태'],
  params: null,
  expected: null,
});

const 사슬갑옷방어율 = defineCase({
  tcId: 'BRMO-FN-STAT-002',
  name: '로비 화면 사슬 갑옷 장착 후 GM stat 방어율 읽기 시 GM stat 방어율이 0.19 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 5 상태'],
  params: null,
  expected: null,
});

const 반지골드배율 = defineCase({
  tcId: 'BRMO-FN-STAT-003',
  name: '로비 화면 행운의 반지 장착 후 GM stat 골드배율 읽기 시 GM stat 골드배율이 1.2 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장신구 없음 상태'],
  params: null,
  expected: null,
});

const 목걸이경험치배율 = defineCase({
  tcId: 'BRMO-FN-STAT-004',
  name: '로비 화면 현자의 목걸이 장착 후 GM stat 경험치배율 읽기 시 GM stat 경험치배율이 1.2 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 장신구 없음 상태'],
  params: null,
  expected: null,
});

const 최고레벨막대 = defineCase({
  tcId: 'BRMO-FN-LEVEL-009',
  name: '로비 화면 상단 바 경험치 막대 영역 진입 시 경험치 막대가 가득 찬 채 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 30 설정 상태'],
  params: null,
  expected: null,
});

const 최고레벨문구 = defineCase({
  tcId: 'BRMO-FN-LEVEL-008',
  name: '로비 화면 상단 바 경험치 글 영역 진입 시 경험치 막대에 "최고 레벨" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 레벨 30 설정 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-041',
  name: '로비에서 GM 으로 레벨과 장비를 바꾸며 다음 레벨 경험치 · 배율 · 경험치 막대를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [레벨7다음레벨, 레벨30다음레벨, 레벨5공격배율, 레벨5방어율, 롱소드공격배율, 사슬갑옷방어율, 반지골드배율, 목걸이경험치배율, 최고레벨막대, 최고레벨문구],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(레벨 · 골드 · 장비)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  const 레벨맞추기 = async (레벨: number): Promise<number> => {
    await GM레벨(game, 레벨);
    return Number(값꺼내기(await GM읽기(game, 'stat'), '레벨'));
  };

  const 사서장착 = async (이름: string): Promise<boolean> => {
    await GM골드(game, 2_000);
    const 상점 = await 상점창.열기(game);
    await 상점.구매(이름);
    await 상점.닫기();
    const 가방 = await 가방창.열기(game);
    if ((await 가방.개수기다리기(이름, 1)) !== 1) return false;
    await 가방.장착(이름);
    await 가방.닫기();
    return true;
  };

  await test.case(레벨7다음레벨, async () => {
    await test.step('GM 명령으로 레벨 7 설정 후 GM stat 명령 입력', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 7);
      await verify('GM stat 다음레벨이 1,852 로 표시된다', Number(값꺼내기(await GM읽기(game, 'stat'), '다음레벨')), 1852);
    });
  });

  await test.case(레벨30다음레벨, async () => {
    await test.step('GM 명령으로 레벨 30 설정 후 GM stat 명령 입력', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 30);
      await verify('GM stat 다음레벨이 0 으로 표시된다', Number(값꺼내기(await GM읽기(game, 'stat'), '다음레벨')), 0);
    });
  });

  await test.case(레벨5공격배율, async () => {
    await test.step('GM 명령으로 레벨 5 설정 후 GM stat 공격배율 읽기', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 5);
      await verify('GM stat 공격배율이 1.12 로 표시된다', Number(값꺼내기(await GM읽기(game, 'stat'), '공격배율')), 1.12);
    });
  });

  await test.case(레벨5방어율, async () => {
    await test.step('GM 명령으로 레벨 5 설정 후 GM stat 방어율 읽기', async () => {
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await GM레벨(game, 5);
      await verify('GM stat 방어율이 0.04 로 표시된다', Number(값꺼내기(await GM읽기(game, 'stat'), '방어율')), 0.04);
    });
  });

  await test.case(롱소드공격배율, async () => {
    await test.step('강철 롱소드 장착 후 GM stat 공격배율 읽기', async () => {
      await verify('GM stat 레벨이 5 로 표시된다', await 레벨맞추기(5), 5, {
        blocker: true,
      });
      await verify('강철 롱소드 장착 상태로 변경된다', await 사서장착('강철 롱소드'), true, { blocker: true });
      await verify('GM stat 공격배율이 1.24 로 표시된다', Number(값꺼내기(await GM읽기(game, 'stat'), '공격배율')), 1.24);
    });
  });

  await test.case(사슬갑옷방어율, async () => {
    await test.step('사슬 갑옷 장착 후 GM stat 방어율 읽기', async () => {
      await verify('GM stat 레벨이 5 로 표시된다', await 레벨맞추기(5), 5, {
        blocker: true,
      });
      await verify('사슬 갑옷 장착 상태로 변경된다', await 사서장착('사슬 갑옷'), true, { blocker: true });
      await verify('GM stat 방어율이 0.19 로 표시된다', Number(값꺼내기(await GM읽기(game, 'stat'), '방어율')), 0.19);
    });
  });

  await test.case(반지골드배율, async () => {
    await test.step('행운의 반지 장착 후 GM stat 골드배율 읽기', async () => {
      const 가방 = await 가방창.열기(game);
      if (await 가방.해제버튼있나('장신구')) await 가방.해제('장신구');
      await verify('가방 장신구 칸에 [해제] 버튼이 노출되지 않는다', await 가방.해제버튼있나('장신구'), false, { blocker: true });
      await 가방.닫기();
      await verify('행운의 반지 장착 상태로 변경된다', await 사서장착('행운의 반지'), true, { blocker: true });
      await verify('GM stat 골드배율이 1.2 로 표시된다', Number(값꺼내기(await GM읽기(game, 'stat'), '골드배율')), 1.2);
    });
  });

  await test.case(목걸이경험치배율, async () => {
    await test.step('현자의 목걸이 장착 후 GM stat 경험치배율 읽기', async () => {
      const 가방 = await 가방창.열기(game);
      if (await 가방.해제버튼있나('장신구')) await 가방.해제('장신구');
      await verify('가방 장신구 칸에 [해제] 버튼이 노출되지 않는다', await 가방.해제버튼있나('장신구'), false, { blocker: true });
      await 가방.닫기();
      await verify('현자의 목걸이 장착 상태로 변경된다', await 사서장착('현자의 목걸이'), true, { blocker: true });
      await verify('GM stat 경험치배율이 1.2 로 표시된다', Number(값꺼내기(await GM읽기(game, 'stat'), '경험치배율')), 1.2);
    });
  });

  await test.case(최고레벨막대, async () => {
    await test.step('상단 바 경험치 막대 영역 진입', async () => {
      await verify('GM stat 레벨이 30 으로 표시된다', await 레벨맞추기(30), 30, { blocker: true });
      await verify('경험치 막대가 가득 찬 채 표시된다', await hud.경험치막대(), 1);
    });
  });

  await test.case(최고레벨문구, async () => {
    await test.step('상단 바 경험치 글 영역 진입', async () => {
      await verify('GM stat 레벨이 30 으로 표시된다', await 레벨맞추기(30), 30, { blocker: true });
      await verify('경험치 막대에 "최고 레벨" 문구가 노출된다', (await hud.경험치글()).includes('최고 레벨'), true);
    });
  });
});
