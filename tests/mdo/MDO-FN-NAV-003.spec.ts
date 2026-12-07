import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-NAV-003',
  name: '대시보드 화면 진입 시 사이드바 맨 아래에 [Sidekiq] · [PgHero] 메뉴가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    const 보임1 = await verify('[Sidekiq] 메뉴가 노출된다', await 화면.사이드바메뉴보임('Sidekiq'), true);
    const 보임2 = await verify('[PgHero] 메뉴가 노출된다', await 화면.사이드바메뉴보임('PgHero'), true);
    const 이름들 = await 화면.사이드바메뉴이름들();
    const 맨아래 = await verify('사이드바 맨 아래 [로그아웃] 바로 위에 [Sidekiq] · [PgHero] 메뉴가 노출된다', 이름들.slice(-3, -1).join(', '), 'Sidekiq, PgHero');
    await verify('사이드바 맨 아래에 [Sidekiq] · [PgHero] 메뉴가 노출된다', 보임1 && 보임2 && 맨아래, true);
  });
});
