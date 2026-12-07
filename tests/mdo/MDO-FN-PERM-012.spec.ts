import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-012',
  name: 'qa_admin 자기 계정 상세 화면 진입 시 조치 버튼 [경고] · [제한] · [정지] 가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정상세화면(page);
  const 아이디 = 'qa_admin';

  await test.step('qa_admin 자기 계정 상세 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(await 계정번호찾기(page, 아이디));
    await 화면.그려질때까지(아이디);
    await verify('qa_admin 계정 상세 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), 아이디, { blocker: true });
    const 경고 = await verify('[경고] 버튼이 노출되지 않는다', await 화면.버튼('경고').isVisible(), false);
    const 제한 = await verify('[제한] 버튼이 노출되지 않는다', await 화면.버튼('제한').isVisible(), false);
    const 정지 = await verify('[정지] 버튼이 노출되지 않는다', await 화면.버튼('정지').isVisible(), false);
    await verify('조치 버튼 [경고] · [제한] · [정지] 가 노출되지 않는다', 경고 && 제한 && 정지, true);
  });
});
