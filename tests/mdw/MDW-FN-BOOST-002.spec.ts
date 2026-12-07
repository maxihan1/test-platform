import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글올리기 } from './helpers/api.helper.js';
import { 설정바꾸기 } from './helpers/settings-data.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-BOOST-002',
  name: '공개 글 부스트 아이콘을 Shift 키와 함께 선택 시 확인 창 없이 그 글이 부스트된다',
  precondition: ['부스트 공개범위 제어를 켠 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-BOOST-002 글';

  await test.step('신규 가입 계정으로 로그인 후 글 준비', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 설정바꾸기(page, '/settings/preferences/appearance', { 'user[settings_attributes][web.reblog_modal]': '1' });
    const 글 = await 글올리기(page, 머리, { 공개범위: 'public' });
    await 글화면.열기(글.url);
    await verify('글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
  });

  await test.step('공개 글 부스트 아이콘을 Shift 키와 함께 선택', async () => {
    const 부스트됨 = await 글화면.부스트시프트하고응답(10_000);
    const 창없음 = await verify('확인 창이 노출되지 않는다', await 글화면.창제목('게시물을 부스트할까요?').isVisible(), false);
    const 됨 = await verify('그 글이 부스트된다', 부스트됨, true);
    await verify('확인 창 없이 그 글이 부스트된다', 창없음 && 됨, true);
  });
});
