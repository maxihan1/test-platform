import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 날짜글 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관초안화면 } from './pages/terms-of-service-draft.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TOS-004',
  name: '이용 약관 신규 초안 화면 진입 시 [시행일]이 오늘부터 10일 뒤 날짜로 채워져 있다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  held: '보류 — 검증 실패: [시행일]이 오늘부터 10일 뒤 날짜로 채워져 있다. 서버에 다른 작성이 남긴 초안("MTO 시험 약관")이 있어 신규 초안의 기본값이 안 보이고, 남의 데이터라 삭제하지 않음',
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    더할날수: z.number().describe('오늘부터 시행일까지 날 수').default(10),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 이용약관초안화면(page);

  await test.step('이용 약관 신규 초안 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이용 약관] 칸이 노출된다', await 화면.약관칸.isVisible(), true, { blocker: true });
    await verify('[시행일]이 오늘부터 10일 뒤 날짜로 채워져 있다', await 화면.시행일(), 날짜글(expected.더할날수));
  });
});
