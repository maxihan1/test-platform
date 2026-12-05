import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 개인메모읽기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-006',
  name: '개인 메모에 2,000자 입력 후 저장 시 2,000자 메모가 저장되어 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    글자수: z.number().int().min(1).max(2000).describe('개인 메모 글자 수 — 2,000자 이하').default(2000),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인 후 hana_photo 프로필 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.관계까지열기('hana_photo');
    await verify('hana_photo 프로필 화면이 노출된다', await 화면.이름.isVisible(), true, { blocker: true });
  });

  await test.step('개인 메모에 2,000자 입력 후 저장', async () => {
    await 화면.메모창열기();
    await 화면.메모입력('가'.repeat(params.글자수));
    await 화면.메모저장();
    const 표시 = await verify('개인 메모 구획이 표시된다', await 나타났나(화면.메모제목), true);
    const 저장 = await verify('메모가 입력한 글자 수 그대로 저장된다', (await 개인메모읽기(page, 'hana_photo')).length, params.글자수);
    await verify('2,000자 메모가 저장되어 표시된다', 표시 && 저장, true);
  });
});
