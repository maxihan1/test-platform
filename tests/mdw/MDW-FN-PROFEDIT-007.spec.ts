import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-007',
  name: '자기소개에 "@hana_photo #카페" 입력 후 저장 시 프로필 자기소개에 멘션 링크와 해시태그 링크가 표시된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);
  const 화면 = new 프로필동작화면(page);
  let 사용자명 = '';

  await test.step('신규 가입 계정 로그인 후 [프로필 편집] 화면 진입', async () => {
    사용자명 = (await 신규계정로그인(page, params.adminId, params.adminPassword)).사용자명;
    await 편집.열기();
    await verify('[프로필 편집] 화면이 노출된다', await 편집.제목.isVisible(), true, { blocker: true });
  });

  await test.step('자기소개에 "@hana_photo #카페" 입력 후 저장', async () => {
    await 편집.자기소개창열기();
    await 편집.칸채우기(편집.자기소개칸, '@hana_photo #카페');
    await 편집.창저장();
    await 화면.내프로필열기(사용자명);
    const 멘션 = await verify('프로필 자기소개에 멘션 링크가 표시된다', await 나타났나(화면.소개링크('@hana_photo')), true);
    const 태그 = await verify('프로필 자기소개에 해시태그 링크가 표시된다', await 화면.소개링크('#카페').isVisible(), true);
    await verify('프로필 자기소개에 멘션 링크와 해시태그 링크가 표시된다', 멘션 && 태그, true);
  });
});
