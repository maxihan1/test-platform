import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 개인메모읽기 } from './helpers/profile-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-008',
  name: '개인 메모 저장 버튼 빠르게 두 번 선택 시 개인 메모가 1건만 저장된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['오류 추정'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    메모: z.string().min(1).max(2000).describe('개인 메모 글 — 1자 이상 2,000자 이하').default('두 번 눌러 저장한 메모'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인 후 개인 메모 입력', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 화면.관계까지열기('hana_photo');
    await 화면.메모창열기();
    await 화면.메모입력(params.메모);
    await verify('개인 메모 입력칸이 노출된다', await 화면.메모칸.isVisible(), true, { blocker: true });
  });

  await test.step('개인 메모 저장 버튼 빠르게 두 번 선택', async () => {
    await 화면.메모빠르게두번저장();
    await 나타났나(화면.메모제목);
    await verify('개인 메모가 1건만 저장된다', await 개인메모읽기(page, 'hana_photo'), params.메모);
  });
});
