import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-EMOJI-015',
  name: '아무것도 선택하지 않고 [비활성화] 선택 시 "아무 것도 선택 되지 않아 어떤 에모지도 바뀌지 않았습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 커스텀 에모지 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    안내문구: z.string().describe('선택 없음 알림').default('아무 것도 선택 되지 않아 어떤 에모지도 바뀌지 않았습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 커스텀에모지화면(page);

  await test.step('커스텀 에모지 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('전체 선택이 체크되지 않는다', await 화면.표.전체선택.isChecked(), false, { blocker: true });
  });

  await test.step('아무것도 선택하지 않고 [비활성화] 선택', async () => {
    await 화면.아무것도선택안하고누르기('비활성화');
    await verify('"아무 것도 선택 되지 않아 어떤 에모지도 바뀌지 않았습니다" 알림이 노출된다', await 화면.틀.알림.글(expected.안내문구).isVisible(), true);
  });
});
