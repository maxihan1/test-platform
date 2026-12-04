import { defineCase, defineProcedure, test, verify } from '@platform/kit';

import { type 값표, 내고양이, 다른칸수, 칸들읽기, 캐릭터로들어가기 } from './helpers/table.helper.js';

const 값: 값표 = {
  "Player@BossRoom3_2": {"PlayerMovement.RunSpeed":11,"PlayerMovement.WalkSpeed":8,"PlayerMovement.MaxStamina":10,"PlayerStatus.Data.FeedTime":0.2,"PlayerStatus.Data.RunSpeed":11,"PlayerStatus.Data.BombRange":6,"PlayerStatus.Data.WalkSpeed":8,"PlayerMovement.RotationSpeed":800,"PlayerMovement.SyncThreshold":10,"PlayerStatus.Data.AuraRadius":7,"PlayerStatus.Data.AttackBonus":30,"ClientCharacter.HitStopSeconds":0.06,"PlayerStatus.Data.AttackDamage":10,"PlayerStatus.Data.CareFeedSpeed":2,"PlayerStatus.Data.StingCooltime":0,"PlayerMovement.PlantingMoveSpeed":3,"PlayerStatus.Data.ExplosionRange":5,"PlayerStatus.Data.AuraDamageBonus":0.2,"PlayerStatus.Data.MeleeAttackRate":0,"PlayerStatus.Data.MeleeAttackRange":2,"PlayerStatus.Data.PlantingRotSpeed":150,"PlayerInputSender.k_FeedHoldSeconds":0.3,"PlayerStatus.Data.PlantingMoveSpeed":3,"ServerCharacter.k_BombServerCooldown":4.5,"PlayerStatus.Data.CareBonusEveryFeeds":3,"PlayerStatus.Data.MeleeAttackCenterPullback":0.3},
};

const 케이스1 = defineCase({
  tcId: 'CAT-FN-CHAR-020',
  name: '캣피로 고른 메리 크리스마스 판 캣피 고양이 값 읽기 시 요구사항 값과 다른 캣피 고양이 칸이 0 개로 집계된다',
  platforms: ['windows'],
  precondition: ['캣피로 고른 메리 크리스마스 판 웨이브 전'],
  params: null,
  expected: null,
});

export const procedure = defineProcedure({
  procId: 'CAT-TP-030',
  name: '캣피로 메리 크리스마스 판에 들어가 고양이 값을 읽는다',
  platforms: ['windows'],
  precondition: [],
  cases: [케이스1],
});

test(procedure, async ({ game }) => {
  await test.cleanup('치울 것 없음', async () => undefined);

  await test.step('캣피로 고른 메리 크리스마스 판 진입', async () => {
    await 캐릭터로들어가기(game, 'CatfyData', '메리 크리스마스', 'BossRoom3_2');
  });

  await test.case(케이스1, async () => {
    await test.step('캣피 고양이 값 읽기', async () => {
      await verify('캣피로 메리 크리스마스 판이 열린다', await 캐릭터로들어가기(game, 'CatfyData', '메리 크리스마스', 'BossRoom3_2'), 'CatfyData', { blocker: true });
      const 기대 = 값['Player@BossRoom3_2'];
      const 읽음: Record<string, unknown> | null = await 칸들읽기(game, 내고양이, 기대);
      if (읽음 === null) await verify.unread('캣피 고양이 값 비교', 'Player@BossRoom3_2 값 오브젝트를 못 찾았다');
      const 같음 = 읽음 !== null && (await verify.element('캣피 고양이 값 비교', 'data:Player@BossRoom3_2', 읽음, 기대));
      await verify('요구사항 값과 다른 캣피 고양이 칸이 0 개로 집계된다', 같음 ? 0 : 다른칸수(읽음 ?? {}, 기대), 0);
    });
  });
});
