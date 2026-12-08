import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇모두끄기, 손님봇켜기 } from './helpers/game-state.helper.js';
import { 로비카드확정상태로 } from './helpers/lobby.helper.js';
import { 로그인하기, 로비로, 장면, 장면기다리기 } from './helpers/scene.helper.js';
import { 로비화면 } from './pages/lobby.page.js';

const 카드배치 = defineCase({
  tcId: 'BRMO-FN-CTRL-006',
  name: '로비 화면 영웅 카드 영역 진입 시 영웅 카드 8장이 화면 안전 영역 안쪽에 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 준비글 = defineCase({
  tcId: 'BRMO-FN-LOBBY-012',
  name: '로비 화면 [준비!] 버튼 선택 시 버튼 글자가 "준비 취소" 로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 탱커 카드 선택 상태'],
  params: null,
  expected: null,
});

const 확정버튼 = defineCase({
  tcId: 'BRMO-FN-LOBBY-015',
  name: '로비 화면 확정한 카드 버튼 영역 진입 시 확정한 카드 버튼이 비활성화된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 탱커 카드 확정 상태'],
  params: null,
  expected: null,
});

const 다시고르기 = defineCase({
  tcId: 'BRMO-FN-LOBBY-020',
  name: '로비 화면 [준비 취소] 버튼 선택 후 궁수 카드 선택 시 궁수 카드가 고른 카드로 변경된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 탱커 카드 확정 상태'],
  params: null,
  expected: null,
});

const 던전이동 = defineCase({
  tcId: 'BRMO-FN-LOBBY-022',
  name: '로비 화면 던전 이동 대기 시 3초 뒤 던전 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['혼자 접속 · 카드 확정 직후 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-045',
  name: '혼자 로비에서 카드를 골라 [준비!]로 확정하고 풀었다가 다시 확정해 던전으로 넘어간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [카드배치, 준비글, 확정버튼, 다시고르기, 던전이동],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('켜 둔 손님 봇 끄기', async () => {
    await 봇모두끄기(admin);
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(카드배치, async () => {
    await test.step('영웅 카드 영역 진입', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 여덟 = await verify('영웅 카드가 8장 노출된다', await 로비.카드수(), 8);
      const 밖 = (await game.layout(로비화면.카드묶음)).problems.filter((p) => p.kind === 'outside').map((p) => p.path);
      const 안쪽 = await verify('화면 안전 영역 밖에 걸친 영웅 카드 요소가 노출되지 않는다', 밖.join(', '), '');
      await verify('영웅 카드 8장이 화면 안전 영역 안쪽에 노출된다', 여덟 && 안쪽, true);
    });
  });

  await test.case(준비글, async () => {
    await test.step('[준비!] 버튼 선택', async () => {
      const 로비 = await 로비화면.열기(game);
      await 손님봇켜기(admin, 'qatp045');
      await 로비.접속인원글기다리기('2명 접속 중');
      await 로비.카드고르기(0);
      await 로비.카드이름글기다리기(0, 아이디);
      await verify('정보 상자에 직업 이름 "탱커" 가 노출된다', await 로비.직업이름(), '탱커', { blocker: true });
      await verify('확정 전 탱커 카드 버튼이 활성화된 채 표시된다', await 로비.카드눌림(0), true, { blocker: true });
      await 로비.준비누르기();
      await verify('버튼 글자가 "준비 취소" 로 변경된다', await 로비.준비글기다리기('준비 취소'), '준비 취소');
    });
  });

  await test.case(확정버튼, async () => {
    await test.step('손님 봇을 둔 채 탱커 카드를 확정한 상태로 맞추기', async () => {
      await 로비카드확정상태로(game, admin, 아이디, 0, 'qatp045');
    });
    await test.step('확정한 카드 버튼 영역 진입', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('버튼 글자가 "준비 취소" 로 표시된다', await 로비.준비글(), '준비 취소', { blocker: true });
      await verify('확정한 카드 버튼이 비활성화된다', await 로비.카드눌림기다리기(0, false), false);
    });
  });

  await test.case(다시고르기, async () => {
    await test.step('카드 다시 고르기 전 손님 봇을 둔 채 탱커 카드 확정하기', async () => {
      await 로비카드확정상태로(game, admin, 아이디, 0, 'qatp045');
    });
    await test.step('[준비 취소] 버튼 선택 후 궁수 카드 선택', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('탱커 카드 버튼 글자가 "준비 취소" 로 표시된다', await 로비.준비글(), '준비 취소', { blocker: true });
      await 로비.준비누르기();
      await 로비.준비글기다리기('준비!');
      await 로비.카드고르기(2);
      const 이름글 = await 로비.카드이름글기다리기(2, 아이디);
      const 궁수 = await verify('궁수 카드에 일반 회원 이름이 표시된다', (이름글 ?? '').includes(아이디), true);
      const 탱커 = await verify('탱커 카드에서 일반 회원 이름이 빠진다', ((await 로비.카드이름글(0)) ?? '').includes(아이디), false);
      const 직업 = await verify('정보 상자에 직업 이름 "궁수" 가 노출된다', await 로비.직업이름(), '궁수');
      await verify('궁수 카드가 고른 카드로 변경된다', 궁수 && 탱커 && 직업, true);
    });
  });

  await test.case(던전이동, async () => {
    let 누른때 = 0;
    await test.step('혼자 접속 상태로 궁수 카드 확정', async () => {
      const 로비 = await 로비화면.열기(game);
      await 봇모두끄기(admin);
      await verify('접속 인원이 "1명 접속 중" 으로 표시된다', await 로비.접속인원글기다리기('1명 접속 중'), '1명 접속 중', { blocker: true });
      await 로비.카드고르기(2);
      await 로비.카드이름글기다리기(2, 아이디);
      누른때 = Date.now();
      await 로비.준비누르기();
      await verify('버튼 글자가 "준비 취소" 로 변경된다', await 로비.준비글기다리기('준비 취소'), '준비 취소', { blocker: true });
    });
    await test.step('던전 이동 대기', async () => {
      await game.waitFor(로비화면.카드묶음, { gone: true, timeoutMs: 20_000 });
      const 걸린ms = Date.now() - 누른때;
      const 도착 = await 장면기다리기(game, ['BossRoom'], 60_000);
      const 이르지않게 = await verify('[준비!] 선택 뒤 3초가 지나기 전에는 로비를 떠나지 않는다', 걸린ms >= 3_000, true);
      const 늦지않게 = await verify('[준비!] 선택 뒤 3.6초 안에 로비를 떠난다', 걸린ms <= 3_600, true);
      const 던전 = await verify('던전 장면으로 바뀐다', 도착, 'BossRoom');
      await verify('3초 뒤 던전 화면으로 이동한다', 이르지않게 && 늦지않게 && 던전, true);
    });
  });
});
