import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 알림없을때까지 } from './helpers/read.helper.js';
import { 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로 } from './helpers/scene.helper.js';
import { 친구파티창 } from './pages/friend.page.js';

const 친구창노출 = defineCase({
  tcId: 'BRMO-FN-SCREEN-012',
  name: '로비 화면 메뉴 [친구] 선택 시 [친구 · 파티] 창이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 친구창제목 = defineCase({
  tcId: 'BRMO-FN-FRIEND-024',
  name: '로비 화면 친구 · 파티 창 진입 시 창 제목에 "친구 · 파티" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 · 파티 창 노출 상태'],
  params: null,
  expected: null,
});

const 이름칸안내 = defineCase({
  tcId: 'BRMO-FN-FRIEND-025',
  name: '로비 화면 이름 입력칸 영역 진입 시 이름 입력칸 안내 글에 "캐릭터 이름" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 · 파티 창 노출 상태'],
  params: null,
  expected: null,
});

const 친구0명 = defineCase({
  tcId: 'BRMO-FN-FRIEND-032',
  name: '로비 화면 친구 머리줄 영역 진입 시 친구 머리줄에 "친구 0명" 이 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 0명 상태'],
  params: null,
  expected: null,
});

const 받은신청없음 = defineCase({
  tcId: 'BRMO-FN-FRIEND-028',
  name: '로비 화면 친구 · 파티 창 위쪽 영역 진입 시 "받은 친구 신청" 영역이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 받은 친구 신청 없음 상태'],
  params: null,
  expected: null,
});

const 나가기없음 = defineCase({
  tcId: 'BRMO-FN-FRIEND-030',
  name: '로비 화면 친구 · 파티 창 아래쪽 영역 진입 시 [파티 나가기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 파티 없음 상태'],
  params: null,
  expected: null,
});

const 파티없음 = defineCase({
  tcId: 'BRMO-FN-PARTY-022',
  name: '로비 화면 친구 · 파티 창 파티 영역 진입 시 "파티 없음" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 파티 없음 상태'],
  techniques: ['경계값 분석'],
  params: null,
  expected: null,
});

const 빈칸신청 = defineCase({
  tcId: 'BRMO-FN-FRIEND-026',
  name: '로비 화면 [친구 신청] 버튼 선택 시 알림과 친구 목록이 변경되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 이름 입력칸 비움 상태'],
  params: null,
  expected: null,
});

const 빈칸초대 = defineCase({
  tcId: 'BRMO-FN-FRIEND-027',
  name: '로비 화면 [파티 초대] 버튼 선택 시 알림과 파티 표시가 변경되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 이름 입력칸 비움 상태'],
  params: null,
  expected: null,
});

const 공백신청 = defineCase({
  tcId: 'BRMO-FN-DUP-010',
  name: '로비 화면 이름 입력칸에 공백 3자 입력 후 [친구 신청] 선택 시 알림과 친구 목록이 변경되지 않는다',
  platforms: ['android'],
  precondition: ['로비 화면 · 친구 · 파티 창 노출 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-078',
  name: '친구도 파티도 없는 상태로 친구 · 파티 창을 열어 빈 창 모양을 보고 빈 이름 칸으로 버튼을 눌러 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [친구창노출, 친구창제목, 이름칸안내, 친구0명, 받은신청없음, 나가기없음, 파티없음, 빈칸신청, 빈칸초대, 공백신청],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('친구 · 파티 없는 일반 회원으로 로비 화면 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
  });

  await test.case(친구창노출, async () => {
    await test.step('메뉴 [친구] 선택', async () => {
      await verify('로비 화면 상단 바가 노출된다', await hud.떴나(), true, {
        blocker: true,
      });
      const 창 = await 친구파티창.열기(game);
      await verify('[친구 · 파티] 창이 노출된다', await 친구파티창.열렸나(game), true);
      await verify('[친구 · 파티] 창의 선택 가능한 요소가 화면 안에 노출되고 서로 겹치지 않는다', await 창.배치문제(), []);
    });
  });

  await test.case(친구창제목, async () => {
    await test.step('친구 · 파티 창 진입', async () => {
      const 창 = await 친구파티창.열기(game);
      await verify('[친구 · 파티] 창 목록 영역이 노출된다', await 친구파티창.열렸나(game), true, { blocker: true });
      await verify('창 제목에 "친구 · 파티" 문구가 노출된다', (await 창.제목()).includes('친구 · 파티'), true);
    });
  });

  await test.case(이름칸안내, async () => {
    await test.step('이름 입력칸 영역 진입', async () => {
      const 창 = await 친구파티창.열기(game);
      await verify('[친구 · 파티] 창 목록 영역이 노출된다', await 친구파티창.열렸나(game), true, { blocker: true });
      await verify('이름 입력칸 안내 글에 "캐릭터 이름" 문구가 노출된다', (await 창.이름칸안내글()).includes('캐릭터 이름'), true);
    });
  });

  await test.case(친구0명, async () => {
    await test.step('친구 머리줄 영역 진입', async () => {
      const 구역 = await (await 친구파티창.열기(game)).구역();
      await verify('친구 줄이 0건 표시된다', 구역.친구줄들.length, 0, {
        blocker: true,
      });
      await verify('친구 머리줄에 "친구 0명" 이 표시된다', 구역.친구머리, '친구 0명');
    });
  });

  await test.case(받은신청없음, async () => {
    await test.step('친구 · 파티 창 위쪽 영역 진입', async () => {
      const 구역 = await (await 친구파티창.열기(game)).구역();
      await verify('받은 친구 신청 줄이 0건 표시된다', 구역.받은신청줄들.length, 0, { blocker: true });
      await verify('"받은 친구 신청" 영역이 노출되지 않는다', 구역.받은신청머리, null);
    });
  });

  await test.case(나가기없음, async () => {
    await test.step('친구 · 파티 창 아래쪽 영역 진입', async () => {
      const 창 = await 친구파티창.열기(game);
      await verify('파티원 줄이 0건 표시된다', (await 창.구역()).파티원줄들.length, 0, { blocker: true });
      await verify('[파티 나가기] 버튼이 노출되지 않는다', await 창.파티나가기있나(), false);
    });
  });

  await test.case(파티없음, async () => {
    await test.step('친구 · 파티 창 파티 영역 진입', async () => {
      const 구역 = await (await 친구파티창.열기(game)).구역();
      await verify('파티원 줄이 0건 표시된다', 구역.파티원줄들.length, 0, {
        blocker: true,
      });
      await verify('"파티 없음" 문구가 노출된다', 구역.파티머리, '파티 없음');
    });
  });

  await test.case(빈칸신청, async () => {
    await test.step('이름 입력칸 비우기', async () => {
      const 넣은글 = await (await 친구파티창.열기(game)).이름넣기('');
      await verify('이름 입력칸이 비어 표시된다', 넣은글, '', {
        blocker: true,
      });
      await 알림없을때까지(game);
    });
    await test.step('[친구 신청] 버튼 선택', async () => {
      const 창 = await 친구파티창.열기(game);
      const 앞 = (await 창.구역()).친구줄들.length;
      await 창.친구신청누르기();
      const 알림 = await verify('알림이 노출되지 않는다', (await hud.알림모으기(3_000)).length, 0);
      const 목록 = await verify('친구 목록 줄 수가 그대로 표시된다', (await 창.구역()).친구줄들.length, 앞);
      await verify('알림과 친구 목록이 변경되지 않는다', 알림 && 목록, true);
    });
  });

  await test.case(빈칸초대, async () => {
    await test.step('이름 입력칸 다시 비우기', async () => {
      const 넣은글 = await (await 친구파티창.열기(game)).이름넣기('');
      await verify('이름 입력칸이 비어 표시된다', 넣은글, '', {
        blocker: true,
      });
      await 알림없을때까지(game);
    });
    await test.step('[파티 초대] 버튼 선택', async () => {
      const 창 = await 친구파티창.열기(game);
      const 앞 = (await 창.구역()).파티머리;
      await 창.파티초대누르기();
      const 알림 = await verify('알림이 노출되지 않는다', (await hud.알림모으기(3_000)).length, 0);
      const 파티 = await verify('파티 표시가 그대로 표시된다', (await 창.구역()).파티머리, 앞);
      await verify('알림과 파티 표시가 변경되지 않는다', 알림 && 파티, true);
    });
  });

  await test.case(공백신청, async () => {
    await test.step('이름 입력칸에 공백 3자 입력 후 [친구 신청] 선택', async () => {
      const 창 = await 친구파티창.열기(game);
      await verify('[친구 · 파티] 창 목록 영역이 노출된다', await 친구파티창.열렸나(game), true, { blocker: true });
      await 알림없을때까지(game);
      const 앞 = (await 창.구역()).친구줄들.length;
      await 창.친구신청('   ');
      const 알림 = await verify('알림이 노출되지 않는다', (await hud.알림모으기(3_000)).length, 0);
      const 목록 = await verify('친구 목록 줄 수가 그대로 표시된다', (await 창.구역()).친구줄들.length, 앞);
      await verify('알림과 친구 목록이 변경되지 않는다', 알림 && 목록, true);
    });
  });
});
