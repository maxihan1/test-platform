import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 그림파일 } from './helpers/media-file.helper.js';
import { 글지우기 } from './helpers/api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 작성화면 } from './pages/compose.page.js';

export const spec = defineCase({
  tcId: 'MDW-FN-COMPOSE-027',
  name: '[게시] 버튼 선택 시 "대체 텍스트를 추가할까요?" 창이 노출되지 않는다',
  precondition: ['대체 텍스트 없는 이미지를 첨부한 개인 멘션 작성 상자'],
  techniques: ['동등 분할'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 작성화면(page);
  let 글번호 = '';

  try {
    await test.step('일반 회원 로그인 후 [홈] 화면 진입', async () => {
      await 로그인하기(page, params.userId, params.userPassword);
      await 화면.열기();
      await verify('작성 상자가 노출된다', await 화면.본문입력칸.isVisible(), true, { blocker: true });
    });

    await test.step('개인 멘션 공개 범위로 이미지 첨부', async () => {
      await 화면.공개범위바꾸기('개인 멘션');
      await 화면.첨부하기([그림파일()]);
      await 화면.첨부될때까지(1);
      await verify('첨부가 작성 상자에 표시된다', await 화면.첨부수정들.count(), 1, { blocker: true });
    });

    await test.step('[게시] 버튼 선택', async () => {
      const 결과 = await 화면.게시하고응답기다리기(10_000);
      글번호 = 결과?.id ?? '';
      await verify('"대체 텍스트를 추가할까요?" 창이 노출되지 않는다', await 화면.창제목('대체 텍스트를 추가할까요?').isVisible(), false);
    });
  } finally {
    if (글번호) await 글지우기(page, 글번호);
  }
});
