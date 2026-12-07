import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-013',
  name: '필드 라벨에 256자 입력 시 라벨 입력칸에 255자까지만 입력된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    글자수: z.number().int().min(256).describe('넣을 필드 라벨 글자 수 — 256자 이상').default(256),
  }),
  expected: z.object({
    입력된글자수: z.number().describe('입력칸에 남은 글자 수').default(255),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 편집 = new 프로필편집화면(page);

  await test.step('신규 가입 계정 로그인 후 [프로필 편집] 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 편집.열기();
    await verify('[프로필 편집] 화면이 노출된다', await 편집.제목.isVisible(), true, { blocker: true });
  });

  await test.step('필드 라벨에 256자 입력', async () => {

    await 편집.필드창열기();
    await 편집.칸채우기(편집.라벨칸, '가'.repeat(params.글자수));
    await verify('라벨 입력칸에 255자까지만 입력된다', await 편집.칸길이(편집.라벨칸), expected.입력된글자수);
  });
});
