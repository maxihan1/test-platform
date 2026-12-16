import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 화면바뀔때까지, 나타났나 } from './helpers/wait.helper.js';
import { 해시태그화면 } from './pages/tag.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-TAG-002',
  name: '고정한 #카페 열의 설정 버튼 선택 시 [이 열에 추가 해시태그 포함]과 [어느것이든] · [모두] · [이것들을 제외하고]가 노출된다',
  precondition: ['고급 웹 화면을 켜고 #카페 열을 고정한 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그화면(page);

  await test.step('신규 가입 계정으로 고급 웹 화면을 켜고 #카페 열 고정', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await page.goto('/settings/preferences/appearance');
    await page.getByRole('checkbox', { name: /고급 웹/ }).check();
    await 화면바뀔때까지(page, () => page.getByRole('button', { name: '변경 사항을 저장' }).first().click());
    await 화면.고급열로고정('카페');
    await 화면.고정열설정열기('카페');
    await verify('#카페 열이 고정되고 열 설정이 열린다', await 화면.고정열글('카페', '고정 해제').isVisible(), true, { blocker: true });
  });

  await test.step('#카페 열 설정에서 [이 열에 추가 해시태그 포함] 켜기', async () => {
    const 포함 = await verify('[이 열에 추가 해시태그 포함]이 노출된다', await 나타났나(화면.고정열글('카페', '이 열에 추가 해시태그 포함')), true);
    await 화면.고정열추가해시태그켜기('카페');
    const 어느것 = await verify('[어느것이든]이 노출된다', await 나타났나(화면.고정열글('카페', '어느것이든')), true);
    const 모두 = await verify('[모두]가 노출된다', await 나타났나(화면.고정열글('카페', '모두')), true);
    const 제외 = await verify('[이것들을 제외하고]가 노출된다', await 나타났나(화면.고정열글('카페', '이것들을 제외하고')), true);
    await verify('[이 열에 추가 해시태그 포함]과 [어느것이든] · [모두] · [이것들을 제외하고]가 노출된다', 포함 && 어느것 && 모두 && 제외, true);
  });
});
