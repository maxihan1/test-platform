import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 보이나, 사라질때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 사용자명, 서버 } from './helpers/app.helper.js';
import { 사람프로필로, 목록에글자보일때까지, 탭줄로돌아가기, 홈으로 } from './helpers/timeline.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, 글반응하기, 글올리기, 내글비우기, 사람글찾기 } from './helpers/mastodon-api.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 공유시트떴나, 앱으로돌아오기 } from './helpers/system.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const 화면글칸 = 'android=new UiSelector().className("android.widget.TextView")';

async function 새게시물버튼걷고아바타누르기(driver: AppDriver, 홈: 홈화면, 글자: string): Promise<void> {
  await 될때까지(
    driver,
    async () => {
      if (!(await 보이나(driver, 홈화면.새게시물버튼))) return true;
      await 홈.당겨서새로고침();
      return 사라질때까지(driver, 홈화면.새게시물버튼, 5_000);
    },
    30_000,
  );
  await 홈.머리누르기(글자, '아바타');
}

async function 공유시트화면글들(driver: AppDriver, 주소앞: string): Promise<string[]> {
  let 글들: string[] = [];
  await 될때까지(
    driver,
    async () => {
      글들 = await 글자들(driver, 화면글칸);
      return 글들.some((글) => 글.includes(주소앞));
    },
    10_000,
  );
  return 글들;
}

const UI_CARD_004 = defineCase({
  tcId: 'MDA-UI-CARD-004',
  name: '글 카드 머리에 작성자 표시 이름이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    user2Id: z.string().describe('두 번째 사용자 아이디').optional().meta({ secret: true, account: '두 번째 사용자' }),
    user2Password: z.string().describe('두 번째 사용자 비밀번호').optional().meta({ secret: true, account: '두 번째 사용자' }),
  }),
  expected: null,
});

const UI_CARD_019 = defineCase({
  tcId: 'MDA-UI-CARD-019',
  name: '글 카드 푸터에 [답장] 버튼이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면', '일반 회원 로그인 상태; [홈] 화면; 반응 수 표시 설정 켜짐'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_005 = defineCase({
  tcId: 'MDA-UI-CARD-005',
  name: '방금 게시한 글 카드 시간이 n 초 전 형태로 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 일반 회원이 방금 게시한 공개 글 1건', '일반 회원 로그인 상태; 게시 후 30초 지난 일반 회원 공개 글 1건', '일반 회원 로그인 상태; 게시 후 1분 지난 일반 회원 공개 글 1건'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_003 = defineCase({
  tcId: 'MDA-UI-CARD-003',
  name: '작성자 [프로필] 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_001 = defineCase({
  tcId: 'MDA-UI-CARD-001',
  name: '부스트한 글 카드 위에 "님이 부스트했습니다" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 두 번째 사용자가 시드 hana_photo 의 공개 글을 부스트한 상태'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_011 = defineCase({
  tcId: 'MDA-UI-CARD-011',
  name: '글 카드에 "필터와 일치함" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; 동작이 [내용 경고 표시]인 필터 "스포일러"; 두 번째 사용자가 "스포일러" 단어를 넣어 게시한 공개 글 1건'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_026 = defineCase({
  tcId: 'MDA-UI-CARD-026',
  name: '글 카드 [공유] 버튼 선택 시 기기 공유 시트가 노출되고 공유 시트에 글 주소가 표시된다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태; [홈] 화면'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-034',
  name: '홈과 프로필에서 글 카드 머리 · 시간 · 푸터를 보고 아바타와 공유를 눌러 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_004, UI_CARD_019, UI_CARD_005, UI_CARD_003, UI_CARD_001, UI_CARD_011, UI_CARD_026],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 둘째 = 계정꺼내기(params.user2Id, params.user2Password);
  const 홈 = new 홈화면(driver);
  const 프로필 = new 프로필화면(driver);
  const 카드글 = 'QA MDA-TP-034 카드';
  const 분글 = 'QA MDA-TP-034 일분';
  const 초글 = 'QA MDA-TP-034 삼십초';
  const 방금글 = 'QA MDA-TP-034 방금';
  const 필터글 = 'QA MDA-TP-034 스포일러';
  const 프로필글까지새로고침 = async (): Promise<void> => {
    await 프로필.당겨새로고침();
    await 프로필.필터머리까지굴리기();
  };

  await test.cleanup('일반 회원 · 두 번째 사용자가 올린 QA MDA-TP-034 글 삭제와 부스트 취소', async () => {
    await 내글비우기(회원, 'QA MDA-TP-034');
    await 내글비우기(둘째, 'QA MDA-TP-034');
    const 사진글 = await 사람글찾기(둘째, 'hana_photo', '한강');
    await 글반응하기(둘째, 사진글, '부스트', false);
  });

  await test.step('홈 화면 진입', async () => {
    await 글올리기(회원, 분글);
    const 내글 = await 글올리기(회원, 카드글);
    await 글반응하기(둘째, 내글, '좋아요');
    await 홈에들어가기(driver);
  });

  await test.case(UI_CARD_004, async () => {
    await test.step('[홈] 화면 진입', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면에 시험 글 카드가 표시된다', await 목록에글자보일때까지(driver, 카드글, () => 홈.당겨서새로고침()), true, { blocker: true });
      await verify('글 카드 머리에 작성자 표시 이름이 노출된다', await 홈.머리보이나(카드글, '표시이름'), true);
      const 계정글 = await 홈.머리글읽기(카드글, '계정');
      await verify('글 카드 머리에 작성자 @계정이 노출된다', 계정글.includes(`@${사용자명(회원.아이디)}`), true);
      await verify('글 카드 머리에 더보기(…) 버튼이 노출된다', await 홈.머리보이나(카드글, '추가 옵션'), true);
    });
  });

  await test.case(UI_CARD_019, async () => {
    await test.step('[홈] 화면 글 카드 푸터까지 스크롤', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면에 시험 글 카드가 표시된다', await 목록에글자보일때까지(driver, 카드글, () => 홈.당겨서새로고침()), true, { blocker: true });
      await verify('글 카드 푸터에 [답장] 버튼이 노출된다', await 홈.버튼보이나(카드글, '답장'), true);
      await verify('글 카드 푸터에 [부스트] 버튼이 노출된다', await 홈.버튼보이나(카드글, '부스트'), true);
      await verify('글 카드 푸터에 [좋아요] 버튼이 노출된다', await 홈.버튼보이나(카드글, '좋아요'), true);
      await verify('글 카드 푸터에 [공유] 버튼이 노출된다', await 홈.버튼보이나(카드글, '공유'), true);
      await verify('글 카드 푸터 버튼 옆에 반응 수 숫자가 노출된다', /^\d+$/.test((await 홈.반응수읽기(카드글, '좋아요')).trim()), true);
    });
  });

  await test.case(UI_CARD_005, async () => {
    await test.step('[프로필] 탭 선택', async () => {
      await 탭줄로돌아가기(driver);
      await 프로필.내프로필열기();
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 될때까지(
        driver,
        async () => {
          await 프로필.당겨새로고침();
          if (!(await 홈.글보이나(분글))) return false;
          return (await 홈.머리글읽기(분글, '계정')).includes('분');
        },
        90_000,
      );
      await 글올리기(회원, 초글);
      await 글올리기(회원, 방금글);
      await 프로필.당겨새로고침();
      await 목록에글자보일때까지(driver, 방금글, () => 프로필.당겨새로고침());
      const 방금시간 = await 홈.머리글읽기(방금글, '계정');
      await verify('방금 게시한 글 카드 시간이 n 초 전 형태로 노출된다', /^\d+ 초 전/.test(방금시간), true);
      const 초시간 = await 홈.머리글읽기(초글, '계정');
      await verify('글 카드 시간이 "n 초 전" 형태로 숫자와 단위 사이를 띄어 노출된다', /^\d+ 초 전/.test(초시간), true);
      const 분시간 = await 홈.머리글읽기(분글, '계정');
      await verify('글 카드 시간이 "n 분 전" 형태로 숫자와 단위 사이를 띄어 노출된다', /^\d+ 분 전/.test(분시간), true);
    });
  });

  await test.case(UI_CARD_003, async () => {
    await test.step('글 카드 머리의 작성자 아바타 선택', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면에 시험 글 카드가 표시된다', await 목록에글자보일때까지(driver, 카드글, () => 홈.당겨서새로고침()), true, { blocker: true });
      await 새게시물버튼걷고아바타누르기(driver, 홈, 카드글);
      await verify('작성자 [프로필] 화면으로 이동한다', await 프로필.떴나(), true);
    });
  });

  await test.case(UI_CARD_001, async () => {
    await test.step('두 번째 사용자 프로필 진입', async () => {
      const 사진글 = await 사람글찾기(둘째, 'hana_photo', '한강');
      await 글반응하기(둘째, 사진글, '부스트');
      await 사람프로필로(driver, 사용자명(둘째.아이디));
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 프로필.필터머리까지굴리기();
      await verify('부스트한 글 카드 위에 "님이 부스트했습니다" 줄이 노출된다', await 목록에글자보일때까지(driver, '님이 부스트했습니다', 프로필글까지새로고침), true);
    });
  });

  await test.case(UI_CARD_011, async () => {
    await test.step('두 번째 사용자 프로필에서 "스포일러" 글 카드까지 스크롤', async () => {
      await 글올리기(둘째, `${필터글} 결말 이야기`);
      await 사람프로필로(driver, 사용자명(둘째.아이디));
      await verify('[프로필] 화면이 노출된다', await 프로필.떴나(), true, { blocker: true });
      await 프로필글까지새로고침();
      await verify('글 카드에 "필터와 일치함" 문구가 노출된다', await 목록에글자보일때까지(driver, '필터와 일치함', 프로필글까지새로고침), true);
    });
  });

  await test.case(UI_CARD_026, async () => {
    await test.step('글 카드 [공유] 버튼 선택', async () => {
      await 홈으로(driver);
      await verify('[홈] 화면에 시험 글 카드가 표시된다', await 목록에글자보일때까지(driver, 카드글, () => 홈.당겨서새로고침()), true, { blocker: true });
      await 홈.버튼누르기(카드글, '공유');
      await verify('기기 공유 시트가 노출된다', await 공유시트떴나(driver), true);
      const 글들 = await 공유시트화면글들(driver, `https://${서버}/@`);
      await verify('공유 시트에 글 주소가 표시된다', 글들.some((글) => 글.includes(`https://${서버}/@`)), true);
      await driver.back();
      await 앱으로돌아오기(driver, '~홈 타임라인');
    });
  });
});
