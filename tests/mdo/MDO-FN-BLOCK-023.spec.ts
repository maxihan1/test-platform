import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { IP규칙번호찾기, IP규칙지우기 } from './helpers/admin-api.helper.js';
import { 새IP규칙화면 } from './pages/ip-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-023',
  name: '[IP]에 테스트용 IP 입력 · [규칙] [가입 차단] 선택 후 [규칙 만들기] 선택 시 "성공적으로 새 IP 규칙을 만들었습니다" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 IP 규칙 만들기 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 새규칙 = new 새IP규칙화면(page);
  const IP = `2001:db8::${((Date.now() % 65534) + 1).toString(16)}:${(Math.floor(Math.random() * 65534) + 1).toString(16)}`;
  let 규칙번호: string | null = null;

  try {
    await test.step('새 IP 규칙 만들기 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새규칙.열기();
      await verify('[새 IP 규칙 만들기] 제목이 노출된다', ((await 새규칙.틀.제목.textContent()) ?? '').trim(), '새 IP 규칙 만들기', { blocker: true });
    });

    await test.step('[IP]에 테스트용 IP 입력 · [규칙] [가입 차단] 선택 후 [규칙 만들기] 선택', async () => {
      await 새규칙.채우기(IP, '가입 차단');
      await 새규칙.만들기누르기();
      await verify('"성공적으로 새 IP 규칙을 만들었습니다" 알림이 노출된다', await 새규칙.틀.알림.글('성공적으로 새 IP 규칙을 만들었습니다').isVisible(), true);
    });
  } finally {
    규칙번호 = await IP규칙번호찾기(page, IP);
    if (규칙번호 !== null) await IP규칙지우기(page, 규칙번호);
  }
});
