import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import type { AppDriver } from '@platform/kit/app';
import { 글자들, 될때까지, 뜰때까지, 모든창에서 } from '@platform/kit/parts';
import { z } from 'zod';

import { 누르기, 목록안글자포함, 사용자명, 앱id } from './helpers/app.helper.js';
import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, type 남의글, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 인용대기글찾기 } from './helpers/poll.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 목록글자있나, 사람프로필로 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

const 인용대기설명 = '마스토돈에서는 누군가가 당신의 글을 인용할 수 있는지를 제어할 수 있습니다. 이 게시물은 원 작성자의 승인을 기다리는 중입니다.';
const 화면글자칸 = '//*[contains(@class, "TextView") or contains(@class, "Button")]';

function 한칸으로(글: string): string {
  return 글.replace(/\s+/g, ' ').trim();
}

async function 더알아보기툴팁글자들(driver: AppDriver): Promise<string[]> {
  await 누르기(driver, 앱id('btn_learn_more'));
  let 글들: string[] = [];
  await 모든창에서(driver, () =>
    될때까지(
      driver,
      async () => {
        글들 = (await 글자들(driver, 화면글자칸)).map(한칸으로);
        return 한칸으로(글들.join(' ')).includes(인용대기설명);
      },
      10_000,
    ),
  );
  return 글들;
}

type 시드글 = 남의글 & {
  visibility?: string;
  in_reply_to_account_id?: string | null;
  edited_at?: string | null;
  sensitive?: boolean;
  card?: object | null;
  quote?: object | null;
  mentions?: { username?: string }[];
  tags?: { name?: string }[];
  emojis?: object[];
};

const UI_CARD_044 = defineCase({
  tcId: 'MDA-UI-CARD-044',
  name: '인용된 글이 카드 안의 작은 카드로 노출된다',
  platforms: ['android'],
  precondition: ['시드 jiho_cafe 의 qa_user1 글 인용'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
    인용글: z.string().min(1).describe('시드 jiho_cafe 가 qa_user1 글을 인용한 글의 본문 일부').default('시험 계정 반가워요'),
  }),
  expected: null,
});

const UI_CARD_045 = defineCase({
  tcId: 'MDA-UI-CARD-045',
  name: '인용 자리에 "게시 대기중"이 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 의 승인 대기 인용'],
  params: z.object({}),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'MDA-TP-202',
  name: '시드 프로필을 돌며 답글 · 수정 · 링크 · 민감한 미디어 · 인용 글 카드를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  launchIntent: 로그인된채켜기('loginId', 'loginPassword'),
  keepAppData: true,
  cases: [UI_CARD_044, UI_CARD_045],
});

test(procedure, async ({ driver, params }) => {
  const 회원 = 계정꺼내기(params.loginId, params.loginPassword);
  const 회원이름 = 사용자명(회원.아이디);
  const 프로필 = new 프로필화면(driver);
  const 홈 = new 홈화면(driver);

  const 시드글들 = async (이름: string): Promise<시드글[]> => (await 사람최근글(회원, 이름)) as 시드글[];
  const 본문글자 = (g: 시드글): string => (g.content ?? '').replace(/<[^>]+>/g, '').replace(/&[a-z#0-9]+;/g, ' ').trim();
  const 프로필열기 = async (이름: string): Promise<boolean> => {
    await 사람프로필로(driver, 이름);
    return 프로필.떴나();
  };

  await test.cleanup('치울 것 없음 — 시드 프로필을 보기만 한다', async () => undefined);

  await test.step('홈 화면 진입', async () => {
    await 홈에들어가기(driver);
    await verify('일반 회원 로그인 상태', await 홈.떴나(), true, { blocker: true });
  });

  await test.case(UI_CARD_044, async ({ params: 입력 }) => {
    await test.step('시드 jiho_cafe 프로필에서 인용 글 카드까지 스크롤', async () => {
      await verify('시드 jiho_cafe 의 qa_user1 글 인용', (await 시드글들('jiho_cafe')).some((g) => g.quote != null && 본문글자(g).includes(입력.인용글)), true, { blocker: true });
      await verify('[프로필] 화면에 jiho_cafe 프로필 머리가 표시된다', await 프로필열기('jiho_cafe'), true, { blocker: true });
      await verify('[프로필] 화면에 인용 글 카드가 표시된다', await 목록글자있나(driver, 입력.인용글, 'scroller', 20), true, { blocker: true });
      await verify('인용된 글이 카드 안의 작은 카드로 노출된다', await 뜰때까지(driver, 목록안글자포함(`@${회원이름}`), 5_000), true);
    });
  });

  await test.case(UI_CARD_045, async () => {
    await test.step('시드 hana_photo 의 승인 대기 인용 글 상세 진입', async () => {
      const 대기글 = await 인용대기글찾기(회원, 'hana_photo');
      await verify('시드 hana_photo 의 승인 대기 인용', 대기글.번호 !== '', true, { blocker: true });
      await 글주소로상세열기(driver, 글주소만들기('hana_photo', 대기글.번호));
      await verify('[글 상세] 화면에 hana_photo 의 글이 표시된다', await 뜰때까지(driver, 목록안글자포함('@hana_photo'), 10_000), true, { blocker: true });
      await verify('인용 자리에 "게시 대기중"이 노출된다', await 뜰때까지(driver, 목록안글자포함('게시 대기중'), 10_000), true);
    });
    await test.step('"게시 대기중" 인용 자리의 [더 알아보기] 버튼 선택', async () => {
      const 툴팁글들 = await 더알아보기툴팁글자들(driver);
      await verify(
        '툴팁에 "마스토돈에서는 누군가가 당신의 글을 인용할 수 있는지를 제어할 수 있습니다. 이 게시물은 원 작성자의 승인을 기다리는 중입니다." 문구가 노출된다',
        한칸으로(툴팁글들.join(' ')).includes(인용대기설명),
        true,
      );
      await verify('툴팁에 [알겠습니다] 버튼이 노출된다', 툴팁글들.includes('알겠습니다'), true);
      await driver.back();
    });
  });
});
