import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 릴레이화면 } from './pages/relays.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-023',
  name: '릴레이 화면 진입 시 "연합 릴레이는 서버들 사이에서" 로 시작하는 설명과 [릴레이 연결 설정] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 릴레이 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 릴레이화면(page);

  await test.step('릴레이 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[릴레이] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '릴레이', { blocker: true });
    const 설명 = await verify('"연합 릴레이는 서버들 사이에서" 로 시작하는 설명이 노출된다', (await 화면.설명글()).startsWith('연합 릴레이는 서버들 사이에서'), true);
    const 버튼 = await verify('[릴레이 연결 설정] 버튼이 노출된다', await 화면.릴레이연결설정.isVisible(), true);
    await verify('"연합 릴레이는 서버들 사이에서" 로 시작하는 설명과 [릴레이 연결 설정] 버튼이 노출된다', 설명 && 버튼, true);
  });
});
