import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 오류화면 } from './pages/error.page.js';
import { 신고창 } from './pages/report.page.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-REPORT-003',
  name: '추가 정보에 1,001자 입력 후 [신고하기] 선택 시 알림에 "데이터 검증에 실패하였습니다. 값은 1000자를 넘을 수 없습니다" 문구가 노출된다',
  precondition: ['신고 4단계'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그화면(page);
  const 신고 = new 신고창(page);
  const 오류 = new 오류화면(page);

  await test.step('일반 회원 로그인 후 #오늘의사진 해시태그 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기('오늘의사진');
    await 화면.글들.글('남산 야경').끌어오기();
    await verify('hana_photo 글이 노출된다', await 화면.글들.글('남산 야경').자세히.isVisible(), true, { blocker: true });
  });

  await test.step('신고 4단계 진입', async () => {
    await 신고.글에서열기(화면.글들.글('남산 야경'), 'hana_photo');
    await 신고.추가정보단계까지();
    await verify('추가 정보 입력칸이 노출된다', await 신고.추가정보.isVisible(), true, { blocker: true });
  });

  await test.step('추가 정보에 1,001자 입력 후 [신고하기] 선택', async () => {
    await 신고.추가정보입력('가'.repeat(1001));
    await 신고.신고하기선택();
    const 떴다 = await 오류.알림띠('데이터 검증에 실패하였습니다. 값은 1000자를 넘을 수 없습니다').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('알림에 "데이터 검증에 실패하였습니다. 값은 1000자를 넘을 수 없습니다" 문구가 노출된다', 떴다, true);
  });
});
