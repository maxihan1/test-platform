import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새웹훅화면 } from './pages/webhook-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-WEBHOOK-009',
  name: '새 웹훅 화면 진입 시 개발 도구 보기 권한 없는 Admin 에게 status.created · status.updated 체크박스가 비활성화된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Admin 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    adminId: z.string().describe('Admin 아이디').optional().meta({ secret: true, account: 'Admin' }),
    adminPassword: z.string().describe('Admin 비밀번호').optional().meta({ secret: true, account: 'Admin' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 새웹훅화면(page);

  await test.step('새 웹훅 화면 진입', async () => {
    await 로그인하기(page, params.adminId, params.adminPassword);
    await 화면.열기();
    await verify('[새 웹훅] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '새 웹훅', { blocker: true });
    const 생성 = await verify('status.created 체크박스가 비활성화된다', await 화면.이벤트('status.created').isDisabled(), true);
    const 수정 = await verify('status.updated 체크박스가 비활성화된다', await 화면.이벤트('status.updated').isDisabled(), true);
    await verify('개발 도구 보기 권한 없는 Admin 에게 status.created · status.updated 체크박스가 비활성화된다', 생성 && 수정, true);
  });
});
