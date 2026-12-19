import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 내체력바뀔때까지, 봇과던전으로, 봇던전글, 봇만던전글, 봇만던전으로, 봇쓰러뜨리기, 봇체력, 봇체력바뀔때까지, 새알림띠기다리기, 서버장면기다리기, 알림들, 장면바뀔때까지, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기, 봇시키기, 접속끊기 } from './helpers/game-state.helper.js';
import { GM상태, GM쓰러지기, GM체력, GM회복 } from './helpers/gm.helper.js';
import { 로그인, 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';

const 맞아쓰러짐 = defineCase({
  tcId: 'BRMO-FN-FAINT-001',
  name: '던전 채팅 칸에 "/gm hp 1" 입력 후 임프에게 맞기 시 내 영웅이 쓰러진 상태로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진입 상태'],
  elements: ['monster:Imp'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
    player2Id: z.string().describe('두 번째 플레이어 아이디').optional().meta({ secret: true, account: '두 번째 플레이어' }),
    player2Password: z.string().describe('두 번째 플레이어 비밀번호').optional().meta({ secret: true, account: '두 번째 플레이어' }),
  }),
  expected: null,
});

const 쓰러져공격 = defineCase({
  tcId: 'BRMO-FN-FAINT-003',
  name: '던전 쓰러진 뒤 [공격] 버튼 선택 시 쓴스킬이 바뀌지 않게 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진입 상태'],
  params: null,
  expected: null,
});

const 부활체력 = defineCase({
  tcId: 'BRMO-FN-FAINT-004',
  name: '던전 두 번째 플레이어 선택 후 [부활] 버튼 선택 시 두 번째 플레이어 체력이 400 으로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 쓰러짐 상태'],
  elements: ['skill:부활'],
  params: null,
  expected: null,
});

const 남은사람결과 = defineCase({
  tcId: 'BRMO-FN-FAINT-007',
  name: '던전 두 번째 플레이어를 쓰러뜨린 뒤 일반 회원 접속 끊기 시 남은 두 번째 플레이어가 2.5초 뒤 결과 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진입 상태'],
  params: null,
  expected: null,
});

const 늦게들어가기 = defineCase({
  tcId: 'BRMO-FN-FAINT-011',
  name: '던전 일반 회원으로 로그인 시 던전 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진행 상태'],
  params: null,
  expected: null,
});

const 무작위영웅 = defineCase({
  tcId: 'BRMO-FN-FAINT-012',
  name: '던전 영웅 고르기 없이 일반 회원으로 로그인 시 무작위 영웅으로 던전 화면에 이동한다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 던전 진행 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 쓰러짐알림 = defineCase({
  tcId: 'BRMO-FN-FAINT-015',
  name: '던전 두 번째 플레이어 쓰러뜨리기 시 알림 줄에 "<두 번째 플레이어> 님이 쓰러졌습니다!" 가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 알림 줄에 쓰러짐 알림이 노출된다 · 화면 null)',
  precondition: ['두 번째 플레이어 봇 던전 진입 상태'],
  params: null,
  expected: null,
});

const 부활알림 = defineCase({
  tcId: 'BRMO-FN-FAINT-016',
  name: '던전 두 번째 플레이어 부활 시 알림 줄에 "<두 번째 플레이어> 님이 부활했습니다!" 가 노출된다',
  platforms: ['android'],
  held: '보류 — 남은 Fail(검증 실패: 알림 줄에 부활 알림이 노출된다 · 화면 null)',
  precondition: ['두 번째 플레이어 봇 쓰러짐 상태'],
  elements: ['skill:부활'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-044',
  name: '쓰러짐 · 승패 — 던전에서 다른 플레이어와 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [맞아쓰러짐, 쓰러져공격, 부활체력, 남은사람결과, 늦게들어가기, 무작위영웅, 쓰러짐알림, 부활알림],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');
  const 둘째 = 계정꺼내기(params.player2Id, params.player2Password, '두 번째 플레이어');
  const 같이있음 = '던전 · 인원 2명 · 두 번째 플레이어 있음';
  const 봇만있음 = 'BossRoom · 인원 1명 · 두 번째 플레이어 있음';

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원 · 두 번째 플레이어를 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반, 둘째]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  await test.case(맞아쓰러짐, async () => {
    await test.step('채팅 칸에 "/gm hp 1" 입력 후 임프에게 맞기', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await verify('두 번째 플레이어 봇 던전 진입 상태', await 봇던전글(game, admin, 둘째.아이디), 같이있음, { blocker: true });
      await 한마리만부르기(game, 'imp');
      await GM체력(game, 1);
      await 내체력바뀔때까지(game, 1, 20);
      await verify('내 영웅이 쓰러진 상태로 표시된다', await (await 던전화면.열기(game)).내생존상태(), 'Fainted');
    });
  });

  await test.case(쓰러져공격, async () => {
    await test.step('쓰러진 뒤 [공격] 버튼 선택', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await verify('두 번째 플레이어 봇 던전 진입 상태', await 봇던전글(game, admin, 둘째.아이디), 같이있음, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      if ((await 던전.내체력막대값()) > 0) await GM쓰러지기(game);
      const 앞 = (await GM상태(game))['쓴스킬'] ?? '';
      await 던전.공격();
      await verify('쓴스킬이 바뀌지 않게 표시된다', (await GM상태(game))['쓴스킬'] ?? null, 앞);
    });
  });

  await test.case(부활체력, async () => {
    await test.step('두 번째 플레이어 선택 후 [부활] 버튼 선택', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await GM회복(game);
      await verify('두 번째 플레이어 봇 쓰러짐 상태', await 봇쓰러뜨리기(admin, 둘째.아이디), '0', { blocker: true });
      const 던전 = await 던전화면.열기(game);
      await 던전.동료초상화누르기();
      await 던전.공격();
      await verify('두 번째 플레이어 체력이 400 으로 표시된다', await 봇체력바뀔때까지(admin, 둘째.아이디, '0', 20), '400');
    });
  });

  await test.case(남은사람결과, async () => {
    await test.step('두 번째 플레이어를 쓰러뜨린 뒤 일반 회원 접속 끊기', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await GM회복(game);
      await verify('두 번째 플레이어 봇 던전 진입 상태', await 봇던전글(game, admin, 둘째.아이디), 같이있음, { blocker: true });
      await verify('두 번째 플레이어가 쓰러져 체력이 0 으로 표시된다', await 봇쓰러뜨리기(admin, 둘째.아이디), '0', { blocker: true });
      await 접속끊기(admin, 일반.아이디);
      const 결과 = await 서버장면기다리기(admin, 'PostGame', 15);
      const 이동 = await verify('두 번째 플레이어가 결과 화면으로 이동한다', 결과.장면, 'PostGame');
      const 때 = await verify('결과 화면까지 2.5초 안팎이 걸린다', Math.abs(결과.걸린초 - 2.5) <= 0.5, true);
      await verify('남은 두 번째 플레이어가 2.5초 뒤 결과 화면으로 이동한다', 이동 && 때, true);
    });
  });

  await test.case(늦게들어가기, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await 봇만던전으로(game, admin, 둘째);
      await verify('두 번째 플레이어 봇 던전 진행 상태', await 봇만던전글(admin, 둘째.아이디), 봇만있음, { blocker: true });
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      await verify('던전 화면으로 이동한다', await 장면바뀔때까지(game, '던전', 30), '던전');
    });
  });

  await test.case(무작위영웅, async () => {
    await test.step('영웅 고르기 없이 일반 회원으로 로그인', async () => {
      await 봇만던전으로(game, admin, 둘째);
      await verify('두 번째 플레이어 봇 던전 진행 상태', await 봇만던전글(admin, 둘째.아이디), 봇만있음, { blocker: true });
      await 로그인(game, 일반.아이디, 일반.비밀번호);
      const 던전됨 = await verify('던전 화면으로 이동한다', await 장면바뀔때까지(game, '던전', 30), '던전');
      const 직업 = (await GM상태(game))['직업'] ?? '';
      const 영웅있음 = await verify('네 직업 가운데 하나의 영웅이 정해진다', ['탱커', '궁수', '마법사', '도적'].includes(직업), true);
      await verify('무작위 영웅으로 던전 화면에 이동한다', 던전됨 && 영웅있음, true);
    });
  });

  await test.case(쓰러짐알림, async () => {
    await test.step('두 번째 플레이어 쓰러뜨리기', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await verify('두 번째 플레이어 봇 던전 진입 상태', await 봇던전글(game, admin, 둘째.아이디), 같이있음, { blocker: true });
      const 앞 = await 알림들(game);
      await 봇시키기(admin, 둘째.아이디, 'gm:faint');
      await verify('알림 줄에 "<두 번째 플레이어> 님이 쓰러졌습니다!" 가 노출된다', await 새알림띠기다리기(game, 앞, '쓰러졌습니다', 10), `${둘째.아이디} 님이 쓰러졌습니다!`);
    });
  });

  await test.case(부활알림, async () => {
    await test.step('두 번째 플레이어 부활', async () => {
      await 봇과던전으로(game, admin, 일반, 둘째);
      await GM회복(game);
      if ((await 봇체력(admin, 둘째.아이디)) !== '0') await 봇쓰러뜨리기(admin, 둘째.아이디);
      await verify('두 번째 플레이어 봇 쓰러짐 상태', await 봇체력(admin, 둘째.아이디), '0', { blocker: true });
      const 앞 = await 알림들(game);
      const 던전 = await 던전화면.열기(game);
      await 던전.동료초상화누르기();
      await 던전.공격();
      await verify('알림 줄에 "<두 번째 플레이어> 님이 부활했습니다!" 가 노출된다', await 새알림띠기다리기(game, 앞, '부활했습니다', 15), `${둘째.아이디} 님이 부활했습니다!`);
    });
  });
});
