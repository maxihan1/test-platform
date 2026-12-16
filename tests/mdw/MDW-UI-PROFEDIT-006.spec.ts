import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 프로필값읽기 } from './helpers/profile-data.helper.js';
import { 프로필동작화면 } from './pages/profile-actions.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFEDIT-006',
  name: '"추천" 탭을 제거할까요? 확인 창이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 편집 = new 프로필편집화면(page);
  const 프로필 = new 프로필동작화면(page);

  await test.step('신규 가입 계정 로그인 후 내 프로필 [추천] 탭 진입', async () => {
    const 계정 = await 신규계정로그인(page, params.adminId, params.adminPassword);
    await 프로필.열어보기(계정.사용자명);
    await 프로필.탭('추천').click();
    await 프로필.문구('대신 탭 숨기기').waitFor();
    await verify('"‘추천’ 탭 보이기" 설정이 켜져 있다', (await 프로필값읽기(page)).show_featured, true, { blocker: true });
  });

  await test.step('빈 [추천] 탭에서 [대신 탭 숨기기] 선택', async () => {
    await 프로필.문구('대신 탭 숨기기').click();
    const 창 = await 편집.창문구('탭을 제거할까요?').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"추천" 탭을 제거할까요? 확인 창이 노출된다', 창, true);
  });
});
