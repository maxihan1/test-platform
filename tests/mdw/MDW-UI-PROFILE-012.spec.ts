import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-012',
  name: '[프로필 편집]과 링크 복사 버튼이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  let 사용자명 = '';

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    사용자명 = await 내사용자명(page);
    await verify('내 사용자명을 읽는다', 사용자명 !== '', true, { blocker: true });
  });

  await test.step('내 프로필 화면 진입', async () => {
    await 화면.열어보기(사용자명);
    const 편집 = await verify('[프로필 편집] 버튼이 노출된다', await 나타났나(화면.프로필편집), true);
    const 복사 = await verify('링크 복사 버튼이 노출된다', await 화면.링크복사.isVisible(), true);
    await verify('[프로필 편집]과 링크 복사 버튼이 노출된다', 편집 && 복사, true);
  });
});
