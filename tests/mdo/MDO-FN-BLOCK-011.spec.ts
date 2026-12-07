import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 이메일도메인차단만들기, 이메일도메인차단번호찾기, 이메일도메인차단지우기 } from './helpers/admin-api.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 차단된이메일도메인화면 } from './pages/email-domain-blocks.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-BLOCK-011',
  name: '목록의 그 도메인 선택 시 계정 목록 화면으로 이동하고 주소에 "email=%@<도메인>" 이 붙는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 이메일 도메인 차단'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 차단된이메일도메인화면(page);
  const 도메인 = `${고유이름('rfe')}.example`;
  let 차단번호: string | null = null;

  try {
    await test.step('이메일 도메인 차단 생성 후 차단된 이메일 도메인 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      차단번호 = await 이메일도메인차단만들기(page, 도메인);
      await 목록.열기();
      await verify('그 도메인 행이 노출된다', await 목록.도메인링크(도메인).isVisible(), true, { blocker: true });
    });

    await test.step('목록의 그 도메인 선택', async () => {
      await 목록.도메인선택(도메인);
      const 이동 = await verify('계정 목록 화면으로 이동한다', ((await 목록.틀.제목.textContent()) ?? '').trim(), '계정');
      const 주소 = await verify('주소에 "email=%@<도메인>" 이 붙는다', decodeURIComponent(page.url()).includes(`email=%@${도메인}`), true);
      await verify('계정 목록 화면으로 이동하고 주소에 "email=%@<도메인>" 이 붙는다', 이동 && 주소, true);
    });
  } finally {
    차단번호 = await 이메일도메인차단번호찾기(page, 도메인);
    if (차단번호 !== null) await 이메일도메인차단지우기(page, 차단번호);
  }
});
