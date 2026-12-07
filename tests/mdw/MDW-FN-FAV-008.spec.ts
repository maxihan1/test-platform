import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내번호 } from './helpers/api.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 북마크화면 } from './pages/bookmarks.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FAV-008',
  name: '[북마크] 화면 진입 시 "아직 북마크에 저장한 게시물이 없습니다." 문구가 노출된다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 북마크화면(page);

  await test.step('신규 가입 계정으로 로그인', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    await verify('신규 가입 계정 번호가 조회된다', (await 내번호(page)) !== '', true, { blocker: true });
  });

  await test.step('[북마크] 화면 진입', async () => {
    await 화면.열기();
    const 보임 = await 화면.문구('아직 북마크에 저장한 게시물이 없습니다. 게시물을 북마크 지정하면 여기에 나타납니다.').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('"아직 북마크에 저장한 게시물이 없습니다." 문구가 노출된다', 보임, true);
  });
});
