import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 리스트번호찾기 } from './helpers/list-data.helper.js';
import { 한도안에생겼나 } from './helpers/wait.helper.js';
import { 리스트화면 } from './pages/list.page.js';
import { 리스트목록화면 } from './pages/lists.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-LIST-001',
  name: '머리말 "리스트"와 ⊕ 버튼, 리스트 "개발 소식"이 노출되고 [리스트 편집]에 "명" 수가 노출된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 목록 = new 리스트목록화면(page);
  const 리스트 = new 리스트화면(page);
  let 머리 = false;
  let 줄 = false;

  await test.step('일반 회원 로그인', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await verify('리스트 "개발 소식"이 있다', (await 리스트번호찾기(page, '개발 소식')).length > 0, true, { blocker: true });
  });

  await test.step('[리스트] 화면 진입', async () => {
    await 목록.열기();
    머리 = await verify('머리말 "리스트"와 ⊕ 버튼이 노출된다', (await 목록.제목.isVisible()) && (await 목록.만들기.isVisible()), true);
    줄 = await verify('리스트 "개발 소식"이 노출된다', await 목록.리스트링크('개발 소식').waitFor({ timeout: 10_000 }).then(() => true, () => false), true);
  });

  await test.step('리스트 "개발 소식" [리스트 편집] 진입', async () => {
    await 목록.리스트선택('개발 소식');
    await 리스트.설정열기();
    await 리스트.편집누르기();
    const 수 = await verify('[리스트 편집]에 "명" 수가 노출된다', await 한도안에생겼나(async () => /\d+\s*명/.test(await 리스트.본문.innerText()), 10), true);
    await verify('머리말 "리스트"와 ⊕ 버튼, 리스트 "개발 소식"이 노출되고 [리스트 편집]에 "명" 수가 노출된다', 머리 && 줄 && 수, true);
  });
});
