import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 공지편집화면 } from './pages/announcement-edit.page.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ANNOUNCE-003',
  name: '"공지사항 편집" 제목과 [변경 사항을 저장] 버튼이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 공지'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    화면제목: z.string().describe('편집 화면 제목').default('공지사항 편집'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 공지 = `자동 공지 ${고유이름('n')}`;

  try {
    await test.step('공지 만들기', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새공지.공지만들기(공지);
    });

    await test.step('그 공지 편집 화면 진입', async () => {
      const 편집 = new 공지편집화면(page);
      await 목록.열기();
      await 편집.열기((await 목록.공지번호(공지)) ?? '');
      await verify('공지사항 편집 화면에 그 공지 본문이 노출된다', await 편집.공지칸.inputValue(), 공지, { blocker: true });
      const 제목 = await verify('"공지사항 편집" 제목이 노출된다', (await 편집.틀.제목.textContent())?.trim() ?? '', expected.화면제목);
      const 저장 = await verify('[변경 사항을 저장] 버튼이 노출된다', await 편집.저장버튼.isVisible(), true);
      await verify('"공지사항 편집" 제목과 [변경 사항을 저장] 버튼이 노출된다', 제목 && 저장, true);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
