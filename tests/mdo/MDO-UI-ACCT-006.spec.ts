import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ACCT-006',
  name: '목록 행에 표시 이름 · @아이디 · 게시물 수 · 팔로워 수 · [최근 활동] · 이메일 도메인 열이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상아이디: z.string().min(1).describe('qa_user2 계정 아이디 — 역할 없고 이메일이 확인된 로컬 계정').default('qa_user2'),
    이메일도메인: z.string().min(1).describe('qa_user2 이메일 도메인 — 대상 계정 이메일의 @ 뒤').default('maxihan.com'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기(`?origin=local&username=${params.대상아이디}`);
    await verify('qa_user2 줄이 노출된다', await 화면.계정링크(params.대상아이디).isVisible(), true, { blocker: true });
    const 줄 = (await 화면.표.줄(`@${params.대상아이디}`).first().innerText()).replace(/\s+/g, ' ');
    const 이름 = await verify('목록 행에 표시 이름이 노출된다', 줄.includes(params.대상아이디), true);
    const 아이디 = await verify('목록 행에 @아이디가 노출된다', 줄.includes(`@${params.대상아이디}`), true);
    const 게시물 = await verify('목록 행에 게시물 수가 노출된다', /\S+ 게시물/.test(줄), true);
    const 팔로워 = await verify('목록 행에 팔로워 수가 노출된다', /\S+ 팔로워/.test(줄), true);
    const 활동 = await verify('목록 행에 [최근 활동] 열이 노출된다', 줄.includes('최근 활동'), true);
    const 도메인 = await verify('목록 행에 이메일 도메인 열이 노출된다', 줄.includes(params.이메일도메인), true);
    await verify('목록 행에 표시 이름 · @아이디 · 게시물 수 · 팔로워 수 · [최근 활동] · 이메일 도메인 열이 노출된다', 이름 && 아이디 && 게시물 && 팔로워 && 활동 && 도메인, true);
  });
});
