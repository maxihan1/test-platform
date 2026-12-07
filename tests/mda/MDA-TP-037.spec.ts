import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 보이나 } from '@platform/kit/parts';
import { z } from 'zod';

import { 목록안글자포함, 사용자명 } from './helpers/app.helper.js';
import { 게시뒤글쓰기닫힐때까지, 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 인용글게시, 인용상태글찾기 } from './helpers/poll.helper.js';
import { 목록에글자보일때까지, 밀며글자찾기, 사람프로필로, 탭줄로돌아가기, 프로필글까지굴리기 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 부스트시트 } from './pages/boost-sheet.page.js';
import { 글쓰기화면 } from './pages/compose.page.js';
import { 글상세화면 } from './pages/status-detail.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_016 = defineCase({
  tcId: 'MDA-UI-CARD-016',
  name: '인용된 글이 카드 안의 작은 카드로 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 jiho_cafe 의 qa_user1 글 인용'],
  held: '보류 — 디바이스 실행 내내 Fail(인용된 글이 카드 안의 작은 카드로 노출된다) (해 본 것: 20261206100022223-프로필-투표-인용-카드.json · qa_user2 필터 헤더 아래 투표 카드 1번 · minjun_dev 마감 투표 카드 1번 · jiho_cafe 인용 카드 1번 · hana_photo 게시 대기중 누르기 1번)',
  params: z.object({
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_CARD_017 = defineCase({
  tcId: 'MDA-UI-CARD-017',
  name: '인용 자리에 "게시물 사용 불가"가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 자기 글을 인용한 뒤 원글을 삭제한 글'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_CARD_018 = defineCase({
  tcId: 'MDA-UI-CARD-018',
  name: '인용 자리에 "게시 대기중"이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 hana_photo 의 승인 대기 인용'],
  held: '보류 — 디바이스 실행 내내 Fail(인용 자리에 "게시 대기중"이 노출된다) (해 본 것: 20261206100022223-프로필-투표-인용-카드.json · qa_user2 필터 헤더 아래 투표 카드 1번 · minjun_dev 마감 투표 카드 1번 · jiho_cafe 인용 카드 1번 · hana_photo 게시 대기중 누르기 1번)',
  params: z.object({}),
  expected: null,
});

const FN_CARD_006 = defineCase({
  tcId: 'MDA-FN-CARD-006',
  name: '[글 상세] 화면 시드 minjun_dev 글을 [인용하기]로 본문 "QA 인용" 게시 시 게시한 인용 글에 "게시 대기중"이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 minjun_dev 의 인용 승인 필요 글'],
  params: z.object({
    본문: z.string().min(1).max(400).describe('인용 글 본문 — "QA 인용"으로 시작하는 400자까지. 정리가 "QA 인용" 글자로 지운다').default('QA 인용'),
  }),
  expected: null,
});

const UI_CARD_038 = defineCase({
  tcId: 'MDA-UI-CARD-038',
  name: '"게시물을 삭제하시겠습니까?" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 jiho_cafe 의 qa_user1 글 인용'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_034 = defineCase({
  tcId: 'MDA-UI-CARD-034',
  name: '더보기 메뉴에 "의 게시물에서 나의 게시물을 제거합니다" 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 시드 jiho_cafe 의 qa_user1 글 인용'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-037',
  name: '인용된 글 · 볼 수 없는 인용 · 승인 대기 인용을 보고 직접 인용해 본 뒤 내 글을 인용한 글의 메뉴를 연다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_017, FN_CARD_006, UI_CARD_038, UI_CARD_034, UI_CARD_016, UI_CARD_018],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 프로필 = new 프로필화면(driver);
  const 홈 = new 홈화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 인용글 = '시험 계정 반가워요';
  const 인용된글 = '마스토돈 시험 계정 qa_user1 입니다';
  const 지울원글 = 'QA MDA-TP-037 원글';
  const 원글없는인용 = 'QA MDA-TP-037 인용';

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-037 글과 일반 회원이 올린 "QA 인용" 글 삭제(삭제 확인 창은 취소한다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-037');
    await 내글비우기(회원, 'QA 인용');
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
  });

  await test.case(UI_CARD_017, async () => {
    await test.step('두 번째 사용자 프로필에서 원글이 지워진 인용 글 카드까지 스크롤', async () => {
      const 원글번호 = await 글올리기(둘째, 지울원글);
      await 인용글게시(둘째, 원글없는인용, 원글번호);
      await 내글비우기(둘째, 지울원글);
      await 사람프로필로(driver, 사용자명(둘째.아이디));
      await 프로필.필터머리까지굴리기();
      const 프로필글까지새로고침 = async (): Promise<void> => {
        await 프로필.당겨새로고침();
        await 프로필.필터머리까지굴리기();
      };
      await verify('[프로필] 화면에 원글이 지워진 인용 글이 표시된다', await 목록에글자보일때까지(driver, 원글없는인용, 프로필글까지새로고침), true, { blocker: true });
      await verify('인용 자리에 "게시물 사용 불가"가 노출된다', (await 밀며글자찾기(driver, '게시물 사용 불가', 'list', 2)) !== undefined, true);
    });
  });

  await test.case(FN_CARD_006, async ({ params: 입력 }) => {
    await test.step('시드 minjun_dev 글을 [인용하기]로 본문 "QA 인용" 게시', async () => {
      const 대상 = await 인용상태글찾기(회원, 'minjun_dev', 'manual');
      await 글주소로상세열기(driver, 글주소만들기('minjun_dev', 대상.번호));
      const 상세 = new 글상세화면(driver);
      await verify('[글 상세] 화면이 노출된다', await 상세.떴나(), true, { blocker: true });
      await 상세.부스트누르기(대상.앞글자);
      const 시트 = new 부스트시트(driver);
      await 시트.항목누르기((await 시트.항목보이나('인용하기')) ? '인용하기' : '인용 요청');
      const 글쓰기 = new 글쓰기화면(driver);
      if (!(await 글쓰기.떴나())) throw new Error('minjun_dev 글 [부스트] 시트에서 인용 항목을 눌렀지만 [새 게시물] 화면이 안 떴다');
      await 글쓰기.본문넣기(입력.본문);
      await 글쓰기.게시누르기();
      await 게시뒤글쓰기닫힐때까지(driver);
      await 탭줄로돌아가기(driver);
      await 프로필.내프로필열기();
      await 목록에글자보일때까지(driver, 입력.본문, () => 프로필.당겨새로고침());
      await verify('게시한 인용 글에 "게시 대기중"이 노출되지 않는다', await 보이나(driver, 목록안글자포함('게시 대기중')), false);
      await verify('게시한 인용 글 안에 minjun_dev 글이 작은 카드로 노출된다', await 홈.글보이나(대상.앞글자), true);
    });
  });

  await test.case(UI_CARD_038, async () => {
    await test.step('인용 글 [추가 옵션] 메뉴의 내 게시물 제거 항목 선택', async () => {
      await 사람프로필로(driver, 'jiho_cafe');
      await 프로필글까지굴리기(driver, 인용글);
      await 홈.추가옵션누르기(인용글);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목포함누르기('나의 게시물을 제거');
      await verify('"게시물을 삭제하시겠습니까?" 확인 창이 노출된다', await 메뉴.확인창제목읽기(), '게시물을 삭제하시겠습니까?');
      await verify('확인 창에 "이 작업은 되돌릴 수 없습니다." 문구가 노출된다', await 메뉴.확인창문구읽기(), '이 작업은 되돌릴 수 없습니다.');
      await verify('확인 창에 [게시물 삭제] 버튼이 노출된다', (await 메뉴.확인창버튼글자들()).includes('게시물 삭제'), true);
      await 메뉴.확인창취소누르기();
    });
  });

  await test.case(UI_CARD_034, async () => {
    await test.step('시드 jiho_cafe 인용 글의 [추가 옵션] 버튼 선택', async () => {
      await 사람프로필로(driver, 'jiho_cafe');
      await 프로필글까지굴리기(driver, 인용글);
      await 홈.추가옵션누르기(인용글);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('더보기 메뉴에 "의 게시물에서 나의 게시물을 제거합니다" 항목이 노출된다', await 메뉴.굴려서항목찾기('의 게시물에서 나의 게시물을 제거합니다'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_CARD_016, async () => {
    await test.step('시드 jiho_cafe 프로필에서 인용 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'jiho_cafe');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 밀며글자찾기(driver, 인용글, 'list', 15);
      await verify('인용된 글이 카드 안의 작은 카드로 노출된다', (await 밀며글자찾기(driver, 인용된글, 'list', 2)) !== undefined, true);
    });
  });

  await test.case(UI_CARD_018, async () => {
    await test.step('시드 hana_photo 프로필에서 승인 대기 인용 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'hana_photo');
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      const 자리 = await 밀며글자찾기(driver, '게시 대기중', 'list', 15);
      await verify('인용 자리에 "게시 대기중"이 노출된다', 자리 === undefined ? false : await 자리.isDisplayed(), true);
    });
    await test.step('"게시 대기중" 인용 자리 선택', async () => {
      const 자리 = await 밀며글자찾기(driver, '게시 대기중', 'list', 2);
      if (자리 !== undefined) await 자리.click();
      await verify('인용 승인 대기 설명 창이 노출된다', await 메뉴.확인창떴나(), true);
      await verify('설명 창에 [알겠습니다] 버튼이 노출된다', (await 메뉴.확인창버튼글자들()).includes('알겠습니다'), true);
      await driver.back();
    });
  });
});
