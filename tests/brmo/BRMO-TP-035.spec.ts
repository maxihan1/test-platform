import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { 봇과던전들어가기 } from './helpers/dungeon.helper.js';
import { GM쓰러지기, GM읽기, 값꺼내기, 봇모두끄기 } from './helpers/game-state.helper.js';
import { 로그인하기 } from './helpers/scene.helper.js';
import { 결과화면 } from './pages/result.page.js';

const 봇끊김결과 = defineCase({
  tcId: 'BRMO-FN-FAINT-008',
  name: '두 번째 플레이어 봇과 던전 입장 · 내 영웅 쓰러짐 상태 봇 접속 끊기 시 2.5초 뒤 결과 화면에 "다시 도전" 문구가 노출된다',
  platforms: ['android'],
  precondition: ['두 번째 플레이어 봇과 던전 입장 · 내 영웅 쓰러짐 상태'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-035',
  name: '봇과 함께 던전에 들어가 내가 쓰러진 채 봇이 접속을 끊어 결과 화면으로 가는 것을 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [봇끊김결과],
});

test(procedure, async ({ game, admin, params }) => {
  await test.cleanup('켜 둔 봇 끄기', async () => {
    await 봇모두끄기(admin);
  });

  await test.step('일반 회원 로그인 후 두 번째 플레이어 봇과 던전 진입', async () => {
    await 로그인하기(game, params.loginId ?? '', params.loginPassword ?? '');
    await 봇과던전들어가기(game, admin, 2, 0);
  });

  await test.case(봇끊김결과, async () => {
    await test.step('봇 접속 끊기', async () => {
      await GM쓰러지기(game);
      const 체력 = 값꺼내기(await GM읽기(game, 'stat'), '체력') ?? '';
      await verify('GM stat 체력이 0 으로 표시된다', 체력.split('/')[0], '0', {
        blocker: true,
      });
      const 앞 = Date.now();
      await 봇모두끄기(admin);
      const 뒤 = Date.now();
      const 뜸 = await 결과화면.뜰때까지(game, 30_000).then(
        (r) => ({ 화면: r.화면, 때: 뒤 + r.걸린ms }),
        () => null,
      );
      const 이른가 = 뜸 === null || 뜸.때 - 앞 < 2_500;
      const 늦은가 = 뜸 === null || 뜸.때 - 뒤 > 4_000;
      const 안이름 = await verify('봇 접속을 끊고 2.5초가 되기 전에는 결과 화면이 노출되지 않는다', 이른가, false);
      const 안늦음 = await verify('봇 접속을 끊고 4초 안에 결과 화면이 노출된다', 늦은가, false);
      const 글 = await verify('결과 화면에 "다시 도전" 문구가 노출된다', 뜸 === null ? '' : await 뜸.화면.결과글(), '다시 도전');
      await verify('2.5초 뒤 결과 화면에 "다시 도전" 문구가 노출된다', 안이름 && 안늦음 && 글, true);
    });
  });
});
