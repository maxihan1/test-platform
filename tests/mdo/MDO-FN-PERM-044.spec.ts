import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 역할목록화면 } from './pages/roles.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-044',
  name: '"/admin/roles" 주소 진입 시 403 화면이 노출되고 역할 화면 내용이 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['규칙 관리만 가진 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    rulesOnlyId: z.string().describe('규칙 관리 역할 아이디').optional().meta({ secret: true, account: '규칙 관리만 가진 역할' }),
    rulesOnlyPassword: z.string().describe('규칙 관리 역할 비밀번호').optional().meta({ secret: true, account: '규칙 관리만 가진 역할' }),
  }),
  expected: z.object({
    권한없음문구: z.string().describe('403 화면 문구').default('이 페이지를 표시할 권한이 없습니다.'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 역할목록화면(page);

  await test.step('"/admin/roles" 주소 진입', async () => {
    await 로그인하기(page, params.rulesOnlyId, params.rulesOnlyPassword);
    await 화면.열기();
    await verify('화면 제목이 노출된다', await 화면.틀.제목.isVisible(), true, { blocker: true });
    const 금지 = await verify('"/admin/roles" 에 403 화면이 노출된다', await 화면.오류.문구(expected.권한없음문구).isVisible(), true);
    const 내용없음 = await verify('역할 화면의 [역할 추가] 버튼이 노출되지 않는다', await 화면.역할추가.isVisible(), false);
    await verify('403 화면이 노출되고 역할 화면 내용이 노출되지 않는다', 금지 && 내용없음, true);
  });
});
