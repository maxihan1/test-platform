import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 안내창부품 } from './components/popup.component.js';
import { 메뉴우편숫자기다리기, 색16진, 알림없을때까지, 지급번호찾기, 회색인가 } from './helpers/read.helper.js';
import { QA우편회수, 계정되돌리기, 우편지급, 지급상태기다리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 메인메뉴로, 창모두닫기 } from './helpers/scene.helper.js';
import { 우편함창 } from './pages/mail.page.js';

const 받은우편 = '[QA] TP068 받은 우편';
const 안읽음 = '[QA] TP068 안 읽음';
const 모두하나 = '[QA] TP068 모두 하나';
const 모두둘 = '[QA] TP068 모두 둘';
const 알림하나 = '[QA] TP068 알림 하나';
const 알림둘 = '[QA] TP068 알림 둘';
const 남은첨부 = '[QA] TP068 남은 첨부';
const 물약 = (개수: number): { itemName: string; quantity: number }[] => [{ itemName: '체력 물약', quantity: 개수 }];

const 회색첨부없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-039',
  name: '로비 화면 [우편함] 창 진입 시 회색 "첨부 없음" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부를 받은 우편 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 회색값 = defineCase({
  tcId: 'BRMO-FN-WIN-014',
  name: '로비 화면 우편 줄 "첨부 없음" 영역 진입 시 "첨부 없음" 글이 회색(#B8AE99)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부를 받은 우편 상태'],
  params: null,
  expected: null,
});

const 재접속읽음 = defineCase({
  tcId: 'BRMO-FN-MAIL-006',
  name: '로비 화면 메인 메뉴로 나간 뒤 다시 로그인해 우편함 진입 시 그 우편에 "●" 가 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 안 읽은 우편 목록이 노출된 상태'],
  params: null,
  expected: null,
});

const 모두받기 = defineCase({
  tcId: 'BRMO-FN-MAIL-030',
  name: '로비 화면 [모두 받기] 선택 시 두 우편 모두 "첨부 없음" 으로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 우편 2통 상태'],
  params: null,
  expected: null,
});

const 모두받기알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-031',
  name: '로비 화면 [모두 받기] 선택 후 알림 대기 시 받기 알림이 우편마다 1개씩 2개 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 우편 2통 상태'],
  params: null,
  expected: null,
});

const 받을첨부없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-032',
  name: '로비 화면 첨부 없는 우편만 있을 때 [모두 받기] 선택 시 "받을 첨부가 없습니다" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 없는 우편만 있음 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 첨부먼저 = defineCase({
  tcId: 'BRMO-FN-MAIL-033',
  name: '로비 화면 그 우편 [삭제] 선택 시 "첨부를 먼저 받아 주세요" 오류 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 남은 우편 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 확인창없음 = defineCase({
  tcId: 'BRMO-FN-MAIL-034',
  name: '로비 화면 첨부 없는 우편 [삭제] 선택 시 삭제 확인 창이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 없는 우편 상태'],
  params: null,
  expected: null,
});

const 삭제사라짐 = defineCase({
  tcId: 'BRMO-FN-MAIL-035',
  name: '로비 화면 첨부를 받은 우편 [삭제] 선택 후 목록 대기 시 그 우편 줄이 목록에서 사라진다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 없는 우편 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-068',
  name: '받은 우편을 다시 열어 읽음 · 첨부 없음 표시를 보고, [모두 받기] · [삭제]를 눌러 결과를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [회색첨부없음, 회색값, 재접속읽음, 모두받기, 모두받기알림, 받을첨부없음, 첨부먼저, 확인창없음, 삭제사라짐],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 안내창 = new 안내창부품(game);
  const 첨부남은수 = async (창: 우편함창): Promise<number> => (await 창.우편줄들()).filter((줄) => 줄.첨부 !== '첨부 없음').length;

  await test.cleanup('QA 우편 회수 · 일반 회원 기준 상태로 되돌리기', async () => {
    await QA우편회수(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('첨부 우편 네 통을 받은 일반 회원으로 로비 화면 진입', async () => {
    await 우편지급(admin, '일반 회원', { 제목: 받은우편, 아이템: 물약(1) });
    await 우편지급(admin, '일반 회원', { 제목: 안읽음, 아이템: 물약(1) });
    await 우편지급(admin, '일반 회원', { 제목: 모두하나, 아이템: 물약(1) });
    await 우편지급(admin, '일반 회원', { 제목: 모두둘, 아이템: 물약(1) });
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(회색첨부없음, async () => {
    await test.step('첫 우편 첨부 받기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(받은우편);
      if (줄 !== null && 줄.첨부 !== '첨부 없음') {
        await 창.받기(받은우편);
        await 창.첨부바뀔때까지(받은우편, 줄.첨부);
      }
      const 번호 = await 지급번호찾기(admin, 받은우편);
      await verify('받은 우편 지급 상태가 "TAKEN" 으로 표시된다', await 지급상태기다리기(admin, 번호, 'TAKEN', 20_000), 'TAKEN', { blocker: true });
    });
    await test.step('[우편함] 창 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄찾기(받은우편);
      const 글 = await verify('"첨부 없음" 이 표시된다', 줄?.첨부 ?? '', '첨부 없음');
      const 회색 = await verify('"첨부 없음" 글이 회색으로 표시된다', 회색인가(색16진(await 창.첨부글색(받은우편))), true);
      await verify('회색 "첨부 없음" 이 표시된다', 글 && 회색, true);
    });
  });

  await test.case(회색값, async () => {
    await test.step('우편 줄 "첨부 없음" 영역 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(받은우편);
      await verify('첨부를 받은 우편 줄이 표시된다', 줄?.첨부 === '첨부 없음', true, { blocker: true });
      await verify('"첨부 없음" 글이 회색(#B8AE99)으로 표시된다', 색16진(await 창.첨부글색(받은우편)), '#B8AE99');
    });
  });

  await test.case(재접속읽음, async () => {
    await test.step('안 읽은 우편 목록 펼치기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(안읽음);
      await verify('안 읽은 우편 줄이 표시된다', 줄?.안읽음 ?? false, true, {
        blocker: true,
      });
    });
    await test.step('메인 메뉴로 나간 뒤 다시 로그인해 우편함 진입', async () => {
      await 메인메뉴로(game);
      await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
      await 로비로(game, admin);
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(안읽음);
      await verify('그 우편에 "●" 가 노출되지 않는다', 줄?.안읽음 ?? true, false);
    });
  });

  await test.case(모두받기, async () => {
    await test.step('안 읽음 우편 첨부 먼저 받기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(안읽음);
      if (줄 !== null && 줄.첨부 !== '첨부 없음') {
        await 창.받기(안읽음);
        await 창.첨부바뀔때까지(안읽음, 줄.첨부);
      }
      await verify('첨부 남은 우편이 2통 표시된다', await 첨부남은수(창), 2, {
        blocker: true,
      });
    });
    await test.step('[모두 받기] 선택', async () => {
      const 창 = await 우편함창.열기(game);
      const 앞하나 = (await 창.줄찾기(모두하나))?.첨부 ?? '';
      const 앞둘 = (await 창.줄찾기(모두둘))?.첨부 ?? '';
      await 창.모두받기();
      const 하나 = await verify('첫 우편이 "첨부 없음" 으로 변경된다', await 창.첨부바뀔때까지(모두하나, 앞하나), '첨부 없음');
      const 둘 = await verify('둘째 우편이 "첨부 없음" 으로 변경된다', await 창.첨부바뀔때까지(모두둘, 앞둘), '첨부 없음');
      await verify('두 우편 모두 "첨부 없음" 으로 변경된다', 하나 && 둘, true);
    });
  });

  await test.case(모두받기알림, async () => {
    await test.step('첨부 우편 두 통 더 보내기', async () => {
      await 창모두닫기(game);
      await 우편지급(admin, '일반 회원', { 제목: 알림하나, 아이템: 물약(1) });
      await 우편지급(admin, '일반 회원', { 제목: 알림둘, 아이템: 물약(2) });
      await 메뉴우편숫자기다리기(game, 2, 40_000);
      const 창 = await 우편함창.열기(game);
      await 창.줄기다리기(알림둘);
      await verify('첨부 남은 우편이 2통 표시된다', await 첨부남은수(창), 2, {
        blocker: true,
      });
      await 알림없을때까지(game);
    });
    await test.step('[모두 받기] 선택 후 알림 대기', async () => {
      const 창 = await 우편함창.열기(game);
      await 창.모두받기();
      const 받음 = (await hud.알림모으기(10_000)).filter((글) => 글.startsWith('받음'));
      await verify('받기 알림이 우편마다 1개씩 2개 노출된다', 받음.length, 2);
    });
  });

  await test.case(받을첨부없음, async () => {
    await test.step('첨부 없는 우편만 있을 때 [모두 받기] 선택', async () => {
      const 창 = await 우편함창.열기(game);
      await 창.줄기다리기(알림둘);
      await verify('모든 우편 줄이 "첨부 없음" 으로 표시된다', await 첨부남은수(창), 0, { blocker: true });
      await 창.모두받기();
      await verify('"받을 첨부가 없습니다" 오류 알림이 노출된다', (await hud.알림기다리기('받을 첨부가 없습니다', 10_000)) !== null, true);
    });
  });

  await test.case(첨부먼저, async () => {
    await test.step('첨부 남은 우편 한 통 보내기', async () => {
      await 창모두닫기(game);
      await 우편지급(admin, '일반 회원', { 제목: 남은첨부, 아이템: 물약(1) });
      await 메뉴우편숫자기다리기(game, 1, 40_000);
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(남은첨부);
      await verify('첨부 남은 우편 줄이 표시된다', 줄?.첨부.includes('체력 물약') ?? false, true, { blocker: true });
    });
    await test.step('그 우편 [삭제] 선택', async () => {
      const 창 = await 우편함창.열기(game);
      await 창.삭제(남은첨부);
      await verify('"첨부를 먼저 받아 주세요" 오류 알림이 노출된다', (await hud.알림기다리기('첨부를 먼저 받아 주세요', 10_000)) !== null, true);
    });
  });

  await test.case(확인창없음, async () => {
    await test.step('첨부 없는 우편 [삭제] 선택', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(받은우편);
      await verify('첨부 없는 우편 줄이 표시된다', 줄?.첨부 === '첨부 없음', true, { blocker: true });
      await 창.삭제(받은우편);
      await 창.줄사라질때까지(받은우편);
      await verify('삭제 확인 창이 노출되지 않는다', await 안내창.떴나(), false);
    });
  });

  await test.case(삭제사라짐, async () => {
    await test.step('첨부를 받은 우편 [삭제] 선택 후 목록 대기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(모두하나);
      await verify('첨부를 받은 우편 줄이 표시된다', 줄?.첨부 === '첨부 없음', true, { blocker: true });
      await 창.삭제(모두하나);
      await verify('그 우편 줄이 목록에서 사라진다', await 창.줄사라질때까지(모두하나), true);
    });
  });
});
