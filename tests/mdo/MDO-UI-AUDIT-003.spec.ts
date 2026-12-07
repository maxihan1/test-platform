import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 감사로그화면 } from './pages/action-logs.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-AUDIT-003',
  name: '로그 줄에 수정 · 삭제 버튼이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 로그 = new 감사로그화면(page);

  await test.step('감사 로그 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 로그.열기();
    await verify('감사 로그 제목이 노출된다', (await 로그.틀.제목.innerText()).trim(), '감사 로그', { blocker: true });
    await verify('로그 줄에 수정 · 삭제 버튼이 노출되지 않는다', await 로그.수정삭제.first().isVisible(), false);
  });
});
