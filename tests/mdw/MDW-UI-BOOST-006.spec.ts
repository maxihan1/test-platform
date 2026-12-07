import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정글찾기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-BOOST-006',
  name: '메뉴에 [인용 요청]과 "작성자가 직접 검토합니다"가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  let 주소 = '';

  await test.step('일반 회원 로그인 후 글 찾기', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    주소 = (await 계정글찾기(page, 'minjun_dev', '이 글을 인용하려면 제 승인이 필요해요'))?.url ?? '';
    await verify('찾는 글 주소가 조회된다', 주소 !== '', true, { blocker: true });
  });

  await test.step('minjun_dev 인용 승인제 글 부스트 아이콘 선택', async () => {
    await 화면.열기(주소);
    await 화면.부스트메뉴열기();
    const 요청 = await verify('메뉴에 [인용 요청]이 노출된다', await 화면.메뉴항목('인용 요청').isVisible(), true);
    const 안내 = await verify('"작성자가 직접 검토합니다"가 노출된다', await 화면.메뉴문구('작성자가 직접 검토합니다').isVisible(), true);
    await verify('메뉴에 [인용 요청]과 "작성자가 직접 검토합니다"가 노출된다', 요청 && 안내, true);
  });
});
