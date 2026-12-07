import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 일시글 } from './helpers/data-prep.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';
import { 공지사항화면 } from './pages/announcements.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-ANNOUNCE-006',
  name: '[이벤트 시작]만 넣고 [공지사항 생성] 선택 시 공지가 만들어지지 않고 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 새 공지사항 화면'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    막힌칸: z.string().describe('막힌 칸 이름').default('이벤트 종료'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 새공지 = new 새공지사항화면(page);
  const 목록 = new 공지사항화면(page);
  const 공지 = `자동 공지 ${고유이름('n')}`;

  try {
    await test.step('새 공지사항 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 새공지.열기();
      await verify('[새 공지사항] 화면 제목이 노출된다', (await 새공지.틀.제목.textContent())?.trim() ?? '', '새 공지사항', { blocker: true });
    });

    await test.step('[이벤트 시작]만 넣고 [공지사항 생성] 선택', async () => {
      await 새공지.넣기(새공지.공지칸, 공지);
      await 새공지.넣기(새공지.이벤트시작칸, 일시글(1));
      await 새공지.제출시도();
      const 오류 = await verify('공지사항 오류가 노출된다', await 새공지.오류보임(), true);
      const 막힌칸 = await verify('막힌 칸이 [이벤트 종료]다', (await 새공지.막힌칸이름들()).join(' · '), expected.막힌칸);
      const 알림없음 = await verify('공지 생성 알림이 노출되지 않는다', await 새공지.틀.알림.성공.isVisible(), false);
      await 목록.열기();
      const 목록없음 = await verify('공지 목록에 입력한 공지가 없다', (await 목록.공지번호(공지)) === null, true);
      await verify('공지가 만들어지지 않고 오류가 노출된다', 오류 && 막힌칸 && 알림없음 && 목록없음, true);
    });
  } finally {
    await 목록.공지지우기(공지);
  }
});
