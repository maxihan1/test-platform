import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 목록에글자보일때까지, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const UI_CARD_029 = defineCase({
  tcId: 'MDA-UI-CARD-029',
  name: '[인용 가능한 사용자 변경] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원의 공개 글 1건', '일반 회원 로그인 상태; 일반 회원의 제한적 공개 글 1건'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_CARD_035 = defineCase({
  tcId: 'MDA-UI-CARD-035',
  name: '"게시물 삭제" 확인 창이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원의 공개 글 1건; [게시물 삭제 전 묻기] 켜짐'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_031 = defineCase({
  tcId: 'MDA-UI-CARD-031',
  name: '링크 복사 항목에 한국어 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자의 공개 글 1건'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-040',
  name: '내 글 더보기 메뉴를 열어 항목을 보고 삭제 창은 취소한 뒤 고정했다가 푼다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_029, UI_CARD_035, UI_CARD_031],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 공개글 = 'QA MDA-TP-040 공개';
  const 고정글 = 'QA MDA-TP-040 고정';
  const 뮤트글 = 'QA MDA-TP-040 뮤트';
  const 제한글 = 'QA MDA-TP-040 제한적 공개';
  const 둘째글 = 'QA MDA-TP-040 둘째';
  const 보관글 = 'QA MDA-TP-040 보관';

  const 메뉴열기 = async (글자: string): Promise<void> => {
    await 홈으로(driver);
    await 목록에글자보일때까지(driver, 글자, () => 홈.당겨서새로고침());
    await 홈.추가옵션누르기(글자);
  };

  await test.cleanup('일반 회원 · 두 번째 사용자가 올린 QA MDA-TP-040 글 삭제(고정 · 대화 뮤트 · 보관도 같이 사라진다)', async () => {
    await 내글비우기(회원, 'QA MDA-TP-040');
    await 내글비우기(둘째, 'QA MDA-TP-040');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(회원, 고정글);
    await 글올리기(회원, 뮤트글);
    await 글올리기(회원, 제한글, { 공개범위: 'unlisted' });
    await 글올리기(둘째, 둘째글);
    const 보관번호 = await 글올리기(둘째, 보관글);
    await 글반응하기(회원, 보관번호, '북마크');
    await 글올리기(회원, 공개글);
    await 홈에들어가기(driver);
  });

  await test.case(UI_CARD_029, async () => {
    await test.step('내 공개 글 [추가 옵션] 메뉴 아래로 스크롤', async () => {
      await 메뉴열기(공개글);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await verify('[인용 가능한 사용자 변경] 항목이 노출된다', await 메뉴.굴려서항목찾기('인용 가능한 사용자 변경'), true);
      await 메뉴.닫기();
    });
    await test.step('내 제한적 공개 글의 [추가 옵션] 버튼 선택', async () => {
      await 메뉴열기(제한글);
      await verify('제한적 공개 글 메뉴에 [인용 가능한 사용자 변경] 항목이 노출된다', await 메뉴.굴려서항목찾기('인용 가능한 사용자 변경'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_CARD_035, async () => {
    await test.step('내 공개 글 [추가 옵션] 메뉴의 [삭제] 항목 선택', async () => {
      await 메뉴열기(공개글);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.항목누르기('삭제');
      await verify('"게시물 삭제" 확인 창이 노출된다', await 메뉴.확인창제목읽기(), '게시물 삭제');
      await verify('확인 창에 "정말로 이 게시물을 삭제하시겠습니까?" 문구가 노출된다', await 메뉴.확인창문구읽기(), '정말로 이 게시물을 삭제하시겠습니까?');
      const 버튼들 = await 메뉴.확인창버튼글자들();
      await verify('확인 창에 [삭제] 버튼이 노출된다', 버튼들.includes('삭제'), true);
      await verify('확인 창에 [취소] 버튼이 노출된다', 버튼들.includes('취소'), true);
      await 메뉴.확인창취소누르기();
    });
  });

  await test.case(UI_CARD_031, async () => {
    await test.step('두 번째 사용자 공개 글 [추가 옵션] 메뉴의 링크 복사 항목까지 스크롤', async () => {
      await 메뉴열기(둘째글);
      await verify('[더보기 메뉴] 화면이 노출된다', await 메뉴.떴나(), true, { blocker: true });
      await 메뉴.굴려서항목찾기('브라우저에서 열기');
      await verify('링크 복사 항목에 한국어 문구가 노출된다', (await 메뉴.항목글자들()).some((글) => /링크.*복사|복사.*링크/.test(글)), true);
      await 메뉴.닫기();
    });
  });
});
