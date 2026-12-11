import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { API, 내번호 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 필터만들기, 필터지우기 } from './helpers/settings-data.helper.js';
import { 나타났나, 다시열며기다리기 } from './helpers/wait.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-CARD-024',
  name: '그 필터 옆에 "이 문맥에 적용되지 않습니다"가 붙고 그 필터 선택 시 "문맥 불일치!"가 노출된다',
  precondition: ['프로필 컨텍스트만 있는 필터가 있는 일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 글보기화면(page);
  const 작성 = new 작성화면(page);
  const 필터이름 = 'MDW-UI-CARD-024 필터';
  const 머리 = 'MDW-UI-CARD-024 홈 글';
  const 카드 = 작성.홈글들.글(머리);
  let 남: 다른계정글 | undefined;

  try {
    await test.step('일반 회원 로그인 후 필터 준비', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 필터지우기(page, 필터이름);
      await 필터만들기(page, 필터이름, { 동작: 'warn', 문맥: ['account'] });
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await API(page, 'POST', `/api/v1/accounts/${await 내번호(남.창)}/follow`);
      const 보임 = await 다시열며기다리기(async () => {
        await 작성.열기();
        await 작성.홈글들.첫글그려질때까지();
      }, 카드.답장, 20);
      await verify('필터할 글이 노출된다', 보임, true, { blocker: true });
    });

    await test.step('홈 글 [이 게시물을 필터] 선택', async () => {
      await 화면.필터창열기(카드);
      await 화면.필터창검색(필터이름);
      await 나타났나(화면.필터항목(필터이름));
      const 목록표시 = await 화면.필터항목문구(필터이름, '이 문맥에 적용되지 않습니다').isVisible();
      await 화면.필터항목(필터이름).click();
      const 결과표시 = await 나타났나(화면.창문구('문맥 불일치!'));
      await verify('그 필터 옆에 "이 문맥에 적용되지 않습니다"가 붙고 그 필터 선택 시 "문맥 불일치!"가 노출된다', 목록표시 && 결과표시, true);
    });
  } finally {
    await 필터지우기(page, 필터이름);
    await 다른계정정리(남);
  }
});
