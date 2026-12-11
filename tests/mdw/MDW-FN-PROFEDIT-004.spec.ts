import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 큰그림파일 } from './helpers/media-file.helper.js';
import { 오류화면 } from './pages/error.page.js';
import { 프로필편집화면 } from './pages/profile-edit.page.js';

async function 한도오류가떴나(오류: 오류화면, 저장: () => Promise<Record<string, unknown>>): Promise<boolean> {
  const 알림 = 오류.알림띠제목('422');
  const 알림대기 = 알림.waitFor({ timeout: 5_000 }).then(() => true, () => false);
  const 결과 = await 저장();
  return 결과.상태 === 422 && (await 알림대기);
}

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
    await verify('서버 크기 한도 오류가 노출된다', await 한도오류가떴나(new 오류화면(page), () => 편집.사진저장()), true);
  });
});
