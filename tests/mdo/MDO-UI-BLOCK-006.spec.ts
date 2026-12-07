import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새IP규칙화면 } from './pages/ip-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-BLOCK-006',
  name: '[만기] 선택지 [영원히] · [1 일] · [2 주] · [1 달] · [6 달] · [1 년] · [3 년] 이 노출되고 [1 년]이 선택되어 있다',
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
    const 확인1 = await verify('[만기] 선택지 [영원히] · [1 일] · [2 주] · [1 달] · [6 달] · [1 년] · [3 년] 이 노출된다', await 화면.만기선택지들(), '영원히, 1 일, 2 주, 1 달, 6 달, 1 년, 3 년');
    const 확인2 = await verify('[1 년]이 선택되어 있다', await 화면.선택된만기(), '1 년');
    await verify('[만기] 선택지 [영원히] · [1 일] · [2 주] · [1 달] · [6 달] · [1 년] · [3 년] 이 노출되고 [1 년]이 선택되어 있다', 확인1 && 확인2, true);
  });
});
