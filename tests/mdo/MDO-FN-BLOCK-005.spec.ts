import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새이메일도메인차단화면 } from './pages/email-domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-005',
  name: '[도메인]에 "mastodon.maxihan.com" 입력 후 [도메인 검사] 선택 시 MX 결과 도메인 체크박스와 "주요 이메일 제공자를 차단하지 않도록 조심하세요." 경고가 노출된다',
  platforms: ['desktop', 'mobile'],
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

  await test.step('[도메인]에 "mastodon.maxihan.com" 입력 후 [도메인 검사] 선택', async () => {
    await 추가.검사하기('mastodon.maxihan.com');
    const 체크 = await verify('MX 결과 도메인 체크박스가 노출된다', await 추가.MX체크박스들.first().isVisible(), true);
    const 경고 = await verify('"주요 이메일 제공자를 차단하지 않도록 조심하세요." 경고가 노출된다', await 추가.제공자경고.isVisible(), true);
    await verify('MX 결과 도메인 체크박스와 "주요 이메일 제공자를 차단하지 않도록 조심하세요." 경고가 노출된다', 체크 && 경고, true);
  });
});
