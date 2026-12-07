import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 신고창 } from './pages/report.page.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-REPORT-002',
  name: '추가 정보에 1,001자 입력 후 [신고하기] 선택 시 신고가 제출되지 않는다',
  precondition: ['신고 4단계'],
  techniques: ['경계값 분석'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    글자수: z.number().int().min(1001).describe('추가 정보 글자 수 — 1001 이상').default(1001),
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

  await test.step('신고 4단계 진입', async () => {
    await 신고.글에서열기(화면.글들.글('남산 야경'), 'hana_photo');
    await 신고.추가정보단계까지();
    await verify('추가 정보 입력칸이 노출된다', await 신고.추가정보.isVisible(), true, { blocker: true });
  });

  await test.step('추가 정보에 1,001자 입력 후 [신고하기] 선택', async () => {
    await 신고.추가정보입력('가'.repeat(params.글자수));
    await verify('신고가 제출되지 않는다', (await 신고.신고하고응답코드()) >= 400, true);
  });
});
