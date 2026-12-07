import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새이메일도메인차단화면 } from './pages/email-domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-008',
  name: '[도메인]을 비우고 [도메인 검사] 선택 시 오류 안내 없이 같은 폼이 다시 노출되고 [도메인 추가하기] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Owner 계정 로그인 상태 · 새 이메일 도메인 차단 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 추가 = new 새이메일도메인차단화면(page);

  await test.step('새 이메일 도메인 차단 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 추가.열기();
    await verify('[새 이메일 도메인 차단] 제목이 노출된다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새 이메일 도메인 차단', { blocker: true });
  });

  await test.step('[도메인]을 비우고 [도메인 검사] 선택', async () => {
    await 추가.검사하기('');
    const 안내없음 = await verify('오류 안내가 노출되지 않는다', await 추가.틀.알림.오류.isVisible(), false);
    const 같은폼 = await verify('같은 폼이 다시 노출된다', ((await 추가.틀.제목.textContent()) ?? '').trim(), '새 이메일 도메인 차단');
    const 버튼 = await verify('[도메인 추가하기] 버튼이 노출된다', await 추가.도메인추가하기.isVisible(), true);
    await verify('오류 안내 없이 같은 폼이 다시 노출되고 [도메인 추가하기] 버튼이 노출된다', 안내없음 && 같은폼 && 버튼, true);
  });
});
