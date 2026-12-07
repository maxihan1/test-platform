import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이용약관초안화면 } from './pages/terms-of-service-draft.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TOS-003',
  name: '[이용 약관] · [무엇이 바뀌었나요?] · [시행일] 칸과 [초안 저장] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 이용약관초안화면(page);

  await test.step('이용 약관 초안 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[이용 약관] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '이용 약관', { blocker: true });
    const 확인1 = await verify('[이용 약관] 칸이 노출된다', await 화면.약관칸.isVisible(), true);
    const 확인2 = await verify('[무엇이 바뀌었나요?] 칸이 노출된다', await 화면.바뀐내용칸.isVisible(), true);
    const 확인3 = await verify('[시행일] 칸이 노출된다', await 화면.시행일연.isVisible(), true);
    const 확인4 = await verify('[초안 저장] 버튼이 노출된다', await 화면.초안저장버튼.isVisible(), true);
    await verify('[이용 약관] · [무엇이 바뀌었나요?] · [시행일] 칸과 [초안 저장] 버튼이 노출된다', 확인1 && 확인2 && 확인3 && 확인4, true);
  });
});
