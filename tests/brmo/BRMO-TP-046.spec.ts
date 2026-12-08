import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 계정, 계정되돌리기, 봇모두끄기, 봇시키기, 봇켜기, 서버상태, 접속끊기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 메인메뉴로, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';
import { 로비화면 } from './pages/lobby.page.js';

const 둘째번호 = defineCase({
  tcId: 'BRMO-FN-LOBBY-010',
  name: '두 번째 플레이어 봇이 들어온 로비에 일반 회원으로 로그인 시 정보 상자의 P 번호가 P2 로 표시된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 두명 = defineCase({
  tcId: 'BRMO-FN-LOBBY-002',
  name: '두 번째 플레이어 봇이 들어온 로비에 일반 회원으로 로그인 후 접속 인원 영역 진입 시 로비에 "2명 접속 중" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇 로비 접속 상태'],
  params: null,
  expected: null,
});

const 입장안내 = defineCase({
  tcId: 'BRMO-FN-LOBBY-023',
  name: '로비 화면 세 번째 플레이어 봇 접속 시 로비 화면에 "… 님이 입장했습니다" 안내 글이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로비 상태'],
  params: null,
  expected: null,
});

const 퇴장안내 = defineCase({
  tcId: 'BRMO-FN-LOBBY-024',
  name: '로비 화면 세 번째 플레이어 봇 접속 끊기 시 로비 화면에 "… 님이 나갔습니다" 안내 글이 노출된다',
  platforms: ['android'],
  precondition: ['일반 회원 로비 · 세 번째 플레이어 봇 접속 상태'],
  params: null,
  expected: null,
});

const 같은카드 = defineCase({
  tcId: 'BRMO-FN-LOBBY-017',
  name: '로비 화면 첫 번째 탱커 카드 선택 시 같은 카드에 두 사람 이름이 함께 표시된다',
  platforms: ['android'],
  precondition: ['봇이 첫 번째 탱커 카드 선택 · 확정 전 상태'],
  params: null,
  expected: null,
});

const 먼저확정 = defineCase({
  tcId: 'BRMO-FN-LOBBY-018',
  name: '로비 화면 [준비!] 로 카드 확정 시 봇의 탱커 카드 선택이 풀린다',
  platforms: ['android'],
  precondition: ['봇과 내가 같은 탱커 카드 선택 상태'],
  params: null,
  expected: null,
});

const 남의확정카드 = defineCase({
  tcId: 'BRMO-FN-LOBBY-019',
  name: '로비 화면 같은 궁수 카드 선택 후 [준비!] 선택 시 궁수 카드가 내 카드로 확정되지 않는다',
  platforms: ['android'],
  precondition: ['봇이 궁수 카드 확정 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

const 확정뒤고르기 = defineCase({
  tcId: 'BRMO-FN-LOBBY-021',
  name: '로비 화면 다른 카드 선택 시 확정한 카드가 변경되지 않는다',
  platforms: ['android'],
  precondition: ['봇 · 나 모두 카드 확정 상태'],
  params: null,
  expected: null,
});

const 파티초상화 = defineCase({
  tcId: 'BRMO-FN-LOBBY-001',
  name: '로비 화면 던전 이동 대기 시 던전 파티 초상화에 두 번째 플레이어 봇이 노출된다',
  platforms: ['android'],
  precondition: ['봇 · 나 모두 카드 확정 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-046',
  name: '두 번째 플레이어 봇이 먼저 들어온 로비에 접속해 P 번호 · 입장 안내를 보고 같은 카드를 다투다가 함께 던전에 들어간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [둘째번호, 두명, 같은카드, 먼저확정, 남의확정카드, 확정뒤고르기, 파티초상화, 입장안내, 퇴장안내],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';
  let 둘째 = '';

  await test.cleanup('봇 끄기 · 세 번째 플레이어 계정 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
  });

  await test.step('두 번째 플레이어 봇을 먼저 로비에 넣은 뒤 일반 회원 로그인', async () => {
    await 메인메뉴로(game);
    둘째 = await 봇켜기(admin, '두 번째 플레이어');
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(둘째번호, async () => {
    await test.step('일반 회원으로 로그인', async () => {
      await 로그인하기(game, 아이디, 비밀번호);
      const 로비 = await 로비화면.열기(game);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await verify('정보 상자의 P 번호가 P2 로 표시된다', await 로비.P번호기다리기('P2'), 'P2');
    });
  });

  await test.case(두명, async () => {
    await test.step('일반 회원으로 로그인 후 접속 인원 영역 진입', async () => {
      await 로그인하기(game, 아이디, 비밀번호);
      const 로비 = await 로비화면.열기(game);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await verify('로비에 "2명 접속 중" 문구가 노출된다', await 로비.접속인원글기다리기('2명 접속 중'), '2명 접속 중');
    });
  });

  await test.case(같은카드, async () => {
    await test.step('첫 번째 탱커 카드 선택', async () => {
      const 로비 = await 로비화면.열기(game);
      await 봇시키기(admin, 둘째, 'seat:0');
      const 봇카드 = await 로비.카드이름글기다리기(0, 둘째);
      await verify('첫 번째 탱커 카드에 봇 이름이 표시된다', (봇카드 ?? '').includes(둘째), true, { blocker: true });
      await 로비.카드고르기(0);
      const 이름글 = (await 로비.카드이름글기다리기(0, 아이디)) ?? '';
      const 봇 = await verify('첫 번째 탱커 카드에 두 번째 플레이어 봇 이름이 표시된다', 이름글.includes(둘째), true);
      const 나 = await verify('첫 번째 탱커 카드에 일반 회원 이름이 표시된다', 이름글.includes(아이디), true);
      await verify('같은 카드에 두 사람 이름이 함께 표시된다', 봇 && 나, true);
    });
  });

  await test.case(먼저확정, async () => {
    await test.step('[준비!] 로 카드 확정', async () => {
      const 로비 = await 로비화면.열기(game);
      const 이름글 = (await 로비.카드이름글(0)) ?? '';
      await verify('첫 번째 탱커 카드에 두 사람 이름이 함께 표시된다', 이름글.includes(둘째) && 이름글.includes(아이디), true, { blocker: true });
      await 로비.준비누르기();
      await 로비.준비글기다리기('준비 취소');
      await verify('봇의 탱커 카드 선택이 풀린다', ((await 로비.카드이름글(0)) ?? '').includes(둘째), false);
    });
  });

  await test.case(남의확정카드, async () => {
    await test.step('같은 궁수 카드 선택 후 [준비!] 선택', async () => {
      const 로비 = await 로비화면.열기(game);
      if ((await 로비.준비글()) === '준비 취소') await 로비.준비누르기();
      await 로비.준비글기다리기('준비!');
      await 봇시키기(admin, 둘째, 'seat:2');
      await 봇시키기(admin, 둘째, 'ready');
      const 봇카드 = await 로비.카드이름글기다리기(2, 둘째);
      await verify('궁수 카드에 봇 이름이 표시된다', (봇카드 ?? '').includes(둘째), true, { blocker: true });
      await 로비.카드고르기(2);
      await 로비.준비누르기();
      await 로비.준비글기다리기('준비 취소', 3_000);
      await verify('궁수 카드가 내 카드로 확정되지 않는다', ((await 로비.카드이름글(2)) ?? '').includes(아이디), false);
      if ((await 로비.준비글()) === '준비 취소') await 로비.준비누르기();
    });
  });

  await test.case(확정뒤고르기, async () => {
    await test.step('다른 카드 선택', async () => {
      const 로비 = await 로비화면.열기(game);
      await 로비.준비글기다리기('준비!');
      await 로비.카드고르기(0);
      await 로비.카드이름글기다리기(0, 아이디);
      await 로비.준비누르기();
      await verify('[준비!] 버튼 자리에 "준비 취소" 가 표시된다', await 로비.준비글기다리기('준비 취소'), '준비 취소', { blocker: true });
      await 로비.카드고르기(4);
      await 로비.카드이름글기다리기(4, 아이디, 3_000);
      await verify('확정한 카드가 변경되지 않는다', ((await 로비.카드이름글(0)) ?? '').includes(아이디), true);
    });
  });

  await test.case(파티초상화, async () => {
    await test.step('던전 이동 대기', async () => {
      if ((await 장면(game)) === 'CharSelect') {
        const 로비 = await 로비화면.열기(game);
        await 봇시키기(admin, 둘째, 'seat:2');
        await 봇시키기(admin, 둘째, 'ready');
        if ((await 로비.준비글()) !== '준비 취소') {
          await 로비.카드고르기(0);
          await 로비.준비누르기();
        }
      }
      const 던전 = await 던전화면.뜰때까지(game);
      await verify('던전 화면으로 이동한다', await 장면(game), 'BossRoom', {
        blocker: true,
      });
      await verify('던전 파티 초상화에 두 번째 플레이어 봇이 노출된다', (await 던전.초상화이름('동료')).includes(둘째), true);
    });
  });

  await test.case(입장안내, async () => {
    await test.step('던전에서 로비 화면으로 돌아가기', async () => {
      await 로비로(game, admin);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
    });
    await test.step('세 번째 플레이어 봇 접속', async () => {
      const 로비 = await 로비화면.열기(game);
      const 셋째 = await 봇켜기(admin, '세 번째 플레이어');
      const 안내 = await 로비.입장안내기다리기(`${셋째} 님이 입장했습니다`);
      await verify('로비 화면에 "… 님이 입장했습니다" 안내 글이 노출된다', 안내 !== null, true);
    });
  });

  await test.case(퇴장안내, async () => {
    await test.step('세 번째 플레이어 봇 접속 끊기', async () => {
      const 로비 = await 로비화면.열기(game);
      const 셋째 = 계정('세 번째 플레이어').아이디;
      const 접속자 = (await 서버상태(admin)).players.map((p) => p.user);
      await verify('세 번째 플레이어 봇이 접속 중이다', 접속자.includes(셋째), true, { blocker: true });
      await 접속끊기(admin, '세 번째 플레이어');
      const 안내 = await 로비.입장안내기다리기(`${셋째} 님이 나갔습니다`);
      await verify('로비 화면에 "… 님이 나갔습니다" 안내 글이 노출된다', 안내 !== null, true);
    });
  });
});
