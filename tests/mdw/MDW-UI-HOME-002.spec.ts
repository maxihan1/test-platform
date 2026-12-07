import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-HOME-002',
  name: '공지가 펼쳐지고 단추가 [공지사항 숨기기]로 변경된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 홈.열기();
    const 있음 = await 홈.공지보기.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('[공지사항 보기] 단추가 노출된다', 있음, true, { blocker: true });
  });

  await test.step('[공지사항 보기] 단추 선택', async () => {
    await 홈.공지보기선택();
    const 바뀜 = await 홈.공지숨기기.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 단추 = await verify('단추가 [공지사항 숨기기]로 변경된다', 바뀜, true);
    const 공지 = await verify('공지가 펼쳐진다', await 홈.공지.isVisible(), true);
    await verify('공지가 펼쳐지고 단추가 [공지사항 숨기기]로 변경된다', 단추 && 공지, true);
  });
});
