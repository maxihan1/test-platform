import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기, 요청모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-025',
  name: '지급 · 회수 화면 확인 창 [보내기]를 0.3초 안에 두 번 선택 시 지급 보내기 요청이 1번 표시되고 지급 이력에 그 제목이 1건 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['지급 확인 창 열림'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-025');
  const 요청 = 요청모으기(page, 'POST', /^\/api\/ops\/grants$/);
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 캐릭터 · 체력 물약 · 제목 · 사유 입력 후 [보내기] 선택', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 아이템: [{ 이름: '체력 물약', 수량: 1 }], 제목, 사유: '[QA] 두 번 보내기' });
    await 화면.보내기누르기();
    await verify('지급 확인 창이 노출된다', await 화면.창.버튼('보내기').isVisible(), true, { blocker: true });
  });
  await test.step('확인 창 [보내기]를 0.3초 안에 두 번 선택', async () => {
    await 화면.창보내기두번();
    await 화면.보냄토스트.waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    await 요청.끝날때까지();
    await 화면.이력줄(제목).first().waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    const 요청수 = await verify('지급 보내기 요청이 1번 표시된다', 요청.수(), 1);
    const 이력 = await verify('지급 이력에 그 제목이 1건 표시된다', await 화면.이력줄(제목).count(), 1);
    await verify('지급 보내기 요청이 1번 표시되고 지급 이력에 그 제목이 1건 표시된다', 요청수 && 이력, true);
  });
});
