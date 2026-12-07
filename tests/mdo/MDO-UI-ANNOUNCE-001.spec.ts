import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ANNOUNCE-001',
  name: '[상태] 필터 [모두] · [진행 중 (N)] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 공지사항화면(page);

  await test.step('공지사항 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[공지사항] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '공지사항', { blocker: true });
    const 확인1 = await verify('[상태] 필터 [모두] 링크가 노출된다', await 화면.모두.isVisible(), true);
    const 확인2 = await verify('[진행 중 (N)] 필터가 노출된다', await 화면.진행중.isVisible(), true);
    await verify('[상태] 필터 [모두] · [진행 중 (N)] 이 노출된다', 확인1 && 확인2, true);
  });
});
