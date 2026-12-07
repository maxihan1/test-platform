import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정번호찾기 } from './helpers/admin-api.helper.js';
import { 로그인하기 } from './helpers/login.helper.js';
import { 고유이름 } from './helpers/signup.helper.js';
import { 계정상세화면 } from './pages/account-detail-nav-perm.page.js';

export const spec = defineCase({
  tcId: 'MDO-FN-PERM-026',
  name: '[참고사항] 입력 후 [참고사항 남기기] 선택 시 "중재 참고사항을 만들었습니다!" 알림이 노출된다',
  platforms: ['desktop', 'mobile'],
  precondition: ['Moderator 계정 로그인 상태 · qa_user2 계정 상세 화면'],
  params: z.object({
    modId: z.string().describe('Moderator 아이디').optional().meta({ secret: true, account: '중재자' }),
    modPassword: z.string().describe('Moderator 비밀번호').optional().meta({ secret: true, account: '중재자' }),
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    대상: z.string().min(1).describe('대상 계정 아이디 — 역할 없는 로컬 계정').default('qa_user2'),
    참고사항: z.string().min(1).describe('남길 참고사항 글 — 비어 있지 않은 글').default('자동 테스트 참고사항'),
  }),
  expected: z.object({
    알림문구: z.string().describe('참고사항 생성 알림 문구').default('중재 참고사항을 만들었습니다!'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 계정상세화면(page);
  const 글 = `${params.참고사항} ${고유이름('n')}`;
  let 남김 = false;

  try {
    await test.step('qa_user2 계정 상세 화면 진입', async () => {
      await 로그인하기(page, params.ownerId, params.ownerPassword);
      const 번호 = await 계정번호찾기(page, params.대상);
      await 로그인하기(page, params.modId, params.modPassword);
      await 화면.열기(번호);
      await 화면.그려질때까지(params.대상);
      await verify('qa_user2 계정 상세 화면 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), params.대상, { blocker: true });
    });

    await test.step('[참고사항] 입력 후 [참고사항 남기기] 선택', async () => {
      남김 = true;
      await 화면.참고남기기선택(글);
      await verify('"중재 참고사항을 만들었습니다!" 알림이 노출된다', await 화면.틀.알림.글(expected.알림문구).isVisible(), true);
    });
  } finally {
    if (남김 && (await 화면.참고사항(글).count()) > 0) await 화면.참고삭제(글);
  }
});
