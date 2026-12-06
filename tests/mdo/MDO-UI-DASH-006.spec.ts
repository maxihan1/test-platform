import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 로그인하기 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'MDO-UI-DASH-006',
  name: '대시보드 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['Owner 계정 로그인 상태 · 대시보드 화면'],
  params: z.object({
    ownerId: z.string().describe('Owner 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    ownerPassword: z.string().describe('Owner 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: z.object({
    활성사용자주소: z.string().describe('[활성 사용자] 타일이 여는 주소').default('/admin/accounts?origin=local'),
    해결된신고주소: z.string().describe('[해결된 신고] 타일이 여는 주소').default('/admin/reports?resolved=1'),
    대기사용자주소: z.string().describe('대기 중인 사용자 링크가 여는 주소').default('/admin/accounts?status=pending'),
    대기해시태그주소: z.string().describe('대기 중인 해시태그 링크가 여는 주소').default('/admin/trends/tags?status=pending_review'),
    대기이의제기주소: z.string().describe('대기 중인 이의 제기 링크가 여는 주소').default('/admin/disputes/appeals?status=pending'),
    업데이트주소: z.string().describe('[사용 가능한 업데이트 보기] 링크가 여는 주소').default('/admin/software_updates'),
  }),
});

test(spec, async ({ page, params, expected }) => {
  const 화면 = new 대시보드화면(page);

  await test.step('대시보드 화면 진입', async () => {
    await 로그인하기(page, params.ownerId, params.ownerPassword);
    await 화면.열기();
    await verify('대시보드 제목이 노출된다', (await 화면.틀.제목.innerText()).trim(), '대시보드', { blocker: true });
  });

  await test.step('[활성 사용자] 타일 선택', async () => {
    await 화면.타일선택('활성 사용자');
    await verify('"/admin/accounts?origin=local" 화면으로 이동한다', 화면.현재주소(), expected.활성사용자주소);
  });

  await test.step('[해결된 신고] 타일 선택', async () => {
    await 화면.열기();
    await 화면.타일선택('해결된 신고');
    await verify('"/admin/reports?resolved=1" 화면으로 이동한다', 화면.현재주소(), expected.해결된신고주소);
  });

  await test.step('[N명의 대기 중인 사용자] 링크 선택', async () => {
    await 화면.열기();
    await 화면.바로가기선택(화면.대기사용자바로가기);
    await verify('"/admin/accounts?status=pending" 화면으로 이동한다', 화면.현재주소(), expected.대기사용자주소);
  });

  await test.step('[N개의 대기 중인 해시태그] 링크 선택', async () => {
    await 화면.열기();
    await 화면.바로가기선택(화면.대기해시태그바로가기);
    await verify('"/admin/trends/tags?status=pending_review" 화면으로 이동한다', 화면.현재주소(), expected.대기해시태그주소);
  });

  await test.step('[N개의 대기 중인 이의 제기] 링크 선택', async () => {
    await 화면.열기();
    await 화면.바로가기선택(화면.대기이의제기바로가기);
    await verify('"/admin/disputes/appeals?status=pending" 화면으로 이동한다', 화면.현재주소(), expected.대기이의제기주소);
  });

  await test.step('[사용 가능한 업데이트 보기] 링크 선택', async () => {
    await 화면.열기();
    await 화면.바로가기선택(화면.업데이트보기);
    await verify('"/admin/software_updates" 화면으로 이동한다', 화면.현재주소(), expected.업데이트주소);
  });
});
