import { defineCase, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 운영자로그인 } from './helpers/login.helper.js';
import { 대시보드화면 } from './pages/dashboard.page.js';

export const spec = defineCase({
  tcId: 'BRO-UI-DASH-002',
  name: '대시보드 버튼 반응',
  platforms: ['desktop', 'mobile'],
  precondition: ['운영자 로그인 상태'],
  params: z.object({
    loginId: z.string().describe('운영자 아이디').optional().meta({ secret: true }),
    password: z.string().describe('운영자 비밀번호').optional().meta({ secret: true }),
  }),
  expected: z.object({}),
});

test(spec, async ({ page, params }) => {
  const 화면 = new 대시보드화면(page);
  await 운영자로그인(page, params.loginId ?? '', params.password ?? '');
  await test.step('대시보드 화면 진입', async () => {
    await 화면.열기();
    await verify('[대시보드] 제목이 노출된다', await 화면.제목.isVisible(), true, { blocker: true });
  });
  await test.step('[게임 계정] 카드 선택', async () => {
    await 화면.열기();
    await verify('[게임 계정] 카드에서 /users 화면으로 이동한다', await 화면.카드눌러도착주소('게임 계정'), '/users');
  });
  await test.step('[캐릭터] 카드 선택', async () => {
    await 화면.열기();
    await verify('[캐릭터] 카드에서 /users 화면으로 이동한다', await 화면.카드눌러도착주소('캐릭터'), '/users');
  });
  await test.step('[정지 중 계정] 카드 선택', async () => {
    await 화면.열기();
    await verify('[정지 중 계정] 카드에서 /users 화면으로 이동한다', await 화면.카드눌러도착주소('정지 중 계정'), '/users');
  });
  await test.step('[채팅 금지 계정] 카드 선택', async () => {
    await 화면.열기();
    await verify('[채팅 금지 계정] 카드에서 /users 화면으로 이동한다', await 화면.카드눌러도착주소('채팅 금지 계정'), '/users');
  });
  await test.step('[점검] 카드 선택', async () => {
    await 화면.열기();
    await verify('[점검] 카드에서 /maintenance 화면으로 이동한다', await 화면.카드눌러도착주소('점검'), '/maintenance');
  });
  await test.step('[게임에 보이는 공지] 카드 선택', async () => {
    await 화면.열기();
    await verify('[게임에 보이는 공지] 카드에서 /notices 화면으로 이동한다', await 화면.카드눌러도착주소('게임에 보이는 공지'), '/notices');
  });
  await test.step('[오늘 지급] 카드 선택', async () => {
    await 화면.열기();
    await verify('[오늘 지급] 카드에서 /grants 화면으로 이동한다', await 화면.카드눌러도착주소('오늘 지급'), '/grants');
  });
  await test.step('[아직 안 받은 지급 우편] 카드 선택', async () => {
    await 화면.열기();
    await verify('[아직 안 받은 지급 우편] 카드에서 /grants 화면으로 이동한다', await 화면.카드눌러도착주소('아직 안 받은 지급 우편'), '/grants');
  });
});
