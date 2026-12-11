import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 그림파일 } from './helpers/media-file.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-PROFEDIT-004',
  name: '자르기 창에 [줌] · [뒤로가기] · [다음]이 노출되고 대체 텍스트 단계에 [완료] 버튼이 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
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

  await test.step('프로필 사진 이미지 선택', async () => {
    await 편집.사진고르기(그림파일());
    await verify('[줌]이 노출된다', await 편집.줌.isVisible(), true);
    await verify('[뒤로가기] 버튼이 노출된다', await 편집.뜬창.버튼('뒤로가기').isVisible(), true);
    await verify('[다음] 버튼이 노출된다', await 편집.다음.isVisible(), true);
  });

  await test.step('[다음] 선택', async () => {
    const 자르기 = (await 편집.줌.isVisible()) && (await 편집.뜬창.버튼('뒤로가기').isVisible()) && (await 편집.다음.isVisible());
    await 편집.다음.click();
    const 완료 = await 편집.창완료.waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('자르기 창에 [줌] · [뒤로가기] · [다음]이 노출되고 대체 텍스트 단계에 [완료] 버튼이 노출된다', 자르기 && 완료, true);
  });
});
