import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-SETTING-018',
  name: '"리모트 게시물에 대한 실시간 피드 접근" · "리모트 게시물에 대한 해시태그와 링크 피드 접근" 선택 상자가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 발견하기 탭'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정발견하기화면(page);

  await test.step('서버 설정 발견하기 탭 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    const 실시간 = await verify('"리모트 게시물에 대한 실시간 피드 접근" 선택 상자가 노출된다', await 화면.리모트피드접근선택.isVisible(), true);
    const 해시태그 = await verify('"리모트 게시물에 대한 해시태그와 링크 피드 접근" 선택 상자가 노출된다', await 화면.리모트해시태그피드선택.isVisible(), true);
    await verify('"리모트 게시물에 대한 실시간 피드 접근" · "리모트 게시물에 대한 해시태그와 링크 피드 접근" 선택 상자가 노출된다', 실시간 && 해시태그, true);
  });
});
