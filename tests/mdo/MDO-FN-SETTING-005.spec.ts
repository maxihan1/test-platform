import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-005',
  name: '[연락 받을 관리자 사용자명]에 없는 이름 입력 후 저장 시 "해당 사용자명에 대한 로컬 유저를 찾을 수 없습니다" 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 브랜딩 탭'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    없는사용자명: z.string().min(1).describe('연락 받을 관리자 사용자명 — 서버에 없는 로컬 사용자명').default('tc_nouser_zz'),
  }),
  expected: z.object({
    오류문구: z.string().describe('없는 사용자명 오류 문구').default('해당 사용자명에 대한 로컬 유저를 찾을 수 없습니다'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 서버설정브랜딩화면(page);
  let 원래: string | undefined;

  try {
    await test.step('서버 설정 브랜딩 탭 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      원래 = await 화면.연락사용자명칸.inputValue();
      await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    });

    await test.step('[연락 받을 관리자 사용자명]에 없는 이름 입력 후 저장', async () => {
      await 화면.넣기(화면.연락사용자명칸, params.없는사용자명);
      await 화면.저장();
      await verify('"해당 사용자명에 대한 로컬 유저를 찾을 수 없습니다" 오류가 노출된다', await 화면.글자(expected.오류문구).isVisible(), true);
    });
  } finally {
    if (원래 !== undefined) {
      await 화면.열기();
      if ((await 화면.연락사용자명칸.inputValue()) !== 원래) {
        await 화면.넣기(화면.연락사용자명칸, 원래);
        await 화면.저장();
      }
    }
  }
});
