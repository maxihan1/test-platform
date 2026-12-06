import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 릴레이추가화면 } from './pages/relay-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-024',
  name: '[릴레이 서버의 inbox URL]에 "not a url" 입력 후 [저장하고 활성화] 선택 시 릴레이가 만들어지지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Owner 계정 로그인 상태 · 릴레이 추가 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 릴레이추가화면(page);

  await test.step('릴레이 추가 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[릴레이 추가] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '릴레이 추가', { blocker: true });
  });

  await test.step('[릴레이 서버의 inbox URL]에 "not a url" 입력 후 [저장하고 활성화] 선택', async () => {
    await 화면.저장누르기('not a url');
    const 안만듦 = await verify('릴레이가 만들어지지 않는다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '릴레이 추가');
    const 오류 = await verify('오류가 노출된다', await 화면.틀.알림.오류.isVisible(), true);
    await verify('릴레이가 만들어지지 않고 오류가 노출된다', 안만듦 && 오류, true);
  });
});
