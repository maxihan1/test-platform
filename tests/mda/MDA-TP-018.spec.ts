import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 글읽기, 목록안글자, 사용자명 } from './helpers/app.helper.js';
import { 게시뒤글쓰기닫힐때까지, 글주소로상세열기, 글주소만들기, 내글상세열기, 목록에글자포함보이나, 새게시물새로열기 } from './helpers/compose.helper.js';
import { 마지막수정누르기, 마지막수정보이나, 수정내역떴나 } from './helpers/post-history.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, 내글비우기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 제목줄 } from './helpers/system.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 팔로우목록화면 } from './pages/follow-list.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';

const UI_THREAD_001 = defineCase({
  tcId: 'MDA-UI-THREAD-001',
  name: '글 상세 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 홈 탭에 시드 daily_woo 글 표시 상태'],
  held: '보류 — 디바이스 실행 내내 Fail(「걷기 기록. 오늘도 동네를」가 든 요소를 굴려도 찾지 못했다) (해 본 것: 20261206095904040-홈-배지-글상세.json · 알림 연 뒤 홈 새로고침해 배지 보기 2번(멘션 글 없이) · daily_woo 글 눌러 상세 열기 1번 · 상세 당겨 새로고침 1번(새 답글 없이))',
  params: z.object({}),
  expected: null,
});

const UI_THREAD_006 = defineCase({
  tcId: 'MDA-UI-THREAD-006',
  name: '확장 푸터에 "0 인용함" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 인용 0건인 일반 회원 글 1건'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_005 = defineCase({
  tcId: 'MDA-UI-THREAD-005',
  name: '확장 푸터에 작성 시간이 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 수정된 글', '일반 회원 로그인 상태; 일반 회원이 앱에서 게시한 수정 안 한 글 1건'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    홈글: z.string().min(1).describe('홈 탭에서 누를 시드 daily_woo 글 본문 일부 — 일반 회원이 팔로우한 계정의 글').default('걷기 기록. 오늘도 동네를'),
    지호글: z.string().min(1).describe('시드 jiho_cafe 글 본문 일부 — 공개 글').default('단풍 보러 가고 싶다'),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    수정글: z.string().min(1).describe('시드 minjun_dev 수정된 글 본문 일부 — 한 번 수정한 글').default('테스트 자동화 도구 비교글'),
    인용된내글: z.string().min(1).describe('시드 jiho_cafe 가 인용한 일반 회원 글 본문 일부').default('마스토돈 시험 계정'),
    글타래첫글: z.string().min(1).describe('시드 seoyeon_books 글타래 1/3 글 본문 일부').default('이번 달 읽은 책 정리 글타래'),
    글타래둘째글: z.string().min(1).describe('시드 seoyeon_books 글타래 2/3 글 본문 일부').default('첫 번째는 장편소설'),
    글타래셋째글: z.string().min(1).describe('시드 seoyeon_books 글타래 3/3 글 본문 일부').default('두 번째는 에세이'),
  }),
  expected: null,
});

const UI_THREAD_007 = defineCase({
  tcId: 'MDA-UI-THREAD-007',
  name: '좋아요한 사람 목록 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 좋아요한 일반 회원 글 1건; 그 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_008 = defineCase({
  tcId: 'MDA-UI-THREAD-008',
  name: '부스트한 사람 목록 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 부스트한 일반 회원 글 1건; 그 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_009 = defineCase({
  tcId: 'MDA-UI-THREAD-009',
  name: '인용 글 목록 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 jiho_cafe 가 인용한 일반 회원 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_010 = defineCase({
  tcId: 'MDA-UI-THREAD-010',
  name: '[수정 내역] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 수정된 글 상세 화면'],
  params: z.object({}),
  expected: null,
});

const FN_THREAD_001 = defineCase({
  tcId: 'MDA-FN-THREAD-001',
  name: '[글 상세] 화면 글 상세 화면 아래로 당겨 새로고침 시 "More replies found" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원 글 1건 상세 화면; 상세 화면을 연 뒤 두 번째 사용자가 단 답글 1건'],
  held: '보류 — 디바이스 실행 내내 Fail("More replies found" 문구가 노출된다) (해 본 것: 20261206095904040-홈-배지-글상세.json · 알림 연 뒤 홈 새로고침해 배지 보기 2번(멘션 글 없이) · daily_woo 글 눌러 상세 열기 1번 · 상세 당겨 새로고침 1번(새 답글 없이))',
  params: z.object({}),
  expected: null,
});

const UI_THREAD_002 = defineCase({
  tcId: 'MDA-UI-THREAD-002',
  name: '작성자 표시 이름 뒤에 "님의 게시물"이 붙은 제목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 jiho_cafe 글'],
  params: z.object({}),
  expected: null,
});

const UI_THREAD_003 = defineCase({
  tcId: 'MDA-UI-THREAD-003',
  name: '앞선 글이 선택한 글 위에 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 seoyeon_books 글타래 3개'],
  held: '보류 — 글 사이 답글 선은 그림으로만 그려져 화면 요소로 읽히지 않는다 (해 본 것: 20261205105814414-글타래상세.json · 글타래 검색 1번)',
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-018',
  name: '글 상세 — 글을 열어 스레드와 확장 푸터를 보고 좋아요 · 부스트 · 인용 목록으로 넘어가 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_THREAD_005, UI_THREAD_006, UI_THREAD_007, UI_THREAD_008, UI_THREAD_009, UI_THREAD_010, UI_THREAD_002, UI_THREAD_001, FN_THREAD_001, UI_THREAD_003],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 두번째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 상세 = new 글상세화면(driver);
  const 글쓰기 = new 글쓰기화면(driver);
  const 사람목록 = new 팔로우목록화면(driver);
  const 내글 = 'QA MDA-TP-018 인용 없는 내 글';
  let 지호글주소 = '';
  let 수정글주소 = '';
  let 인용된내글주소 = '';
  let 글타래주소 = '';

  await test.cleanup('올린 내 글과 두 번째 사용자 답글 삭제', async () => {
    await 내글비우기(회원, 'QA MDA-TP-018');
    await 내글비우기(두번째, 'QA MDA-TP-018');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    지호글주소 = 글주소만들기('jiho_cafe', await 사람글찾기(회원, 'jiho_cafe', params.지호글));
    수정글주소 = 글주소만들기('minjun_dev', await 사람글찾기(회원, 'minjun_dev', params.수정글));
    인용된내글주소 = 글주소만들기(사용자명(회원.아이디), await 사람글찾기(회원, 사용자명(회원.아이디), params.인용된내글));
    글타래주소 = 글주소만들기('seoyeon_books', await 사람글찾기(회원, 'seoyeon_books', params.글타래둘째글));
    await 글올리기(회원, 내글);
  });

  await test.case(UI_THREAD_005, async () => {
    await test.step('시드 minjun_dev 수정된 글 상세 진입', async () => {
      await 글주소로상세열기(driver, 수정글주소);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await verify('확장 푸터에 작성 시간이 표시된다', (await 상세.푸터읽기('시간')) !== '', true);
      await verify('확장 푸터에 작성 날짜가 표시된다', (await 상세.푸터읽기('날짜')) !== '', true);
      await verify('확장 푸터에 "개의 좋아요" 문구가 노출된다', (await 상세.푸터읽기('좋아요')).includes('개의 좋아요'), true);
      await verify('확장 푸터에 "님이 부스트했습니다" 문구가 노출된다', (await 상세.푸터읽기('부스트')).includes('님이 부스트했습니다'), true);
      await verify('확장 푸터에 "인용함" 문구가 노출된다', (await 상세.푸터읽기('인용')).includes('인용함'), true);
      await verify('확장 푸터에 "마지막 수정:" 문구가 노출된다', await 마지막수정보이나(driver), true);
    });
    await test.step('앱에서 게시한 내 글 상세 진입', async () => {
      await 새게시물새로열기(driver);
      await 글쓰기.본문넣기('QA MDA-TP-018 앱에서 게시한 글');
      await 글쓰기.게시누르기();
      await 게시뒤글쓰기닫힐때까지(driver);
      await 내글상세열기(driver, 'QA MDA-TP-018 앱에서 게시한 글');
      await verify('확장 푸터에 앱 이름이 표시된다', (await 상세.푸터읽기('앱이름')) !== '', true);
      await verify('확장 푸터에 "마지막 수정:" 문구가 노출되지 않는다', await 마지막수정보이나(driver, 5_000), false);
    });
  });

  await test.case(UI_THREAD_006, async () => {
    await test.step('인용 0건인 내 글 상세 진입', async () => {
      await 내글상세열기(driver, 내글);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await verify('확장 푸터에 "0 인용함" 문구가 노출된다', await 상세.푸터읽기('인용'), '0 인용함');
    });
  });

  await test.case(UI_THREAD_007, async () => {
    await test.step('두 번째 사용자가 좋아요한 내 글 상세 진입', async () => {
      const 번호 = await 글올리기(회원, 'QA MDA-TP-018 좋아요 받은 글');
      await 글반응하기(두번째, 번호, '좋아요');
      await 내글상세열기(driver, 'QA MDA-TP-018 좋아요 받은 글');
    });
    await test.step('확장 푸터 "1개의 좋아요" 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.푸터누르기('좋아요');
      const 떴다 = await 사람목록.떴나();
      await verify('좋아요한 사람 목록 화면으로 이동한다', 떴다 && (await 사람목록.계정이름들()).some((이름) => 이름.includes(사용자명(두번째.아이디))), true);
    });
  });

  await test.case(UI_THREAD_008, async () => {
    await test.step('두 번째 사용자가 부스트한 내 글 상세 진입', async () => {
      const 번호 = await 글올리기(회원, 'QA MDA-TP-018 부스트 받은 글');
      await 글반응하기(두번째, 번호, '부스트');
      await 내글상세열기(driver, 'QA MDA-TP-018 부스트 받은 글');
    });
    await test.step('확장 푸터 "1 님이 부스트했습니다" 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.푸터누르기('부스트');
      const 떴다 = await 사람목록.떴나();
      await verify('부스트한 사람 목록 화면으로 이동한다', 떴다 && (await 사람목록.계정이름들()).some((이름) => 이름.includes(사용자명(두번째.아이디))), true);
    });
  });

  await test.case(UI_THREAD_009, async () => {
    await test.step('시드 jiho_cafe 가 인용한 내 글 상세 진입', async () => {
      await 글주소로상세열기(driver, 인용된내글주소);
    });
    await test.step('확장 푸터 "n 인용함" 선택', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.푸터누르기('인용');
      await verify('인용 글 목록 화면으로 이동한다', await 목록에글자포함보이나(driver, '@jiho_cafe', 15_000), true);
      await verify('"인용함"이 든 제목이 노출된다', (await 글읽기(driver, 제목줄())).includes('인용함'), true);
    });
  });

  await test.case(UI_THREAD_010, async () => {
    await test.step('시드 minjun_dev 수정된 글 상세 화면 진입', async () => {
      await 글주소로상세열기(driver, 수정글주소);
    });
    await test.step('확장 푸터 "마지막 수정:" 선택', async () => {
      await verify('[글 상세] 화면에 "마지막 수정:" 문구가 노출된다', await 마지막수정보이나(driver), true, { blocker: true });
      await 마지막수정누르기(driver);
      await verify('[수정 내역] 화면으로 이동한다', await 수정내역떴나(driver), true);
    });
  });

  await test.case(UI_THREAD_002, async () => {
    await test.step('시드 jiho_cafe 글 상세 진입', async () => {
      await 글주소로상세열기(driver, 지호글주소);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      const 제목 = await 상세.제목읽기();
      await verify('작성자 표시 이름 뒤에 "님의 게시물"이 붙은 제목이 노출된다', 제목.endsWith(' 님의 게시물') && 제목.length > ' 님의 게시물'.length, true);
    });
  });

  await test.case(UI_THREAD_001, async () => {
    await test.step('홈 탭 글 카드 본문 선택', async () => {
      await verify('[홈] 탭 화면이 노출된다', await 홈.떴나(), true, { blocker: true });
      await 홈.본문누르기(params.홈글);
      await verify('글 상세 화면으로 이동한다', await 상세.떴나(), true);
    });
  });

  await test.case(FN_THREAD_001, async () => {
    await test.step('답글을 받을 내 글 상세 진입 뒤 두 번째 사용자 답글 달기', async () => {
      const 번호 = await 글올리기(회원, 'QA MDA-TP-018 답글 받을 글');
      await 내글상세열기(driver, 'QA MDA-TP-018 답글 받을 글');
      await 글올리기(두번째, 'QA MDA-TP-018 새 답글', { 답글대상: 번호 });
    });
    await test.step('글 상세 화면 아래로 당겨 새로고침', async () => {
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.당겨새로고침();
      await verify('"More replies found" 문구가 노출된다', await 목록에글자포함보이나(driver, 'More replies found', 15_000), true);
      await verify('[표시] 버튼이 노출된다', await 뜰때까지(driver, 목록안글자('표시'), 10_000), true);
    });
  });

  await test.case(UI_THREAD_003, async () => {
    await test.step('글타래 둘째 글 상세 진입', async () => {
      await 글주소로상세열기(driver, 글타래주소);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      const 본문들 = await 상세.본문들읽기();
      const 자리 = (글자: string): number => 본문들.findIndex((본문) => 본문.includes(글자));
      await verify('앞선 글이 선택한 글 위에 표시된다', 자리(params.글타래첫글) >= 0 && 자리(params.글타래첫글) < 자리(params.글타래둘째글), true);
      await verify('답글이 선택한 글 아래에 표시된다', 자리(params.글타래셋째글) > 자리(params.글타래둘째글) && 자리(params.글타래둘째글) >= 0, true);
      await verify('글 사이에 답글 선이 표시된다', '답글 선은 화면 요소로 안 읽힘', '답글 선');
    });
  });
});
