import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 서버설정브랜딩화면 } from './pages/settings-branding.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-SETTING-014',
  name: '[연락 받을 관리자 사용자명]만 남기고 [연락처 이메일]을 비운 뒤 저장 시 저장되지 않고 [연락처 이메일] 오류가 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 서버 설정 브랜딩 탭'],
  techniques: ['동등 분할'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    연락사용자명: z.string().min(1).describe('사용자명 칸이 비었을 때 넣을 사용자명 — 이 서버에 있는 로컬 계정 아이디').default('hana_photo'),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 서버설정브랜딩화면(page);
  let 원래: string | undefined;
  let 원래사용자명: string | undefined;

  try {
    await test.step('서버 설정 브랜딩 탭 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      await 화면.열기();
      원래 = await 화면.연락처이메일칸.inputValue();
      원래사용자명 = await 화면.연락사용자명칸.inputValue();
      await verify('[서버 설정] 화면 제목이 노출된다', (await 화면.틀.제목.textContent())?.trim() ?? '', '서버 설정', { blocker: true });
    });

    await test.step('[연락 받을 관리자 사용자명]만 남기고 [연락처 이메일]을 비운 뒤 저장', async () => {
      if ((원래사용자명 ?? '') === '') await 화면.넣기(화면.연락사용자명칸, params.연락사용자명);
      await verify('[연락 받을 관리자 사용자명] 칸에 값이 있다', (await 화면.연락사용자명칸.inputValue()) !== '', true, { blocker: true });
      await 화면.넣기(화면.연락처이메일칸, '');
      await 화면.저장();
      const 오류 = await verify('[연락처 이메일] 오류가 노출된다', await 화면.오류칸인가(화면.연락처이메일칸), true);
      await 화면.열기();
      const 그대로 = await verify('[연락처 이메일] 이 저장되지 않는다', await 화면.연락처이메일칸.inputValue(), 원래 ?? '');
      await verify('저장되지 않고 [연락처 이메일] 오류가 노출된다', 오류 && 그대로, true);
    });
  } finally {
    if (원래 !== undefined && 원래사용자명 !== undefined) {
      await 화면.열기();
      const 이메일다름 = (await 화면.연락처이메일칸.inputValue()) !== 원래;
      const 사용자명다름 = (await 화면.연락사용자명칸.inputValue()) !== 원래사용자명;
      if (이메일다름 || 사용자명다름) {
        await 화면.넣기(화면.연락처이메일칸, 원래);
        await 화면.넣기(화면.연락사용자명칸, 원래사용자명);
        await 화면.저장();
      }
    }
  }
});
