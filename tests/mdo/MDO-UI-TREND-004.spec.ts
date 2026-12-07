import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 발행처화면 } from './pages/trends-publishers.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TREND-004',
  name: '[심사 상태] [모두] · [승인됨] · [거부됨] · [대기 중 (N)] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 발행처화면(page);

  await test.step('발행처 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[발행처] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '발행처', { blocker: true });
    const 확인1 = await verify('[심사 상태] [모두] 링크가 노출된다', await 화면.모두.isVisible(), true);
    const 확인2 = await verify('[승인됨] 링크가 노출된다', await 화면.승인됨.isVisible(), true);
    const 확인3 = await verify('[거부됨] 링크가 노출된다', await 화면.거부됨.isVisible(), true);
    const 확인4 = await verify('[대기 중 (N)] 링크가 노출된다', await 화면.대기중.isVisible(), true);
    await verify('[심사 상태] [모두] · [승인됨] · [거부됨] · [대기 중 (N)] 이 노출된다', 확인1 && 확인2 && 확인3 && 확인4, true);
  });
});
