import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 제목으로지급정리, 지급정리 } from './helpers/ops-api.helper.js';
import { 고유제목, 보낸지급모으기 } from './helpers/data.helper.js';
import { 지급화면 } from './pages/grants.page.js';

export const spec = defineCase({
  tcId: 'BRO-FN-GRANT-020',
  name: '지급 · 회수 화면 지급 보내기 시 폼 칸이 비워지고 아이템 줄이 1줄 표시된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['qa_player2 캐릭터 · 아이템 2줄 · 골드 · 제목 · 본문 · 사유 입력'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 지급화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  const 제목 = 고유제목('[QA] BRO-FN-GRANT-020');
  const 보냄 = 보낸지급모으기(page);
  await test.cleanup('[QA] 지급 회수', async () => {
    await 제목으로지급정리(page, 제목);
    await 지급정리(page, 보냄.번호들);
  });
  await test.step('지급 · 회수 화면 진입', async () => {
    await 화면.열기();
    await verify('[지급 · 회수] 화면 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('qa_player2 캐릭터 · 아이템 2줄 · 골드 · 제목 · 본문 · 사유 입력', async () => {
    await 화면.폼채우기({ 캐릭터: 'qa_player2', 아이템: [{ 이름: '체력 물약', 수량: 1 }, { 이름: '강철 롱소드', 수량: 1 }], 골드: 10, 제목, 본문: '[QA] 폼 비우기 본문', 사유: '[QA] 폼 비우기' });
    await verify('받는 캐릭터에 qa_player2 칩이 노출된다', await 화면.칩('qa_player2').isVisible(), true, { blocker: true });
  });
  await test.step('지급 보내기', async () => {
    await 화면.폼보내기();
    await 화면.보냄토스트.waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    await 화면.이력줄(제목).first().waitFor({ timeout: 10_000 }).then(() => undefined, () => undefined);
    const 칩 = await verify('받는 캐릭터 칩이 노출되지 않는다', await 화면.칩들.count(), 0);
    const 아이템 = await verify('아이템 이름 칸이 비워진다', await 화면.아이템이름칸들.first().inputValue(), '');
    const 우편제목 = await verify('우편 제목 칸이 비워진다', await 화면.우편제목칸.inputValue(), '');
    const 사유 = await verify('지급 사유 칸이 비워진다', await 화면.지급사유칸.inputValue(), '');
    const 본문 = await verify('우편 본문 칸이 비워진다', await 화면.우편본문칸.inputValue(), '');
    const 골드 = await verify('골드 칸이 비워진다', ['', '0'].includes(await 화면.골드칸.inputValue()), true);
    const 줄 = await verify('아이템 줄이 1줄 표시된다', await 화면.아이템이름칸들.count(), 1);
    await verify('폼 칸이 비워지고 아이템 줄이 1줄 표시된다', 칩 && 아이템 && 우편제목 && 사유 && 본문 && 골드 && 줄, true);
  });
});
