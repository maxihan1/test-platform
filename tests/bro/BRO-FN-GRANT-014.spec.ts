import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-014',
  name: '지급 · 회수 화면 아이템 줄 5줄에서 [아이템 줄 더하기] 선택 시 "아이템은 5종까지입니다" 문구가 토스트로 노출되고 아이템 줄은 5줄 표시된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['경계값 분석'],
  precondition: ['아이템 줄 5줄'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('아이템 줄 4줄 더하기', async () => {
    await 화면.줄더하기(4);
    await 화면.아이템이름칸들.nth(4).waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    await verify('아이템 줄이 5줄 표시된다', await 화면.아이템이름칸들.count(), 5, { blocker: true });
  });
  await test.step('[아이템 줄 더하기] 선택', async () => {
    await 화면.아이템줄더하기.click();
    const 토스트 = await verify('"아이템은 5종까지입니다" 문구가 토스트로 노출된다', await 화면.토스트글(), '아이템은 5종까지입니다');
    await 화면.아이템이름칸들.nth(4).waitFor();
    const 줄 = await verify('아이템 줄은 5줄 표시된다', await 화면.아이템이름칸들.count(), 5);
    await verify('"아이템은 5종까지입니다" 문구가 토스트로 노출되고 아이템 줄은 5줄 표시된다', 토스트 && 줄, true);
  });
});
