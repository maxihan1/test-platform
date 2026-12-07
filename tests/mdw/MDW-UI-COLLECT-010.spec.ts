import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 내컬렉션들 } from './helpers/list-data.helper.js';
import { 컬렉션화면 } from './pages/collection.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-010',
  name: '[공유] · [링크 복사] · [계정 관리하기] · [세부 정보 편집] · [컬렉션 지우기] 메뉴가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 컬렉션 = new 컬렉션화면(page);

  await test.step('일반 회원 로그인 후 "좋아하는 사진가" 컬렉션 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    const 찾은 = (await 내컬렉션들(page)).find((c) => c.name === '좋아하는 사진가');
    await 컬렉션.열기(`/collections/${찾은?.id ?? ''}`);
    await verify('"좋아하는 사진가" 컬렉션 화면이 노출된다', await 컬렉션.이름.isVisible(), true, { blocker: true });
  });

  await test.step('"좋아하는 사진가" 컬렉션 화면 [자세히] 선택', async () => {
    await 컬렉션.메뉴열기();
    const 보임 = await Promise.all(['공유', '링크 복사', '계정 관리하기', '세부 정보 편집', '컬렉션 지우기'].map((이름) => 컬렉션.메뉴항목(이름).isVisible()));
    await verify('[공유] · [링크 복사] · [계정 관리하기] · [세부 정보 편집] · [컬렉션 지우기] 메뉴가 노출된다', 보임.every(Boolean), true);
  });
});
