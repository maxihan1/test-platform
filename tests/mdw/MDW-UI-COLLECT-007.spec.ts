import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 컬렉션화면 } from './pages/collection.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-007',
  name: '이름 · 계정 카드와 [이 컬렉션 공유] · [링크 복사]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 컬렉션 = new 컬렉션화면(page);
  let 주소 = '';

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 찾은 = (await 내컬렉션들(page)).find((c) => c.name === '좋아하는 사진가');
    주소 = `/collections/${찾은?.id ?? ''}`;
    await verify('"좋아하는 사진가" 컬렉션이 있다', 찾은 !== undefined, true, { blocker: true });
  });

  await test.step('"좋아하는 사진가" 컬렉션 상세 진입', async () => {
    await 컬렉션.열기(주소);
    const 이름 = await verify('컬렉션 이름이 노출된다', await 컬렉션.이름.isVisible(), true);
    const 카드 = await verify('계정 카드가 노출된다', await 컬렉션.계정들.first().isVisible(), true);
    const 공유 = await verify('[이 컬렉션 공유] 버튼이 노출된다', await 컬렉션.공유.isVisible(), true);
    await 컬렉션.메뉴열기();
    const 복사 = await verify('[링크 복사] 버튼이 노출된다', await 컬렉션.메뉴항목('링크 복사').isVisible(), true);
    await verify('이름 · 계정 카드와 [이 컬렉션 공유] · [링크 복사]가 노출된다', 이름 && 카드 && 공유 && 복사, true);
  });
});
