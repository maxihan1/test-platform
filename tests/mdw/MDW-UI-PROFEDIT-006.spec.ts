import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 프로필값바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFEDIT-006',
  name: '"추천" 탭을 제거할까요? 확인 창이 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);

  try {
    await test.step('일반 회원 로그인 후 프로필 표시 설정 열기', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 편집.열기();
      await 편집.표시설정열기();
      await verify('"‘추천’ 탭 보이기" 설정이 켜져 있다', await 편집.추천탭보이기.isChecked(), true, { blocker: true });
    });

    await test.step('프로필 표시 설정 "‘추천’ 탭 보이기" 끄기', async () => {
      await 편집.추천탭끄기();
      await verify('"추천" 탭을 제거할까요? 확인 창이 노출된다', await 나타났나(편집.창문구('탭을 제거할까요?')), true);
    });
  } finally {
    await 프로필값바꾸기(page, { show_featured: true });
  }
});
