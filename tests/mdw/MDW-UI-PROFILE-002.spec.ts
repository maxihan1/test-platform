import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정글찾기 } from './helpers/api.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-002',
  name: '멘션된 사람 프로필 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 상세 = new 글상세화면(page);
  const 화면 = new 프로필동작화면(page);
  let 사용자명 = '';

  await test.step('일반 회원 로그인 후 minjun_dev 멘션 글 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    사용자명 = await 내사용자명(page);
    const 글 = await 계정글찾기(page, 'minjun_dev', 사용자명);
    await 상세.열기(글?.url ?? '');
    await verify('minjun_dev 멘션 글이 노출된다', await 상세.답장.isVisible(), true, { blocker: true });
  });

  await test.step('minjun_dev 글 본문 멘션 링크 선택', async () => {
    await 화면.멘션링크찾아누르기(`@${사용자명}`);
    await 나타났나(화면.핸들이(사용자명));
    await verify('멘션된 사람 프로필 화면으로 이동한다', 화면.주소경로(), `/@${사용자명}`);
  });
});
