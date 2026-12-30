import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 개인메모읽기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-007',
  name: '개인 메모에 2,001자 입력 후 저장 시 "값은 2000자를 넘을 수 없습니다" 오류가 노출되고 메모가 저장되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    글자수: z.number().int().min(2001).describe('넣을 개인 메모 글자 수 — 2,001자 이상').default(2001),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인 후 hana_photo 프로필 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.관계까지열기('hana_photo');
    await 화면.메모창열기();
    await verify('개인 메모 입력칸이 노출된다', await 화면.메모칸.isVisible(), true, { blocker: true });
  });

  await test.step('개인 메모에 2,001자 입력 후 저장', async () => {
    await 화면.메모입력('가'.repeat(params.글자수));
    await 화면.메모저장();
    await 나타났나(화면.알림띠);
    const 오류 = await verify('"값은 2000자를 넘을 수 없습니다" 오류가 노출된다', await 화면.알림띠글(), '값은 2000자를 넘을 수 없습니다');
    const 저장 = await verify('저장된 개인 메모가 없다', (await 개인메모읽기(page, 'hana_photo')).length, 0);
    await verify('"값은 2000자를 넘을 수 없습니다" 오류가 노출되고 메모가 저장되지 않는다', 오류 && 저장, true);
  });
});
