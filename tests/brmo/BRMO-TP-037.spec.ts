import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 가방아이템수, 던전다시들어가기 } from './helpers/dungeon.helper.js';
import { GM보스처치, GM순간이동, GM쓰러지기, 계정되돌리기 } from './helpers/game-state.helper.js';
import { 로그인하기, 장면 } from './helpers/scene.helper.js';
import { 던전화면 } from './pages/dungeon.page.js';
import { 결과화면 } from './pages/result.page.js';

const 보스처치알림 = defineCase({
  tcId: 'BRMO-FN-REWARD-011',
  name: '보스 방 보스 임프 처치 시 "보스 처치! … 획득" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['보스 방 · 보스 임프 처치 직전 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 가방하나늘기 = defineCase({
  tcId: 'BRMO-FN-REWARD-006',
  name: '보스 방 가방 아이템 수를 세고 보스 임프 처치 시 가방 아이템이 1개 늘어난다',
  platforms: ['android'],
  precondition: ['보스 방 · 가방 아이템 수 확인 상태'],
  params: null,
  expected: null,
});

const 승리결과시간 = defineCase({
  tcId: 'BRMO-FN-FAINT-009',
  name: '보스 방 보스 임프 처치 후 대기 시 7초 뒤 결과 화면에 "승리!" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['보스 방 · 보스 임프 처치 직전 상태'],
  params: null,
  expected: null,
});

const 결과HUD = defineCase({
  tcId: 'BRMO-FN-RESULT-005',
  name: '승리 결과 화면 진입 시 결과 화면에 상단 바 · 메뉴 · 채팅 띠가 노출된다',
  platforms: ['android'],
  precondition: ['승리 결과 화면'],
  params: null,
  expected: null,
});

const 조명색 = defineCase({
  tcId: 'BRMO-FN-RESULT-001',
  name: '승리 결과 화면 장면 조명 색 영역 진입 시 승리 결과 조명 색이 패배 결과 조명 색과 다르게 표시된다',
  platforms: ['android'],
  precondition: ['승리 결과 화면 · 패배 결과 조명 색 기록 상태'],
  params: null,
  expected: null,
});

const 다시하기없음 = defineCase({
  tcId: 'BRMO-FN-RESULT-004',
  name: '승리 결과 화면 버튼 영역 진입 시 [다시 하기] 버튼이 노출되지 않는다',
  platforms: ['android'],
  precondition: ['승리 결과 화면'],
  params: null,
  expected: null,
});

const 메인메뉴로 = defineCase({
  tcId: 'BRMO-FN-RESULT-003',
  name: '승리 결과 화면 [메인 메뉴로] 버튼 선택 시 접속이 끊기고 메인 메뉴 [로그인] 창으로 이동한다',
  platforms: ['android'],
  precondition: ['승리 결과 화면'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-037',
  name: '보스 방으로 가서 보스 임프를 처치해 알림과 승리 결과 화면을 보고 메인 메뉴로 나간다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태', '탱커 던전 입장 상태'],
  cases: [보스처치알림, 가방하나늘기, 승리결과시간, 조명색, 다시하기없음, 메인메뉴로, 결과HUD],
});

test(procedure, async ({ game, admin, params }) => {
  const 화면 = new 던전화면(game);
  const hud = new HUD부품(game);

  await test.cleanup('일반 회원 기준 상태로 되돌리기(보스 처치 보상 · 레벨)', async () => {
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('일반 회원 로그인 후 탱커로 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 던전다시들어가기(game, admin, 0);
  });

  const 보스방가기 = async (): Promise<number> => {
    if ((await 장면(game)) !== 'BossRoom') await 던전다시들어가기(game, admin, 0);
    await GM순간이동(game, 'boss');
    return (await 화면.적들('ImpBoss')).length;
  };

  const 승리만들기 = async (): Promise<결과화면 | null> => {
    await 던전다시들어가기(game, admin, 0);
    await GM순간이동(game, 'boss');
    await GM보스처치(game);
    return 결과화면.뜰때까지(game, 30_000).then(
      (r) => r.화면,
      () => null,
    );
  };

  await test.case(보스처치알림, async () => {
    await test.step('보스 임프 처치', async () => {
      await verify('보스 방에 보스 임프가 1마리 노출된다', await 보스방가기(), 1, { blocker: true });
      await GM보스처치(game);
      await verify('"보스 처치! … 획득" 알림이 노출된다', (await hud.알림기다리기('보스 처치!', 15_000)) !== null, true);
    });
  });

  await test.case(가방하나늘기, async () => {
    await test.step('가방 아이템 수를 세고 보스 임프 처치', async () => {
      await 던전다시들어가기(game, admin, 0);
      await verify('보스 방에 보스 임프가 1마리 노출된다', await 보스방가기(), 1, { blocker: true });
      const 앞 = await 가방아이템수(game);
      await GM보스처치(game);
      await hud.알림기다리기('보스 처치!', 15_000);
      await verify('가방 아이템이 1개 늘어난다', await 가방아이템수(game), 앞 + 1);
    });
  });

  await test.case(승리결과시간, async () => {
    await test.step('보스 임프 처치 후 대기', async () => {
      await 던전다시들어가기(game, admin, 0);
      await verify('보스 방에 보스 임프가 1마리 노출된다', await 보스방가기(), 1, { blocker: true });
      const 앞 = Date.now();
      await GM보스처치(game);
      const 뒤 = Date.now();
      const 뜸 = await 결과화면.뜰때까지(game, 30_000).then(
        (r) => ({ 화면: r.화면, 때: 뒤 + r.걸린ms }),
        () => null,
      );
      const 이른가 = 뜸 === null || 뜸.때 - 앞 < 7_000;
      const 늦은가 = 뜸 === null || 뜸.때 - 뒤 > 9_000;
      const 안이름 = await verify('보스 임프 처치 뒤 7초가 되기 전에는 결과 화면이 노출되지 않는다', 이른가, false);
      const 안늦음 = await verify('보스 임프 처치 뒤 9초 안에 결과 화면이 노출된다', 늦은가, false);
      const 글 = await verify('결과 화면에 "승리!" 문구가 노출된다', 뜸 === null ? '' : await 뜸.화면.결과글(), '승리!');
      await verify('7초 뒤 결과 화면에 "승리!" 문구가 노출된다', 안이름 && 안늦음 && 글, true);
    });
  });

  await test.case(조명색, async () => {
    await test.step('결과 화면 장면 조명 색 영역 진입', async () => {
      const 승리 = (await 장면(game)) === 'PostGame' ? (await 결과화면.뜰때까지(game, 10_000)).화면 : await 승리만들기();
      await verify('결과 화면에 "승리!" 문구가 노출된다', 승리 === null ? '' : await 승리.결과글(), '승리!', { blocker: true });
      const 승리색 = 승리 === null ? [] : await 승리.조명색();
      await 던전다시들어가기(game, admin, 0);
      await GM쓰러지기(game);
      const 패배 = (await 결과화면.뜰때까지(game, 30_000)).화면;
      await verify('결과 화면에 "다시 도전" 문구가 노출된다', await 패배.결과글(), '다시 도전', { blocker: true });
      const 패배색 = await 패배.조명색();
      await verify('승리 결과 조명 색이 패배 결과 조명 색과 다르게 표시된다', JSON.stringify(승리색) !== JSON.stringify(패배색), true);
    });
  });

  await test.case(다시하기없음, async () => {
    await test.step('결과 화면 버튼 영역 진입', async () => {
      const 승리 = await 승리만들기();
      await verify('결과 화면에 "승리!" 문구가 노출된다', 승리 === null ? '' : await 승리.결과글(), '승리!', { blocker: true });
      const 글들 = 승리 === null ? [] : await 승리.글들();
      await verify(
        '[다시 하기] 버튼이 노출되지 않는다',
        글들.some((g) => g.includes('다시 하기')),
        false,
      );
    });
  });

  await test.case(메인메뉴로, async () => {
    await test.step('[메인 메뉴로] 버튼 선택', async () => {
      const 승리 = (await 장면(game)) === 'PostGame' ? (await 결과화면.뜰때까지(game, 10_000)).화면 : await 승리만들기();
      await verify('결과 화면에 "승리!" 문구가 노출된다', 승리 === null ? '' : await 승리.결과글(), '승리!', { blocker: true });
      await 승리?.메인메뉴로누르기();
      await verify('접속이 끊기고 메인 메뉴 [로그인] 창으로 이동한다', await 장면(game), 'MainMenu');
    });
  });

  await test.case(결과HUD, async () => {
    await test.step('결과 화면 진입', async () => {
      await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
      const 결과 = await 승리만들기();
      await verify('결과 화면에 "승리!" 문구가 노출된다', 결과 === null ? '' : await 결과.결과글(), '승리!', { blocker: true });
      const 상단바 = await verify('결과 화면에 상단 바가 노출된다', await hud.떴나(), true);
      const 메뉴 = await verify(
        '결과 화면에 메뉴가 노출된다',
        await hud.메뉴글('가방').then(
          () => true,
          () => false,
        ),
        true,
      );
      const 채팅띠 = await verify(
        '결과 화면에 채팅 띠가 노출된다',
        await hud.채팅띠줄().then(
          () => true,
          () => false,
        ),
        true,
      );
      await verify('결과 화면에 상단 바 · 메뉴 · 채팅 띠가 노출된다', 상단바 && 메뉴 && 채팅띠, true);
    });
  });
});
