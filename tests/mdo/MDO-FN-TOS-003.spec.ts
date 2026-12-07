import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 날짜글 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관초안화면 } from './pages/terms-of-service-draft.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-TOS-003',
  name: '[시행일]에 어제 날짜 입력 후 [초안 저장] 선택 시 "너무 이릅니다." 로 시작하는 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 이용 약관 초안 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이용약관초안화면(page);
  let 원래시행일: string | undefined;

  try {
    await test.step('이용 약관 초안 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      원래시행일 = await 화면.시행일();
      await verify('[이용 약관] 칸이 노출된다', await 화면.약관칸.isVisible(), true, { blocker: true });
    });

    await test.step('[시행일]에 어제 날짜 입력 후 [초안 저장] 선택', async () => {
      await 화면.시행일넣기(날짜글(-1));
      await 화면.초안저장();
      await verify('"너무 이릅니다." 로 시작하는 오류가 노출된다', await 화면.너무이름오류.isVisible(), true);
    });
  } finally {
    if (원래시행일 !== undefined) {
      await 화면.열기();
      if ((await 화면.시행일()) !== 원래시행일) {
        await 화면.시행일넣기(원래시행일);
        await 화면.초안저장();
      }
    }
  }
});
