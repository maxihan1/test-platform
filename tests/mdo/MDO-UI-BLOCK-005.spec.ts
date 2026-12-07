import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새IP규칙화면 } from './pages/ip-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-005',
  name: '[IP] 칸과 "자기 자신을 잠가버리지 않도록 주의하세요!" 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 새IP규칙화면(page);

  await test.step('새 IP 규칙 만들기 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새 IP 규칙 만들기] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '새 IP 규칙 만들기', { blocker: true });
    const 확인1 = await verify('[IP] 입력칸이 노출된다', await 화면.IP칸.isVisible(), true);
    const 확인2 = await verify('"자기 자신을 잠가버리지 않도록 주의하세요!" 안내가 노출된다', await 화면.잠금안내.isVisible(), true);
    await verify('[IP] 칸과 "자기 자신을 잠가버리지 않도록 주의하세요!" 안내가 노출된다', 확인1 && 확인2, true);
  });
});
