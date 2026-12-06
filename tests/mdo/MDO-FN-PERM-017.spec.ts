import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-017',
  name: '대시보드 화면 진입 시 데브옵스 권한 없는 Moderator 에게 업데이트 · 데이터베이스 · Sidekiq 점검 경고가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.modId, params.modPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    await 화면.다그려질때까지();
    const 업데이트 = await verify('업데이트 점검 경고가 노출되지 않는다', await 화면.업데이트경고.isVisible(), false);
    const 데이터베이스 = await verify('데이터베이스 점검 경고가 노출되지 않는다', await 화면.데이터베이스경고.isVisible(), false);
    const 사이드킥 = await verify('Sidekiq 점검 경고가 노출되지 않는다', await 화면.사이드킥경고.isVisible(), false);
    await verify('데브옵스 권한 없는 Moderator 에게 업데이트 · 데이터베이스 · Sidekiq 점검 경고가 노출되지 않는다', 업데이트 && 데이터베이스 && 사이드킥, true);
  });
});
