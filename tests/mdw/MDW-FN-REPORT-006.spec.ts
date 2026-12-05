import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고창 } from './pages/report.page.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-REPORT-006',
  name: '신고 1단계 [마음에 안 듭니다] 선택 후 다음 시 신고서 없이 "이런 것을 보지 않길 원하나요?" 단계로 이동한다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그화면(page);
  const 신고 = new 신고창(page);

  await test.step('일반 회원 로그인 후 #오늘의사진 해시태그 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기('오늘의사진');
    await 화면.글들.글('남산 야경').끌어오기();
    await verify('hana_photo 글이 노출된다', await 화면.글들.글('남산 야경').자세히.isVisible(), true, { blocker: true });
  });

  await test.step('글 신고 창 진입', async () => {
    await 신고.글에서열기(화면.글들.글('남산 야경'), 'hana_photo');
    await verify('[마음에 안 듭니다]가 노출된다', await 신고.분류('마음에 안 듭니다').isVisible(), true, { blocker: true });
  });

  await test.step('신고 1단계 [마음에 안 듭니다] 선택 후 다음', async () => {
    await 신고.분류선택('마음에 안 듭니다');
    await 신고.다음.click();
    const 떴다 = await 신고.보지않기단계.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('신고서 없이 "이런 것을 보지 않길 원하나요?" 단계로 이동한다', 떴다, true);
  });
});
