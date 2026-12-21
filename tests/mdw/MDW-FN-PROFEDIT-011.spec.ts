import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 프로필값바꾸기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-011',
  name: '필드 4개인 신규 가입 계정의 [프로필 편집] 화면 진입 시 [필드 추가] 버튼이 노출되지 않는다',
  precondition: ['필드 4개인 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);

  await test.step('신규 가입 계정 로그인 후 필드 4개 저장', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    const 결과 = await 프로필값바꾸기(page, { fields_attributes: [1, 2, 3, 4].map((n) => ({ name: `필드${n}`, value: `값${n}` })) });
    await verify('필드 4개가 준비된다', (결과.fields as unknown[]).length, 4, { blocker: true });
  });

  await test.step('[프로필 편집] 화면 진입', async () => {
    await 편집.열기();
    await verify('필드 4개가 화면에 표시된다', await 나타났나(page.getByText('값4', { exact: true }).first()), true, { blocker: true });
    await verify('[필드 추가] 버튼이 노출되지 않는다', await 편집.필드추가.count(), 0);
  });
});
