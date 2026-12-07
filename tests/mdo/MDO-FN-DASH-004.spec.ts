import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-DASH-004',
  name: '대시보드 화면 진입 시 [가입 출처] · [상위 활성 언어] · [상위 활성 서버] 표의 항목이 각각 8개 이하로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    최대항목수: z.number().describe('표 하나에 표시되는 최대 항목 수').default(8),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    await 화면.다그려질때까지();
    const 표1 = await verify('[가입 출처] 표의 항목이 8개 이하로 표시된다', (await 화면.표항목수('가입 출처')) <= expected.최대항목수, true);
    const 표2 = await verify('[상위 활성 언어] 표의 항목이 8개 이하로 표시된다', (await 화면.표항목수('상위 활성 언어')) <= expected.최대항목수, true);
    const 표3 = await verify('[상위 활성 서버] 표의 항목이 8개 이하로 표시된다', (await 화면.표항목수('상위 활성 서버')) <= expected.최대항목수, true);
    await verify('[가입 출처] · [상위 활성 언어] · [상위 활성 서버] 표의 항목이 각각 8개 이하로 표시된다', 표1 && 표2 && 표3, true);
  });
});
