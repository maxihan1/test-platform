import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 필터만들기 } from './helpers/settings-data.helper.js';
import { 필터게시물화면 } from './pages/filter-statuses.page.js';
import { 글보기화면 } from './pages/status-public.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-FILTER-020',
  name: '"필터링된 게시물" 목록 [필터에서 제거] 선택 시 필터링된 게시물 목록에서 그 글이 표시되지 않는다',
  precondition: ['글이 붙은 필터가 있는 신규 가입 계정 로그인 상태'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 글화면 = new 글보기화면(page);
  const 목록 = new 필터게시물화면(page);
  const 필터이름 = 'MDW-FN-FILTER-020 필터';
  const 글자 = '대체 텍스트를 깜빡한 사진';
  let 필터번호 = '';

  await test.step('신규 가입 계정으로 로그인 후 필터에 글 붙이기', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    필터번호 = await 필터만들기(page, 필터이름, { 동작: 'warn', 문맥: ['home', 'notifications', 'public', 'thread', 'account'] });
    await 글화면.프로필열기('hana_photo');
    const 카드 = 글화면.글들.글(글자);
    await 카드.끌어오기();
    await 글화면.필터창열기(카드);
    await 글화면.필터창검색(필터이름);
    await 글화면.필터항목(필터이름).click();
    const 붙었다 = await 글화면.창문구('필터 추가됨!').waitFor({ timeout: 10_000 }).then(() => true, () => false);
    await verify('필터에 글이 붙는다', 붙었다, true, { blocker: true });
  });

  await test.step('"필터링된 게시물" 목록 진입', async () => {
    await 목록.열기(필터번호);
    await verify('필터링된 게시물 목록에 그 글이 표시된다', await 목록.글(글자).isVisible(), true, { blocker: true });
  });

  await test.step('"필터링된 게시물" 목록 [필터에서 제거] 선택', async () => {
    await 목록.첫글제거();
    await 목록.다시열기(필터번호);
    await verify('필터링된 게시물 목록에서 그 글이 표시되지 않는다', await 목록.글(글자).isVisible(), false);
  });
});
