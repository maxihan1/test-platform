import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import type { Page } from '@playwright/test';

import { 역할로그인, 다른계정새창 } from './helpers/account-window.helper.js';
import { 컬렉션만들기, 컬렉션지우기 } from './helpers/list-data.helper.js';
import { 프로필값바꾸기, 프로필값읽기 } from './helpers/profile-data.helper.js';
import { 컬렉션화면 } from './pages/collection.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COLLECT-009',
  name: '[이 컬렉션 신고] · [계정 차단]이 노출된다',
  precondition: ['두 번째 사용자 로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 컬렉션 = new 컬렉션화면(page);
  const 머리 = 'MDW-UI-COLLECT-009';
  let 회원: Page | undefined;
  let 주소 = '';
  let 원래발견: unknown;

  try {
    await test.step('두 번째 사용자 로그인 후 qa_user2 가 들어 있는 qa_user1 컬렉션 찾기', async () => {
      await 역할로그인(page, params.user2Id, params.user2Password);
      원래발견 = (await 프로필값읽기(page)).discoverable;
      await 프로필값바꾸기(page, { discoverable: true });
      회원 = await 다른계정새창(page, params.userId, params.userPassword, true);
      await 컬렉션지우기(회원, 머리);
      주소 = `/collections/${await 컬렉션만들기(회원, 머리, ['hana_photo', 'qa_user2'])}`;
      await verify('qa_user1 컬렉션 주소를 찾는다', 주소.length > '/collections/'.length, true, { blocker: true });
    });

    await test.step('qa_user1 컬렉션 상세 진입', async () => {
      await 컬렉션.열기(주소);
      await 컬렉션.메뉴열기();
      const 신고 = await verify('[이 컬렉션 신고]가 노출된다', await 컬렉션.메뉴항목('이 컬렉션 신고').isVisible(), true);
      const 차단 = await verify('[계정 차단]이 노출된다', await 컬렉션.메뉴항목('계정 차단').isVisible(), true);
      await verify('[이 컬렉션 신고] · [계정 차단]이 노출된다', 신고 && 차단, true);
    });
  } finally {
    if (원래발견 === false) await 프로필값바꾸기(page, { discoverable: false });
    if (회원) {
      await 컬렉션지우기(회원, 머리);
      await 회원.context().close();
    }
  }
});
