import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-003',
  name: '작성 상자 본문에 영어 문장 입력 시 언어 버튼이 [한국어] 그대로 경고 색으로 표시되고 언어 목록에서 English 가 한국어보다 위에 표시된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

async function 될때까지(확인: () => Promise<boolean>, 한도: number): Promise<boolean> {
  const 끝 = Date.now() + 한도;
  while (Date.now() < 끝) {
    if (await 확인()) return true;
    await new Promise((쉼) => setTimeout(쉼, 250));
  }
  return 확인();
}

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('작성 상자 본문에 영어 문장 입력', async () => {
    await 화면.한글자씩쓰기('This is a simple English sentence written for testing.');
    const 경고 = await 될때까지(async () => 화면.언어.evaluate((칸) => 칸.classList.contains('warning') && 칸.textContent?.trim() === '한국어'), 10_000);
    await 화면.언어목록열기();
    const 줄들 = (await 화면.언어목록.innerText()).split('\n').map((줄) => 줄.trim());
    const 위 = 줄들.includes('English') && 줄들.indexOf('English') < 줄들.indexOf('한국어');
    await verify('언어 버튼이 [한국어] 그대로 경고 색으로 표시되고 언어 목록에서 English 가 한국어보다 위에 표시된다', 경고 && 위, true);
  });
});
