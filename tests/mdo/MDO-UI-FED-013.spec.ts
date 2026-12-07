import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 도메인차단번호찾기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 도메인차단확인화면 } from './pages/domain-block-confirm.page.js';
import { 도메인차단추가화면 } from './pages/domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-FED-013',
  name: '[영향 요약] 표가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 심각도 [정지] 도메인 차단 확인 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 도메인차단추가화면(page);
  const 확인 = new 도메인차단확인화면(page);
  const 도메인 = `${고유이름('rf')}.example`;

  try {
    await test.step('새로운 도메인 차단 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await verify('[새로운 도메인 차단] 제목이 노출된다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새로운 도메인 차단', { blocker: true });
    });

    await test.step('[새로운 도메인 차단]에서 심각도 [정지]로 [차단 추가] 선택', async () => {
      await 추가.채우기(도메인, '정지');
      await 추가.차단추가누르기();
      await verify('도메인 차단 확인 제목에 입력한 도메인이 표시된다', ((await 확인.틀.제목.textContent()) ?? '').trim(), `${도메인} 도메인 차단 확인`, { blocker: true });
      await verify('[영향 요약] 표가 노출된다', await 확인.영향요약표보임(), true);
    });
  } finally {
    const 차단번호 = await 도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 도메인차단지우기(page, 차단번호);
  }
});
