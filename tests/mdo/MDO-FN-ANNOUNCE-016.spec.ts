import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-016',
  name: '[공지사항 생성] 선택 후 뒤로 가기 시 입력한 공지사항이 두 번 처리되지 않고 1건만 남는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 공지사항 화면 · 신규 공지사항 입력'],
  techniques: ['오류 추정'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    생긴수: z.number().describe('생긴 공지 수').default(1),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 공지 = `자동 공지 ${고유이름('n')}`;

  try {
    await test.step('새 공지사항 화면에서 신규 공지사항 입력', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새공지.열기();
      await 새공지.넣기(새공지.공지칸, 공지);
      await verify('[공지사항] 입력칸에 신규 공지사항이 들어간다', await 새공지.공지칸.inputValue(), 공지, { blocker: true });
    });

    await test.step('[공지사항 생성] 선택 후 뒤로 가기', async () => {
      await 새공지.제출후뒤로가기();
      await 목록.열기();
      await verify('입력한 공지사항이 두 번 처리되지 않고 1건만 남는다', await 목록.공지링크(공지).count(), expected.생긴수);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
