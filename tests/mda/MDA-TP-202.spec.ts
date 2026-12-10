import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { 뜰때까지 } from '@platform/kit/parts';
import { z } from 'zod';

import { 굴려서찾았나, 누르기, 목록안글자, 목록안글자포함, 사용자명 } from './helpers/app.helper.js';
import { 글주소로상세열기, 글주소만들기 } from './helpers/compose.helper.js';
import { 설명창떴나, 설명창확인글읽기, 프로필글패턴까지굴리기 } from './helpers/media-card.helper.js';
import { 로그인된채켜기 } from './helpers/login-inject.helper.js';
import { 계정꺼내기, type 남의글, 사람번호, 사람최근글 } from './helpers/mastodon-api.helper.js';
import { 인용대기글찾기 } from './helpers/poll.helper.js';
import { 홈에들어가기 } from './helpers/start.helper.js';
import { 사람프로필로, 프로필글까지굴리기, 홈으로 } from './helpers/timeline.helper.js';
import { 홈화면 } from './pages/home.page.js';
import { 프로필화면 } from './pages/profile.page.js';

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

const UI_CARD_039 = defineCase({
  tcId: 'MDA-UI-CARD-039',
  held: '보류 — 남은 Fail(검증 실패: 답글 카드 위에 "님에게 답장" 줄이 노출된다)',
  name: '답글 카드 위에 "님에게 답장" 줄이 노출된다',
  platforms: ['android'],
  precondition: ['[홈] 타임라인에 시드 hana_photo 가 jiho_cafe 글에 단 답글'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const UI_CARD_040 = defineCase({
  tcId: 'MDA-UI-CARD-040',
  held: '보류 — 남은 Fail(검증 실패: 글 카드 시간 뒤에 "에 수정함"이 붙어 노출된다)',
  name: '글 카드 시간 뒤에 "에 수정함"이 붙어 노출된다',
  platforms: ['android'],
  precondition: ['시드 minjun_dev 의 수정된 글'],
  params: z.object({}),
  expected: null,
});

const UI_CARD_041 = defineCase({
  tcId: 'MDA-UI-CARD-041',
  held: '보류 — 남은 Fail(검증 실패: 글 카드 본문에 멘션이 노출된다)',
  name: '글 카드 본문에 링크가 노출된다',
  platforms: ['android'],
  precondition: [
    '시드 news_bot 의 링크 글',
    '시드 minjun_dev 의 qa_user1 멘션 글',
    '시드 cafe_moon 의 #카페 공개 글',
    '시드 jiho_cafe 의 커스텀 에모지 글',
    '시드 minjun_dev 의 500자에 가까운 긴 글',
  ],
  params: z.object({}),
  expected: null,
});

const UI_CARD_042 = defineCase({
  tcId: 'MDA-UI-CARD-042',
  held: '보류 — 남은 Fail(계정 칸이 비었다 — 등록된 계정 값이 안 들어왔다)',
  name: '"작성자가 미디어를 민감하다고 설정했습니다." 문구가 노출된다',
  platforms: ['android'],
  precondition: ['시드 hana_photo 의 민감한 미디어 글'],
  params: z.object({}),
  expected: null,
});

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
  cases: [UI_CARD_044, UI_CARD_045, UI_CARD_039, UI_CARD_040, UI_CARD_041, UI_CARD_042],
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
      await 프로필글까지굴리기(driver, `@${회원이름}`, 30_000);
      await verify('[프로필] 화면에 인용 글 카드가 표시된다', await 홈.글보이나(입력.인용글), true, { blocker: true });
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
    await test.step('"게시 대기중" 인용 자리 선택', async () => {
      await 누르기(driver, 목록안글자포함('게시 대기중'));
      await verify('인용 승인 대기 설명 창이 노출된다', await 설명창떴나(driver), true);
      await verify('설명 창에 [알겠습니다] 버튼이 노출된다', await 설명창확인글읽기(driver), '알겠습니다');
      await driver.back();
    });
  });

  await test.case(UI_CARD_039, async () => {
    await test.step('[홈] 타임라인에서 답글 카드까지 스크롤', async () => {
      const 지호번호 = await 사람번호(회원, 'jiho_cafe');
      await verify('[홈] 타임라인에 시드 hana_photo 가 jiho_cafe 글에 단 답글', (await 시드글들('hana_photo')).some((g) => g.in_reply_to_account_id === 지호번호), true, { blocker: true });
      await 홈으로(driver);
      await verify('[홈] 타임라인이 표시된다', await 홈.떴나(), true, { blocker: true });
      await verify('답글 카드 위에 "님에게 답장" 줄이 노출된다', await 굴려서찾았나(driver, '님에게 답장', { 목록: 'list', 최대: 20 }), true);
    });
  });

  await test.case(UI_CARD_040, async () => {
    await test.step('시드 minjun_dev 프로필에서 수정된 글 카드까지 스크롤', async () => {
      await verify('시드 minjun_dev 의 수정된 글', (await 시드글들('minjun_dev')).some((g) => (g.edited_at ?? null) !== null), true, { blocker: true });
      await verify('[프로필] 화면에 minjun_dev 프로필 머리가 표시된다', await 프로필열기('minjun_dev'), true, { blocker: true });
      await verify('글 카드 시간 뒤에 "에 수정함"이 붙어 노출된다', await 굴려서찾았나(driver, '에 수정함', { 목록: 'scroller', 최대: 30 }), true);
    });
  });

  await test.case(UI_CARD_041, async () => {
    await test.step('시드 news_bot 프로필에서 링크 글 카드까지 스크롤', async () => {
      const 민준글 = await 시드글들('minjun_dev');
      await verify('시드 news_bot 의 링크 글', (await 시드글들('news_bot')).some((g) => (g.card ?? null) !== null), true, { blocker: true });
      await verify('시드 minjun_dev 의 qa_user1 멘션 글', 민준글.some((g) => (g.mentions ?? []).some((m) => m.username === 회원이름)), true, { blocker: true });
      await verify('시드 cafe_moon 의 #카페 공개 글', (await 시드글들('cafe_moon')).some((g) => g.visibility === 'public' && (g.tags ?? []).some((t) => t.name === '카페')), true, { blocker: true });
      await verify('시드 jiho_cafe 의 커스텀 에모지 글', (await 시드글들('jiho_cafe')).some((g) => (g.emojis ?? []).length > 0), true, { blocker: true });
      await verify('시드 minjun_dev 의 500자에 가까운 긴 글', 민준글.some((g) => 본문글자(g).length >= 400), true, { blocker: true });
      await verify('[프로필] 화면에 news_bot 프로필 머리가 표시된다', await 프로필열기('news_bot'), true, { blocker: true });
      await verify('글 카드 본문에 링크가 노출된다', await 프로필글까지굴리기(driver, 'https://', 30_000), true);
    });
    await test.step('시드 minjun_dev 프로필에서 멘션 글 카드까지 스크롤', async () => {
      await 프로필열기('minjun_dev');
      await verify('글 카드 본문에 멘션이 노출된다', await 굴려서찾았나(driver, `@${회원이름} `, { 목록: 'scroller', 최대: 30 }), true);
    });
    await test.step('시드 minjun_dev 프로필에서 긴 글 카드까지 스크롤', async () => {
      await verify('[프로필] 화면에 minjun_dev 긴 글 카드가 표시된다', await 굴려서찾았나(driver, '오픈소스 기여를 처음', { 목록: 'scroller', 최대: 10 }), true, { blocker: true });
      await verify('긴 글 카드 본문에 "더보기"가 노출된다', await 프로필글패턴까지굴리기(driver, '더 ?보기', 10_000), true);
    });
    await test.step('시드 cafe_moon 프로필에서 #카페 글 카드까지 스크롤', async () => {
      await 프로필열기('cafe_moon');
      await verify('글 카드 본문에 해시태그가 노출된다', await 프로필글까지굴리기(driver, '#카페', 30_000), true);
    });
    await test.step('시드 jiho_cafe 프로필에서 에모지 글 카드까지 스크롤', async () => {
      await 프로필열기('jiho_cafe');
      await verify('글 카드 본문에 사용자 지정 이모지가 노출된다', await 프로필글패턴까지굴리기(driver, '.*:[A-Za-z0-9_]+:.*', 30_000), true);
    });
  });

  await test.case(UI_CARD_042, async () => {
    await test.step('시드 hana_photo 프로필에서 민감한 미디어 글 카드까지 스크롤', async () => {
      await verify('시드 hana_photo 의 민감한 미디어 글', (await 시드글들('hana_photo')).some((g) => g.sensitive === true && (g.media_attachments ?? []).length > 0), true, { blocker: true });
      await verify('[프로필] 화면에 hana_photo 프로필 머리가 표시된다', await 프로필열기('hana_photo'), true, { blocker: true });
      await verify('"작성자가 미디어를 민감하다고 설정했습니다." 문구가 노출된다', await 프로필글까지굴리기(driver, '작성자가 미디어를 민감하다고 설정했습니다.', 30_000), true);
      await verify('미디어 자리에 [표시] 버튼이 노출된다', await 뜰때까지(driver, 목록안글자('표시'), 5_000), true);
    });
    await test.step('민감한 미디어 글 카드의 [표시] 버튼 선택', async () => {
      await 누르기(driver, 목록안글자('표시'));
      await verify('미디어 자리에 [숨기기] 버튼이 노출된다', await 뜰때까지(driver, 목록안글자('숨기기'), 10_000), true);
    });
  });
});
