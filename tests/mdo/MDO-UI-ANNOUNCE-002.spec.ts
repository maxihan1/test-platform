import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 새공지사항화면 } from './pages/announcement-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-ANNOUNCE-002',
  name: '[이벤트 시작] · [이벤트 종료] · [종일 일정] · [공지사항] · [발행 일정] · [공지사항 생성] 이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 새공지사항화면(page);

  await test.step('새 공지사항 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새 공지사항] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '새 공지사항', { blocker: true });
    const 확인1 = await verify('[이벤트 시작] 입력칸이 노출된다', await 화면.이벤트시작칸.isVisible(), true);
    const 확인2 = await verify('[이벤트 종료] 입력칸이 노출된다', await 화면.이벤트종료칸.isVisible(), true);
    const 확인3 = await verify('[종일 일정] 체크박스가 노출된다', await 화면.종일일정체크.isVisible(), true);
    const 확인4 = await verify('[공지사항] 입력칸이 노출된다', await 화면.공지칸.isVisible(), true);
    const 확인5 = await verify('[발행 일정] 입력칸이 노출된다', await 화면.발행일정칸.isVisible(), true);
    const 확인6 = await verify('[공지사항 생성] 버튼이 노출된다', await 화면.생성버튼.isVisible(), true);
    await verify('[이벤트 시작] · [이벤트 종료] · [종일 일정] · [공지사항] · [발행 일정] · [공지사항 생성] 이 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5 && 확인6, true);
  });
});
