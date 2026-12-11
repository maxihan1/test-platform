import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { type 다른계정글, 다른계정글올리기, 다른계정정리 } from './helpers/post-data.helper.js';
import { 신규계정로그인 } from './helpers/account.helper.js';
import { 글보기화면 } from './pages/status-public.page.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-046',
  name: '확인 창에서 [이 메시지를 다시 표시하지 않음] 체크 후 [게시] 선택 뒤 같은 인용 다시 게시 시 "팔로워 및 언급된 사용자에게 공유하시겠습니까?" 창이 노출되지 않는다',
  precondition: ['신규 가입 계정 로그인 상태'],
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  const 글화면 = new 글보기화면(page);
  const 머리 = 'MDW-FN-COMPOSE-046 둘째 글';
  const 다시표시안함 = 화면.창문구('이 메시지를 다시 표시하지 않음');
  let 남: 다른계정글 | undefined;

  try {
    await test.step('두 번째 사용자 공개 글 게시 후 신규 가입 계정으로 글 화면 진입', async () => {
      남 = await 다른계정글올리기(page, params.user2Id, params.user2Password, 머리, 머리);
      await 신규계정로그인(page, params.adminId, params.adminPassword);
      await 글화면.열기(남.글.url);
      await verify('두 번째 사용자 글이 노출된다', await 글화면.문구(머리).isVisible(), true, { blocker: true });
    });

    await test.step('공개 범위 [팔로워]로 인용 후 [게시] 선택', async () => {
      await 글화면.부스트메뉴열기();
      await 글화면.메뉴항목선택('인용');
      await 화면.인용될때까지();
      await 화면.공개범위바꾸기('팔로워');
      await 화면.쓰기('MDW-FN-COMPOSE-046 첫 인용');
      await 화면.게시누르기();
      const 떴다 = await 다시표시안함.waitFor({ timeout: 10_000 }).then(() => true, () => false);
      await verify('공유 확인 창이 노출된다', 떴다, true, { blocker: true });
    });

    await test.step('확인 창에서 [이 메시지를 다시 표시하지 않음] 체크 후 [게시] 선택 뒤 같은 인용 다시 게시', async () => {
      await 다시표시안함.click();
      await 화면.창게시누르기();
      await 화면.알림('게시하였습니다.').waitFor({ timeout: 10_000 });
      await 글화면.부스트메뉴열기();
      await 글화면.메뉴항목선택('인용');
      await 화면.인용될때까지();
      await 화면.공개범위바꾸기('팔로워');
      await 화면.쓰기('MDW-FN-COMPOSE-046 둘째 인용');
      await 화면.게시하고응답기다리기(10_000);
      await verify('"팔로워 및 언급된 사용자에게 공유하시겠습니까?" 창이 노출되지 않는다', await 화면.창문구('팔로워 및 언급된 사용자에게 공유하시겠습니까?').isVisible(), false);
    });
  } finally {
    await 다른계정정리(남);
  }
});
