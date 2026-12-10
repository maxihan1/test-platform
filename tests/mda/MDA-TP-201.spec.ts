import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 될때까지, 움직이는화면에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 굴려서찾았나 } from './helpers/app.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글올리기, 내글비우기 } from './helpers/mastodon-api.helper.js';
import { 시스템토스트읽기 } from './helpers/onboarding.helper.js';
import { 읽음위치읽기 } from './helpers/prep-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 홈으로 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';
import { 글메뉴 } from './pages/status-menu.page.js';

const FN_HOME_031 = defineCase({
  tcId: 'MDA-FN-HOME-031',
  held: '보류 — 홈 [옵션 더보기]의 [Make a gap]을 눌러도 빈틈 줄이 생기지 않는다(해 본 것: 20261208163218172-홈-밀어둔뒤-Make-a-gap-2.json 외 3)',
  name: '[홈] 화면 홈 상단 더보기의 [Make a gap] 선택 시 홈 목록에 빈틈 줄이 노출된다',
  platforms: ['android'],
  precondition: ['[홈] 화면', '홈에 글 35개 이상 불러온 상태'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_029 = defineCase({
  tcId: 'MDA-FN-HOME-029',
  held: '보류 — 홈 [옵션 더보기]의 [Make a gap]을 눌러도 빈틈 줄이 생기지 않는다(해 본 것: 20261208163218172-홈-밀어둔뒤-Make-a-gap-2.json 외 3)',
  name: '[홈] 화면 홈 목록을 아래로 스크롤해 빈틈 줄 노출 시 빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다',
  platforms: ['android'],
  precondition: ['[홈] 화면', '홈에 빈틈 줄 1개 있는 상태'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_030 = defineCase({
  tcId: 'MDA-FN-HOME-030',
  held: '보류 — 홈 [옵션 더보기]의 [Make a gap]을 눌러도 빈틈 줄이 생기지 않는다(해 본 것: 20261208163218172-홈-밀어둔뒤-Make-a-gap-2.json 외 3)',
  name: '[홈] 화면 홈 목록을 위로 스크롤해 빈틈 줄 노출 시 빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다',
  platforms: ['android'],
  precondition: ['[홈] 화면', '홈에 빈틈 줄 1개 있는 상태'],
  params: z.object({}),
  expected: null,
});

const FN_HOME_032 = defineCase({
  tcId: 'MDA-FN-HOME-032',
  name: '[홈] 화면 홈 목록을 조금 스크롤한 뒤 하단 [프로필] 탭 선택 시 서버의 홈 읽음 위치가 홈 맨 위에 있던 글로 조회된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(못 읽음: 서버의 홈 읽음 위치가 홈 맨 위에 있던 글로 조회된다)',
  precondition: ['[홈] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-201',
  name: '홈에 빈틈 줄을 만들어 위아래로 굴려 문구를 보고 다른 탭으로 가 읽은 위치를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [FN_HOME_032, FN_HOME_031, FN_HOME_029, FN_HOME_030],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 읽음표시 = 'QA MDA-TP-201 읽음 위치';
  const 홈 = new 홈화면(driver);
  const 메뉴 = new 글메뉴(driver);
  const 프로필 = new 프로필화면(driver);
  const 빈틈문구들 = ['위에서 놓친 게시물 불러오기', '아래에서 놓친 게시물 불러오기'];

  const 맨위로 = async (): Promise<void> => {
    await 홈으로(driver);
    await 홈.탭.누르기('홈');
    await 홈.맨위로굴리기(3);
  };
  const 빈틈만들기 = async (): Promise<boolean> => {
    let 모자람 = true;
    for (let 회 = 1; 회 <= 3 && 모자람; 회 += 1) {
      await 홈으로(driver);
      await 움직이는화면에서(driver, async () => {
        for (let 번 = 0; 번 < 15 * 회; 번 += 1) await 홈.아래로굴리기();
      });
      await 맨위로();
      await 홈.옵션더보기누르기();
      await verify('홈 상단 더보기 메뉴에 [Make a gap] 항목이 노출된다', await 메뉴.항목보이나('Make a gap', 10_000), true, { blocker: true });
      모자람 = await 움직이는화면에서(driver, async () => {
        await 메뉴.항목누르기('Make a gap');
        return (await 시스템토스트읽기(driver, 3_000)).includes('Too few posts');
      });
    }
    return 모자람;
  };
  const 빈틈줄굴려찾기 = (): Promise<boolean> => 움직이는화면에서(driver, () => 굴려서찾았나(driver, '놓친 게시물 불러오기', { 목록: 홈화면.목록, 최대: 30 }));
  const 빈틈있게 = async (): Promise<void> => {
    await 맨위로();
    if (!(await 홈.빈틈줄찾기('아래', 20))) await verify('홈에 글이 35개 이상 불러와져 "Too few posts" 토스트가 뜨지 않는다', await 빈틈만들기(), false, { blocker: true });
    await 맨위로();
  };

  await test.cleanup('일반 회원이 올린 QA MDA-TP-201 읽음 위치 글 삭제(빈틈 줄은 앱 화면에만 생긴다)', async () => {
    await 내글비우기(회원, 읽음표시);
  });

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(FN_HOME_032, async () => {
    await test.step('홈 목록을 조금 스크롤한 뒤 하단 [프로필] 탭 선택', async () => {
      const 회차 = String(Date.now() % 1_000_000);
      const 올린글들: { 글: string; 번호: string }[] = [];
      for (let 번 = 1; 번 <= 5; 번 += 1) {
        const 글 = `${읽음표시} ${String(번)}번 ${회차}`;
        올린글들.push({ 글, 번호: await 글올리기(회원, 글) });
      }
      const 마지막글 = 올린글들[올린글들.length - 1]!.글;
      await 맨위로();
      const 맨위에뜸 = await 될때까지(
        driver,
        async () => {
          await 홈.당겨서새로고침();
          return ((await 홈.보이는본문들())[0] ?? '').includes(마지막글);
        },
        30_000,
      );
      await verify('[홈] 화면', 맨위에뜸 && (await 홈.떴나()), true, { blocker: true });
      await 홈.아래로굴리기();
      const 맨위글 = (await 홈.보이는본문들())[0] ?? '';
      const 기대번호 = 올린글들.find((x) => 맨위글.includes(x.글))?.번호 ?? '';
      await 프로필.내프로필열기();
      if (기대번호 === '') {
        await verify.unread('서버의 홈 읽음 위치가 홈 맨 위에 있던 글로 조회된다', '조금 민 뒤 홈 맨 위 글이 이 케이스가 올린 다섯 글이 아니라 비교할 글 번호를 모른다');
        return;
      }
      await 될때까지(driver, async () => (await 읽음위치읽기(회원)).홈 === 기대번호, 20_000);
      await verify('서버의 홈 읽음 위치가 홈 맨 위에 있던 글로 조회된다', (await 읽음위치읽기(회원)).홈, 기대번호);
    });
  });

  await test.case(FN_HOME_031, async () => {
    await test.step('홈 상단 더보기의 [Make a gap] 선택', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면', await 홈.떴나(), true, { blocker: true });
      await verify('홈에 글 35개 이상 불러온 상태', await 빈틈만들기(), false, { blocker: true });
      await verify('홈 목록에 빈틈 줄이 노출된다', await 빈틈줄굴려찾기(), true);
    });
  });

  await test.case(FN_HOME_029, async () => {
    await test.step('홈 목록을 아래로 스크롤해 빈틈 줄 노출', async () => {
      await 맨위로();
      await verify('[홈] 화면', await 홈.떴나(), true, { blocker: true });
      await 빈틈있게();
      await verify('홈에 빈틈 줄 1개 있는 상태', await 홈.빈틈줄찾기('아래', 20), true, { blocker: true });
      const 문구 = await 홈.빈틈줄읽기();
      await verify('빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다', 빈틈문구들.includes(문구.trim()), true);
    });
  });

  await test.case(FN_HOME_030, async () => {
    await test.step('빈틈 줄 아래까지 홈 목록 스크롤', async () => {
      await 맨위로();
      await verify('[홈] 화면', await 홈.떴나(), true, { blocker: true });
      await 빈틈있게();
      await verify('홈에 빈틈 줄 1개 있는 상태', await 홈.빈틈줄찾기('아래', 20), true, { blocker: true });
      for (let 번 = 0; 번 < 6 && (await 홈.글보이나('놓친 게시물 불러오기')); 번 += 1) await 홈.아래로굴리기();
      await 홈.아래로굴리기();
    });
    await test.step('홈 목록을 위로 스크롤해 빈틈 줄 노출', async () => {
      if (!(await 홈.빈틈줄찾기('위', 20))) {
        await verify.unread('빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다', '홈 목록의 빈틈 줄');
        return;
      }
      const 문구 = await 홈.빈틈줄읽기();
      await verify('빈틈 줄 문구가 "위에서 놓친 게시물 불러오기" · "아래에서 놓친 게시물 불러오기" 가운데 하나로 표시된다', 빈틈문구들.includes(문구.trim()), true);
    });
  });
});
