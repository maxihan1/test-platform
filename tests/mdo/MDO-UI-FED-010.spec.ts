import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 도메인차단추가화면 } from './pages/domain-block-new.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-FED-010',
  name: '[미디어 파일 거부하기] · [신고 거부] · [도메인 이름 난독화] 체크박스와 [비공개 주석] · [공개 주석] 칸이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 도메인차단추가화면(page);

  await test.step('새로운 도메인 차단 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[새로운 도메인 차단] 제목이 노출된다', ((await 화면.틀.제목.textContent()) ?? '').trim(), '새로운 도메인 차단', { blocker: true });
    const 확인1 = await verify('[미디어 파일 거부하기] 체크박스가 노출된다', await 화면.미디어파일거부하기.isVisible(), true);
    const 확인2 = await verify('[신고 거부] 체크박스가 노출된다', await 화면.신고거부.isVisible(), true);
    const 확인3 = await verify('[도메인 이름 난독화] 체크박스가 노출된다', await 화면.도메인이름난독화.isVisible(), true);
    const 확인4 = await verify('[비공개 주석] 칸이 노출된다', await 화면.비공개주석.isVisible(), true);
    const 확인5 = await verify('[공개 주석] 칸이 노출된다', await 화면.공개주석.isVisible(), true);
    await verify('[미디어 파일 거부하기] · [신고 거부] · [도메인 이름 난독화] 체크박스와 [비공개 주석] · [공개 주석] 칸이 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5, true);
  });
});
