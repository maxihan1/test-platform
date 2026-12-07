import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 고정글번호들, 고정하기 } from './helpers/post-data.helper.js';
import { 내사용자명 } from './helpers/profile-data.helper.js';
import { 글올리기 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-008',
  name: '다섯째 글 [고정] 선택 시 그 글이 고정되어 [고정 해제]로 변경된다',
  precondition: ['고정 글 4개인 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);

  await test.step('고정 글 4개인 신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    for (const 순번 of [1, 2, 3, 4, 5, 6].slice(0, 4 + 1)) {
      const 글 = await 글올리기(page, `MDW-FN-CARD-008 글 ${String(순번)}`, { 공개범위: 'public' });
      if (순번 <= 4) await 고정하기(page, 글.id);
    }
    await 화면.프로필열기(await 내사용자명(page));
    await verify('고정 글 4개가 조회된다', (await 고정글번호들(page)).length, 4, { blocker: true });
  });

  await test.step('다섯째 글 [고정] 선택', async () => {
    const 카드 = 화면.글들.글('MDW-FN-CARD-008 글 5');
    await 화면.카드메뉴열기(카드);
    await 화면.메뉴항목선택('고정');
    await 화면.메뉴닫힐때까지();
    await 화면.카드메뉴열기(화면.글들.글('MDW-FN-CARD-008 글 5'));
    await verify('그 글이 고정되어 [고정 해제]로 변경된다', await 화면.정확한메뉴항목('고정 해제').isVisible(), true);
  });
});
