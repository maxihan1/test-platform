import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇모두끄기 } from './helpers/game-state.helper.js';
import { 로그인하기, 로비로, 장면 } from './helpers/scene.helper.js';
import { 로비화면 } from './pages/lobby.page.js';

const 제목 = defineCase({
  tcId: 'BRMO-FN-LOBBY-003',
  smoke: true,
  name: '로비 화면 진입 시 왼쪽 위 화면 제목에 "영웅을 선택하세요!" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다른 접속자 없음'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 카드직업 = defineCase({
  tcId: 'BRMO-FN-HERO-001',
  name: '로비 화면 영웅 카드 영역 진입 시 영웅 카드 8장이 탱커 2 · 궁수 2 · 마법사 2 · 도적 2 로 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

const 직업안내 = defineCase({
  tcId: 'BRMO-FN-LOBBY-009',
  name: '로비 화면 정보 상자 영역 진입 시 정보 상자에 "직업을 선택하세요" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 영웅 카드 고르기 전 상태'],
  params: null,
  expected: null,
});

const 환영 = defineCase({
  tcId: 'BRMO-FN-LOBBY-008',
  name: '로비 화면 정보 상자 환영 글 영역 진입 시 정보 상자에 "환영합니다, P1!" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다른 접속자 없음'],
  params: null,
  expected: null,
});

const 번호 = defineCase({
  tcId: 'BRMO-FN-LOBBY-011',
  name: '로비 화면 정보 상자 번호 영역 진입 시 정보 상자의 P 번호가 P1 로 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다른 접속자 없음'],
  params: null,
  expected: null,
});

const 인원 = defineCase({
  tcId: 'BRMO-FN-LOBBY-004',
  name: '로비 접속 인원 영역 진입 시 로비에 "1명 접속 중" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 다른 접속자 없음'],
  params: null,
  expected: null,
});

const 카드이름 = defineCase({
  tcId: 'BRMO-FN-LOBBY-006',
  name: '로비 화면 두 번째 궁수 카드 선택 시 고른 카드에 일반 회원 로그인 아이디가 표시된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 영웅 카드 고르기 전 상태'],
  params: null,
  expected: null,
});

const 탱커정보 = defineCase({
  tcId: 'BRMO-FN-ACT-018',
  name: '로비 화면 탱커 카드 선택 시 오른쪽 정보 상자에 직업 이름 "탱커" 와 스킬 아이콘이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-044',
  name: '혼자 로비에 들어가 제목 · 영웅 카드 · 정보 상자를 보고 영웅 카드를 하나 고른다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [제목, 직업안내, 환영, 번호, 인원, 카드이름, 카드직업, 탱커정보],
});

test(procedure, async ({ game, admin, params }) => {
  const 아이디 = params.loginId ?? '';
  const 비밀번호 = params.loginPassword ?? '';

  await test.cleanup('치울 것 없음 — 켜 둔 봇만 끈다', async () => {
    await 봇모두끄기(admin);
  });

  await test.step('일반 회원 로그인 후 로비 화면 진입', async () => {
    await 로그인하기(game, 아이디, 비밀번호);
    await 로비로(game, admin);
  });

  await test.case(제목, async () => {
    await test.step('로비 화면 진입', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('로비에 "1명 접속 중" 문구가 노출된다', await 로비.접속인원글기다리기('1명 접속 중'), '1명 접속 중', { blocker: true });
      await verify('왼쪽 위 화면 제목에 "영웅을 선택하세요!" 문구가 노출된다', await 로비.제목(), '영웅을 선택하세요!');
    });
  });

  await test.case(직업안내, async () => {
    await test.step('정보 상자 영역 진입', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', { blocker: true });
      await verify('정보 상자에 "직업을 선택하세요" 문구가 노출된다', await 로비.직업안내글(), '직업을 선택하세요');
    });
  });

  await test.case(환영, async () => {
    await test.step('정보 상자 환영 글 영역 진입', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('로비에 "1명 접속 중" 문구가 노출된다', await 로비.접속인원글기다리기('1명 접속 중'), '1명 접속 중', { blocker: true });
      await verify('정보 상자에 "환영합니다, P1!" 문구가 노출된다', await 로비.환영글(), '환영합니다, P1!');
    });
  });

  await test.case(번호, async () => {
    await test.step('정보 상자 번호 영역 진입', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('로비에 "1명 접속 중" 문구가 노출된다', await 로비.접속인원글기다리기('1명 접속 중'), '1명 접속 중', { blocker: true });
      await verify('정보 상자의 P 번호가 P1 로 표시된다', await 로비.P번호(), 'P1');
    });
  });

  await test.case(인원, async () => {
    await test.step('로비 접속 인원 영역 진입', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await verify('로비에 "1명 접속 중" 문구가 노출된다', await 로비.접속인원글(), '1명 접속 중');
    });
  });

  await test.case(카드이름, async () => {
    await test.step('두 번째 궁수 카드 선택', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('정보 상자에 "직업을 선택하세요" 문구가 노출된다', await 로비.직업안내글(), '직업을 선택하세요', { blocker: true });
      await 로비.카드고르기(3);
      const 이름글 = await 로비.카드이름글기다리기(3, 아이디);
      await verify('고른 카드에 일반 회원 로그인 아이디가 표시된다', (이름글 ?? '').includes(아이디), true);
    });
  });

  await test.case(카드직업, async () => {
    await test.step('영웅 카드 영역 진입', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      const 직업들: string[] = [];
      for (let 자리 = 0; 자리 < 8; 자리 += 1) {
        await 로비.카드고르기(자리);
        await 로비.카드이름글기다리기(자리, 아이디);
        직업들.push((await 로비.직업이름()) ?? '');
      }
      const 수 = (직업: string): number => 직업들.filter((g) => g === 직업).length;
      const 여덟 = await verify('영웅 카드가 8장 노출된다', await 로비.카드수(), 8);
      const 탱커 = await verify('탱커 카드가 2장 노출된다', 수('탱커'), 2);
      const 궁수 = await verify('궁수 카드가 2장 노출된다', 수('궁수'), 2);
      const 마법사 = await verify('마법사 카드가 2장 노출된다', 수('마법사'), 2);
      const 도적 = await verify('도적 카드가 2장 노출된다', 수('도적'), 2);
      await verify('영웅 카드 8장이 탱커 2 · 궁수 2 · 마법사 2 · 도적 2 로 노출된다', 여덟 && 탱커 && 궁수 && 마법사 && 도적, true);
    });
  });

  await test.case(탱커정보, async () => {
    await test.step('탱커 카드 선택', async () => {
      const 로비 = await 로비화면.열기(game);
      await verify('로비 화면이 노출된다', await 장면(game), 'CharSelect', {
        blocker: true,
      });
      await 로비.카드고르기(0);
      await 로비.카드이름글기다리기(0, 아이디);
      const 이름 = await verify('정보 상자에 직업 이름 "탱커" 가 노출된다', await 로비.직업이름(), '탱커');
      const 아이콘 = await verify('정보 상자에 스킬 아이콘이 노출된다', await 로비.스킬아이콘있나(1), true);
      await verify('오른쪽 정보 상자에 직업 이름 "탱커" 와 스킬 아이콘이 노출된다', 이름 && 아이콘, true);
    });
  });
});
