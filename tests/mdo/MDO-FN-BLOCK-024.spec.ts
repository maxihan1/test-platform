import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { IP규칙만들기, IP규칙번호찾기, IP규칙지우기 } from './helpers/admin-api.helper.js';
import { 새IP규칙화면 } from './pages/ip-block-new.page.js';
import { IP규칙화면 } from './pages/ip-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-024',
  name: '같은 IP 로 [규칙 만들기] 선택 시 규칙이 하나 더 만들어지지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  techniques: ['동등 분할'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 IP 규칙'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new IP규칙화면(page);
  const 새규칙 = new 새IP규칙화면(page);
  const IP = `2001:db8::${((Date.now() % 65534) + 1).toString(16)}:${(Math.floor(Math.random() * 65534) + 1).toString(16)}`;
  let 규칙번호: string | null = null;

  try {
    await test.step('IP 규칙 생성 후 새 IP 규칙 만들기 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      규칙번호 = await IP규칙만들기(page, IP);
      await 새규칙.열기();
      await verify('[규칙 만들기] 버튼이 노출된다', await 새규칙.규칙만들기.isVisible(), true, { blocker: true });
    });

    await test.step('같은 IP 로 [규칙 만들기] 선택', async () => {
      await 새규칙.채우기(IP);
      await 새규칙.만들기누르기();
      const 오류 = await verify('오류가 노출된다', await 새규칙.틀.알림.오류.isVisible(), true);
      await 목록.열기();
      const 하나 = await verify('규칙이 하나 더 만들어지지 않는다', await 목록.규칙줄(IP).count(), 1);
      await verify('규칙이 하나 더 만들어지지 않고 오류가 노출된다', 하나 && 오류, true);
    });
  } finally {
    규칙번호 = await IP규칙번호찾기(page, IP);
    if (규칙번호 !== null) await IP규칙지우기(page, 규칙번호);
  }
});
