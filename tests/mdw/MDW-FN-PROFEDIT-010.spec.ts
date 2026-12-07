import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 프로필값바꾸기, 프로필값읽기 } from './helpers/profile-data.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-010',
  name: '[필드 추가]로 넷째 필드 저장 시 필드 4개가 저장된다',
  precondition: ['필드 3개인 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({
    필드수: z.number().describe('저장된 필드 수').default(4),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 편집 = new 프로필편집화면(page);

  await test.step('신규 가입 계정 로그인 후 필드 3개 저장', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    const 결과 = await 프로필값바꾸기(page, { fields_attributes: [1, 2, 3].map((n) => ({ name: `필드${n}`, value: `값${n}` })) });
    await verify('필드 3개가 저장된다', (결과.fields as unknown[]).length, 3, { blocker: true });
  });

  await test.step('[필드 추가]로 넷째 필드 저장', async () => {
    await 편집.열기();
    await 편집.필드창열기();
    await 편집.칸채우기(편집.라벨칸, '필드4');
    await 편집.칸채우기(편집.내용칸, '값4');
    await 편집.창저장();
    const 결과 = await 프로필값읽기(page);
    await verify('필드 4개가 저장된다', ((결과.fields ?? []) as unknown[]).length, expected.필드수);
  });
});
