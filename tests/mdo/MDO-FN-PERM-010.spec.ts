import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-010',
  name: 'Moderator 계정으로 그 참고사항 [삭제] 선택 시 "중재 참고사항을 지웠습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · Moderator 가 남긴 qa_user2 참고사항'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상: z.string().min(1).describe('대상 계정 아이디 — 역할 없는 로컬 계정').default('qa_user2'),
  }),
  expected: z.object({
    알림문구: z.string().describe('참고사항 삭제 알림 문구').default('중재 참고사항을 지웠습니다!'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정상세화면(page);
  const 글 = `자동 테스트 참고사항 ${고유이름('n')}`;

  try {
    await test.step('Moderator 참고사항 준비', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      const 번호 = await 계정번호찾기(page, params.대상);
      await 로그인하기(page, params.modId, params.modPassword);
      await 화면.열기(번호);
      await 화면.참고남기기선택(글);
    });

    await test.step('남긴 참고사항 확인', async () => {
      await verify('Moderator 가 남긴 참고사항이 노출된다', await 화면.참고사항(글).isVisible(), true, { blocker: true });
    });

    await test.step('그 참고사항 [삭제] 선택', async () => {
      await 화면.참고삭제(글);
      await verify('"중재 참고사항을 지웠습니다!" 알림이 노출된다', await 화면.틀.알림.글(expected.알림문구).isVisible(), true);
    });
  } finally {
    if ((await 화면.참고사항(글).count()) > 0) await 화면.참고삭제(글);
  }
});
