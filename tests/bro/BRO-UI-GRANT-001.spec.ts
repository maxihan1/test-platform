import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-GRANT-001',
  name: '받는 캐릭터 · 아이템 · 골드 · 우편 제목 · 지급 사유 · 우편 본문 칸과 안내 "보낸 우편은 받는 사람이 게임 우편함에서 첨부를 받습니다. 안 받은 첨부만 회수할 수 있습니다." · [보내기] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
    const 받는 = await verify('받는 캐릭터 칸이 노출된다', await 화면.받는캐릭터칸.isVisible(), true);
    const 아이템 = await verify('아이템 칸이 노출된다', await 화면.아이템이름칸들.first().isVisible(), true);
    const 골드 = await verify('골드 칸이 노출된다', await 화면.골드칸.isVisible(), true);
    const 제목 = await verify('우편 제목 칸이 노출된다', await 화면.우편제목칸.isVisible(), true);
    const 사유 = await verify('지급 사유 칸이 노출된다', await 화면.지급사유칸.isVisible(), true);
    const 본문 = await verify('우편 본문 칸이 노출된다', await 화면.우편본문칸.isVisible(), true);
    const 안내 = await verify('"보낸 우편은 받는 사람이 게임 우편함에서 첨부를 받습니다. 안 받은 첨부만 회수할 수 있습니다." 안내가 노출된다', await 화면.안내.isVisible(), true);
    const 보내기 = await verify('[보내기] 버튼이 노출된다', await 화면.보내기버튼.isVisible(), true);
    await verify('받는 캐릭터 · 아이템 · 골드 · 우편 제목 · 지급 사유 · 우편 본문 칸과 안내 "보낸 우편은 받는 사람이 게임 우편함에서 첨부를 받습니다. 안 받은 첨부만 회수할 수 있습니다." · [보내기] 버튼이 노출된다', 받는 && 아이템 && 골드 && 제목 && 사유 && 본문 && 안내 && 보내기, true);
  });
});
