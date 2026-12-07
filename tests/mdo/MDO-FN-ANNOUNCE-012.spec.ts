import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 공지편집화면 } from './pages/announcement-edit.page.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-012',
  name: '편집 화면에서 본문 수정 후 [변경 사항을 저장] 선택 시 "공지가 성공적으로 업데이트되었습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 케이스가 만든 공지'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    성공문구: z.string().describe('수정 알림').default('공지가 성공적으로 업데이트되었습니다!'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 편집 = new 공지편집화면(page);
  const 공지 = `자동 공지 ${고유이름('n')}`;
  const 고친공지 = `${공지} 수정`;

  try {
    await test.step('공지 만들기 후 편집 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새공지.공지만들기(공지);
      await 편집.열기((await 목록.공지번호(공지)) ?? '');
      await verify('공지사항 편집 화면에 그 공지 본문이 노출된다', await 편집.공지칸.inputValue(), 공지, { blocker: true });
    });

    await test.step('편집 화면에서 본문 수정 후 [변경 사항을 저장] 선택', async () => {
      await 편집.넣기(편집.공지칸, 고친공지);
      await 편집.저장();
      await verify('"공지가 성공적으로 업데이트되었습니다!" 알림이 노출된다', await 편집.틀.알림.글(expected.성공문구).isVisible(), true);
    });
  } finally {
    await 목록.공지지우기(공지);
    await 목록.공지지우기(고친공지);
  }
});
