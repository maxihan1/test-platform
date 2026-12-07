import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 글카드아래요소, 목록글자찾기, 목록에글자보일때까지, 사람프로필로, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_020 = defineCase({
  tcId: 'MDA-UI-CARD-020',
  name: '답장 글쓰기 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건; 두 번째 사용자가 일반 회원을 팔로우한 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    newId: z.string().describe('가입 직후 계정 아이디').optional().meta({ secret: true, account: '가입 직후 계정' }),
    newPassword: z.string().describe('가입 직후 계정 비밀번호').optional().meta({ secret: true, account: '가입 직후 계정' }),
  }),
  expected: null,
});

const FN_CARD_007 = defineCase({
  tcId: 'MDA-FN-CARD-007',
  name: '[프로필] 화면 시드 hana_photo 공개 글의 [답장] 버튼 선택 시 "안녕하세요, 새로운 연결!" 시트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 의 공개 글; 시드 hana_photo 가 일반 회원을 팔로우하지 않고 팔로잉 1명 이상인 상태'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_008 = defineCase({
  tcId: 'MDA-FN-CARD-008',
  name: '[프로필] 화면 팔로잉 0명인 가입 직후 계정 글의 [답장] 버튼 선택 시 시트 없이 답장 글쓰기 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 가입 직후 계정의 공개 글 1건; 가입 직후 계정 팔로잉 0명'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_009 = defineCase({
  tcId: 'MDA-FN-CARD-009',
  name: '[프로필] 화면 팔로잉 1명인 가입 직후 계정 글의 [답장] 버튼 선택 시 "안녕하세요, 새로운 연결!" 시트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 가입 직후 계정의 공개 글 1건; 가입 직후 계정이 시드 hana_photo 1명만 팔로우한 상태'],
  techniques: ['경계값 분석'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_010 = defineCase({
  tcId: 'MDA-FN-CARD-010',
  name: '[프로필] 화면 시드 daily_woo 90일 넘은 글의 [답장] 버튼 선택 시 "이 게시물은 n달 전" 시트가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 daily_woo 의 90일 넘은 글'],
  held: '보류 — 시드 daily_woo 글이 모두 90일 이내라 90일 넘은 글이 없고, 지난 날짜로 글을 만드는 길도 없다 (해 본 것: 20261205105642815-오래된글프로필.json · 프로필 글 밀기 2번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-039',
  name: '남의 글에서 답장을 눌러 새로운 연결 · 오래된 글 안내 시트를 거쳐 답장 화면으로 간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_020, FN_CARD_007, FN_CARD_008, FN_CARD_009, FN_CARD_010],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 새계정 = 계정꺼내기(params.newId, params.newPassword);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 글쓰기 = new 글쓰기화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 둘째글 = 'QA MDA-TP-039 둘째';
  const 새글 = 'QA MDA-TP-039 새 계정';
  const 사진글 = '한강 산책길';
  const 가장오래된글 = '1일째 걷기 기록';

  const 답장닫기 = async (): Promise<void> => {
    if (await 글쓰기.떴나(3_000)) await 글쓰기.뒤로가기();
    if (await 글쓰기.창떴나(3_000)) await 글쓰기.창버튼누르기('삭제');
  };

  await test.cleanup('두 번째 사용자 · 가입 직후 계정이 올린 QA MDA-TP-039 글 삭제와 가입 직후 계정의 hana_photo · 두 번째 사용자의 일반 회원 팔로우 해제', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-039');
    await 팔로우하기(둘째, 사용자명(회원.아이디), false);
    await 내글비우기(새계정, 'QA MDA-TP-039');
    await 팔로우하기(새계정, 'hana_photo', false);
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 사용자명(둘째.아이디));
    await 팔로우하기(둘째, 사용자명(회원.아이디));
    await 글올리기(둘째, 둘째글);
    await 글올리기(새계정, 새글);
    await 홈에들어가기(driver);
  });

  await test.case(UI_CARD_020, async () => {
    await test.step('두 번째 사용자 공개 글의 [답장] 버튼 선택', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면에 두 번째 사용자 공개 글이 표시된다', await 목록에글자보일때까지(driver, 둘째글, () => 홈.당겨서새로고침()), true, { blocker: true });
      await 홈.버튼누르기(둘째글, '답장');
      await verify('답장 글쓰기 화면으로 이동한다', await 글쓰기.떴나(), true);
      await 답장닫기();
    });
  });

  await test.case(FN_CARD_007, async () => {
    await test.step('시드 hana_photo 공개 글의 [답장] 버튼 선택', async () => {
      await 사람프로필로(driver, 'hana_photo');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await (await 글카드아래요소(driver, 사진글, 'reply_btn')).click();
      await verify('"안녕하세요, 새로운 연결!" 시트가 노출된다', await 메뉴.시트제목읽기(), '안녕하세요, 새로운 연결!');
      await verify('시트에 [알겠습니다] 버튼이 노출된다', await 메뉴.시트확인글읽기(), '알겠습니다');
      await verify('시트에 [다시 알리지 않습니다] 버튼이 노출된다', await 메뉴.시트취소글읽기(), '다시 알리지 않습니다');
      await driver.back();
      await 답장닫기();
    });
  });

  await test.case(FN_CARD_008, async () => {
    await test.step('팔로잉 0명인 가입 직후 계정 글의 [답장] 버튼 선택', async () => {
      await 팔로우하기(새계정, 'hana_photo', false);
      await 사람프로필로(driver, 사용자명(새계정.아이디));
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 목록에글자보일때까지(driver, 새글, () => 프로필.당겨새로고침());
      await 홈.버튼누르기(새글, '답장');
      const 시트 = await 메뉴.시트떴나(3_000);
      await verify('시트 없이 답장 글쓰기 화면으로 이동한다', !시트 && (await 글쓰기.떴나()), true);
      if (시트) await driver.back();
      await 답장닫기();
    });
  });

  await test.case(FN_CARD_009, async () => {
    await test.step('팔로잉 1명인 가입 직후 계정 글의 [답장] 버튼 선택', async () => {
      await 팔로우하기(새계정, 'hana_photo');
      await 사람프로필로(driver, 사용자명(새계정.아이디));
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 목록에글자보일때까지(driver, 새글, () => 프로필.당겨새로고침());
      await 홈.버튼누르기(새글, '답장');
      await verify('"안녕하세요, 새로운 연결!" 시트가 노출된다', await 메뉴.시트제목읽기(), '안녕하세요, 새로운 연결!');
      await driver.back();
      await 답장닫기();
    });
  });

  await test.case(FN_CARD_010, async () => {
    await test.step('시드 daily_woo 90일 넘은 글의 [답장] 버튼 선택', async () => {
      await 사람프로필로(driver, 'daily_woo');
      await verify('[프로필] 화면에 시드 daily_woo 의 가장 오래된 글이 표시된다', (await 목록글자찾기(driver, 가장오래된글, 'list', 20)) !== undefined, true, { blocker: true });
      await 홈.버튼누르기(가장오래된글, '답장');
      const 제목 = await 메뉴.시트제목읽기();
      await verify('"이 게시물은 n달 전" 시트가 노출된다', 제목.startsWith('이 게시물은') && 제목.includes('달 전'), true);
      await verify('시트에 [알겠습니다] 버튼이 노출된다', await 메뉴.시트확인글읽기(), '알겠습니다');
      await verify('시트에 [다시 알리지 않습니다] 버튼이 노출된다', await 메뉴.시트취소글읽기(), '다시 알리지 않습니다');
      await driver.back();
      await 답장닫기();
    });
  });
});
