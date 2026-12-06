import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기, 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 신고상세화면계정 } from './pages/report-detail-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-011',
  name: '신고 1건의 [사용자 지정]에서 [경고 보내기]로 [조치 취하기] 선택 시 연결된 신고 1건만 해결되고 다른 1건은 미해결로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 신고 2건이 걸린 신규 로컬 계정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 신고 = new 신고상세화면계정(page);
  const 조치 = new 조치화면(page);
  let 계정: 만든계정 | undefined;
  let 첫신고 = '';
  let 둘째신고 = '';
  try {
    await test.step('신고 2건이 걸린 신규 로컬 계정 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      첫신고 = await 신고만들기(page, 계정.아이디, '자동 테스트 신고 1');
      둘째신고 = await 신고만들기(page, 계정.아이디, '자동 테스트 신고 2');
      await 신고.열기(첫신고);
      await verify('[사용자 지정] 링크가 노출된다', await 신고.사용자지정.isVisible(), true, { blocker: true });
    });

    await test.step('신고 1건의 [사용자 지정]에서 [경고 보내기]로 [조치 취하기] 선택', async () => {
      await 신고.사용자지정누르기();
      await 조치.유형고르기('경고 보내기');
      await 조치.알림끄기();
      await 조치.제출();
      await 신고.열기(첫신고);
      const 해결 = await verify('연결된 신고 1건만 해결된다', await 신고.상태(), '해결');
      await 신고.열기(둘째신고);
      const 미해결 = await verify('다른 1건은 미해결로 표시된다', await 신고.상태(), '미해결');
      await verify('연결된 신고 1건만 해결되고 다른 1건은 미해결로 표시된다', 해결 && 미해결, true);
    });
  } finally {
    for (const 번호 of [첫신고, 둘째신고]) if (번호 !== '') await 신고해결(page, 번호).catch(() => undefined);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
