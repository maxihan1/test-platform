import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 글올리기, 글지우기, 내글지우기 } from './helpers/api.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 홈화면 } from './pages/home.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFILE-001',
  name: '작성자 프로필 화면으로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 홈 = new 홈화면(page);
  const 화면 = new 프로필동작화면(page);
  const 머리 = 'MDW-UI-PROFILE-001 작성자 이름 글';
  let 글번호: string | undefined;
  let 사용자명 = '';

  try {
    await test.step('일반 회원 로그인 후 글 게시', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      await 내글지우기(page, 머리);
      사용자명 = await 내사용자명(page);
      글번호 = (await 글올리기(page, 머리)).id;
      await 홈.열기();
      await 홈.목록그려질때까지();
      await verify('[홈]에 게시한 글이 표시된다', await 나타났나(홈.글들.글(머리).상자), true, { blocker: true });
    });

    await test.step('글 카드 작성자 이름 선택', async () => {
      await 홈.글들.글(머리).작성자링크.click();
      await 나타났나(화면.핸들이(사용자명));
      await verify('작성자 프로필 화면으로 이동한다', 화면.주소경로(), `/@${사용자명}`);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
