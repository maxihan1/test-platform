import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 접속읽기 } from './helpers/game-state.helper.js';
import { 던전들어가기, 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';

const 던전메뉴자리 = defineCase({
  tcId: 'BRMO-FN-HUD-009',
  name: '던전 단독 진입 상태에서 던전 메뉴 자리 읽기 시 던전 메뉴가 오른쪽 가운데에 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 던전채팅띠자리 = defineCase({
  tcId: 'BRMO-FN-HUD-013',
  name: '던전 단독 진입 상태에서 던전 채팅 띠 자리 읽기 시 던전 채팅 띠가 왼쪽 아래에 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-131',
  name: '공통 HUD — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [던전메뉴자리, 던전채팅띠자리],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 상단바 = new HUD상단바(game);
  const 단독던전 = async (): Promise<boolean> => {
    if ((await 지금장면(game)) !== '던전') {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await 던전들어가기(game);
    }
    const 상태 = await 접속읽기(admin);
    return (await 지금장면(game)) === '던전' && 상태.players.length === 1;
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다(방을 로비로)', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(던전메뉴자리, async () => {
    await test.step('던전 메뉴 자리 읽기', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), true, { blocker: true });
      const 자리 = await 상단바.메뉴자리();
      const 화면 = await 상단바.화면크기();
      const 오른쪽 = await verify('던전 메뉴가 화면 오른쪽 절반에 노출된다', 자리 !== null && 화면 !== null && 자리[0] + 자리[2] / 2 > 화면[0] / 2, true);
      const 가운데 = await verify('던전 메뉴가 화면 세로 가운데에 걸쳐 노출된다', 자리 !== null && 화면 !== null && 자리[1] < 화면[1] / 2 && 자리[1] + 자리[3] > 화면[1] / 2, true);
      await verify('던전 메뉴가 오른쪽 가운데에 노출된다', 오른쪽 && 가운데, true);
    });
  });

  await test.case(던전채팅띠자리, async () => {
    await test.step('던전 채팅 띠 자리 읽기', async () => {
      await verify('던전 단독 진입 상태', await 단독던전(), true, { blocker: true });
      const 자리 = await 상단바.채팅띠자리();
      const 화면 = await 상단바.화면크기();
      const 왼쪽 = await verify('던전 채팅 띠가 화면 왼쪽 절반에 노출된다', 자리 !== null && 화면 !== null && 자리[0] + 자리[2] / 2 < 화면[0] / 2, true);
      const 아래 = await verify('던전 채팅 띠가 화면 아래쪽 절반에 노출된다', 자리 !== null && 화면 !== null && 자리[1] + 자리[3] / 2 < 화면[1] / 2, true);
      await verify('던전 채팅 띠가 왼쪽 아래에 노출된다', 왼쪽 && 아래, true);
    });
  });
});
