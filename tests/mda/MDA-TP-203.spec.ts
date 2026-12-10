import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 굴려서찾았나, 목록안글자포함, 사용자명 } from './helpers/app.helper.js';
import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, type 남의글, 내글비우기, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 결과버튼글읽기, 결과버튼누르기, 투표글게시, 투표버튼켜졌나, 투표줄글읽기, 투표항목수 } from './helpers/poll.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 사람프로필로 } from './helpers/timeline.helper.js';
import { 부스트시트 } from './pages/boost-sheet.page.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

type 받은글 = 남의글 & {
  visibility?: string;
  reblogged?: boolean;
  favourited?: boolean;
  bookmarked?: boolean;
  poll?: { expires_at?: string | null; expired?: boolean; multiple?: boolean } | null;
};

const UI_CARD_043 = defineCase({
  tcId: 'MDA-UI-CARD-043',
  held: '보류 — 남은 Fail(프로필 타임라인 헤더(filter_title)까지 굴렸지만 안 보인다)',
  name: '투표 카드에 투표 항목이 노출된다',
  platforms: ['android'],
  precondition: [
    '두 번째 사용자의 30분 뒤 마감 단일 선택 투표 글',
    '두 번째 사용자의 3시간 뒤 마감 투표 글',
    '두 번째 사용자의 3일 뒤 마감 투표 글',
    '시드 minjun_dev 의 진행 중 다중 선택 투표 글',
    '시드 minjun_dev 의 마감 투표 글',
  ],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
    마감투표글: z.string().min(1).describe('시드 minjun_dev 의 마감 투표 글 본문 일부').default('지난주 스터디 주제 투표'),
  }),
  expected: null,
});

const UI_CARD_046 = defineCase({
  tcId: 'MDA-UI-CARD-046',
  held: '보류 — 남은 Fail(프로필 타임라인 헤더(filter_title)까지 굴렸지만 안 보인다)',
  name: '[부스트] 시트에 [부스트] 항목이 노출된다',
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
  cases: [UI_CARD_047, UI_CARD_048, UI_CARD_051, UI_CARD_046, UI_CARD_043],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 둘째이름 = 사용자명(둘째.아이디);
  const 프로필 = new 프로필화면(driver);
  const 홈 = new 홈화면(driver);
  const 시트 = new 부스트시트(driver);
  const 메뉴 = new 글메뉴(driver);
  const 아래표시글 = 'QA MDA-TP-203 투표 아래 표시';
  const 삼십분투표 = 'QA MDA-TP-203 삼십분 투표';
  const 세시간투표 = 'QA MDA-TP-203 세시간 투표';
  const 사흘투표 = 'QA MDA-TP-203 사흘 투표';
  const 공개글 = 'QA MDA-TP-203 공개';
  const 부스트한글 = 'QA MDA-TP-203 부스트함';
  const 반응한글 = 'QA MDA-TP-203 좋아요 보관함';
  const 바로아래글: Record<string, string> = {
    [삼십분투표]: 아래표시글,
    [세시간투표]: 삼십분투표,
    [사흘투표]: 세시간투표,
    [공개글]: 사흘투표,
    [부스트한글]: 공개글,
    [반응한글]: 부스트한글,
  };

  const 글번호: Record<string, string> = {};
  const 보이는글들 = async (이름: string): Promise<받은글[]> => (await 사람최근글(회원, 이름)) as 받은글[];
  const 둘째글 = async (본문: string): Promise<받은글 | undefined> => (await 보이는글들(둘째이름)).find((g) => g.id === 글번호[본문]);
  const 공개글있나 = async (): Promise<boolean> => (await 둘째글(공개글))?.visibility === 'public';
  const 남은분 = (g: 받은글): number => (Date.parse(g.poll?.expires_at ?? '') - Date.now()) / 60_000;
  const 둘째글카드로 = async (본문: string): Promise<boolean> => {
    const 번호 = 글번호[본문];
    if (번호 === undefined) throw new Error(`"${본문}" 글 번호를 모른다 — 홈 화면 진입 단계에서 올린 글이 아니다`);
    await 글주소로상세열기(driver, 글주소만들기(둘째이름, 번호));
    return 뜰때까지(driver, 목록안글자포함(본문), 10_000);
  };

  const 투표카드로 = async (본문: string): Promise<boolean> => {
    await 사람프로필로(driver, 둘째이름);
    if (!(await 프로필.떴나())) return false;
    await 프로필.필터머리까지굴리기();
    if (!(await 굴려서찾았나(driver, 본문, { 목록: 'scroller', 최대: 15 }))) return false;
    const 아래글 = 바로아래글[본문];
    if (아래글 !== undefined) await 굴려서찾았나(driver, 아래글, { 목록: 'scroller', 최대: 3 });
    return 홈.글보이나(본문);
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

  await test.case(UI_CARD_046, async () => {
    await test.step('두 번째 사용자 공개 글의 [부스트] 버튼 선택', async () => {
      await verify('두 번째 사용자의 공개 글 1건', await 공개글있나(), true, { blocker: true });
      await verify('일반 회원이 부스트한 두 번째 사용자 공개 글', (await 둘째글(부스트한글))?.reblogged, true, { blocker: true });
      await verify('[프로필] 화면에 두 번째 사용자 공개 글이 표시된다', await 둘째글카드로(공개글), true, { blocker: true });
      await 홈.버튼누르기(공개글, '부스트');
      await verify('[부스트] 시트에 [부스트] 항목이 노출된다', await 시트.항목보이나('부스트', 10_000), true);
      await verify('[부스트] 시트에 [인용하기] 항목이 노출된다', await 시트.항목보이나('인용하기'), true);
      await 시트.닫기();
    });
    await test.step('부스트한 글의 [부스트] 버튼 선택', async () => {
      await 둘째글카드로(부스트한글);
      await 홈.버튼누르기(부스트한글, '부스트');
      await verify('[부스트] 시트에 [부스트 실행 취소] 항목이 노출된다', await 시트.항목보이나('부스트 실행 취소', 10_000), true);
      await 시트.닫기();
    });
  });

  await test.case(UI_CARD_043, async ({ params: 입력 }) => {
    const 마감투표글 = 입력.마감투표글;
    await test.step('두 번째 사용자 프로필에서 30분 투표 글 카드까지 스크롤', async () => {
      const 삼십분 = await 둘째글(삼십분투표);
      await verify('두 번째 사용자의 30분 뒤 마감 단일 선택 투표 글', 삼십분 !== undefined && 삼십분.poll?.multiple === false && 남은분(삼십분) > 0 && 남은분(삼십분) <= 30, true, { blocker: true });
      const 세시간 = await 둘째글(세시간투표);
      await verify('두 번째 사용자의 3시간 뒤 마감 투표 글', 세시간 !== undefined && 남은분(세시간) > 120 && 남은분(세시간) <= 180, true, { blocker: true });
      const 사흘 = await 둘째글(사흘투표);
      await verify('두 번째 사용자의 3일 뒤 마감 투표 글', 사흘 !== undefined && 남은분(사흘) > 3 * 1440 - 60 && 남은분(사흘) <= 3 * 1440, true, { blocker: true });
      const 민준투표들 = (await 보이는글들('minjun_dev')).filter((g) => (g.poll ?? null) !== null);
      await verify('시드 minjun_dev 의 진행 중 다중 선택 투표 글', 민준투표들.some((g) => g.poll?.multiple === true && g.poll.expired === false), true, { blocker: true });
      await verify('시드 minjun_dev 의 마감 투표 글', 민준투표들.some((g) => g.poll?.expired === true && (g.content ?? '').includes(마감투표글)), true, { blocker: true });
      await verify('[프로필] 화면에 30분 투표 카드가 표시된다', await 투표카드로(삼십분투표), true, { blocker: true });
      await verify('투표 카드에 투표 항목이 노출된다', (await 투표항목수(driver, 삼십분투표)) > 0, true);
      await verify('투표 카드에 [투표] 버튼이 노출된다', (await 투표버튼켜졌나(driver, 삼십분투표)) !== undefined, true);
      await verify('투표 카드에 [결과 보기] 버튼이 노출된다', await 결과버튼글읽기(driver, 삼십분투표), '결과 보기');
      const 투표줄 = await 투표줄글읽기(driver, 삼십분투표);
      await verify('투표 카드에 "n 투표" 문구가 노출된다', /\d+ 투표/.test(투표줄), true);
      await verify('투표 카드에 "n분 남았습니다" 문구가 노출된다', /\d+분 남았습니다/.test(투표줄), true);
    });
    await test.step('30분 투표 카드의 [결과 보기] 버튼 선택', async () => {
      await 결과버튼누르기(driver, 삼십분투표);
      await 될때까지(driver, async () => (await 결과버튼글읽기(driver, 삼십분투표)) !== '결과 보기', 10_000);
      await verify('투표 카드에 [결과 숨기기] 버튼이 노출된다', await 결과버튼글읽기(driver, 삼십분투표), '결과 숨기기');
    });
    await test.step('두 번째 사용자 프로필에서 3시간 투표 글 카드까지 스크롤', async () => {
      await 투표카드로(세시간투표);
      await verify('투표 카드에 "n시간 남았습니다" 문구가 노출된다', /\d+시간 남았습니다/.test(await 투표줄글읽기(driver, 세시간투표)), true);
    });
    await test.step('두 번째 사용자 프로필에서 3일 투표 글 카드까지 스크롤', async () => {
      await 투표카드로(사흘투표);
      await verify('투표 카드에 "n일 남았습니다" 문구가 노출된다', /\d+일 남았습니다/.test(await 투표줄글읽기(driver, 사흘투표)), true);
    });
    await test.step('시드 minjun_dev 프로필에서 다중 선택 투표 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'minjun_dev');
      await verify('투표 카드에 "한 개 혹은 여러 개를 선택하세요" 문구가 노출된다', await 굴려서찾았나(driver, '한 개 혹은 여러 개를 선택하세요', { 목록: 'scroller', 최대: 30 }), true);
    });
    await test.step('시드 minjun_dev 프로필에서 마감 투표 글 카드까지 스크롤', async () => {
      await 사람프로필로(driver, 'minjun_dev');
      await verify('[프로필] 화면에 minjun_dev 마감 투표 카드가 표시된다', await 굴려서찾았나(driver, 마감투표글, { 목록: 'scroller', 최대: 30 }), true, { blocker: true });
      await 굴려서찾았나(driver, '주로 쓰는 언어를', { 목록: 'scroller', 최대: 3 });
      await verify('투표 카드에 "마감됨" 문구가 노출된다', (await 투표줄글읽기(driver, 마감투표글)).includes('마감됨'), true);
    });
  });
});
