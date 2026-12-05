import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 글읽기, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 설정바꾸기 } from './helpers/settings-data.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글상세화면 } from './pages/status-detail.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-DETAIL-002',
  name: '일반 회원으로 그 글 상세 화면 진입 시 사용한 앱 이름이 노출되지 않는다',
  precondition: ['앱 표시를 끈 두 번째 사용자의 글'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글상세화면(page);
  const 머리 = 'MDW-FN-DETAIL-002 앱 숨긴 글';
  let 남: 다른계정글 | undefined;
  let 이전: Record<string, string> = {};
  let 앱 = '';

  try {
    await test.step('두 번째 사용자 앱 표시를 끄고 글 게시', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      이전 = await 설정바꾸기(남.창, '/settings/privacy', { 'account[settings][show_application]': '0' });
      앱 = (await 글읽기(남.창, 남.글.id)).application?.name ?? '';
      await verify('두 번째 사용자 글의 앱 이름이 조회된다', 앱 !== '', true, { blocker: true });
    });

    await test.step('일반 회원으로 그 글 상세 화면 진입', async () => {
      if (!남) throw new Error('두 번째 사용자 글이 없다');
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기(남.글.url);
      await verify('사용한 앱 이름이 노출되지 않는다', await 화면.중심글문구(앱).isVisible(), false);
    });
  } finally {
    if (남 && 이전['account[settings][show_application]'] !== undefined) await 설정바꾸기(남.창, '/settings/privacy', { 'account[settings][show_application]': 이전['account[settings][show_application]'] });
    await 다른계정정리(남);
  }
});
