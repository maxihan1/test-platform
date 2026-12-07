import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 연합화면 } from './pages/instances.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-FED-001',
  name: '제목 오른쪽에 [도메인 차단 추가하기] · [내보내기] · [불러오기] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 연합화면(page);

  await test.step('연합 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[연합] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '연합', { blocker: true });
    const 확인1 = await verify('[도메인 차단 추가하기] 버튼이 노출된다', await 화면.도메인차단추가하기.isVisible(), true);
    const 확인2 = await verify('[내보내기] 버튼이 노출된다', await 화면.내보내기.isVisible(), true);
    const 확인3 = await verify('[불러오기] 버튼이 노출된다', await 화면.불러오기.isVisible(), true);
    await verify('제목 오른쪽에 [도메인 차단 추가하기] · [내보내기] · [불러오기] 버튼이 노출된다', 확인1 && 확인2 && 확인3, true);
  });
});
