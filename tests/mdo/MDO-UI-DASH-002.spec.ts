import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-DASH-002',
  name: '숫자 타일 [새 사용자] · [활성 사용자] · [상호 작용] · [신고 열림] · [해결된 신고] 5개가 노출된다',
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
    await 화면.다그려질때까지();
    const 타일1 = await verify('[새 사용자] 타일이 노출된다', await 화면.타일보임('새 사용자'), true);
    const 타일2 = await verify('[활성 사용자] 타일이 노출된다', await 화면.타일보임('활성 사용자'), true);
    const 타일3 = await verify('[상호 작용] 타일이 노출된다', await 화면.타일보임('상호 작용'), true);
    const 타일4 = await verify('[신고 열림] 타일이 노출된다', await 화면.타일보임('신고 열림'), true);
    const 타일5 = await verify('[해결된 신고] 타일이 노출된다', await 화면.타일보임('해결된 신고'), true);
    await verify('숫자 타일 [새 사용자] · [활성 사용자] · [상호 작용] · [신고 열림] · [해결된 신고] 5개가 노출된다', 타일1 && 타일2 && 타일3 && 타일4 && 타일5, true);
  });
});
