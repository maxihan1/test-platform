import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 연합화면 } from './pages/instances.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-018',
  name: '[내보내기] 선택 시 ".csv" 파일이 다운로드된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 연합 화면'],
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
    await verify('[내보내기] 버튼이 노출된다', await 화면.내보내기.isVisible(), true, { blocker: true });
  });

  await test.step('[내보내기] 선택', async () => {
    const 파일이름 = await 화면.내보내기받기();
    await verify('".csv" 파일이 다운로드된다', 파일이름.endsWith('.csv'), true);
  });
});
