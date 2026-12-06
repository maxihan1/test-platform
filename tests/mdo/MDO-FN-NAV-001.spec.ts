import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-NAV-001',
  name: '대시보드 화면 진입 시 사이드바 [마스토돈으로 돌아가기] 바로 아래에 [업데이트 사용 가능] 또는 [긴급 업데이트 대기중] 메뉴가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 대기 중인 업데이트 1건 이상'],
  techniques: ['경계값 분석'],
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
    await verify('대기 중인 업데이트 안내의 [사용 가능한 업데이트 보기] 링크가 노출된다', await 화면.업데이트보기.isVisible(), true, { blocker: true });
    const 이름들 = await 화면.사이드바메뉴이름들();
    const 바로아래 = 이름들[이름들.indexOf('마스토돈으로 돌아가기') + 1] ?? '';
    await verify('사이드바 [마스토돈으로 돌아가기] 바로 아래에 [업데이트 사용 가능] 또는 [긴급 업데이트 대기중] 메뉴가 노출된다', ['업데이트 사용 가능', '긴급 업데이트 대기중'].includes(바로아래), true);
  });
});
