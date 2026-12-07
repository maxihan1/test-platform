import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 컬렉션만들기화면 } from './pages/collection-new.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-001',
  name: '컬렉션 만들기 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  const 만들기 = new 컬렉션만들기화면(page);

  await test.step('일반 회원 로그인 후 내 프로필 [추천] 탭 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.내프로필열기(await 내사용자명(page));
    await 화면.추천탭열기();
    await verify('[새 컬렉션] 버튼이 노출된다', await 화면.새컬렉션.isVisible(), true, { blocker: true });
  });

  await test.step('내 프로필 [추천] 탭 [새 컬렉션] 선택', async () => {
    await 화면.누르기(화면.새컬렉션);
    await 나타났나(만들기.제목);
    await verify('컬렉션 만들기 화면으로 이동한다', 만들기.주소경로(), '/collections/new');
  });
});
