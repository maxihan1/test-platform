import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-DASH-001',
  name: '카드 [게임 계정] · [캐릭터] · [정지 중 계정] · [채팅 금지 계정] · [점검] · [게임에 보이는 공지] · [오늘 지급] · [아직 안 받은 지급 우편]이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('대시보드 화면 진입', async () => {
    await 화면.열기();
    await verify('[대시보드] 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 카드1 = await verify('[게임 계정] 카드가 노출된다', await 화면.카드('게임 계정').first().isVisible(), true);
    const 카드2 = await verify('[캐릭터] 카드가 노출된다', await 화면.카드('캐릭터').first().isVisible(), true);
    const 카드3 = await verify('[정지 중 계정] 카드가 노출된다', await 화면.카드('정지 중 계정').first().isVisible(), true);
    const 카드4 = await verify('[채팅 금지 계정] 카드가 노출된다', await 화면.카드('채팅 금지 계정').first().isVisible(), true);
    const 카드5 = await verify('[점검] 카드가 노출된다', await 화면.카드('점검').first().isVisible(), true);
    const 카드6 = await verify('[게임에 보이는 공지] 카드가 노출된다', await 화면.카드('게임에 보이는 공지').first().isVisible(), true);
    const 카드7 = await verify('[오늘 지급] 카드가 노출된다', await 화면.카드('오늘 지급').first().isVisible(), true);
    const 카드8 = await verify('[아직 안 받은 지급 우편] 카드가 노출된다', await 화면.카드('아직 안 받은 지급 우편').first().isVisible(), true);
    await verify('카드 [게임 계정] · [캐릭터] · [정지 중 계정] · [채팅 금지 계정] · [점검] · [게임에 보이는 공지] · [오늘 지급] · [아직 안 받은 지급 우편]이 노출된다', 카드1 && 카드2 && 카드3 && 카드4 && 카드5 && 카드6 && 카드7 && 카드8, true);
  });
});
