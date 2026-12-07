import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 큰그림파일 } from './helpers/media-file.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-004',
  name: '8MB 넘는 GIF 프로필 사진 선택 후 저장 시 서버 크기 한도 오류가 노출된다',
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

  await test.step('8MB 넘는 GIF 프로필 사진 선택 후 저장', async () => {

    await 편집.사진고르기(큰그림파일('gif', 8 * 1024 * 1024 + 1024));
    await 편집.대체텍스트단계로();
    await 편집.사진저장();
    await verify('서버 크기 한도 오류가 노출된다', await 나타났나(편집.오류알림), true);
  });
});
