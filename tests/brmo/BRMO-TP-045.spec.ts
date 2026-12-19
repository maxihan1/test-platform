import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { GM보낸시각, 단독던전으로, 던전인원, 보스문바뀔때까지, 보스문열림, 새알림띠기다리기, 스위치밟힘, 알림들, 장면바뀔때까지, 지금구역, 체력바뀔때까지, 한마리만부르기 } from './helpers/dungeon.helper.js';
import { 계정꺼내기, 기준으로되돌리기 } from './helpers/game-state.helper.js';
import { GM레벨, GM순간이동, GM쓰러지기 } from './helpers/gm.helper.js';
import { 로비로, 지금장면 } from './helpers/play.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';
import { 결과화면 } from './pages/postgame.page.js';

const 패배결과 = defineCase({
  tcId: 'BRMO-FN-FAINT-006',
  name: '던전 채팅 칸에 "/gm faint" 입력 시 2.5초 뒤 결과 화면에 "다시 도전" 이 노출된다',
  platforms: ['android'],
  precondition: ['던전 단독 진입 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true, account: '일반 회원' }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true, account: '일반 회원' }),
  }),
  expected: null,
});

const 승리결과 = defineCase({
  tcId: 'BRMO-FN-FAINT-008',
  name: '던전 채팅 칸에 "/gm killboss" 입력 시 7초 뒤 결과 화면에 "승리!" 가 노출된다',
  platforms: ['android'],
  precondition: ['보스 방 단독 진입 상태'],
  elements: ['monster:ImpBoss'],
  params: null,
  expected: null,
});

const 결과에서로비 = defineCase({
  tcId: 'BRMO-FN-FAINT-009',
  name: '결과 화면에서 12초 기다리기 시 로비 화면으로 이동한다',
  platforms: ['android'],
  precondition: ['결과 화면'],
  params: null,
  expected: null,
});

const 임프사라짐 = defineCase({
  tcId: 'BRMO-FN-FAINT-010',
  name: '던전 임프 체력을 0 으로 만드는 공격 시 임프가 바로 사라진다',
  platforms: ['android'],
  precondition: ['임프 1마리 소환 상태'],
  elements: ['monster:Imp'],
  params: null,
  expected: null,
});

const 스위치열림 = defineCase({
  tcId: 'BRMO-FN-FAINT-013',
  name: '던전 바닥 스위치 밟기 시 알림 줄에 "문이 열렸습니다!" 가 노출된다',
  platforms: ['android'],
  precondition: ['바닥 스위치 위 이동 상태'],
  params: null,
  expected: null,
});

const 스위치닫힘 = defineCase({
  tcId: 'BRMO-FN-FAINT-014',
  name: '던전 바닥 스위치에서 내려오기 시 알림 줄에 "문이 닫힙니다" 가 노출된다',
  platforms: ['android'],
  precondition: ['보스 문 열림 상태'],
  params: null,
  expected: null,
});

const 순간이동열림 = defineCase({
  tcId: 'BRMO-FN-FAINT-017',
  name: '던전 "/gm tp switch" 로 바닥 스위치 위에 서기 시 던전 알림 줄에 "문이 열렸습니다!" 가 노출된다',
  platforms: ['android'],
  precondition: ['보스 문 닫힘 상태'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-045',
  name: '쓰러짐 · 승패 — 던전에서 차례로 해 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [패배결과, 승리결과, 결과에서로비, 임프사라짐, 스위치열림, 스위치닫힘, 순간이동열림],
});

test(procedure, async ({ game, admin, params }) => {
  const 일반 = 계정꺼내기(params.loginId, params.loginPassword, '일반 회원');

  await test.cleanup('봇 · 점검 · QA 공지를 치우고 일반 회원을 기준 상태로 되돌린다', async () => {
    await 기준으로되돌리기(admin, [일반]);
  });

  await test.step('로비 화면 진입', async () => {
    await 로비로(game, admin, 일반.아이디, 일반.비밀번호);
    await verify('일반 회원 로그인 상태', await 지금장면(game), '로비', { blocker: true });
  });

  const 단독인원글 = async (): Promise<string> => `${await 지금장면(game)} ${String(await 던전인원(admin))}명`;

  await test.case(패배결과, async () => {
    await test.step('채팅 칸에 "/gm faint" 입력', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await verify('던전 단독 진입 상태', await 단독인원글(), '던전 1명', { blocker: true });
      const 보낸때 = await GM보낸시각(game, '/gm faint');
      const 결과 = await 결과화면.열기(game, 15);
      const 걸린초 = (Date.now() - 보낸때) / 1000;
      const 글 = await verify('결과 화면에 "다시 도전" 이 노출된다', await 결과.결과글(), '다시 도전');
      const 때 = await verify('결과 화면까지 2.5초 안팎이 걸린다', Math.abs(걸린초 - 2.5) <= 0.5, true);
      await verify('2.5초 뒤 결과 화면에 "다시 도전" 이 노출된다', 글 && 때, true);
    });
  });

  await test.case(승리결과, async () => {
    await test.step('채팅 칸에 "/gm killboss" 입력', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await GM순간이동(game, 'boss');
      await verify('보스 방 단독 진입 상태', `${await 지금구역(game)} ${String(await 던전인원(admin))}명`, '보스 방 1명', { blocker: true });
      const 보낸때 = await GM보낸시각(game, '/gm killboss');
      const 결과 = await 결과화면.열기(game, 20);
      const 걸린초 = (Date.now() - 보낸때) / 1000;
      const 글 = await verify('결과 화면에 "승리!" 가 노출된다', await 결과.결과글(), '승리!');
      const 때 = await verify('결과 화면까지 7초 안팎이 걸린다', Math.abs(걸린초 - 7) <= 1.4, true);
      await verify('7초 뒤 결과 화면에 "승리!" 가 노출된다', 글 && 때, true);
    });
  });

  await test.case(결과에서로비, async () => {
    await test.step('결과 화면에서 12초 기다리기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await GM쓰러지기(game);
      await 결과화면.열기(game, 15);
      const 뜬때 = Date.now();
      await verify('결과 화면', await 지금장면(game), '결과', { blocker: true });
      const 장면 = await 장면바뀔때까지(game, '로비', 16);
      const 걸린초 = (Date.now() - 뜬때) / 1000;
      const 이동 = await verify('결과 화면에서 로비 화면으로 바뀐다', 장면, '로비');
      const 때 = await verify('결과 화면이 뜬 뒤 10~14초 사이에 로비로 바뀐다', 걸린초 >= 10 && 걸린초 <= 14, true);
      await verify('로비 화면으로 이동한다', 이동 && 때, true);
    });
  });

  await test.case(임프사라짐, async () => {
    await test.step('임프 체력을 0 으로 만드는 공격', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await GM레벨(game, 30);
      await verify('임프 1마리 소환 상태', await 한마리만부르기(game, 'imp'), 1, { blocker: true });
      const 던전 = await 던전화면.열기(game);
      await 던전.대상공격(던전화면.임프);
      await 체력바뀔때까지(game, 던전화면.임프, 15, 10);
      const 사라짐 = await 던전.사라질때까지(던전화면.임프, 2).then(
        () => true,
        () => false,
      );
      await verify('임프가 바로 사라진다', 사라짐, true);
    });
  });

  await test.case(스위치열림, async () => {
    await test.step('던전 바닥 스위치 밟기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      const 앞 = await 알림들(game);
      await GM순간이동(game, 'switch');
      await verify('바닥 스위치 위 이동 상태', await 스위치밟힘(game), true, { blocker: true });
      await verify('알림 줄에 "문이 열렸습니다!" 가 노출된다', await 새알림띠기다리기(game, 앞, '문이 열렸습니다', 10), '문이 열렸습니다!');
    });
  });

  await test.case(스위치닫힘, async () => {
    await test.step('바닥 스위치에서 내려오기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await GM순간이동(game, 'switch');
      await 보스문바뀔때까지(game, false, 10);
      await verify('보스 문 열림 상태', await 보스문열림(game), true, { blocker: true });
      const 앞 = await 알림들(game);
      await GM순간이동(game, 'boss');
      await verify('알림 줄에 "문이 닫힙니다" 가 노출된다', await 새알림띠기다리기(game, 앞, '문이 닫힙니다', 10), '문이 닫힙니다');
    });
  });

  await test.case(순간이동열림, async () => {
    await test.step('"/gm tp switch" 로 바닥 스위치 위에 서기', async () => {
      await 단독던전으로(game, admin, 일반, 0);
      await GM순간이동(game, 'boss');
      await 보스문바뀔때까지(game, true, 10);
      await verify('보스 문 닫힘 상태', await 보스문열림(game), false, { blocker: true });
      const 앞 = await 알림들(game);
      await GM순간이동(game, 'switch');
      await verify('던전 알림 줄에 "문이 열렸습니다!" 가 노출된다', await 새알림띠기다리기(game, 앞, '문이 열렸습니다', 10), '문이 열렸습니다!');
    });
  });
});
