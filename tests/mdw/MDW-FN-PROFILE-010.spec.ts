import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 개인메모읽기 } from './helpers/profile-data.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-010',
  name: '개인 메모 없는 hana_photo 프로필 진입 시 "개인 메모 (나에게만 보입니다)" 제목이 노출되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('일반 회원 로그인 후 개인 메모 확인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('hana_photo 에 남긴 개인 메모가 없다', await 개인메모읽기(page, 'hana_photo'), '', { blocker: true });
  });

  await test.step('개인 메모 없는 hana_photo 프로필 진입', async () => {
    await 화면.관계까지열기('hana_photo');
    await verify('"개인 메모 (나에게만 보입니다)" 제목이 노출되지 않는다', await 화면.메모제목.isVisible(), false);
  });
});
