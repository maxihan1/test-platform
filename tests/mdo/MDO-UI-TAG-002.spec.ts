import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 해시태그목록화면 } from './pages/tags.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-TAG-002',
  name: '[정렬] [최신] · [오래된 순] 과 [이름] 입력칸, [검색] · [초기화] 가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 해시태그목록화면(page);

  await test.step('해시태그 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('[해시태그] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '해시태그', { blocker: true });
    const 확인1 = await verify('[정렬] 선택 목록에 [최신] 선택지가 노출된다', (await 화면.선택지글(화면.정렬선택)).includes('최신'), true);
    const 확인2 = await verify('[정렬] 선택 목록에 [오래된 순] 선택지가 노출된다', (await 화면.선택지글(화면.정렬선택)).includes('오래된 순'), true);
    const 확인3 = await verify('[이름] 입력칸이 노출된다', await 화면.이름칸.isVisible(), true);
    const 확인4 = await verify('[검색] 버튼이 노출된다', await 화면.검색버튼.isVisible(), true);
    const 확인5 = await verify('[초기화] 링크가 노출된다', await 화면.초기화링크.isVisible(), true);
    await verify('[정렬] [최신] · [오래된 순] 과 [이름] 입력칸, [검색] · [초기화] 가 노출된다', 확인1 && 확인2 && 확인3 && 확인4 && 확인5, true);
  });
});
