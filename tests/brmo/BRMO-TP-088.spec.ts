import { defineCase, defineProcedure, test, verify } from '@platform/kit';
import { z } from 'zod';

import { HUD부품 } from './components/hud.component.js';
import { 봇기록수, 접속끊길때까지 } from './helpers/read.helper.js';
import { 계정, 계정되돌리기, 봇기록기다리기, 봇모두끄기, 봇시키기, 봇켜기, 접속끊기 } from './helpers/game-state.helper.js';
import { 기준상태로그인, 로비로 } from './helpers/scene.helper.js';
import { 초대창 } from './pages/invite.page.js';

const 초대자나감 = defineCase({
  tcId: 'BRMO-FN-PARTY-029',
  name: '로비 화면 봇 접속 끊은 뒤 초대 창 [수락] 선택 시 "초대한 사람이 나갔습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 파티 초대 받은 상태'],
  techniques: ['동등 분할'],
  params: z.object({
    loginId: z.string().describe('일반 회원 아이디').optional().meta({ secret: true }),
    loginPassword: z.string().describe('일반 회원 비밀번호').optional().meta({ secret: true }),
  }),
  expected: null,
});

const 인원가득 = defineCase({
  tcId: 'BRMO-FN-PARTY-030',
  name: '로비 화면 그 파티가 4명이 된 뒤 초대 창 [수락] 선택 시 "파티 인원이 가득 찼습니다" 알림이 노출된다',
  platforms: ['android'],
  precondition: ['로비 화면 · 두 번째 플레이어 봇 파티 초대 받은 상태'],
  techniques: ['동등 분할'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'BRMO-TP-088',
  name: '봇이 보낸 파티 초대를 받은 채 상황이 바뀐 뒤 수락해 실패 문구를 본다',
  platforms: ['android'],
  precondition: ['일반 회원 로그인 상태'],
  cases: [초대자나감, 인원가득],
});

test(procedure, async ({ game, admin, params }) => {
  const hud = new HUD부품(game);
  const 둘째 = 계정('두 번째 플레이어').아이디;
  const 채울봇들 = [계정('세 번째 플레이어').아이디, 계정('네 번째 플레이어').아이디, 계정('새 계정').아이디];
  const 내이름 = params.loginId ?? 계정('일반 회원').아이디;
  const 초대떴나 = async (): Promise<boolean> =>
    초대창.뜰때까지(game, '파티 초대').then(
      () => true,
      () => false,
    );

  await test.cleanup('봇 끄기 · 봇 계정 넷과 일반 회원 처음 상태로 되돌리기', async () => {
    await 봇모두끄기(admin);
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '네 번째 플레이어', 'base');
    await 계정되돌리기(admin, '새 계정', 'new');
    await 계정되돌리기(admin, '일반 회원', 'base');
  });

  await test.step('봇 계정과 일반 회원을 기준 상태로 되돌린 뒤 봇 넷이 접속한 로비 화면 진입', async () => {
    await 계정되돌리기(admin, '두 번째 플레이어', 'base');
    await 계정되돌리기(admin, '세 번째 플레이어', 'base');
    await 계정되돌리기(admin, '네 번째 플레이어', 'base');
    await 계정되돌리기(admin, '새 계정', 'new');
    await 기준상태로그인(game, admin, params.loginId ?? '', params.loginPassword ?? '');
    await 로비로(game, admin);
    await 봇켜기(admin, '두 번째 플레이어');
    await 봇켜기(admin, '세 번째 플레이어');
    await 봇켜기(admin, '네 번째 플레이어');
    await 봇켜기(admin, '새 계정');
  });

  await test.case(초대자나감, async () => {
    await test.step('두 번째 플레이어 봇 파티 초대 받기', async () => {
      await 봇시키기(admin, 둘째, `party_invite:${내이름}`);
      await verify('받은 [파티 초대] 초대 창이 1개 이상 노출된다', await 초대떴나(), true, { blocker: true });
    });
    await test.step('봇 접속 끊은 뒤 초대 창 [수락] 선택', async () => {
      await 접속끊기(admin, '두 번째 플레이어');
      await 접속끊길때까지(admin, 둘째);
      await (await 초대창.뜰때까지(game, '파티 초대')).수락();
      await verify('"초대한 사람이 나갔습니다" 알림이 노출된다', (await hud.알림기다리기('초대한 사람이 나갔습니다', 10_000)) !== null, true);
    });
  });

  await test.case(인원가득, async () => {
    await test.step('두 번째 플레이어 봇 파티 초대를 받은 채 그 파티를 4명으로 채우기', async () => {
      await 봇켜기(admin, '두 번째 플레이어');
      await 봇시키기(admin, 둘째, `party_invite:${내이름}`);
      await 초대창.뜰때까지(game, '파티 초대');
      const 앞둘 = await 봇기록수(admin, 둘째);
      for (const 봇 of 채울봇들) {
        const 앞 = await 봇기록수(admin, 봇);
        await 봇시키기(admin, 둘째, `party_invite:${봇}`);
        await 봇기록기다리기(admin, 봇, '파티에 초대했습니다', 앞);
        await 봇시키기(admin, 봇, `party_accept:${둘째}`);
      }
      const 가득 = await 봇기록기다리기(admin, 둘째, `${채울봇들[2] ?? ''} 님이 파티에 들어왔습니다`, 앞둘).then(
        () => true,
        () => false,
      );
      await verify('두 번째 플레이어 봇 파티에 네 번째 사람이 들어온 알림이 표시된다', 가득, true, { blocker: true });
      await verify('받은 [파티 초대] 초대 창이 1개 이상 노출된다', await 초대떴나(), true, { blocker: true });
    });
    await test.step('그 파티가 4명이 된 뒤 초대 창 [수락] 선택', async () => {
      await (await 초대창.뜰때까지(game, '파티 초대')).수락();
      await verify('"파티 인원이 가득 찼습니다" 알림이 노출된다', (await hud.알림기다리기('파티 인원이 가득 찼습니다', 10_000)) !== null, true);
    });
  });
});
