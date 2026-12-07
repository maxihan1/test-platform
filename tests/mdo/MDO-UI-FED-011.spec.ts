import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 릴레이추가화면 } from './pages/relay-new.page.js';
import { 릴레이화면 } from './pages/relays.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-FED-011',
  name: '[릴레이 서버의 inbox URL] 입력칸 · [저장하고 활성화] 버튼 · 릴레이 구독 설명 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 릴레이 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 릴레이화면(page);
  const 추가 = new 릴레이추가화면(page);

  await test.step('릴레이 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[릴레이 연결 설정] 버튼이 노출된다', await 화면.릴레이연결설정.isVisible(), true, { blocker: true });
  });

  await test.step('[릴레이 연결 설정] 선택', async () => {
    await 화면.연결설정선택();
    const 칸 = await verify('[릴레이 서버의 inbox URL] 입력칸이 노출된다', await 추가.주소칸.isVisible(), true);
    const 버튼 = await verify('[저장하고 활성화] 버튼이 노출된다', await 추가.저장하고활성화.isVisible(), true);
    const 설명 = await verify('릴레이 구독 설명 문구가 노출된다', await 추가.설명.isVisible(), true);
    await verify('[릴레이 서버의 inbox URL] 입력칸 · [저장하고 활성화] 버튼 · 릴레이 구독 설명 문구가 노출된다', 칸 && 버튼 && 설명, true);
  });
});
