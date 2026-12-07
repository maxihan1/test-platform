import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 계정목록화면 } from './pages/accounts.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-COMMON-001',
  name: '본문 맨 위 큰 제목 [계정]이 사이드바 메뉴 이름과 같게 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    제목: z.string().describe('계정 목록 화면 제목').default('계정'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정목록화면(page);

  await test.step('계정 목록 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기('?origin=local');
    await verify('계정 목록 검색 버튼이 노출된다', await 화면.검색버튼.isVisible(), true, { blocker: true });
    const 제목 = (await 화면.틀.제목.innerText()).trim();
    await 화면.틀.사이드바.펼치기();
    const 메뉴 = (await 화면.틀.사이드바.묶음메뉴('중재', '계정').innerText()).trim();
    const 제목맞음 = await verify('본문 맨 위 큰 제목 [계정]이 노출된다', 제목, expected.제목);
    await verify('본문 맨 위 큰 제목 [계정]이 사이드바 메뉴 이름과 같게 노출된다', 제목맞음 && 제목 === 메뉴, true);
  });
});
