import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 고른캐릭터자리, 내고양이, 다른칸수, 칸들읽기, 캐릭터로들어가기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "Player@BossRoom3": {"PlayerMovement.RunSpeed":7,"PlayerMovement.WalkSpeed":4,"PlayerMovement.MaxStamina":10,"PlayerStatus.Data.FeedTime":0.2,"PlayerStatus.Data.RunSpeed":7,"PlayerStatus.Data.BombRange":6,"PlayerStatus.Data.WalkSpeed":4,"PlayerMovement.RotationSpeed":800,"PlayerMovement.SyncThreshold":10,"PlayerStatus.Data.AuraRadius":7,"PlayerStatus.Data.AttackBonus":30,"ClientCharacter.HitStopSeconds":0.06,"PlayerStatus.Data.AttackDamage":30,"PlayerStatus.Data.CareFeedSpeed":2,"PlayerStatus.Data.StingCooltime":0,"PlayerMovement.PlantingMoveSpeed":3,"PlayerStatus.Data.ExplosionRange":5,"PlayerStatus.Data.AuraDamageBonus":0.2,"PlayerStatus.Data.MeleeAttackRate":0,"PlayerStatus.Data.MeleeAttackRange":2,"PlayerStatus.Data.PlantingRotSpeed":150,"PlayerInputSender.k_FeedHoldSeconds":0.3,"PlayerStatus.Data.PlantingMoveSpeed":3,"ServerCharacter.k_BombServerCooldown":4.5,"PlayerStatus.Data.CareBonusEveryFeeds":2,"PlayerStatus.Data.MeleeAttackCenterPullback":0.3},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-CHAR-018',
  name: '보보로 고른 소심한 눈사람 판 보보 고양이 값 읽기 시 요구사항 값과 다른 보보 고양이 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['보보로 고른 소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

const 케이스2 = defineCase({
  tcId: 'CAT-FN-CHAR-019',
  name: '보보로 고른 소심한 눈사람 판 고른 캐릭터 번호 읽기 시 보보의 캐릭터 번호가 1 이고 캐릭터 목록 첫째가 Lumi 로 설정된다',
  platforms: ['windows'],
  precondition: ['보보로 고른 소심한 눈사람 판 웨이브 전'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-029',
  name: '보보로 소심한 눈사람 판에 들어가 고양이 값과 고른 캐릭터 번호를 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1, 케이스2],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('보보로 고른 소심한 눈사람 판 진입', async () => {
    await 캐릭터로들어가기(game, 'BoboData', '소심한 눈사람', 'BossRoom3');
  });

  await test.case(케이스1, async () => {
    await test.step('보보 고양이 값 읽기', async () => {
      await verify('보보로 소심한 눈사람 판이 열린다', await 캐릭터로들어가기(game, 'BoboData', '소심한 눈사람', 'BossRoom3'), 'BoboData', { blocker: true });
      const 기대 = 값['Player@BossRoom3'];
      const 읽음: Record<string, unknown> | null = await 칸들읽기(game, 내고양이, 기대);
      if (읽음 === null) await verify.unread('보보 고양이 값 비교', 'Player@BossRoom3 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('보보 고양이 값 비교', 'data:Player@BossRoom3', 읽음, 기대));
      await verify('요구사항 값과 다른 보보 고양이 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });

  await test.case(케이스2, async () => {
    await test.step('고른 캐릭터 번호 읽기', async () => {
      await verify('보보로 소심한 눈사람 판이 열린다', await 캐릭터로들어가기(game, 'BoboData', '소심한 눈사람', 'BossRoom3'), 'BoboData', { blocker: true });
      await verify('보보의 캐릭터 번호가 1 로 설정된다', Number(await game.get(고른캐릭터자리, 'NetworkAvatarState.AvatarIndex.Value')), 1);
    });
    await test.step('캐릭터 목록 읽기', async () => {
      const 첫째 = String(await game.get(고른캐릭터자리, 'NetworkAvatarState.m_AvatarRegistry.m_Avatars[0]')).split(' ')[0];
      await verify('캐릭터 목록 첫째가 Lumi 로 설정된다', 첫째, 'Lumi');
    });
  });
});
