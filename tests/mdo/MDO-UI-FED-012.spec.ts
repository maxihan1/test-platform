import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단추가화면 } from './pages/domain-block-new.page.js';
import { 연합화면 } from './pages/instances.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-FED-012',
  name: '[새로운 도메인 차단] 화면으로 이동한다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 연합 [제한] 필터 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 연합화면(page);
  const 추가 = new 도메인차단추가화면(page);

  await test.step('연합 [제한] 필터 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?limited=1');
    await verify('[도메인 차단 추가하기] 버튼이 노출된다', await 화면.도메인차단추가하기.isVisible(), true, { blocker: true });
  });

  await test.step('[도메인 차단 추가하기] 선택', async () => {
    await 화면.도메인차단추가하기누르기();
    await 추가.그려질때까지();
    await verify('[새로운 도메인 차단] 화면으로 이동한다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새로운 도메인 차단');
  });
});
