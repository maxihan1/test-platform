import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 필터이름들, 필터지우기 } from './helpers/settings-data.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-CARD-014',
  name: '[이 게시물을 필터] 창 [검색 또는 생성]에 새 이름 입력 후 생성 시 새 필터가 만들어지고 "필터 추가됨!" 문구가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 필터이름 = 'MDW-FN-CARD-014 필터';

  try {
    await test.step('일반 회원 로그인 후 필터 준비', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 필터지우기(page, 필터이름);

      await 화면.프로필열기('hana_photo');
      const 카드 = 화면.글들.글('대체 텍스트를 깜빡한 사진');
      await 카드.끌어오기();
      await verify('필터할 글이 노출된다', await 카드.답장.isVisible(), true, { blocker: true });
    });

    await test.step('[이 게시물을 필터] 창 [검색 또는 생성]에 새 이름 입력 후 생성', async () => {
      const 카드 = 화면.글들.글('대체 텍스트를 깜빡한 사진');
      await 화면.필터창열기(카드);
      await 화면.필터창검색(필터이름);
      await 화면.필터생성항목(필터이름).click();
      const 떴다 = await 화면.창문구('필터 추가됨!').waitFor({ timeout: 10_000 }).then(() => true, () => false);
      const 만듦 = await verify('새 필터가 만들어진다', (await 필터이름들(page)).includes(필터이름), true);
      const 문구 = await verify('"필터 추가됨!" 안내가 노출된다', 떴다, true);
      await verify('새 필터가 만들어지고 "필터 추가됨!" 문구가 노출된다', 만듦 && 문구, true);
    });
  } finally {
    await 필터지우기(page, 필터이름);
  }
});
