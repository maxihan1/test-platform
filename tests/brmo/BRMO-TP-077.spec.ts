import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD상단바, HUD알림 } from './components/hud-window.component.js';
import { 빨강인가, 우편받아두기, 우편함열고기다리기, 우편함정리 } from './helpers/items.helper.js';
import { 바뀔때까지, 새알림기다리기 } from './helpers/wait.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 우편지급, 제목으로지급찾기 } from './helpers/game-state.helper.js';
import { 열린창모두닫기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 우편함창 } from './pages/mail.page.js';

const 모두첨부없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-029',
  name: '[모두 받기] 버튼 선택 시 우편 2통이 모두 첨부를 받은 상태로 표시된다',
  platforms: ['android'],
  precondition: ['첨부 우편 2통 상태'],
  params: z.object({
    loginId: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    loginPassword: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 받을것없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-031',
  name: '첨부 우편 없이 [모두 받기] 버튼 선택 시 "받을 첨부가 없습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(우편함 창 Row[1] 글을 5000ms 동안 하나로 못 읽었다)',
  precondition: ['우편함 빈 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 첨부남은삭제 = defineCase({
  tcId: 'BRMO-FN-MAIL-032',
  name: '첨부가 남은 우편 [삭제] 버튼 선택 시 "첨부를 먼저 받아 주세요" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['첨부 우편 1통 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 빈우편삭제 = defineCase({
  tcId: 'BRMO-FN-MAIL-034',
  name: '첨부 없는 우편 [삭제] 버튼 선택 시 우편 목록에서 그 우편이 노출되지 않는다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-MAIL-031 가 통과하지 못해 실행되지 않음)',
  precondition: ['첨부 없는 우편 1통 상태'],
  params: null,
  expected: null,
});

const 우편함제목 = defineCase({
  tcId: 'BRMO-FN-MAIL-035',
  name: '로비 [우편] 메뉴 선택 시 우편함 창 제목이 "우편함" 으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 빨간숫자 = defineCase({
  tcId: 'BRMO-FN-MAIL-009',
  name: '메뉴 우편 버튼 읽기 시 메뉴 우편 버튼이 빨간 숫자 "우편 1" 로 표시된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(BLOCKED: 앞 케이스 BRMO-FN-MAIL-031 가 통과하지 못해 실행되지 않음)',
  precondition: ['안 읽은 우편 1통 상태'],
  params: null,
  expected: null,
});

const 받음알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-021',
  name: '우편 [받기] 버튼 선택 후 알림 읽기 시 "받음:" 꼴의 받기 알림이 노출된다',
  platforms: ['android'],
  precondition: ['"녹슨 단검" · 골드 50 첨부 우편 1통 상태'],
  elements: ['item:녹슨 단검'],
  params: null,
  expected: null,
});

const 여러개알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-022',
  name: '물약 2개 우편 [받기] 버튼 선택 후 알림 읽기 시 받기 알림의 물약 이름 뒤에 "x" 가 붙어 노출된다',
  platforms: ['android'],
  precondition: ['"체력 물약" 2개 첨부 우편 1통 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

const 골드뒤알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-023',
  name: '물약 · 골드 우편 [받기] 버튼 선택 후 알림 읽기 시 받기 알림에 골드가 맨 뒤에 붙어 노출된다',
  platforms: ['android'],
  precondition: ['"체력 물약" · 골드 30 첨부 우편 1통 상태'],
  elements: ['item:체력 물약'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-077',
  name: '우편 — 로비에서 차례로 해 본다 (4)',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 로그인 상태'],
  cases: [모두첨부없음, 첨부남은삭제, 우편함제목, 받음알림, 여러개알림, 골드뒤알림, 빈우편삭제, 빨간숫자, 받을것없음],
});

test(procedure, async ({ game, admin, params }) => {
  const 둘째 = 계정꺼내기(params.loginId, params.loginPassword, '두 번째 플레이어');
  const 알림 = new HUD알림(game);
  const 물약하나 = [{ itemName: '체력 물약', quantity: 1 }];

  const 지급상태 = async (제목: string): Promise<string | null> => (await 제목으로지급찾기(admin, 제목)).mails[0]?.status ?? null;

  const 보내고상태 = async (제목: string, 아이템: { itemName: string; quantity: number }[], 골드 = 0): Promise<string | null> => {
    await 우편지급(admin, 둘째.아이디, 제목, 아이템, 골드);
    return 지급상태(제목);
  };

  const 첨부바뀐뒤 = async (우편함: 우편함창, 제목: string, 앞: string): Promise<string> => 바뀔때까지(async () => (await 우편함.줄글(제목)).첨부, 앞);

  const 받고알림 = async (제목: string, 조각: string): Promise<string | null> => {
    const 우편함 = await 우편함열고기다리기(game, 제목);
    const 앞알림 = await 알림.알림글들();
    await 우편함.받기(제목);
    return 새알림기다리기(game, 앞알림, 조각);
  };

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 둘째.아이디, 둘째.비밀번호);
    await verify('두 번째 플레이어 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(모두첨부없음, async () => {
    await test.step('[모두 받기] 버튼 선택', async () => {
      await 우편함정리(game);
      const 하나 = await verify('첫째 첨부 우편이 SENT 로 표시된다', await 보내고상태('QA077 모두 하나', 물약하나), 'SENT', { blocker: true });
      const 둘 = await verify('둘째 첨부 우편이 SENT 로 표시된다', await 보내고상태('QA077 모두 둘', [], 50), 'SENT', { blocker: true });
      await verify('첨부 우편 2통 상태', 하나 && 둘, true, { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA077 모두 둘');
      const 앞하나 = (await 우편함.줄글('QA077 모두 하나')).첨부;
      const 앞둘 = (await 우편함.줄글('QA077 모두 둘')).첨부;
      await 우편함.모두받기();
      const 첫째 = await verify('첫째 우편 첨부가 "첨부 없음" 으로 표시된다', await 첨부바뀐뒤(우편함, 'QA077 모두 하나', 앞하나), '첨부 없음');
      const 둘째우편 = await verify('둘째 우편 첨부가 "첨부 없음" 으로 표시된다', await 첨부바뀐뒤(우편함, 'QA077 모두 둘', 앞둘), '첨부 없음');
      await verify('우편 2통이 모두 첨부를 받은 상태로 표시된다', 첫째 && 둘째우편, true);
    });
  });

  await test.case(첨부남은삭제, async () => {
    await test.step('첨부가 남은 우편 [삭제] 버튼 선택', async () => {
      await verify('첨부 우편 1통 상태', await 보내고상태('QA077 첨부 삭제', 물약하나), 'SENT', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA077 첨부 삭제');
      const 앞알림 = await 알림.알림글들();
      await 우편함.삭제('QA077 첨부 삭제');
      await verify('"첨부를 먼저 받아 주세요" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '먼저'), '첨부를 먼저 받아 주세요');
    });
  });

  await test.case(우편함제목, async () => {
    await test.step('[우편] 메뉴 선택', async () => {
      await verify('로비 화면', await 지금장면(game), '로비', { blocker: true });
      await 열린창모두닫기(game);
      const 우편함 = await 우편함창.열기(game);
      const 배치 = await game.layout('/Showcase HUD/Window 우편함');
      await verify('[우편함] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', 배치.problems, []);
      await verify('우편함 창 제목이 "우편함" 으로 표시된다', await 우편함.제목(), '우편함');
    });
  });

  await test.case(받음알림, async () => {
    await test.step('우편 [받기] 버튼 선택 후 알림 읽기', async () => {
      await verify('"녹슨 단검" · 골드 50 첨부 우편 1통 상태', await 보내고상태('QA077 단검 골드', [{ itemName: '녹슨 단검', quantity: 1 }], 50), 'SENT', { blocker: true });
      await verify('"받음:" 꼴의 받기 알림이 노출된다', await 받고알림('QA077 단검 골드', '받음'), '받음: 녹슨 단검, 50 골드');
    });
  });

  await test.case(여러개알림, async () => {
    await test.step('물약 2개 우편 [받기] 버튼 선택 후 알림 읽기', async () => {
      await verify('"체력 물약" 2개 첨부 우편 1통 상태', await 보내고상태('QA077 물약 둘', [{ itemName: '체력 물약', quantity: 2 }]), 'SENT', { blocker: true });
      await verify('받기 알림의 물약 이름 뒤에 "x" 가 붙어 노출된다', await 받고알림('QA077 물약 둘', '받음'), '받음: 체력 물약 x2');
    });
  });

  await test.case(골드뒤알림, async () => {
    await test.step('물약 · 골드 우편 [받기] 버튼 선택 후 알림 읽기', async () => {
      await verify('"체력 물약" · 골드 30 첨부 우편 1통 상태', await 보내고상태('QA077 물약 골드', 물약하나, 30), 'SENT', { blocker: true });
      await verify('받기 알림에 골드가 맨 뒤에 붙어 노출된다', await 받고알림('QA077 물약 골드', '받음'), '받음: 체력 물약, 30 골드');
    });
  });

  await test.case(빈우편삭제, async () => {
    await test.step('첨부 없는 우편 [삭제] 버튼 선택', async () => {
      await 우편받아두기(game, admin, 둘째.아이디, 'QA077 빈 삭제', 물약하나);
      await verify('첨부 없는 우편 1통 상태', await 바뀔때까지(() => 지급상태('QA077 빈 삭제'), 'SENT'), 'TAKEN', { blocker: true });
      const 우편함 = await 우편함열고기다리기(game, 'QA077 빈 삭제');
      const 앞 = await 우편함.우편제목들();
      await 우편함.삭제('QA077 빈 삭제');
      const 뒤 = await 바뀔때까지(async () => ((await 우편함.빈우편함안내()) !== null ? [] : 우편함.우편제목들()), 앞);
      await verify('우편 목록에서 그 우편이 노출되지 않는다', 뒤.filter((제목) => 제목 === 'QA077 빈 삭제').length, 0);
    });
  });

  await test.case(빨간숫자, async () => {
    await test.step('메뉴 우편 버튼 읽기', async () => {
      await 우편함정리(game);
      const 바 = new HUD상단바(game);
      const 앞 = await 바.메뉴단추원문('우편');
      await verify('안 읽은 우편 1통 상태', await 보내고상태('QA077 빨간 숫자', 물약하나), 'SENT', { blocker: true });
      const 원문 = await 바뀔때까지(() => 바.메뉴단추원문('우편'), 앞, 40);
      const 글 = await verify('메뉴 우편 버튼 글이 "우편 1" 로 표시된다', await 바.메뉴단추글('우편'), '우편 1');
      const 빨강 = await verify('메뉴 우편 숫자가 빨간색으로 표시된다', 빨강인가(원문), true);
      await verify('메뉴 우편 버튼이 빨간 숫자 "우편 1" 로 표시된다', 글 && 빨강, true);
    });
  });

  await test.case(받을것없음, async () => {
    await test.step('첨부 우편 없이 [모두 받기] 버튼 선택', async () => {
      await verify('우편함 빈 상태', (await 우편함정리(game)).length, 0, { blocker: true });
      await 열린창모두닫기(game);
      const 우편함 = await 우편함창.열기(game);
      const 앞알림 = await 알림.알림글들();
      await 우편함.모두받기();
      await verify('"받을 첨부가 없습니다" 오류 알림이 노출된다', await 새알림기다리기(game, 앞알림, '받을 첨부'), '받을 첨부가 없습니다');
    });
  });
});
