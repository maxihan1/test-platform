import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 업데이트화면 } from './pages/software-updates.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-UPDATE-001',
  name: '표에 [버전] · [유형] 열과 [릴리스 노트] 링크가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 업데이트화면(page);

  await test.step('사용 가능한 업데이트 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[사용 가능한 업데이트] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '사용 가능한 업데이트', { blocker: true });
    const 확인1 = await verify('표에 [버전] 열이 노출된다', await 화면.버전열.isVisible(), true);
    const 확인2 = await verify('표에 [유형] 열이 노출된다', await 화면.유형열.isVisible(), true);
    const 확인3 = await verify('[릴리스 노트] 링크가 노출된다', await 화면.릴리스노트.isVisible(), true);
    await verify('표에 [버전] · [유형] 열과 [릴리스 노트] 링크가 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
