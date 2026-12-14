import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD알림 } from './components/hud-window.component.js';
import { 우편함열고기다리기 } from './helpers/items.helper.js';
import { 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 우편지급, 제목으로지급찾기 } from './helpers/game-state.helper.js';
import { 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';

const 줄구성 = defineCase({
  tcId: 'BRMO-FN-MAIL-036',
  name: '우편 줄 글 읽기 시 우편 줄에 제목 · 보낸 사람과 첨부 줄이 표시된다',
  platforms: ['android'],
  precondition: ['"체력 물약" 첨부 우편 1통 상태'],
  elements: ['item:체력 물약'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 새우편알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-013',
  name: '로비 운영툴로 우편 지급 후 알림 기다리기 시 새 우편 도착 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 첨부꼴 = defineCase({
  tcId: 'BRMO-FN-MAIL-037',
  name: '첨부 줄 읽기 시 첨부 줄이 "첨부:" 꼴로 표시된다',
  platforms: ['android'],
  precondition: ['"체력 물약" 2개 · 골드 100 첨부 우편 1통 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-078',
  name: '우편 — 로비에서 차례로 해 본다 (5)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [줄구성, 첨부꼴, 새우편알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');
  const 물약하나 = [{ itemName: '체력 물약', quantity: 1 }];

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(줄구성, async () => {
    await test.step('우편 줄 글 읽기', async () => {
      await 우편지급(admin, 둘째.아이디, 'QA078 줄 구성', 물약하나);
      await verify('"체력 물약" 첨부 우편 1통 상태', (await 제목으로지급찾기(admin, 'QA078 줄 구성')).mails[0]?.status, 'SENT', { blocker: true });
      const 줄 = await (await 우편함열고기다리기(game, 'QA078 줄 구성')).줄글('QA078 줄 구성');
      const 제목 = await verify('우편 줄 제목이 "QA078 줄 구성" 으로 표시된다', 줄.제목, 'QA078 줄 구성');
      const 보낸사람 = await verify('우편 줄 보낸 사람 글이 표시된다', 줄.보낸사람.length > 0, true);
      const 첨부 = await verify('우편 줄 첨부 줄이 표시된다', 줄.첨부.length > 0, true);
      await verify('우편 줄에 제목 · 보낸 사람과 첨부 줄이 표시된다', 제목 && 보낸사람 && 첨부, true);
    });
  });

  await test.case(첨부꼴, async () => {
    await test.step('첨부 줄 읽기', async () => {
      await 우편지급(admin, 둘째.아이디, 'QA078 첨부 꼴', [{ itemName: '체력 물약', quantity: 2 }], 100);
      await verify('"체력 물약" 2개 · 골드 100 첨부 우편 1통 상태', (await 제목으로지급찾기(admin, 'QA078 첨부 꼴')).mails[0]?.status, 'SENT', { blocker: true });
      const 줄 = await (await 우편함열고기다리기(game, 'QA078 첨부 꼴')).줄글('QA078 첨부 꼴');
      await verify('첨부 줄이 "첨부:" 꼴로 표시된다', 줄.첨부, '첨부: 체력 물약 x2, 100 골드');
    });
  });

  await test.case(새우편알림, async () => {
    await test.step('운영툴로 우편 지급 후 알림 기다리기', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 앞알림 = await new HUD알림(game).알림글들();
      await 우편지급(admin, 둘째.아이디, 'QA078 새 우편', 물약하나);
      await verify('새 우편 도착 알림이 노출된다', await 새알림기다리기(game, 앞알림, '새 우편', 40), '새 우편 1통이 도착했습니다');
    });
  });
});
