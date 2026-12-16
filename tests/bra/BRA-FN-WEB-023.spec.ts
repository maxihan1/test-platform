import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 링크들, 태그글들, 탭제목, 화면받기 } from './helpers/web.helper.js';

export const spec = defineCase({
  tcId: 'BRA-FN-WEB-023',
  name: '홈 화면 GET / 의 이름 읽기 시 브랜드 "AccountService" · 탭 제목 "Account Manager" · 큰 제목 "AnyMMO Account" 가 반환된다',
  apiDoc: 2,
  precondition: ['비로그인 상태'],
  params: z.object({}),
  expected: z.object({}),
});

test(spec, async ({ request }) => {
  await test.step('홈 화면 GET / 의 이름 읽기', async () => {
    const 홈 = await 화면받기(request, '/');
    const 브랜드 = await verify('브랜드 링크 글이 "AccountService" 로 반환된다', 링크들(홈.html).some((줄) => 줄.글 === 'AccountService' && 줄.주소 === '/'), true);
    const 탭 = await verify('탭 제목 끝이 "Account Manager" 로 반환된다', 탭제목(홈.html).endsWith('Account Manager'), true);
    const 제목 = await verify('홈 큰 제목이 "AnyMMO Account" 로 반환된다', 태그글들(홈.html, 'h1').join(', '), 'AnyMMO Account');
    await verify('브랜드 "AccountService" · 탭 제목 "Account Manager" · 큰 제목 "AnyMMO Account" 가 반환된다', 브랜드 && 탭 && 제목, true);
  });
});
