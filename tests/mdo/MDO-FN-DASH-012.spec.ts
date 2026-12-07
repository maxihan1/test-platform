import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-DASH-012',
  name: '대시보드 화면 진입 시 [신고 열림] · [해결된 신고] 타일에 링크가 없다',
  platforms: ['desktop', 'mobile'],
  precondition: ['사용자 관리 없이 대시보드 보기만 가진 역할 계정 로그인 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    dashOnlyId: z.string().describe('대시보드 보기만 가진 역할 아이디').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
    dashOnlyPassword: z.string().describe('대시보드 보기만 가진 역할 비밀번호').optional().meta({ secret: true, account: '사용자 관리 없이 대시보드 보기만 가진 역할' }),
  }),
  expected: z.object({
  }),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.dashOnlyId, params.dashOnlyPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', await 화면.틀.제목.textContent().then((t) => t?.trim() ?? ''), '대시보드', { blocker: true });
    await 화면.다그려질때까지();
    await verify('[신고 열림] 타일이 노출된다', await 화면.타일보임('신고 열림'), true, { blocker: true });
    await verify('[해결된 신고] 타일이 노출된다', await 화면.타일보임('해결된 신고'), true, { blocker: true });
    const 링크없음1 = await verify('[신고 열림] 타일이 링크 없이 표시된다', await 화면.타일링크('신고 열림').isVisible(), false);
    const 링크없음2 = await verify('[해결된 신고] 타일이 링크 없이 표시된다', await 화면.타일링크('해결된 신고').isVisible(), false);
    await verify('[신고 열림] · [해결된 신고] 타일에 링크가 없다', 링크없음1 && 링크없음2, true);
  });
});
