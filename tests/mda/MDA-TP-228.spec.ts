import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 디스플레이설정되돌리기, 디스플레이열기, 설정스위치맞추기, 열람주의글앞글자 } from './helpers/profile.helper.js';
import { 굴려서찾았나 } from './helpers/app.helper.js';
import { 사람프로필로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 디스플레이화면 } from './pages/display.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const FN_BEHAVIOR_011 = defineCase({
  tcId: 'MDA-FN-BEHAVIOR-011',
  held: '보류 — 남은 Fail(검증 실패: [프로필] 화면에 내용 경고 글 카드가 표시된다)',
  name: '[프로필] 화면 seoyeon_books 프로필 진입 시 내용 경고 글 본문이 접히지 않고 펼쳐진 채 표시된다',
  platforms: ['android'],
  precondition: ['[열람 주의 표시] 끔 상태', '시드 seoyeon_books 내용 경고 글'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-228',
  name: '디스플레이에서 열람 주의 표시를 끄고 내용 경고 글을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_BEHAVIOR_011],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 디스플레이 = new 디스플레이화면(driver);
  const 프로필 = new 프로필화면(driver);

  await test.cleanup('테마 · [열람 주의 표시] · [게시물 상호작용 수]를 기본값으로 되돌리기', async () => {
    await 디스플레이설정되돌리기(driver);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await new 홈화면(driver).떴나(), true, { blocker: true });
  });

  await test.case(FN_BEHAVIOR_011, async () => {
    await test.step('[디스플레이] 화면 [열람 주의 표시] 끔', async () => {
      await 디스플레이열기(driver);
      await 설정스위치맞추기(driver, '열람 주의 표시', false);
      await verify('[열람 주의 표시] 끔 상태', await 디스플레이.스위치켜졌나('열람 주의 표시'), false, { blocker: true });
    });
    await test.step('seoyeon_books 프로필 진입', async () => {
      const 앞글자 = await 열람주의글앞글자(회원, 'seoyeon_books');
      const 경고글 = (await 사람최근글(회원, 'seoyeon_books')).find((g) => (g.spoiler_text ?? '') !== '' && (g.content ?? '') !== '')?.spoiler_text ?? '';
      await verify('시드 seoyeon_books 내용 경고 글', 경고글 !== '', true, { blocker: true });
      await 사람프로필로(driver, 'seoyeon_books');
      await verify('seoyeon_books [프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await verify('[프로필] 화면에 내용 경고 글 카드가 표시된다', 경고글 !== '' && (await 굴려서찾았나(driver, 경고글, { 목록: 'scroller', 최대: 30 })), true, { blocker: true });
      await verify('내용 경고 글 본문이 접히지 않고 펼쳐진 채 표시된다', await 굴려서찾았나(driver, 앞글자, { 목록: 'scroller', 최대: 3 }), true);
    });
  });
});
