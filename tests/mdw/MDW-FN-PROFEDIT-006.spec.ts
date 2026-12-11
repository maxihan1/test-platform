import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-006',
  name: '표시되는 이름에 41자 입력 시 표시되는 이름 입력칸에 41자가 입력되고 [저장] 버튼이 비활성화된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
    글자수: z.number().int().min(41).describe('넣을 표시 이름 글자 수 — 41자 이상').default(41),
  }),
  expected: z.object({
    입력된글자수: z.number().describe('입력칸에 남은 글자 수').default(41),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 편집 = new 프로필편집화면(page);

  await test.step('신규 가입 계정 로그인 후 [프로필 편집] 화면 진입', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 편집.열기();
    await verify('[프로필 편집] 화면이 노출된다', await 편집.제목.isVisible(), true, { blocker: true });
  });

  await test.step('표시되는 이름에 41자 입력', async () => {
    await 편집.표시이름창열기();
    await 편집.칸채우기(편집.표시이름칸, '가'.repeat(params.글자수));
    await 편집.창문구(`${params.글자수}/40 글자`).waitFor({ timeout: 5_000 }).catch(() => undefined);
    const 상태 = { 입력된글자수: await 편집.칸길이(편집.표시이름칸), 저장비활성: await 편집.저장.isDisabled() };
    await verify('표시되는 이름 입력칸에 41자가 입력되고 [저장] 버튼이 비활성화된다', 상태, { 입력된글자수: expected.입력된글자수, 저장비활성: true });
  });
});
