import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일 } from './helpers/media-file.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-UI-COMPOSE-012',
  name: '[대체 텍스트 추가] 창에 [이미지에서 텍스트 추가] · [썸네일 변경] · [완료] · [취소]가 노출된다',
  precondition: ['이미지를 첨부한 작성 상자'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);

  await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
    await 로그인하기(page, params.userId, params.userPassword);
    await 화면.열기();
    await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
  });

  await test.step('이미지 첨부', async () => {
    await 화면.첨부하기([그림파일()]);
    await 화면.첨부될때까지(1);
    await verify('첨부가 작성 상자에 표시된다', await 화면.첨부수정들.count(), 1, { blocker: true });
  });

  await test.step('첨부 [수정] 버튼 선택', async () => {
    await 화면.대체텍스트창열기();
    const 글자인식 = await verify('[이미지에서 텍스트 추가] 버튼이 노출된다', await 화면.뜬창.버튼('이미지에서 텍스트 추가').isVisible(), true);
    const 썸네일 = await verify('[썸네일 변경] 버튼이 노출된다', await 화면.뜬창.버튼('썸네일 변경').isVisible(), true);
    const 완료 = await verify('[완료] 버튼이 노출된다', await 화면.뜬창.버튼('완료').isVisible(), true);
    const 취소 = await verify('[취소] 버튼이 노출된다', await 화면.뜬창.버튼('취소').isVisible(), true);
    await verify('[대체 텍스트 추가] 창에 [이미지에서 텍스트 추가] · [썸네일 변경] · [완료] · [취소]가 노출된다', 글자인식 && 썸네일 && 완료 && 취소, true);
  });
});
