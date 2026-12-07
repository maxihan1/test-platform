import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 유행중화면 } from './pages/explore.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-EXPLORE-005',
  name: '[유행 중] [사람들] 탭 선택 시 발견하기 추천을 켜지 않은 계정은 추천 목록에 표시되지 않는다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 유행중화면(page);
  let 대상 = '';

  await test.step('일반 회원 로그인 후 발견하기 추천을 켜지 않은 계정 확인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    for (const 후보 of ['qa_blank', 'qa_fresh', 'qa_edit']) {
      const 계정 = (await API(page, 'GET', `/api/v1/accounts/lookup?acct=${후보}`)) as { discoverable: boolean | null };
      if (계정.discoverable !== true && 대상 === '') 대상 = 후보;
    }
    await verify('발견하기 추천을 켜지 않은 계정이 확인된다', 대상 !== '', true, { blocker: true });
  });

  await test.step('[유행 중] 화면 진입', async () => {
    await 화면.비어도열기();
    await verify('[사람들] 탭이 노출된다', await 화면.탭('사람들').isVisible(), true, { blocker: true });
  });

  await test.step('[유행 중] [사람들] 탭 선택', async () => {
    await 화면.탭선택('사람들', '/explore/suggestions');
    await 화면.목록그려질때까지();
    await verify('발견하기 추천을 켜지 않은 계정은 추천 목록에 표시되지 않는다', await 화면.추천카드(대상).isVisible(), false);
  });
});
