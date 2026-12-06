import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단번호찾기, 도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 도메인차단추가화면 } from './pages/domain-block-new.page.js';
import { 연합화면 } from './pages/instances.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-FED-004',
  name: '대문자 도메인으로 도메인 차단 추가 시 연합 [제한] 목록에 그 도메인이 소문자로 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 도메인차단추가화면(page);
  const 화면 = new 연합화면(page);
  const 도메인 = `${고유이름('rf')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('새로운 도메인 차단 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 추가.열기();
      await verify('[새로운 도메인 차단] 제목이 노출된다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새로운 도메인 차단', { blocker: true });
    });

    await test.step('대문자 도메인으로 도메인 차단 추가', async () => {
      await 추가.채우기(도메인.toUpperCase());
      await 추가.차단추가누르기();
      await 화면.열기(`?limited=1&by_domain=${도메인}`);
      await verify('연합 [제한] 목록에 그 도메인이 소문자로 표시된다', await 화면.서버줄(도메인).isVisible(), true);
    });
  } finally {
    차단번호 = await 도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 도메인차단지우기(page, 차단번호);
  }
});
