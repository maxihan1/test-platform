import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 목록안글자포함, 사용자명 } from './helpers/app.helper.js';
import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, type 남의글, 내글비우기, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 투표글게시 } from './helpers/poll.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

type 받은글 = 남의글 & {
  visibility?: string;
  reblogged?: boolean;
  favourited?: boolean;
  bookmarked?: boolean;
  poll?: { expires_at?: string | null; expired?: boolean; multiple?: boolean } | null;
};

const UI_CARD_047 = defineCase({
  tcId: 'MDA-UI-CARD-047',
  name: '[부스트] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자의 공개 글 1건', '일반 회원이 부스트한 두 번째 사용자 공개 글'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_CARD_048 = defineCase({
  tcId: 'MDA-UI-CARD-048',
  name: '[좋아요] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자의 공개 글 1건', '일반 회원이 좋아요와 보관을 한 두 번째 사용자 공개 글'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_051 = defineCase({
  tcId: 'MDA-UI-CARD-051',
  name: '[보관] 항목이 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 사용자의 공개 글 1건', '일반 회원이 보관한 두 번째 사용자 공개 글'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-203',
  name: '두 번째 사용자 글에서 투표 카드를 보고 부스트 · 좋아요 · 더보기 메뉴를 연다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_047, UI_CARD_048, UI_CARD_051],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 홈 = new 홈화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 아래표시글 = 'QA MDA-TP-203 투표 아래 표시';
  const 삼십분투표 = 'QA MDA-TP-203 삼십분 투표';
  const 세시간투표 = 'QA MDA-TP-203 세시간 투표';
  const 사흘투표 = 'QA MDA-TP-203 사흘 투표';
  const 공개글 = 'QA MDA-TP-203 공개';
  const 부스트한글 = 'QA MDA-TP-203 부스트함';
  const 반응한글 = 'QA MDA-TP-203 좋아요 보관함';

  const 글번호: Record<string, string> = {};
  const 보이는글들 = async (이름: string): Promise<받은글[]> => (await 사람최근글(회원, 이름)) as 받은글[];
  const 둘째글 = async (본문: string): Promise<받은글 | undefined> => (await 보이는글들(둘째이름)).find((g) => g.id === 글번호[본문]);
  const 공개글있나 = async (): Promise<boolean> => (await 둘째글(공개글))?.visibility === 'public';
  const 둘째글카드로 = async (본문: string): Promise<boolean> => {
    const 번호 = 글번호[본문];
    if (번호 === undefined) throw new Error(`"${본문}" 글 번호를 모른다 — 홈 화면 진입 단계에서 올린 글이 아니다`);
    await 글주소로상세열기(driver, 글주소만들기(둘째이름, 번호));
    return 뜰때까지(driver, 목록안글자포함(본문), 10_000);
  };
  const 메뉴항목들 = async (): Promise<string[]> => {
    const 앞 = await 메뉴.항목글자들();
    await 메뉴.굴려서항목찾기('브라우저에서 열기');
    return [...앞, ...(await 메뉴.항목글자들())];
  };

  await test.cleanup('두 번째 사용자가 올린 QA MDA-TP-203 글 삭제(일반 회원의 부스트 · 좋아요 · 보관도 같이 사라진다)', async () => {
    await 내글비우기(둘째, 'QA MDA-TP-203');
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(둘째, 아래표시글);
    글번호[삼십분투표] = await 투표글게시(둘째, 삼십분투표, ['가', '나'], 30 * 60);
    글번호[세시간투표] = await 투표글게시(둘째, 세시간투표, ['가', '나'], 3 * 60 * 60);
    글번호[사흘투표] = await 투표글게시(둘째, 사흘투표, ['가', '나'], 3 * 24 * 60 * 60);
    글번호[공개글] = await 글올리기(둘째, 공개글);
    const 부스트번호 = await 글올리기(둘째, 부스트한글);
    const 반응번호 = await 글올리기(둘째, 반응한글);
    글번호[부스트한글] = 부스트번호;
    글번호[반응한글] = 반응번호;
    await 글반응하기(회원, 부스트번호, '부스트');
    await 글반응하기(회원, 반응번호, '좋아요');
    await 글반응하기(회원, 반응번호, '북마크');
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(UI_CARD_047, async () => {
    await test.step('두 번째 사용자 공개 글의 [부스트] 버튼 길게 선택', async () => {
      await verify('두 번째 사용자의 공개 글 1건', await 공개글있나(), true, { blocker: true });
      await verify('일반 회원이 부스트한 두 번째 사용자 공개 글', (await 둘째글(부스트한글))?.reblogged, true, { blocker: true });
      await verify('[글 상세] 화면에 두 번째 사용자 공개 글이 표시된다', await 둘째글카드로(공개글), true, { blocker: true });
      await 홈.버튼길게누르기(공개글, '부스트');
      await verify('[부스트] 항목이 노출된다', await 메뉴.항목보이나('부스트'), true);
      await verify('[부스터 보기] 항목이 노출된다', await 메뉴.항목보이나('부스터 보기'), true);
      await 메뉴.닫기();
    });
    await test.step('부스트한 글의 [부스트] 버튼 길게 선택', async () => {
      await 둘째글카드로(부스트한글);
      await 홈.버튼길게누르기(부스트한글, '부스트');
      await verify('[부스트 실행 취소] 항목이 노출된다', await 메뉴.항목보이나('부스트 실행 취소'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_CARD_048, async () => {
    await test.step('두 번째 사용자 공개 글의 [좋아요] 버튼 길게 선택', async () => {
      await verify('두 번째 사용자의 공개 글 1건', await 공개글있나(), true, { blocker: true });
      const 반응글 = await 둘째글(반응한글);
      await verify('일반 회원이 좋아요와 보관을 한 두 번째 사용자 공개 글', 반응글?.favourited === true && 반응글.bookmarked === true, true, { blocker: true });
      await verify('[글 상세] 화면에 두 번째 사용자 공개 글이 표시된다', await 둘째글카드로(공개글), true, { blocker: true });
      await 홈.버튼길게누르기(공개글, '좋아요');
      await verify('[좋아요] 항목이 노출된다', await 메뉴.항목보이나('좋아요'), true);
      await verify('[보관] 항목이 노출된다', await 메뉴.항목보이나('보관'), true);
      await verify('[즐겨찾기 보기] 항목이 노출된다', await 메뉴.항목보이나('즐겨찾기 보기'), true);
      await 메뉴.닫기();
    });
    await test.step('좋아요와 보관을 한 글의 [좋아요] 버튼 길게 선택', async () => {
      await 둘째글카드로(반응한글);
      await 홈.버튼길게누르기(반응한글, '좋아요');
      await verify('[즐겨찾기 실행 취소] 항목이 노출된다', await 메뉴.항목보이나('즐겨찾기 실행 취소'), true);
      await verify('[북마크 삭제] 항목이 노출된다', await 메뉴.항목보이나('북마크 삭제'), true);
      await 메뉴.닫기();
    });
  });

  await test.case(UI_CARD_051, async () => {
    await test.step('두 번째 사용자 공개 글의 [추가 옵션] 버튼 선택', async () => {
      await verify('두 번째 사용자의 공개 글 1건', await 공개글있나(), true, { blocker: true });
      await verify('일반 회원이 보관한 두 번째 사용자 공개 글', (await 둘째글(반응한글))?.bookmarked, true, { blocker: true });
      await verify('[글 상세] 화면에 두 번째 사용자 공개 글이 표시된다', await 둘째글카드로(공개글), true, { blocker: true });
      await 홈.추가옵션누르기(공개글);
      const 항목들 = await 메뉴항목들();
      await verify('[보관] 항목이 노출된다', 항목들.includes('보관'), true);
      await verify('[공유] 항목이 노출된다', 항목들.includes('공유'), true);
      await verify('[브라우저에서 열기] 항목이 노출된다', 항목들.includes('브라우저에서 열기'), true);
      await verify('링크 복사 항목이 노출된다', 항목들.some((글) => /링크.*복사|복사.*링크/.test(글)), true);
      await 메뉴.닫기();
    });
    await test.step('보관한 글의 [추가 옵션] 버튼 선택', async () => {
      await 둘째글카드로(반응한글);
      await 홈.추가옵션누르기(반응한글);
      await verify('[북마크 삭제] 항목이 노출된다', (await 메뉴항목들()).includes('북마크 삭제'), true);
      await 메뉴.닫기();
    });
  });
});
