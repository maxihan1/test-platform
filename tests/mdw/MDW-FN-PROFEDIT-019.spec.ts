import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 신규계정로그인 } from './helpers/account.helper.js';
import { 추천태그넣기 } from './helpers/profile-data.helper.js';

export const spec = defineCase({
  tcId: 'MDW-FN-PROFEDIT-019',
  name: '추천 해시태그 10개인 상태에서 열한째 해시태그 추가 요청 시 "추천 해시태그 최대 개수를 초과합니다." 문구가 응답된다',
  precondition: ['추천 해시태그 10개인 신규 가입 계정 로그인 상태'],
  techniques: ['경계값 분석'],
  params: z.object({
    adminId: z.string().describe('관리자 아이디').optional().meta({ secret: true, account: '관리자' }),
    adminPassword: z.string().describe('관리자 비밀번호').optional().meta({ secret: true, account: '관리자' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  await test.step('신규 가입 계정 로그인 후 추천 해시태그 10개 추가', async () => {
    await 신규계정로그인(page, params.adminId, params.adminPassword);
    let 성공 = 0;
    for (let n = 1; n <= 10; n += 1) if ((await 추천태그넣기(page, `추천태그${n}`)).상태 === 200) 성공 += 1;
    await verify('추천 해시태그 10개가 저장된다', 성공, 10, { blocker: true });
  });

  await test.step('열한째 해시태그 추가 요청', async () => {
    const 응답 = await 추천태그넣기(page, '추천태그11');
    await verify('"추천 해시태그 최대 개수를 초과합니다." 문구가 응답된다', 응답.글.includes('추천 해시태그 최대 개수를 초과합니다.'), true);
  });
});
