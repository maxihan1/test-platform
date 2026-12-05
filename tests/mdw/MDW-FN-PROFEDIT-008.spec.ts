import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 프로필값읽기 } from './helpers/profile-data.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-008',
  name: '자기소개에 500자 입력 후 저장 시 500자 자기소개가 저장된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    글자수: z.number().int().min(1).max(500).describe('자기소개 글자 수 — 500자 이하').default(500),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);

  await test.step('신규 가입 계정 로그인 후 [프로필 편집] 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 편집.열기();
    await verify('[프로필 편집] 화면이 노출된다', await 편집.제목.isVisible(), true, { blocker: true });
  });

  await test.step('자기소개에 500자 입력 후 저장', async () => {

    await 편집.자기소개창열기();
    await 편집.칸채우기(편집.자기소개칸, '가'.repeat(params.글자수));
    await 편집.창저장();
    const 결과 = await 프로필값읽기(page);
    await verify('500자 자기소개가 저장된다', String(결과.note ?? '').length, params.글자수);
  });
});
