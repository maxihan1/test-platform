import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급보내기, 지급정리, 캐릭터번호 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-GRANT-002',
  name: '지급 회수 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태', '아이템 줄 2줄', 'qa_player2 캐릭터에게 보낸 안 받음 지급 1건'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-UI-GRANT-002 회수 창');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  let 번호 = 0;
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('[아이템 줄 더하기] 버튼 선택', async () => {
    await 화면.아이템줄더하기.click();
    await 화면.아이템이름칸들.nth(1).waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    await verify('아이템 줄이 2줄로 표시된다', await 화면.아이템이름칸들.count(), 2);
  });
  await test.step('둘째 줄 [빼기] 버튼 선택', async () => {
    await 화면.빼기버튼들.nth(1).click();
    await 화면.아이템이름칸들.nth(1).waitFor({ state: 'detached', timeout: 10_000 }).then(() => undefined, () => undefined);
    await verify('아이템 줄이 1줄로 표시된다', await 화면.아이템이름칸들.count(), 1);
  });
  await test.step('아이템 이름 칸 선택', async () => {
    await 화면.아이템이름칸들.first().click();
    await verify('아이템 이름 후보 목록이 노출된다', (await 화면.아이템후보수()) > 0, true);
  });
  await test.step('[보내기] 버튼 선택', async () => {
    await 화면.보내기누르기();
    await 화면.창.제목.waitFor();
    const 문구 = await verify('확인 창에 받는 캐릭터 0명 · 내용 없음 문구가 표시된다', (await 화면.창.본문.innerText()).trim(), '0명에게 「」(내용 없음) 우편을 보낼까요?');
    const 보내기 = await verify('확인 창에 [보내기] 버튼이 노출된다', await 화면.창.버튼('보내기').isVisible(), true);
    const 닫기 = await verify('확인 창에 [닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    await verify('받는 사람 0명을 담은 보내기 확인 창이 [보내기] · [닫기] 버튼과 함께 노출된다', 문구 && 보내기 && 닫기, true);
    await 화면.창닫기();
  });
  await test.step('qa_player2 캐릭터에게 지급 1건 API 로 보낸 후 지급 · 회수 화면 진입', async () => {
    번호 = await 지급보내기(page, { characterIds: [await 캐릭터번호(page, 'qa_player2')], subject: 제목, items: [{ itemName: '체력 물약', quantity: 1 }], reason: '[QA] 회수 창 보기' });
    await 화면.열기();
    await verify('그 지급 줄이 [회수] 버튼과 함께 표시된다', await 화면.회수버튼(화면.이력줄번호(번호)).isVisible(), true, { blocker: true });
  });
  await test.step('그 지급 줄 [회수] 버튼 선택', async () => {
    await 화면.회수창열기(화면.이력줄번호(번호));
    const 창제목 = await verify('"지급 #<번호> 회수" 창이 노출된다', (await 화면.창.제목.innerText()).trim(), `지급 #${String(번호)} 회수`);
    const 사유칸 = await verify('회수 창에 회수 사유 칸이 노출된다', await 화면.회수사유칸.isVisible(), true);
    const 닫기 = await verify('회수 창에 [닫기] 버튼이 노출된다', await 화면.창.버튼('닫기').isVisible(), true);
    const 회수 = await verify('회수 창에 [회수] 버튼이 노출된다', await 화면.창.버튼('회수').isVisible(), true);
    await verify('"지급 #<번호> 회수" 창이 회수 사유 칸과 [닫기] · [회수] 버튼과 함께 노출된다', 창제목 && 사유칸 && 닫기 && 회수, true);
    await 화면.창닫기();
  });
});
