import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 확인창답하기 } from './helpers/page-setup.helper.js';
import { 차단이메일도메인화면계정 } from './pages/email-domain-blocks-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-COMMON-002',
  name: '아무 항목도 선택하지 않고 [삭제하기] 선택 시 "아무 것도 선택 되지 않아" 로 시작하는 안내가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 차단된 이메일 도메인 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    안내앞부분: z.string().describe('선택 없이 일괄 동작을 누를 때 안내 앞부분').default('아무 것도 선택 되지 않아'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 차단이메일도메인화면계정(page);

  await test.step('차단된 이메일 도메인 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[삭제하기] 버튼이 노출된다', await 화면.삭제하기.isVisible(), true, { blocker: true });
  });

  await test.step('아무 항목도 선택하지 않고 [삭제하기] 선택', async () => {
    await 확인창답하기(page, true);
    await 화면.삭제하기누르기();
    const 안내 = (await 화면.틀.알림.모두.first().innerText().catch(() => '')).trim();
    await verify('"아무 것도 선택 되지 않아" 로 시작하는 안내가 노출된다', 안내.startsWith(expected.안내앞부분), true);
  });
});
