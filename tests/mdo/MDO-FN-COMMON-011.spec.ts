import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 도메인차단만들기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 도메인차단번호들 } from './helpers/block-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 도메인차단추가화면계정 } from './pages/domain-block-new-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-011',
  name: '같은 도메인으로 도메인 차단 추가 시 오류 없이 [연합] 목록으로 이동하고 그 도메인 차단은 1건 그대로다',
  platforms: ['desktop'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 도메인 차단'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    차단수: z.number().describe('그 도메인의 차단 줄 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 도메인차단추가화면계정(page);
  const 도메인 = `${고유이름('mdodup')}.example`;

  try {
    await test.step('도메인 차단 생성 후 새 도메인 차단 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 도메인차단만들기(page, 도메인);
      await 화면.열기();
      await verify('[차단 추가] 버튼이 노출된다', await 화면.차단추가.isVisible(), true, { blocker: true });
    });

    await test.step('같은 도메인으로 도메인 차단 추가', async () => {
      await 화면.추가(도메인);
      const 이동 = await verify('오류 없이 [연합] 목록으로 이동한다', new URL(page.url()).pathname === '/admin/instances' && !(await 화면.오류글().isVisible()), true);
      const 그대로 = await verify('그 도메인 차단은 1건 그대로다', (await 도메인차단번호들(page, 도메인)).length, expected.차단수);
      await verify('오류 없이 [연합] 목록으로 이동하고 그 도메인 차단은 1건 그대로다', 이동 && 그대로, true);
    });
  } finally {
    for (const 번호 of await 도메인차단번호들(page, 도메인)) await 도메인차단지우기(page, 번호);
  }
});
