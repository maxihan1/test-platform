import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 연합화면 } from './pages/instances.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-003',
  name: '연합 화면 [도메인]에 없는 도메인 입력 후 [검색] 선택 시 "도메인이 하나도 없습니다." 문구가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 일치하는 서버 0건'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    없는도메인: z.string().min(1).describe('찾을 도메인 — 연합 목록에 없는 도메인').default('no-such-server.example'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 연합화면(page);

  await test.step('연합 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[연합] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '연합', { blocker: true });
  });

  await test.step('연합 화면 [도메인]에 없는 도메인 입력 후 [검색] 선택', async () => {
    await 화면.검색(params.없는도메인);
    await verify('"도메인이 하나도 없습니다." 문구가 노출된다', await 화면.없음문구.isVisible(), true);
  });
});
