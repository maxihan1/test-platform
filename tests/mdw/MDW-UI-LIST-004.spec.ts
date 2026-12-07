import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 리스트번호찾기 } from './helpers/list-data.helper.js';
import { 나타났나 } from './helpers/wait.helper.js';
import { 리스트화면 } from './pages/list.page.js';
import { 리스트구성원화면 } from './pages/list-members.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIST-004',
  name: '"리스트 구성원 관리"에 구성원과 [삭제], "추가할 사용자 검색"과 [완료]가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 리스트 = new 리스트화면(page);
  const 구성원 = new 리스트구성원화면(page);

  await test.step('일반 회원 로그인 후 리스트 "개발 소식" 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 리스트.열기(await 리스트번호찾기(page, '개발 소식'));
    await verify('리스트 "개발 소식" 화면이 노출된다', await 리스트.제목.isVisible(), true, { blocker: true });
  });

  await test.step('리스트 [리스트 편집] 구성원 관리 진입', async () => {
    await 리스트.편집열기();
    const 사람 = await verify('구성원 minjun_dev 가 노출된다', await 나타났나(구성원.구성원('minjun_dev')), true);
    const 삭제 = await verify('[삭제] 버튼이 노출된다', await 구성원.구성원버튼('minjun_dev', '삭제').isVisible(), true);
    const 검색 = await verify('"추가할 사용자 검색"이 노출된다', await 구성원.문구('추가할 사용자 검색').isVisible(), true);
    const 완료 = await verify('[완료]가 노출된다', await 구성원.완료.isVisible(), true);
    await verify('"리스트 구성원 관리"에 구성원과 [삭제], "추가할 사용자 검색"과 [완료]가 노출된다', 사람 && 삭제 && 검색 && 완료, true);
  });
});
