import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고창 } from './pages/report.page.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-REPORT-007',
  name: '"이 신고에 대해서 더 참고해야 할 게시물이 있나요?"와 최근 글 체크가 노출된다',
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
    await verify('[스팸입니다]가 노출된다', await 신고.분류('스팸입니다').isVisible(), true, { blocker: true });
  });

  await test.step('신고 [스팸입니다] 선택 후 다음 단계 진입', async () => {
    await 신고.분류선택('스팸입니다');
    await 신고.다음으로();
    const 질문 = await verify('"이 신고에 대해서 더 참고해야 할 게시물이 있나요?"가 노출된다', await 신고.창.글('이 신고에 대해서 더 참고해야 할 게시물이 있나요?').isVisible(), true);
    const 체크있음 = await 신고.글선택들.first().waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 체크 = await verify('최근 글 체크가 노출된다', 체크있음, true);
    await verify('"이 신고에 대해서 더 참고해야 할 게시물이 있나요?"와 최근 글 체크가 노출된다', 질문 && 체크, true);
  });
});
