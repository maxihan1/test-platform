import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 웹훅화면 } from './pages/webhooks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-WEBHOOK-003',
  name: '웹훅 화면 진입 시 "아직 설정한 웹훅 엔드포인트가 없습니다." 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 웹훅 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    웹훅수: z.number().describe('웹훅 수').default(0),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 웹훅화면(page);

  await test.step('웹훅 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('웹훅 목록이 0건 표시된다', await 화면.삭제들.count(), expected.웹훅수, { blocker: true });
    await verify('"아직 설정한 웹훅 엔드포인트가 없습니다." 문구가 노출된다', await 화면.비어있음.isVisible(), true);
  });
});
