import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFILE-005',
  name: 'hana_photo 프로필 [개인 메모 추가]로 메모 저장 시 프로필에 "개인 메모 (나에게만 보입니다)"와 메모 글이 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    메모: z.string().min(1).max(2000).describe('개인 메모 글 — 1자 이상 2,000자 이하').default('사진 산책 같이 가기로 함'),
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

  await test.step('hana_photo 프로필 [개인 메모 추가]로 메모 저장', async () => {
    await 화면.메모창열기();
    await 화면.메모입력(params.메모);
    await 화면.메모저장();
    const 제목 = await verify('"개인 메모 (나에게만 보입니다)" 제목이 표시된다', await 나타났나(화면.메모제목), true);
    const 글 = await verify('메모 글이 표시된다', await 화면.메모글(params.메모).isVisible(), true);
    await verify('프로필에 "개인 메모 (나에게만 보입니다)"와 메모 글이 표시된다', 제목 && 글, true);
  });
});
