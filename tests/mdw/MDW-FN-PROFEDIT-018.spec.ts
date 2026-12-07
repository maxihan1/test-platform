import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 추천태그넣기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 태그편집화면 } from './pages/profile-tags.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-018',
  name: '추천 해시태그 9개인 상태에서 열째 해시태그 추가 시 추천 해시태그 10개가 저장되고 입력칸이 노출되지 않는다',
  precondition: ['추천 해시태그 9개인 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 태그 = new 태그편집화면(page);

  await test.step('신규 가입 계정 로그인 후 추천 해시태그 9개 추가', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    for (let n = 1; n <= 9; n += 1) await 추천태그넣기(page, `추천태그${n}`);
  });

  await test.step('추천 해시태그 9개 확인', async () => {
    await 태그.열기();
    await 나타났나(태그.문구('#추천태그9'));
    await verify('추천 해시태그가 9개 표시된다', await 태그.태그들.count(), 9, { blocker: true });
  });

  await test.step('열째 해시태그 추가', async () => {
    await 태그.태그추가('추천태그10');
    await 나타났나(태그.문구('#추천태그10'));
    const 개수 = await verify('추천 해시태그 10개가 저장된다', await 태그.태그들.count(), 10);
    const 입력칸 = await verify('입력칸이 노출되지 않는다', await 태그.입력칸.isVisible(), false);
    await verify('추천 해시태그 10개가 저장되고 입력칸이 노출되지 않는다', 개수 && 입력칸, true);
  });
});
