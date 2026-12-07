import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 사용자명 } from './helpers/app.helper.js';
import { 인용범위글게시, 인용상태글찾기, 인용상태원글찾기 } from './helpers/poll.helper.js';
import { 목록글자있나, 목록에글자보일때까지, 사람프로필로, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, 내글비우기, 팔로우하기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 부스트시트 } from './pages/boost-sheet.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 알림화면 } from './pages/notifications.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_021 = defineCase({
  tcId: 'MDA-UI-CARD-021',
  name: '[부스트] 시트에 [부스트] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건', '일반 회원 로그인 상태; 일반 회원이 부스트한 두 번째 사용자 공개 글'],
  held: '보류 — 3번 Fail(굴릴 목록이 화면에 없다: list) — 두 번째 사용자 프로필은 헤더가 화면을 다 차지해 글 목록이 화면 밖에 있고, 홈에서는 부스트한 글이 원래 글과 부스트 카드 두 줄로 떠 한 줄로 좁히지 못한다 (해 본 것: 20261207173518668-프로필-부스트한글-1.json · 20261207173605663-프로필-부스트한글-2.json · 20261207173635023-프로필-부스트한글-3.json · 부스트한 글을 만든 뒤 두 번째 사용자 프로필을 열어 한 번 밀고 글 검색 3번)',
  params: z.object({}),
  expected: null,
});

const UI_CARD_024 = defineCase({
  tcId: 'MDA-UI-CARD-024',
  name: '[부스트] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건', '일반 회원 로그인 상태; 일반 회원이 부스트한 두 번째 사용자 공개 글'],
  held: '보류 — 3번 Fail(굴릴 목록이 화면에 없다: list) — 두 번째 사용자 프로필은 헤더가 화면을 다 차지해 글 목록이 화면 밖에 있고, 홈에서는 부스트한 글이 원래 글과 부스트 카드 두 줄로 떠 한 줄로 좁히지 못한다 (해 본 것: 20261207173518668-프로필-부스트한글-1.json · 20261207173605663-프로필-부스트한글-2.json · 20261207173635023-프로필-부스트한글-3.json · 부스트한 글을 만든 뒤 두 번째 사용자 프로필을 열어 한 번 밀고 글 검색 3번)',
  params: z.object({}),
  expected: null,
});

const UI_CARD_025 = defineCase({
  tcId: 'MDA-UI-CARD-025',
  name: '[좋아요] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건', '일반 회원 로그인 상태; 일반 회원이 좋아요와 보관을 한 두 번째 사용자 공개 글'],
  held: '보류 — 3번 Fail(굴릴 목록이 화면에 없다: list) — 두 번째 사용자 프로필은 헤더가 화면을 다 차지해 글 목록이 화면 밖에 있고, 홈에서는 부스트한 글이 원래 글과 부스트 카드 두 줄로 떠 한 줄로 좁히지 못한다 (해 본 것: 20261207173518668-프로필-부스트한글-1.json · 20261207173605663-프로필-부스트한글-2.json · 20261207173635023-프로필-부스트한글-3.json · 부스트한 글을 만든 뒤 두 번째 사용자 프로필을 열어 한 번 밀고 글 검색 3번)',
  params: z.object({}),
  expected: null,
});

const UI_CARD_022 = defineCase({
  tcId: 'MDA-UI-CARD-022',
  name: '[부스트] 시트에 "오직 팔로워만 이 게시물을 인용할 수 있습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: [
    '일반 회원 로그인 상태; 두 번째 사용자가 인용 범위 [팔로워만]으로 게시한 공개 글; 일반 회원이 두 번째 사용자를 팔로우하지 않는 상태',
    '일반 회원 로그인 상태; 시드 seoyeon_books 의 인용 불가 글',
  ],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_CARD_023 = defineCase({
  tcId: 'MDA-UI-CARD-023',
  name: '[부스트] 시트에 [인용 요청] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 의 인용 승인 필요 글'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_013 = defineCase({
  tcId: 'MDA-FN-CARD-013',
  name: '[홈] 화면 두 번째 사용자 공개 글의 [좋아요] 버튼 선택 시 [좋아요] 버튼이 선택 상태로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_014 = defineCase({
  tcId: 'MDA-FN-CARD-014',
  name: '[홈] 화면 좋아요한 글의 [좋아요] 버튼 선택 시 [좋아요] 버튼이 선택 해제 상태로 변경된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 좋아요한 두 번째 사용자 공개 글'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_011 = defineCase({
  tcId: 'MDA-FN-CARD-011',
  name: '[홈] 화면 두 번째 사용자 팔로워 공개 글의 [부스트] 버튼 선택 시 [부스트] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 팔로우하는 두 번째 사용자의 팔로워 공개 글 1건'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

const FN_CARD_012 = defineCase({
  tcId: 'MDA-FN-CARD-012',
  name: '[글 상세] 화면 개인 멘션 글의 [부스트] 버튼 선택 시 [부스트] 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 일반 회원에게 보낸 개인 멘션 1건'],
  techniques: ['동등 분할'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-038',
  name: '남의 글에서 부스트 · 좋아요 시트를 열어 보고 좋아요를 켰다 끈 뒤 부스트가 막힌 글을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_022, UI_CARD_023, FN_CARD_013, FN_CARD_014, FN_CARD_011, FN_CARD_012, UI_CARD_021, UI_CARD_024, UI_CARD_025],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 시트 = new 부스트시트(driver);
  const 메뉴 = new 글메뉴(driver);
  const 공개글 = 'QA MDA-TP-038 공개';
  const 반응글 = 'QA MDA-TP-038 반응함';
  const 팔로워글 = 'QA MDA-TP-038 팔로워 공개';
  const 멘션글 = 'QA MDA-TP-038 멘션';
  const 팔로워인용글 = 'QA MDA-TP-038 팔로워만 인용';
  const 둘째이름 = 사용자명(둘째.아이디);
  const 프로필 = new 프로필화면(driver);
  let 반응글번호 = '';
  let 공개글번호 = '';
  const 숫자 = (글: string): number => Number(글.replace(/[^0-9]/g, '') || '0');

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-038 글 삭제(일반 회원의 부스트 · 좋아요 · 보관도 같이 사라진다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-038');
  });

  await test.step('홈 화면 진입', async () => {
    await 팔로우하기(회원, 사용자명(둘째.아이디));
    공개글번호 = await 글올리기(둘째, 공개글);
    반응글번호 = await 글올리기(둘째, 반응글);
    await 글반응하기(회원, 반응글번호, '부스트');
    await 글반응하기(회원, 반응글번호, '좋아요');
    await 글반응하기(회원, 반응글번호, '북마크');
    await 홈에들어가기(driver);
  });

  await test.case(UI_CARD_022, async () => {
    await test.step('인용 범위가 팔로워만인 글의 [부스트] 버튼 선택', async () => {
      await 팔로우하기(회원, 둘째이름, false);
      await 인용범위글게시(둘째, 팔로워인용글, 'followers');
      await 사람프로필로(driver, 둘째이름);
      await 프로필.필터머리까지굴리기();
      const 프로필글까지새로고침 = async (): Promise<void> => {
        await 프로필.당겨새로고침();
        await 프로필.필터머리까지굴리기();
      };
      await verify('[프로필] 화면에 인용 범위가 팔로워만인 글이 표시된다', await 목록에글자보일때까지(driver, 팔로워인용글, 프로필글까지새로고침), true, { blocker: true });
      await 홈.버튼누르기(팔로워인용글, '부스트');
      await verify('[부스트] 시트에 "오직 팔로워만 이 게시물을 인용할 수 있습니다." 문구가 노출된다', (await 시트.시트글자들()).includes('오직 팔로워만 이 게시물을 인용할 수 있습니다.'), true);
      await 시트.닫기();
    });
    await test.step('시드 seoyeon_books 인용 불가 글의 [부스트] 버튼 선택', async () => {
      const 불가글 = (await 인용상태글찾기(회원, 'seoyeon_books', 'denied')).앞글자;
      await 사람프로필로(driver, 'seoyeon_books');
      await 목록글자있나(driver, 불가글, 'list', 12);
      await 홈.버튼누르기(불가글, '부스트');
      await verify('[부스트] 시트에 "You are not allowed to quote this post" 문구가 노출된다', (await 시트.시트글자들()).includes('You are not allowed to quote this post'), true);
      await 시트.닫기();
    });
  });

  await test.case(UI_CARD_023, async () => {
    await test.step('시드 minjun_dev 인용 승인 필요 글의 [부스트] 버튼 선택', async () => {
      await 팔로우하기(회원, 둘째이름);
      const 승인글 = (await 인용상태원글찾기(회원, 'minjun_dev', 'manual')).앞글자;
      await 사람프로필로(driver, 'minjun_dev');
      await verify('[프로필] 화면에 인용 승인 필요 글이 표시된다', await 목록글자있나(driver, 승인글, 'list', 12), true, { blocker: true });
      await 홈.버튼누르기(승인글, '부스트');
      await verify('[부스트] 시트에 [인용 요청] 항목이 노출된다', await 시트.항목보이나('인용 요청'), true);
      await verify('[부스트] 시트에 "작성자가 수동으로 검토할 것입니다." 문구가 노출된다', (await 시트.시트글자들()).includes('작성자가 수동으로 검토할 것입니다.'), true);
      await 시트.닫기();
    });
  });

  await test.case(FN_CARD_013, async () => {
    await test.step('두 번째 사용자 공개 글의 [좋아요] 버튼 선택', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면에 두 번째 사용자 공개 글이 표시된다', await 목록에글자보일때까지(driver, 공개글, () => 홈.당겨서새로고침()), true, { blocker: true });
      const 전 = 숫자(await 홈.반응수읽기(공개글, '좋아요'));
      await 홈.버튼누르기(공개글, '좋아요');
      await verify('[좋아요] 버튼이 선택 상태로 변경된다', await 홈.버튼선택됐나(공개글, '좋아요'), true);
      await verify('좋아요 수가 1 늘어 표시된다', 숫자(await 홈.반응수읽기(공개글, '좋아요')), 전 + 1);
    });
  });

  await test.case(FN_CARD_014, async () => {
    await test.step('좋아요한 글의 [좋아요] 버튼 선택', async () => {
      await 글반응하기(회원, 공개글번호, '좋아요');
      await 홈으로(driver);
      await 목록에글자보일때까지(driver, 공개글, () => 홈.당겨서새로고침());
      await verify('[홈] 화면에 좋아요한 글이 표시된다', await 홈.버튼선택됐나(공개글, '좋아요'), true, { blocker: true });
      const 전 = 숫자(await 홈.반응수읽기(공개글, '좋아요'));
      await 홈.버튼누르기(공개글, '좋아요');
      await verify('[좋아요] 버튼이 선택 해제 상태로 변경된다', await 홈.버튼선택됐나(공개글, '좋아요'), false);
      await verify('좋아요 수가 1 줄어 표시된다', 숫자(await 홈.반응수읽기(공개글, '좋아요')), 전 - 1);
    });
  });

  await test.case(FN_CARD_011, async () => {
    await test.step('두 번째 사용자 팔로워 공개 글의 [부스트] 버튼 선택', async () => {
      await 글올리기(둘째, 팔로워글, { 공개범위: 'private' });
      await 홈으로(driver);
      await verify('[홈] 화면에 두 번째 사용자 팔로워 공개 글이 표시된다', await 목록에글자보일때까지(driver, 팔로워글, () => 홈.당겨서새로고침()), true, { blocker: true });
      await 홈.버튼누르기(팔로워글, '부스트');
      await verify('[부스트] 버튼이 비활성화된다', await 홈.버튼켜졌나(팔로워글, '부스트'), false);
    });
  });

  await test.case(FN_CARD_012, async () => {
    await test.step('개인 멘션 글의 [부스트] 버튼 선택', async () => {
      await 글올리기(둘째, `@${사용자명(회원.아이디)} ${멘션글}`, { 공개범위: 'direct' });
      await 홈으로(driver);
      const 알림 = new 알림화면(driver);
      await 알림.열기();
      await 목록에글자보일때까지(driver, 멘션글, () => 알림.당겨서새로고침());
      await 알림.알림줄누르기(멘션글);
      const 상세 = new 글상세화면(driver);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.부스트누르기(멘션글);
      await verify('[부스트] 버튼이 비활성화된다', await 상세.부스트켜졌나(멘션글), false);
    });
  });

  await test.case(UI_CARD_021, async () => {
    await test.step('두 번째 사용자 공개 글의 [부스트] 버튼 선택', async () => {
      await 홈으로(driver);
      await 목록에글자보일때까지(driver, 공개글, () => 홈.당겨서새로고침());
      await 홈.버튼누르기(공개글, '부스트');
      await verify('[부스트 시트] 화면이 노출된다', await 시트.떴나(), true, { blocker: true });
      await verify('[부스트] 시트에 [부스트] 항목이 노출된다', await 시트.항목보이나('부스트'), true);
      await verify('[부스트] 시트에 [인용하기] 항목이 노출된다', await 시트.항목보이나('인용하기'), true);
      await 시트.닫기();
    });
    await test.step('부스트한 글의 [부스트] 버튼 선택', async () => {
      await 사람프로필로(driver, 둘째이름);
      await 목록에글자보일때까지(driver, 반응글, () => 프로필.당겨새로고침());
      await 홈.버튼누르기(반응글, '부스트');
      await verify('[부스트] 시트에 [부스트 실행 취소] 항목이 노출된다', await 시트.항목보이나('부스트 실행 취소', 10_000), true);
      await 시트.닫기();
    });
  });

  await test.case(UI_CARD_024, async () => {
    await test.step('두 번째 사용자 공개 글의 [부스트] 버튼 길게 선택', async () => {
      await 홈으로(driver);
      await 목록에글자보일때까지(driver, 공개글, () => 홈.당겨서새로고침());
      await 홈.버튼길게누르기(공개글, '부스트');
      await verify('[부스트 시트] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('[부스트] 항목이 노출된다', await 메뉴.항목보이나('부스트'), true);
      await verify('[부스터 보기] 항목이 노출된다', await 메뉴.항목보이나('부스터 보기'), true);
      await 메뉴.닫기();
    });
    await test.step('부스트한 글의 [부스트] 버튼 길게 선택', async () => {
      await 사람프로필로(driver, 둘째이름);
      await 목록에글자보일때까지(driver, 반응글, () => 프로필.당겨새로고침());
      await 홈.버튼길게누르기(반응글, '부스트');
      await verify('[부스트 실행 취소] 항목이 노출된다', await 메뉴.항목보이나('부스트 실행 취소'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_CARD_025, async () => {
    await test.step('두 번째 사용자 공개 글의 [좋아요] 버튼 길게 선택', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면에 두 번째 사용자 공개 글이 표시된다', await 목록에글자보일때까지(driver, 공개글, () => 홈.당겨서새로고침()), true, { blocker: true });
      await 홈.버튼길게누르기(공개글, '좋아요');
      await verify('[좋아요] 항목이 노출된다', await 메뉴.항목보이나('좋아요'), true);
      await verify('[보관] 항목이 노출된다', await 메뉴.항목보이나('보관'), true);
      await verify('[즐겨찾기 보기] 항목이 노출된다', await 메뉴.항목보이나('즐겨찾기 보기'), true);
      await 메뉴.닫기();
    });
    await test.step('좋아요와 보관을 한 글의 [좋아요] 버튼 길게 선택', async () => {
      await 사람프로필로(driver, 둘째이름);
      await 목록에글자보일때까지(driver, 반응글, () => 프로필.당겨새로고침());
      await 홈.버튼길게누르기(반응글, '좋아요');
      await verify('[즐겨찾기 실행 취소] 항목이 노출된다', await 메뉴.항목보이나('즐겨찾기 실행 취소'), true);
      await verify('[북마크 삭제] 항목이 노출된다', await 메뉴.항목보이나('북마크 삭제'), true);
      await 메뉴.닫기();
    });
  });
});
