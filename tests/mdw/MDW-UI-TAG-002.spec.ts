import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-TAG-002',
  name: '[이 열에 추가 해시태그 포함]과 [어느것이든] · [모두] · [이것들을 제외하고]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그화면(page);

  await test.step('일반 회원 로그인 후 #카페 해시태그 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기('카페');
    await 화면.머리그려질때까지('카페');
    await verify('#카페 머리말이 노출된다', await 화면.머리('카페').isVisible(), true, { blocker: true });
  });

  await test.step('#카페 해시태그 화면 머리말 설정 버튼 선택', async () => {
    await 화면.설정열기();
    const 떴다 = await 화면.추가해시태그포함.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    const 포함 = await verify('[이 열에 추가 해시태그 포함]이 노출된다', 떴다, true);
    const 어느것 = await verify('[어느것이든]이 노출된다', await 화면.선택지('어느것이든').isVisible(), true);
    const 모두 = await verify('[모두]가 노출된다', await 화면.선택지('모두').isVisible(), true);
    const 제외 = await verify('[이것들을 제외하고]가 노출된다', await 화면.선택지('이것들을 제외하고').isVisible(), true);
    await verify('[이 열에 추가 해시태그 포함]과 [어느것이든] · [모두] · [이것들을 제외하고]가 노출된다', 포함 && 어느것 && 모두 && 제외, true);
  });
});
