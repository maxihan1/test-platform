import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 글지우기, 내번호 } from './helpers/api.helper.js';
import { API응답 } from './helpers/api-response.helper.js';
import { 처리전영상올리기 } from './helpers/media-file.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-ERROR-006',
  name: '처리가 끝나지 않은 영상으로 글 게시 요청 시 "처리가 끝나지 않은 파일은 첨부할 수 없습니다. 잠시 후에 다시 시도해 주세요!" 문구가 응답된다',
  precondition: ['일반 회원 로그인 상태'],
  params: z.object({
    userId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    userPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  let 만든글 = '';

  try {
    await test.step('일반 회원 로그인', async () => {
      await 로그인하기(page, params.userId, params.userPassword);

      await verify('로그인 계정 번호가 확인된다', (await 내번호(page)).length > 0, true, { blocker: true });
    });

    await test.step('처리가 끝나지 않은 영상으로 글 게시 요청', async () => {
      const 영상 = await 처리전영상올리기(page);
      const 응답 = await API응답(page, 'POST', '/api/v1/statuses', { status: 'MDW-FN-ERROR-006 처리 전 영상', visibility: 'private', media_ids: [영상] });
      만든글 = 응답.상태 < 300 ? ((응답.본문 as { id?: string }).id ?? '') : '';
      await verify('"처리가 끝나지 않은 파일은 첨부할 수 없습니다. 잠시 후에 다시 시도해 주세요!" 문구가 응답된다', 응답.글.includes('처리가 끝나지 않은 파일은 첨부할 수 없습니다. 잠시 후에 다시 시도해 주세요!'), true);
    });
  } finally {
    if (만든글) await 글지우기(page, 만든글);
  }
});
