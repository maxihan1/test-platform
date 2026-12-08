import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 메뉴우편숫자, 메뉴우편숫자기다리기, 지급우편상태 } from './helpers/read.helper.js';
import { QA우편회수, 계정되돌리기, 우편지급 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로, 창모두닫기 } from './helpers/scene.helper.js';
import { 우편함창 } from './pages/mail.page.js';

const 첫우편 = '[QA] TP065 QA 우편';
const 둘째우편 = '[QA] TP065 둘째';

const 우편창노출 = defineCase({
  tcId: 'BRMO-FN-SCREEN-010',
  name: '로비 화면 메뉴 [우편] 선택 시 [우편함] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 창제목 = defineCase({
  tcId: 'BRMO-FN-MAIL-036',
  name: '로비 화면 우편함 창 진입 시 우편함 창 제목에 "우편함" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편함 창 노출 상태'],
  params: null,
  expected: null,
});

const 빈우편함글 = defineCase({
  tcId: 'BRMO-FN-MAIL-014',
  name: '로비 화면 [우편함] 창 진입 시 "받은 우편이 없습니다" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편 0통 상태'],
  params: null,
  expected: null,
});

const 숫자없는메뉴 = defineCase({
  tcId: 'BRMO-FN-MAIL-011',
  name: '로비 화면 메뉴 영역 진입 시 메뉴 우편 버튼이 숫자 없이 "우편" 으로 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편 0통 상태'],
  params: null,
  expected: null,
});

const 새우편알림 = defineCase({
  tcId: 'BRMO-FN-MAIL-013',
  name: '로비 화면 운영툴로 첨부 우편 1통 보내기 시 "새 우편 1통이 도착했습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 접속 중 상태'],
  params: null,
  expected: null,
});

const 새우편줄 = defineCase({
  tcId: 'BRMO-FN-MAIL-043',
  name: '로비 화면 우편 도착 뒤 메뉴 [우편] 선택 시 우편함 목록에 새 우편 줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편함 창 닫힘 · 우편 새로 도착 상태'],
  params: null,
  expected: null,
});

const 지급우편줄 = defineCase({
  tcId: 'BRMO-FN-MAIL-001',
  name: '로비 화면 운영툴 지급 우편이 든 [우편함] 창 진입 시 운영툴 지급으로 보낸 우편 줄이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 운영툴 지급 우편 도착 상태'],
  params: null,
  expected: null,
});

const 제목첨부줄 = defineCase({
  tcId: 'BRMO-FN-MAIL-002',
  name: '로비 화면 제목 "QA 우편" 우편이 든 [우편함] 창 진입 시 우편 줄에 제목 "QA 우편" 과 첨부 "체력 물약" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 제목 "QA 우편" · 체력 물약 첨부 우편 도착 상태'],
  params: null,
  expected: null,
});

const 메뉴숫자증가 = defineCase({
  tcId: 'BRMO-FN-MAIL-012',
  name: '로비 화면 운영툴로 우편 1통 보낸 뒤 35초 대기 시 메뉴 우편 숫자가 1 늘어난다',
  platforms: ['android'],
  precondition: ['로비 화면 · 우편함 창 닫힘 상태'],
  params: null,
  expected: null,
});

const 받기후읽음 = defineCase({
  tcId: 'BRMO-FN-MAIL-017',
  name: '로비 화면 그 우편 [받기] 선택 시 그 우편 줄이 읽음 · "첨부 없음" 으로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 안 읽은 첨부 우편 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-065',
  name: '빈 우편함을 열어 빈 상태를 보고, 운영툴로 우편을 보내 알림과 목록에 들어오는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [우편창노출, 창제목, 빈우편함글, 숫자없는메뉴, 새우편알림, 새우편줄, 지급우편줄, 제목첨부줄, 메뉴숫자증가, 받기후읽음],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);

  await test.cleanup('QA 우편 회수 · 일반 회원 기준 상태로 되돌리기', async () => {
    await QA우편회수(admin);
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원을 기준 상태로 되돌린 뒤 로비 화면 진입', async () => {
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(우편창노출, async () => {
    await test.step('메뉴 [우편] 선택', async () => {
      await verify('로비 화면 상단 바가 노출된다', await hud.떴나(), true, {
        blocker: true,
      });
      const 창 = await 우편함창.열기(game);
      await verify('[우편함] 창이 노출된다', await 우편함창.열렸나(game), true);
      await verify('[우편함] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', await 창.배치문제(), []);
    });
  });

  await test.case(창제목, async () => {
    await test.step('우편함 창 진입', async () => {
      const 창 = await 우편함창.열기(game);
      await verify('[우편함] 창 목록 영역이 노출된다', await 우편함창.열렸나(game), true, { blocker: true });
      await verify('우편함 창 제목에 "우편함" 문구가 노출된다', (await 창.제목()).includes('우편함'), true);
    });
  });

  await test.case(빈우편함글, async () => {
    await test.step('[우편함] 창 진입', async () => {
      const 창 = await 우편함창.열기(game);
      await verify('우편함 우편 줄이 0건 표시된다', (await 창.우편줄들()).length, 0, { blocker: true });
      await verify('"받은 우편이 없습니다" 문구가 노출된다', await 창.빈상태글(), '받은 우편이 없습니다');
    });
  });

  await test.case(숫자없는메뉴, async () => {
    await test.step('메뉴 영역 진입', async () => {
      const 창 = await 우편함창.열기(game);
      await verify('우편함 우편 줄이 0건 표시된다', (await 창.우편줄들()).length, 0, { blocker: true });
      await 창모두닫기(game);
      await verify('우편함 창이 노출되지 않는다', await 우편함창.열렸나(game), false, { blocker: true });
      await verify('메뉴 우편 버튼이 숫자 없이 "우편" 으로 노출된다', await hud.메뉴글('우편'), '우편');
    });
  });

  await test.case(새우편알림, async () => {
    await test.step('운영툴로 첨부 우편 1통 보내기', async () => {
      await verify('로비 화면 상단 바가 노출된다', await hud.떴나(), true, {
        blocker: true,
      });
      await 우편지급(admin, '일반 회원', {
        제목: 첫우편,
        아이템: [{ itemName: '체력 물약', quantity: 1 }],
      });
      await verify('"새 우편 1통이 도착했습니다" 알림이 노출된다', (await hud.알림기다리기('새 우편 1통이 도착했습니다', 40_000)) !== null, true);
    });
  });

  await test.case(새우편줄, async () => {
    await test.step('우편함 창 닫힘 확인 전 창 닫기', async () => {
      await 창모두닫기(game);
      await verify('우편함 창이 노출되지 않는다', await 우편함창.열렸나(game), false, { blocker: true });
      await verify('운영툴 지급 우편이 보냄 상태로 표시된다', await 지급우편상태(admin, 첫우편), 'SENT', { blocker: true });
    });
    await test.step('우편 도착 뒤 메뉴 [우편] 선택', async () => {
      const 창 = await 우편함창.열기(game);
      await verify('우편함 목록에 새 우편 줄이 표시된다', (await 창.줄기다리기(첫우편)) !== null, true);
    });
  });

  await test.case(지급우편줄, async () => {
    await test.step('운영툴 지급 우편이 든 [우편함] 창 진입', async () => {
      await verify('운영툴 지급 우편이 보냄 상태로 표시된다', await 지급우편상태(admin, 첫우편), 'SENT', { blocker: true });
      const 창 = await 우편함창.열기(game);
      await verify('운영툴 지급으로 보낸 우편 줄이 표시된다', (await 창.줄기다리기(첫우편)) !== null, true);
    });
  });

  await test.case(제목첨부줄, async () => {
    await test.step('제목 "QA 우편" 우편이 든 [우편함] 창 진입', async () => {
      await verify('운영툴 지급 우편이 보냄 상태로 표시된다', await 지급우편상태(admin, 첫우편), 'SENT', { blocker: true });
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(첫우편);
      const 제목보임 = await verify('우편 줄에 제목 "QA 우편" 이 표시된다', 줄?.제목.includes('QA 우편') ?? false, true);
      const 첨부보임 = await verify('우편 줄에 첨부 "체력 물약" 이 표시된다', 줄?.첨부.includes('체력 물약') ?? false, true);
      await verify('우편 줄에 제목 "QA 우편" 과 첨부 "체력 물약" 이 표시된다', 제목보임 && 첨부보임, true);
    });
  });

  await test.case(메뉴숫자증가, async () => {
    await test.step('운영툴로 우편 1통 보낸 뒤 35초 대기', async () => {
      await 창모두닫기(game);
      await verify('우편함 창이 노출되지 않는다', await 우편함창.열렸나(game), false, { blocker: true });
      const 앞 = await 메뉴우편숫자(game);
      await 우편지급(admin, '일반 회원', {
        제목: 둘째우편,
        아이템: [{ itemName: '체력 물약', quantity: 1 }],
      });
      const 뒤 = await 메뉴우편숫자기다리기(game, 앞 + 1, 40_000);
      await verify('메뉴 우편 숫자가 1 늘어난다', 뒤 - 앞, 1);
    });
  });

  await test.case(받기후읽음, async () => {
    await test.step('[우편함] 창에서 안 읽은 첨부 우편 줄 찾기', async () => {
      const 창 = await 우편함창.열기(game);
      const 줄 = await 창.줄기다리기(둘째우편);
      await verify('안 읽은 우편 줄이 표시된다', 줄?.안읽음 ?? false, true, {
        blocker: true,
      });
    });
    await test.step('그 우편 [받기] 선택', async () => {
      const 창 = await 우편함창.열기(game);
      const 앞첨부 = (await 창.줄찾기(둘째우편))?.첨부 ?? '';
      await 창.받기(둘째우편);
      await 창.첨부바뀔때까지(둘째우편, 앞첨부);
      const 줄 = await 창.줄찾기(둘째우편);
      const 읽음 = await verify('그 우편 줄이 읽음으로 변경된다', 줄?.안읽음 ?? true, false);
      const 첨부없음 = await verify('그 우편 줄이 "첨부 없음" 으로 변경된다', 줄?.첨부 ?? '', '첨부 없음');
      await verify('그 우편 줄이 읽음 · "첨부 없음" 으로 변경된다', 읽음 && 첨부없음, true);
    });
  });
});
