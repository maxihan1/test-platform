import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 메뉴우편숫자, 메뉴우편숫자기다리기, 메뉴우편숫자색, 빨강인가, 색16진, 지급우편상태 } from './helpers/read.helper.js';
import { QA우편회수, 계정되돌리기, 우편지급 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로, 창모두닫기 } from './helpers/scene.helper.js';
import { 우편함창 } from './pages/mail.page.js';

const 첫째 = '[QA] TP066 QA 첫째';
const 둘째 = '[QA] TP066 QA 둘째';

const 메뉴숫자둘 = defineCase({
  tcId: 'BRMO-FN-MAIL-010',
  name: '로비 화면 메뉴 영역 진입 시 메뉴 우편 숫자가 2 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 남은 우편 2통 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 빨간숫자 = defineCase({
  tcId: 'BRMO-FN-MAIL-009',
  name: '로비 화면 메뉴 우편 버튼 영역 진입 시 메뉴 [우편] 버튼에 "우편 2" 가 빨간 숫자로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 남은 우편 2통 상태'],
  params: null,
  expected: null,
});

const 숫자색 = defineCase({
  tcId: 'BRMO-FN-WIN-015',
  name: '로비 화면 메뉴 우편 숫자 색 영역 진입 시 메뉴 우편 숫자가 빨강(#FF6B5C)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 첨부 남은 우편 2통 상태'],
  params: null,
  expected: null,
});

const 맨위줄 = defineCase({
  tcId: 'BRMO-FN-MAIL-003',
  name: '로비 화면 [우편함] 창 진입 시 맨 위 줄에 "QA 둘째" 우편이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · "QA 첫째" 뒤에 "QA 둘째" 우편 도착 상태'],
  params: null,
  expected: null,
});

const 안읽음점 = defineCase({
  tcId: 'BRMO-FN-MAIL-004',
  name: '로비 화면 안 읽은 우편이 든 [우편함] 창 진입 시 우편 제목 앞에 금색 "●" 가 붙어 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 안 읽은 우편 상태'],
  params: null,
  expected: null,
});

const 줄구성 = defineCase({
  tcId: 'BRMO-FN-MAIL-037',
  name: '로비 화면 우편 줄 진입 시 우편 줄에 제목 · " · " · 첨부 줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편함 창 노출 상태'],
  params: null,
  expected: null,
});

const 첨부글 = defineCase({
  tcId: 'BRMO-FN-MAIL-038',
  name: '로비 화면 우편 줄 첨부 영역 진입 시 금색 "첨부: 체력 물약 x2, 100 골드" 가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 체력 물약 2개 · 100 골드 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 금색글 = defineCase({
  tcId: 'BRMO-FN-WIN-018',
  name: '로비 화면 우편 줄 "●" · 첨부 글 영역 진입 시 "●" 와 "첨부:" 글이 금색(#FFD152)으로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 안 읽은 첨부 우편 상태'],
  params: null,
  expected: null,
});

const 받기버튼 = defineCase({
  tcId: 'BRMO-FN-MAIL-040',
  name: '로비 화면 우편 줄 버튼 영역 진입 시 [받기] 버튼이 첨부 있는 줄에 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편함 창 노출 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-066',
  name: '첨부가 남은 우편 두 통이 든 우편함을 열어 메뉴 숫자 · 줄 차례 · 안 읽음 표시 · 첨부 글 · 버튼을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [메뉴숫자둘, 빨간숫자, 숫자색, 맨위줄, 안읽음점, 줄구성, 첨부글, 금색글, 받기버튼],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);

  await test.cleanup('QA 우편 회수 · 일반 회원 기준 상태로 되돌리기', async () => {
    await QA우편회수(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원을 기준 상태로 되돌려 로그인한 뒤 첨부 우편 두 통을 보내고 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 우편지급(admin, '일반 회원', {
      제목: 첫째,
      아이템: [{ itemName: '체력 물약', quantity: 1 }],
    });
    await 우편지급(admin, '일반 회원', {
      제목: 둘째,
      아이템: [{ itemName: '체력 물약', quantity: 2 }],
      골드: 100,
    });
    await 로비로(game, admin);
  });

  await test.case(메뉴숫자둘, async () => {
    await test.step('메뉴 영역 진입', async () => {
      await 창모두닫기(game);
      await verify('운영툴 지급 우편이 보냄 상태로 표시된다', await 지급우편상태(admin, 둘째), 'SENT', { blocker: true });
      await verify('메뉴 우편 숫자가 2 로 표시된다', await 메뉴우편숫자기다리기(game, 2, 40_000), 2);
    });
  });

  await test.case(빨간숫자, async () => {
    await test.step('메뉴 우편 버튼 영역 진입', async () => {
      await verify('운영툴 지급 우편이 보냄 상태로 표시된다', await 지급우편상태(admin, 첫째), 'SENT', { blocker: true });
      const 글 = await verify('메뉴 [우편] 버튼에 "우편 2" 가 표시된다', await hud.메뉴글('우편'), '우편 2');
      const 빨강 = await verify('메뉴 우편 숫자가 빨간색으로 표시된다', 빨강인가(await 메뉴우편숫자색(game)), true);
      await verify('메뉴 [우편] 버튼에 "우편 2" 가 빨간 숫자로 표시된다', 글 && 빨강, true);
    });
  });

  await test.case(숫자색, async () => {
    await test.step('메뉴 우편 숫자 색 영역 진입', async () => {
      await verify('메뉴 우편 숫자가 노출된다', (await 메뉴우편숫자(game)) > 0, true, { blocker: true });
      await verify('메뉴 우편 숫자가 빨강(#FF6B5C)으로 표시된다', await 메뉴우편숫자색(game), '#FF6B5C');
    });
  });

  await test.case(맨위줄, async () => {
    await test.step('[우편함] 창 진입', async () => {
      await verify('운영툴 지급 우편이 보냄 상태로 표시된다', await 지급우편상태(admin, 둘째), 'SENT', { blocker: true });
      const 창 = await 우편함창.열기(game);
      await 창.줄기다리기(둘째);
      const 줄들 = await 창.우편줄들();
      await verify('맨 위 줄에 "QA 둘째" 우편이 표시된다', 줄들[0]?.제목.includes('QA 둘째') ?? false, true);
    });
  });

  await test.case(안읽음점, async () => {
    await test.step('안 읽은 우편이 든 [우편함] 창 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(둘째);
      await verify('"QA 둘째" 우편 줄이 표시된다', 줄 !== null, true, {
        blocker: true,
      });
      const 점 = await verify('우편 제목 앞에 "●" 가 붙어 표시된다', 줄?.안읽음 ?? false, true);
      const 금색 = await verify('"●" 가 금색(#FFD152)으로 표시된다', await 창.점색(둘째), '#FFD152');
      await verify('우편 제목 앞에 금색 "●" 가 붙어 표시된다', 점 && 금색, true);
    });
  });

  await test.case(줄구성, async () => {
    await test.step('우편 줄 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(둘째);
      await verify('"QA 둘째" 우편 줄이 표시된다', 줄 !== null, true, {
        blocker: true,
      });
      const 제목 = await verify('우편 줄에 제목이 표시된다', (줄?.제목 ?? '') !== '', true);
      const 가운데 = await verify('우편 줄 둘째 줄에 " · " 가 표시된다', 줄?.보낸이.includes('·') ?? false, true);
      const 첨부 = await verify('우편 줄에 첨부 줄이 표시된다', (줄?.첨부 ?? '').startsWith('첨부'), true);
      await verify('우편 줄에 제목 · " · " · 첨부 줄이 표시된다', 제목 && 가운데 && 첨부, true);
    });
  });

  await test.case(첨부글, async () => {
    await test.step('우편 줄 첨부 영역 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(둘째);
      await verify('"QA 둘째" 우편 줄이 표시된다', 줄 !== null, true, {
        blocker: true,
      });
      const 글 = await verify('"첨부: 체력 물약 x2, 100 골드" 가 표시된다', 줄?.첨부 ?? '', '첨부: 체력 물약 x2, 100 골드');
      const 색 = await verify('첨부 글이 금색(#FFD152)으로 표시된다', 색16진(await 창.첨부글색(둘째)), '#FFD152');
      await verify('금색 "첨부: 체력 물약 x2, 100 골드" 가 표시된다', 글 && 색, true);
    });
  });

  await test.case(금색글, async () => {
    await test.step('우편 줄 "●" · 첨부 글 영역 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(둘째);
      await verify('안 읽은 우편 줄이 표시된다', 줄?.안읽음 ?? false, true, {
        blocker: true,
      });
      const 점 = await verify('"●" 가 금색(#FFD152)으로 표시된다', await 창.점색(둘째), '#FFD152');
      const 첨부 = await verify('"첨부:" 글이 금색(#FFD152)으로 표시된다', 색16진(await 창.첨부글색(둘째)), '#FFD152');
      await verify('"●" 와 "첨부:" 글이 금색(#FFD152)으로 표시된다', 점 && 첨부, true);
    });
  });

  await test.case(받기버튼, async () => {
    await test.step('우편 줄 버튼 영역 진입', async () => {
      const 창 = await 우편함창.열기(game);
      const 둘째줄 = await 창.줄기다리기(둘째);
      await verify('"QA 둘째" 우편 줄이 표시된다', 둘째줄 !== null, true, {
        blocker: true,
      });
      const 첫째줄 = await 창.줄찾기(첫째);
      const 하나 = await verify('"QA 첫째" 줄에 [받기] 버튼이 노출된다', 첫째줄?.버튼들.includes('받기') ?? false, true);
      const 둘 = await verify('"QA 둘째" 줄에 [받기] 버튼이 노출된다', 둘째줄?.버튼들.includes('받기') ?? false, true);
      await verify('[받기] 버튼이 첨부 있는 줄에 노출된다', 하나 && 둘, true);
    });
  });
});
