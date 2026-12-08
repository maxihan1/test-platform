import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 링크들, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-021',
  name: '홈 화면 GET / 의 상단 메뉴 읽기 시 [AccountService] · [Home] · [Account] · [Downloads] 링크가 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('홈 화면 GET / 의 상단 메뉴 읽기', async () => {
    const 링크 = 링크들((await 화면받기(request, '/')).html);
    const 글들 = 링크.map((줄) => 줄.글);
    const 브랜드 = await verify('상단 메뉴에 [AccountService] 링크가 반환된다', 글들.includes('AccountService'), true);
    const 홈 = await verify('상단 메뉴에 [Home] 링크가 반환된다', 글들.includes('Home'), true);
    const 계정 = await verify('상단 메뉴에 [Account] 링크가 반환된다', 글들.includes('Account'), true);
    const 내려받기 = await verify('상단 메뉴에 [Downloads] 링크가 반환된다', 글들.includes('Downloads'), true);
    await verify('[Downloads] 링크 주소가 https://www.anymmo.org/downloads 로 반환된다', 링크.find((줄) => 줄.글 === 'Downloads')?.주소, 'https://www.anymmo.org/downloads');
    await verify('[AccountService] · [Home] · [Account] · [Downloads] 링크가 반환된다', 브랜드 && 홈 && 계정 && 내려받기, true);
  });
});
