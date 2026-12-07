import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 커스텀에모지화면 } from './pages/custom-emojis.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-EMOJI-003',
  name: '커스텀 에모지 화면에서 없는 짧은 코드 검색 시 "아무 것도 없습니다!" 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 일치하는 에모지 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    없는코드: z.string().min(1).describe('검색할 짧은 코드 — 서버에 없는 짧은 코드').default('tcnoemojizz'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 커스텀에모지화면(page);

  await test.step('커스텀 에모지 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[커스텀 에모지] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '커스텀 에모지', { blocker: true });
  });

  await test.step('커스텀 에모지 화면에서 없는 짧은 코드 검색', async () => {
    await 화면.짧은코드검색(params.없는코드);
    await verify('"아무 것도 없습니다!" 문구가 노출된다', await 화면.비어있음.isVisible(), true);
  });
});
