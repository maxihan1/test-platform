import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인화면 } from './pages/login.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-LOGIN-001',
  name: '제목 "Boss Room 게임 운영" · 안내 "운영자 계정으로 로그인하세요. 게임 계정으로는 들어올 수 없습니다." · [아이디] · [비밀번호](가려진 입력칸) · [로그인] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['로그인하지 않은 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ page }) => {
  const 화면 = new 로그인화면(page);
  await test.step('로그인 화면 진입', async () => {
    await 화면.로그아웃상태로열기();
    await verify('[아이디] 입력칸이 노출된다', await 화면.아이디칸.isVisible(), true, { blocker: true });
    const 제목 = await verify('제목 "Boss Room 게임 운영"이 노출된다', await 화면.제목.isVisible(), true);
    const 안내 = await verify('안내 "운영자 계정으로 로그인하세요. 게임 계정으로는 들어올 수 없습니다."가 노출된다', await 화면.안내.isVisible(), true);
    const 비밀번호 = await verify('[비밀번호] 입력칸이 노출된다', await 화면.비밀번호칸.isVisible(), true);
    const 가림 = await verify('[비밀번호] 입력칸 종류가 password 로 표시된다', await 화면.비밀번호칸종류(), 'password');
    const 버튼 = await verify('[로그인] 버튼이 노출된다', await 화면.로그인버튼.isVisible(), true);
    await verify('제목 "Boss Room 게임 운영" · 안내 "운영자 계정으로 로그인하세요. 게임 계정으로는 들어올 수 없습니다." · [아이디] · [비밀번호](가려진 입력칸) · [로그인] 버튼이 노출된다', 제목 && 안내 && 비밀번호 && 가림 && 버튼, true);
  });
});
