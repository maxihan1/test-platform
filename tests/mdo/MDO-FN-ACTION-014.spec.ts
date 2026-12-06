import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정지우기, 신고만들기, 신고해결 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 조치화면 } from './pages/account-action.page.js';
import { 신고상세화면계정 } from './pages/report-detail-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ACTION-014',
  name: '[사용자 지정]에서 [경고 보내기]로 [조치 취하기] 선택 시 [신고] 목록에 "신고 #" 로 시작하는 처리 완료 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 미해결 신고 상세'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    알림문구: z.string().describe('처리 알림 문구 틀(<번호> 자리에 신고 번호가 들어간다)').default('신고 #<번호>가 정상적으로 처리되었습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 신고 = new 신고상세화면계정(page);
  const 조치 = new 조치화면(page);
  let 계정: 만든계정 | undefined;
  let 신고번호 = '';
  try {
    await test.step('미해결 신고 상세 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      신고번호 = await 신고만들기(page, 계정.아이디);
      await 신고.열기(신고번호);
      await verify('[사용자 지정] 링크가 노출된다', await 신고.사용자지정.isVisible(), true, { blocker: true });
    });

    await test.step('[사용자 지정]에서 [경고 보내기]로 [조치 취하기] 선택', async () => {
      await 신고.사용자지정누르기();
      await 조치.유형고르기('경고 보내기');
      await 조치.알림끄기();
      await 조치.제출();
      const 알림글 = (await 조치.틀.알림.글('신고 #').first().innerText().catch(() => '')).trim();
      await verify('[신고] 목록에 "신고 #" 로 시작하는 처리 완료 알림이 노출된다', 알림글, expected.알림문구.replace('<번호>', 신고번호));
    });
  } finally {
    if (신고번호 !== '') await 신고해결(page, 신고번호).catch(() => undefined);
    if (계정 !== undefined) await 계정지우기(page, 계정.번호);
  }
});
