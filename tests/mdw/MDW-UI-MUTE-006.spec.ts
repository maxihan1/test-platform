import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정응답고치기 } from './helpers/mock.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-MUTE-006',
  name: '"도메인을 차단할까요?" 창과 [서버 차단] · [대신 @ 차단] 버튼이 노출된다',
  precondition: ['일반 회원 로그인 상태', '다른 서버 글 응답 모킹'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);
  let 풀기: (() => Promise<void>) | undefined;

  try {
    await test.step('일반 회원 로그인 후 다른 서버 글 응답 모킹', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
      풀기 = await 계정응답고치기(page, 'hana_photo', { acct: 'hana_photo@other.example', url: 'https://other.example/@hana_photo' });
      await 화면.열어보기('hana_photo');
      await 화면.글그려질때까지();
      await verify('다른 서버 글이 표시된다', await 화면.글('한강 산책길').isVisible(), true, { blocker: true });
    });

    await test.step('글 [자세히] 메뉴 도메인 차단 항목 선택', async () => {
      await 화면.글메뉴열기('한강 산책길');
      await 화면.메뉴목록.항목(/other\.example/).click();
      const 창 = await verify('"도메인을 차단할까요?" 창이 노출된다', await 나타났나(화면.뜬창.글('도메인을 차단할까요?')), true);
      const 서버 = await verify('[서버 차단] 버튼이 노출된다', await 나타났나(화면.뜬창.버튼('서버 차단')), true);
      const 대신 = await verify('[대신 @ 차단] 버튼이 노출된다', await 나타났나(화면.뜬창.버튼(/대신 @.*차단/)), true);
      await verify('"도메인을 차단할까요?" 창과 [서버 차단] · [대신 @ 차단] 버튼이 노출된다', 창 && 서버 && 대신, true);
    });
  } finally {
    if (풀기) await 풀기();
  }
});
