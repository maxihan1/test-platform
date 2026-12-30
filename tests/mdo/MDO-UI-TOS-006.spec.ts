import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관화면 } from './pages/terms-of-service.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TOS-006',
  name: '"활성" 또는 "YYYY-MM-DD 시행중" 상태 · "YYYY-MM-DD에 게시됨" · [사용자들에게 알리기] · [변경사항]이 노출된다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태', '게시된 이용 약관 1건 이상'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이용약관화면(page);

  await test.step('이용 약관 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이용 약관] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '이용 약관', { blocker: true });
    const 상태 = await verify('"활성" 또는 "YYYY-MM-DD 시행중" 상태가 노출된다', await 화면.상태글.isVisible(), true);
    const 게시 = await verify('"YYYY-MM-DD에 게시됨"이 노출된다', await 화면.게시일글.isVisible(), true);
    const 알림 = await verify('[사용자들에게 알리기]가 노출된다', await 화면.알리기.isVisible(), true);
    const 변경 = await verify('[변경사항]이 노출된다', await 화면.변경사항.isVisible(), true);
    await verify('"활성" 또는 "YYYY-MM-DD 시행중" 상태 · "YYYY-MM-DD에 게시됨" · [사용자들에게 알리기] · [변경사항]이 노출된다', 상태 && 게시 && 알림 && 변경, true);
  });
});
