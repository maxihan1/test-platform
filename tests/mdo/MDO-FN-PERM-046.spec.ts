import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 공지지우기 } from './helpers/role-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 공지사항화면 } from './pages/announcements-nav-perm.page.js';
import { 새공지사항화면 } from './pages/announcements-new-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-046',
  name: '[공지사항] 입력 후 [공지사항 생성] 선택 시 "공지사항이 성공적으로 발행되었습니다!" 알림이 노출되고 그 공지에 [사용자들에게 알리기] 가 노출되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['공지 관리만 가진 역할 계정 로그인 상태'],
  params: z.object({
    noticeOnlyId: z.string().describe('공지 관리 역할 아이디').optional().meta({ secret: true, account: '공지 관리만 가진 역할' }),
    noticeOnlyPassword: z.string().describe('공지 관리 역할 비밀번호').optional().meta({ secret: true, account: '공지 관리만 가진 역할' }),
    공지: z.string().min(1).describe('공지 글 — 비어 있지 않은 글').default('테스트 공지'),
  }),
  expected: z.object({
    알림문구: z.string().describe('공지 발행 알림 문구').default('공지사항이 성공적으로 발행되었습니다!'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 글 = `${params.공지} ${고유이름('n')}`;
  let 만듦 = false;

  try {
    await test.step('새 공지사항 화면 진입', async () => {
      await 로그인하기(page, params.noticeOnlyId, params.noticeOnlyPassword);
      await 화면.열기();
      await verify('새 공지사항 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '새 공지사항', { blocker: true });
    });

    await test.step('[공지사항] 입력 후 [공지사항 생성] 선택', async () => {
      만듦 = true;
      await 화면.생성(글);
      const 알림 = await verify('"공지사항이 성공적으로 발행되었습니다!" 발행 알림이 노출된다', await 목록.틀.알림.글(expected.알림문구).isVisible(), true);
      const 알리기없음 = await verify('그 공지에 [사용자들에게 알리기] 가 노출되지 않는다', (await 목록.공지동작이름들(글)).includes('사용자들에게 알리기'), false);
      await verify('"공지사항이 성공적으로 발행되었습니다!" 알림이 노출되고 그 공지에 [사용자들에게 알리기] 가 노출되지 않는다', 알림 && 알리기없음, true);
    });
  } finally {
    if (만듦) await 공지지우기(page, 글);
  }
});
