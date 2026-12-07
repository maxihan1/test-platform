import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정확인웹화면 } from './pages/account-web.page.js';
import { 환경설정화면 } from './pages/preferences.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-SETTINGS-001',
  name: '[변경 사항을 저장] 버튼이 오른쪽 상단과 폼 하단에 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 웹 = new 계정확인웹화면(page);
  const 설정 = new 환경설정화면(page);

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 웹.홈열기();
    await verify('작성 상자가 노출된다', await 웹.작성.입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('[환경설정] 화면 진입', async () => {
    await 설정.열기('외관');
    const 자리 = await 설정.위아래저장버튼();
    const 위 = await verify('[변경 사항을 저장] 버튼이 오른쪽 상단에 노출된다', 자리.위, true);
    const 아래 = await verify('[변경 사항을 저장] 버튼이 폼 하단에 노출된다', 자리.아래, true);
    await verify('[변경 사항을 저장] 버튼이 오른쪽 상단과 폼 하단에 노출된다', 위 && 아래, true);
  });
});
