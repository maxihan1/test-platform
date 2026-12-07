import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정조치하기, 계정지우기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 로컬계정만들기, type 만든계정 } from './helpers/signup.helper.js';
import { 팔로우추천화면 } from './pages/follow-recommendations.page.js';
import { 서버설정발견하기화면 } from './pages/settings-discovery.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-018',
  name: '팔로우 추천 관리 화면 진입 시 제한된 계정이 팔로우 추천에 표시되지 않는다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 제한된 신규 로컬 계정 · 추천할 계정에 그 계정 입력'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 발견 = new 서버설정발견하기화면(page);
  const 추천 = new 팔로우추천화면(page);
  let 계정: 만든계정 | undefined;

  try {
    await test.step('제한된 신규 로컬 계정을 추천할 계정에 입력', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      계정 = await 로컬계정만들기(page);
      await 계정조치하기(page, 계정.번호, 'silence');
      await 발견.열기();
      const 지금 = (await 발견.추천계정칸.inputValue()).trim();
      await 발견.추천계정바꾸기(지금 === '' ? 계정.아이디 : `${지금}, ${계정.아이디}`);
      await 발견.열기();
      await verify('추천할 계정에 제한된 계정이 들어간다', (await 발견.추천계정칸.inputValue()).includes(계정.아이디), true, { blocker: true });
    });

    await test.step('팔로우 추천 관리 화면 진입', async () => {
      await 추천.열기();
      await verify('제한된 계정이 팔로우 추천에 표시되지 않는다', await 추천.계정줄(계정?.아이디 ?? '').isVisible(), false);
    });
  } finally {
    if (계정 !== undefined) {
      const 아이디 = 계정.아이디;
      await 발견.열기();
      const 지금 = await 발견.추천계정칸.inputValue();
      if (지금.includes(아이디)) await 발견.추천계정바꾸기(지금.split(',').map((글) => 글.trim()).filter((글) => 글 !== '' && 글 !== 아이디).join(', '));
      await 계정지우기(page, 계정.번호);
    }
  }
});
