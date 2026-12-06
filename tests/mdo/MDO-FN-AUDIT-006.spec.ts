import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 감사로그화면 } from './pages/action-logs.page.js';
import { 공지사항화면계정 } from './pages/announcements-accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-AUDIT-006',
  name: '감사 로그 [동작 별 필터] [공지사항 생성] 선택 시 그 공지 생성 기록이 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 공지'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 로그 = new 감사로그화면(page);
  const 공지 = new 공지사항화면계정(page);
  const 표식 = 고유이름('mdoann');
  const 글 = `${표식} 자동 테스트 공지`;

  try {
    await test.step('공지 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 공지.만들기(글);
      await 로그.열기();
      await verify('감사 로그 제목이 노출된다', (await 로그.틀.제목.innerText()).trim(), '감사 로그', { blocker: true });
    });

    await test.step('감사 로그 [동작 별 필터] [공지사항 생성] 선택', async () => {
      await 로그.고르기(로그.동작선택, '공지사항 생성');
      await verify('그 공지 생성 기록이 표시된다', await 로그.기록(new RegExp(표식)).first().isVisible(), true);
    });
  } finally {
    await 공지.지우기(표식);
  }
});
