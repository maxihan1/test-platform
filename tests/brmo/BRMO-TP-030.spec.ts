import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정꺼내기, 기준으로되돌리기, 봇켜기, 우편지급, 접속읽기, 제목으로지급찾기 } from './helpers/game-state.helper.js';
import { 로그인, 로그인화면으로, 로비로, 지금장면 } from './helpers/play.helper.js';
import { HUD상단바 } from './components/hud-window.component.js';
import { 채팅창 } from './pages/chat.page.js';

const 우편제목 = '[QA] TP030 안 읽은 우편';

const 우편숫자 = defineCase({
  tcId: 'BRMO-FN-CHAR-011',
  name: '안 읽은 우편 1통 상태에서 일반 회원으로 로그인 후 메뉴 읽기 시 메뉴 우편 버튼에 숫자 1 이 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(켜진 오브젝트 중에 /Showcase HUD/Menu/Button 우편/Text 이 없습니다)',
  precondition: ['안 읽은 우편 1통 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 접속알림 = defineCase({
  tcId: 'BRMO-FN-CHAR-012',
  name: '일반 회원 로비 접속 상태에서 두 번째 플레이어 봇 접속 시 채팅에 <두 번째 플레이어> 접속 알림 "[알림] 님이 접속했습니다" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로비 접속 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-030',
  name: '캐릭터 — 로비에서 차례로 해 본다',
  platforms: ['android'],
  precondition: [],
  cases: [접속알림, 우편숫자],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다(우편함 비움)', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로그인 화면 진입', async () => {
    await 로그인화면으로(game);
  });

  await test.case(접속알림, async () => {
    await test.step('두 번째 플레이어 봇 접속', async () => {
      await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
      await verify('일반 회원 로비 접속 상태', await 지금장면(game), '로비', { blocker: true });
      await 봇켜기(admin, 둘째.아이디, 둘째.비밀번호);
      await verify('두 번째 플레이어 봇이 접속한다', (await 접속읽기(admin)).bots.includes(둘째.아이디), true, { blocker: true });
      const 줄 = await (await 채팅창.열기(game)).줄기다리기(`${둘째.아이디} 님이 접속했습니다`, 15);
      await verify('채팅에 <두 번째 플레이어> 접속 알림 "[알림] 님이 접속했습니다" 줄이 노출된다', 줄, `[알림] ${둘째.아이디} 님이 접속했습니다`);
    });
  });

  await test.case(우편숫자, async () => {
    await test.step('운영툴로 일반 회원에게 우편 1통 보내기', async () => {
      await 우편지급(admin, 일반.아이디, 우편제목, [{ itemName: '체력 물약', quantity: 1 }]);
      const 지급 = await 제목으로지급찾기(admin, 우편제목);
      await verify('안 읽은 우편 1통 상태', 지급.mails.filter((m) => m.status === 'SENT').length, 1, { blocker: true });
    });
    await test.step('일반 회원으로 로그인 후 메뉴 읽기', async () => {
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      const 글 = await new HUD상단바(game).메뉴단추글('우편');
      await verify('메뉴 우편 버튼에 숫자 1 이 표시된다', 글.replace(/[^0-9]/g, ''), '1');
    });
  });
});
