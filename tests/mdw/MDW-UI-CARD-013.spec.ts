import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 설정바꾸기 } from './helpers/settings-data.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-013',
  name: '[자세히] 메뉴에 [인용] 항목이 노출된다',
  precondition: ['빠른 부스트를 켠 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 카드 = 화면.글들.글('대체 텍스트를 깜빡한 사진');

  await test.step('일반 회원 로그인 후 hana_photo 프로필 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 설정바꾸기(page, '/settings/preferences/appearance', { 'user[settings_attributes][web.quick_boosting]': '1' });
    await 화면.프로필열기('hana_photo');
    await 카드.끌어오기();
    await verify('hana_photo 글이 노출된다', await 카드.답장.isVisible(), true, { blocker: true });
  });

  await test.step('공개 글 [자세히] 메뉴 선택', async () => {
    await 화면.카드메뉴열기(카드);
    await verify('[자세히] 메뉴에 [인용] 항목이 노출된다', await 화면.정확한메뉴항목('인용').isVisible(), true);
  });
});
