# Cats Go! 몬스터 특수 행동 규칙 (시뮬 규칙 근거)

조사일 2026-12-11. 근거는 `il/dll/Crawler.Gameplay.dll` IL(몬스터 코드는 전부 이 DLL에 있고 `Assembly-CSharp.dll` 에는 없어요)과 `data/build.json` 값이에요.
IL 은 `il/il3.py`(타입 · 메서드 IL 을 토큰 이름까지 풀어 출력)로 읽었고, 한꺼번에 뽑은 결과는 `il/out/`(타입별 파일은 `il/out/t/`)에 있어요.
표기: `클래스.메서드 @IL오프셋` · 상수는 IL 안의 값 그대로예요.

## 0. 공통 바탕: 행동 번호와 전환 규칙

- 몬스터 행동 번호(`MonsterActionEnum`, 상수 표로 확인): IDLE 0 · MOVE 1 · HIT 2 · ATTACK1 3 · ATTACK2 4 · DEATH 5 · STUN 6 · SKILL 7.
  `MonsterActionsRegistry` 순서도 같아요: Idle · Move · Hit · Attack1(=MonsterAttackAction) · Attack2(=MonsterRangeAttackAction) · Death · Stun · Skill(=MonsterPlantStunSkillAction).
- 식물 행동 번호(`PlantActionEnum`): ONSPAWN 0 · IDLE 1 · STUN 2 · DEATH 3 · ATTACK 4.
- 플레이어 행동 번호(`PlayerActionEnum`): MELEE 0 · PLANTING 1 · BOMB 2 · TRAP 3 · PLANTUPGRADE 4 · PLANTHP 5 · STUN 6.
- `ActionHandler.ChangeActionOnServer`: (1) 지금 행동과 같은 행동이면 무시 (2) 지금 행동의 `Config.CanbeInterrupted` 가 0 이면 무시 (3) 새 행동의 `CanStart()` 가 false 면 무시.
  끼어들 수 없는 행동은 몬스터 Stun(3초) · Skill · Death, 식물 Stun · Death, 플레이어 Stun 이에요(build.json `Config.CanbeInterrupted`).
- `ActionHandler.ProcessAction`: `IsLoop` 가 0 인 행동은 `TimeRunning > Duration` 이면 끝나요. 끝날 때 각 행동의 `OnEndServer` 가 다음 행동을 정해요.

## 1. AttackType · Species 와 공격 대상 · Damage

- `MonsterAttackType`: MEELE 0 · RANGE 1. build.json 의 327개 타입 전부 `AttackType = 0` 이에요.
  `AttackType` 을 읽는 곳은 `MonsterMoveAction.OnUpdateServer @130` 하나뿐이고 1 일 때만 원거리 공격으로 넘어가요. 그래서 지금 빌드에서는 원거리 공격이 일어나지 않아요(2절).
- `MonsterSpecies`: GHOST 0 · RANGE 1 · REDDEVIL 2 · MIMIC 3 · BEHOLDER 4 · SLIME 5 · SLIMEMINI 6.
  `Species` 를 읽는 곳은 `MonsterDeathAction.OnStartServer` 뿐이에요. 쓰임은 셋이에요. 0 이면 죽는 소리 `MonsterDeath2`, 아니면 `MonsterDeath1`(시뮬과 무관) · 5(SLIME)면 슬라임 둘 소환 · 3(MIMIC)이면 비홀더 하나 소환(4절).
  RANGE · REDDEVIL · BEHOLDER · SLIMEMINI · GHOST 는 행동 차이가 없고 능력치(MaxHP · MaxSpeed · AttackTime · Rad)만 달라요.
- 공격 대상: 근접 공격(`MonsterAttackAction`)은 세계수만 쳐요. 식물과 캐릭터를 직접 공격하는 몬스터 코드는 없어요.
  - `MonsterMoveAction.OnUpdateServer @92~113`: `ArriveState == 1`(마지막 웨이포인트 도착)이면 ATTACK1(3).
  - `MonsterAttackAction.OnUpdateServer @21~59`: 시작 뒤 `Config.ExecTime`(0.3초)이 지나면 `Lumikantle.DamageLumikantle(1)` 을 한 번 부르고 IDLE(0)로 넘어가요.
  - `MonsterIdleAction.OnUpdateServer @8~55`: IDLE 경과가 `TypeData.AttackTime` 이상이면 ATTACK1.
  - 그래서 공격 간격은 `AttackTime + 0.3초` 예요. 일반 몬스터(AttackTime 2)는 2.3초, 보스 · 중간보스(AttackTime 1, 22종)는 1.3초예요. 예외로 `B3_MonsterGhostBigData_Wave6`(B3 보스)와 튜토리얼 보스는 AttackTime 2 예요.
- 세계수 피해량은 타입과 상관없이 1 이에요. `MonsterAttackAction.OnUpdateServer @47 ldc.i4.1` 로 고정이고 `MonsterTypeData.Damage` 는 어떤 메서드도 읽지 않아요(전 DLL xref 결과 0건). build.json 에서도 327개 전부 0 이에요.
- 세계수 체력은 50 이에요(`Lumikantle.OnNetworkSpawn @14 ldc.i4.s 50`, 생성자도 50). `Invincible` 이면 피해가 없어요. 0 이하가 되면 `BossroomManager.LumikantleDeathAction` 으로 게임 오버예요(`Lumikantle.DamageLumikantle`).
- 웨이포인트 도착 판정: `MonsterAI.OnWayPoint` 에서 거리 `< Rad + 0.3` 이면 다음 웨이포인트로, 마지막이면 `ArriveState = 1` 과 `MoveStop` 이에요.

## 2. 원거리 공격 (MonsterRangeAttackAction)

지금 빌드에서는 실행되지 않아요. 진입 조건이 `AttackType == 1` 인데 그런 타입이 하나도 없어요. RangeDevil 56종은 RangeAttackTime 8 · AttackRange 8 을 갖고 있지만 쓰이지 않는 값이에요.
코드가 켜진다면 이렇게 동작해요(참고용).

- 발동: `MonsterMoveAction.OnUpdateServer @118~197`. MOVE 중에만 `CurAttackTime += deltaTime` 이고 `RangeAttackTime` 을 넘으면 0 으로 되돌리고 ATTACK2(4)로 넘어가요.
- 대상: `MonsterRangeAttackAction.FindTarget`. `Physics.OverlapSphere(위치, AttackRange)` 안에서 태그가 `"Player"` 인 것(캐릭터)만 모아 가장 가까운 것을 골라요(`<>c__DisplayClass11_0.<FindTarget>b__0` 가 거리 비교). 식물 · 세계수는 노리지 않아요. 대상이 없으면 바로 MOVE 로 돌아가요.
- 진행: 대상이 있으면 `MoveStop` 하고 대상을 바라봐요. `ExecTime` 0.6초에 투사체를 만들고, `Duration` 1.3초가 지나면 `OnEndServer` 에서 `MoveStart` 후 MOVE 예요. 이동이 약 1.3초 멈춰요.
- 투사체 `RangeMonsterProjectile`: 속도 `Speed = 10`, 최대 거리 `MaxDistance = 20`(생성자 상수). 쏠 때 대상 위치(+y 0.5)를 향한 방향으로 직선 비행하고 유도하지 않아요(`Init` · `CheckForDestroy`). 생성 위치는 몬스터 위치 + (0, 1, 0.5)예요(`SpawnAttackServerRPC`).
- 명중: `OnTriggerEnter` 에서 부딪힌 것에 `ActionHandler` 가 있으면 그 registry 의 6번 행동으로 바꾸고 투사체를 없애요. 플레이어면 6번이 STUN(`LumiStunAction`, 3초, 끼어들기 불가)이에요. 피해량은 없고 기절만 줘요.

## 3. 보스 · 중간보스 · 보스 식물 기절 스킬

### 3.1 IsBoss 와 IsMiddleBoss 차이

- IsBoss 가 1 이면 이렇게 달라져요.
  - 맞아도 HIT 경직이 없어요. `MonsterAI.ReceiveHPOnServer @120~131` 가 IsBoss 면 HIT 전환을 건너뛰어요. 일반 몬스터는 맞을 때마다 HIT(0.37초, `MoveStop` 후 끝나면 `MoveStart`)로 멈춰요.
  - 폭탄 기절에 걸리지 않아요. `MonsterAI.GetStun @23~36` 가 IsBoss 면 바로 return 해요.
  - 마지막 보스 찾기(`MonsterSpawner.FindFinalBossPrefab`, WaveData.BossMonster 중 IsBoss)에 쓰여요.
- IsMiddleBoss 는 `MonsterAI.ApplyDamage @105` 에서 라이벌 점수(`RivalryScoreboard.TryClassifyKill`) 분류에만 쓰여요. 게임 진행 규칙에는 차이가 없어요. 중간보스는 일반 몬스터처럼 HIT 경직 · 폭탄 기절이 다 걸리고, 다른 점은 데이터(MaxHP · AttackTime 1)뿐이에요.

### 3.2 보스 식물 기절 스킬 (MonsterPlantStunSkillAction)

- 발동 확인: 매 프레임 `MonsterAI.Update @91 → TryCastPlantStunSkill`.
  - 조건: `TypeData.PlantStunSkill != null` · 게임 진행 중 · 몬스터 HP > 0 · `BossPlantStunSchedule.IsDue(Uses, now - m_SpawnTime)`.
  - 지금 행동이 MOVE(1) 또는 IDLE(0)일 때만 써요. HIT · 공격 · 기절 · 사망 중에는 미뤄져요(@117~169).
  - `m_SpawnTime` 은 `OnNetworkSpawn` 시각이에요. 스케줄은 `Uses` 를 순서대로 하나씩 소비해요(`BossPlantStunSchedule.IsDue` 는 `TimeAfterSpawn <= 경과`, `Consume` 은 다음 칸으로). 한 번 쓴 칸은 다시 쓰지 않아요.
- 스킬 행동: `Duration 1.0`, 끼어들기 불가예요. 시작 시 `MoveStop`, 끝나면 `MoveStart` 후 MOVE 예요(IDLE 중에 썼으면 IDLE 경과를 이어서 복귀). 보스가 1초 멈춰요.
- 대상 선택: `MonsterPlantStunSkillAction.OnStartServer @128~215`.
  - 후보는 맵 위 모든 `PlantAI` 예요(`FindObjectsByType`, 거리 제한 없음).
  - 필터는 `PlantAI.get_CanBeStunMarked` 예요. 살아 있고 · 아직 표식이 없고 · 지금 STUN 중이 아닌 식물만 남아요.
  - `PlantStunTargeting.Pick(후보, 필터, TargetCount, s_Random)` 은 부분 Fisher-Yates 섞기로 `min(TargetCount, 후보 수)` 개를 무작위로 골라요. 가까운 순이나 레벨 순이 아니라 균등 무작위예요.
- 표식과 기절: 고른 식물마다 `PlantAI.BeginStunMark(MarkDuration, StunDuration)` 를 불러요.
  - `m_IsStunMarked = true` 후 표식 이펙트를 띄우고 `StunMarkCo` 가 `MarkDuration`(3초)을 기다려요.
  - 그때 식물이 살아 있고 게임이 진행 중이면 `PlantAI.GetStun(StunDuration)` 예요. `MarkDuration` 은 표식이 뜬 뒤 기절이 시작되기까지의 예고 시간이에요. 표식 동안 식물은 정상적으로 공격해요.
  - `PlantAI.GetStun` 은 식물을 STUN(2)으로 바꾸고 지속 시간을 ms 로 넘겨요. `PlantStunAction.ResolveDuration` 은 넘긴 값이 있으면 그 값, 없으면 Config 30초예요.
- 기절 중 식물:
  - `PlantStunAction` 은 끼어들기 불가라 그동안 ATTACK 으로 못 바꿔요. 공격하지 못해요.
  - 공격 행동(전 식물 CanbeInterrupted 1)을 하던 중이면 그 공격은 끊겨요. ExecTime 전이었으면 그 발은 나가지 않아요.
  - 끝나면 IDLE(`PlantStunAction.OnEndServer → SetNextAction(1)`)이에요.
  - 기절 중에도 유지 체력 감소는 계속돼요(`PlantStatus.Update` 의 감소 조건에 기절이 없어요). 체력이 0 이 되면 Stun 을 끝내고 Death 예요.
- 난이도: 런타임 난이도 선택 코드는 없어요. 보스 타입마다 `MonsterTypeData.PlantStunSkill` 이 Easy/Normal/Hard/Hell 에셋 중 하나를 직접 가리켜요(8절 표).
  - Easy: 10초에 1그루 10초 기절.
  - Normal: 10초 · 20초에 각 1그루 10초 기절.
  - Hard: 10초에 2그루, 20초에 1그루, 각 20초 기절.
  - Hell: 10초에 2그루, 20초 · 30초에 각 1그루, 각 30초 기절.
  - 모두 MarkDuration 3 이에요. 시간은 보스 등장(spawn) 기준이에요.

## 4. 죽을 때 소환 (MonsterDeathAction)

- `MonsterDeathAction.OnStartServer @160~217`.
  - `Species == 5`(SLIME)면 `MonsterAI.SpawnSlime`, `Species == 3`(MIMIC)이면 `MonsterAI.SpawnBeholder` 예요. 그 밖의 종은 소환이 없어요.
- 슬라임: `SpawnSlimeServerRpc @189~340`.
  - `DeathSpawns[0]` 프리팹을 2마리(`i < 2`) 만들어요.
  - 위치는 죽은 자리 + (i×0.5, 0, i×0.5)이고, 두 마리는 0.5 간격이에요.
  - 각자 `InitSpawned(Destinations, WayPointIndex)` 로 죽은 슬라임이 향하던 웨이포인트부터 이어서 걸어요.
- 미믹: `SpawnBeholderServerRpc @189~291`. `DeathSpawns[1]` 프리팹 1마리를 죽은 자리에 만들고 같은 웨이포인트부터 이어서 걸어요.
- 소환된 몬스터 능력치: 코드는 `MonsterDeathAction.Config.Spawns`(MonsterSlimeMini · MonsterBeholder)를 쓰지 않아요. 죽는 몬스터 프리팹의 `MonsterAI.DeathSpawns` 배열을 써요.
  - 그 프리팹이 어느 MonsterTypeData 를 갖는지는 build.json 에 없어요.
  - 이름으로 보면 같은 맵 · 웨이브의 `*_MonsterSlimeMiniData_WaveN`(SLIMEMINI) · `*_MonsterBeholderData_Wave N`(BEHOLDER)일 가능성이 커요(짐작). 예: B1 웨이브2 슬라임 HP 100 → 미니 `B1_MonsterSlimeMiniData_Wave2` HP 50 · 속도 5. B1 웨이브5 미믹 HP 260 → `B1_MonsterBeholderData_Wave 5` HP 150 · 속도 8.
  - 범용 `MonsterSlimeMiniData` · `MonsterBeholderData`(둘 다 HP 65 · 속도 5)도 있어요.
- 소환된 몬스터도 `MonsterNetworkHP.OnNetworkSpawn → MonsterSpawner.AddMonsterNum` 으로 남은 몬스터 수에 들어가요. 웨이브가 끝나려면 이들도 처리해야 해요.
- 죽은 몬스터 본체는 `DeathCo(parent, 3)` 로 3초 뒤 despawn 해요. 그때 수가 줄어요(`SubMonsterNum`).
- 아이템: `MonsterDeathAction.DropItem` 은 `ItemDropData` 가중치 무작위예요. 지금 데이터는 MeatDrop 100 · HealDrop 0 이라 항상 고기 1개예요(이미 아는 규칙과 같아요).

## 5. MonsterHealAction

빈 행동이에요. `OnInit` · `OnStartServer` · `OnUpdateServer` · `OnEndServer` 가 전부 `ret` 하나예요.
`MonsterAllActionsRegistry` 에만 들어 있고 실제 몬스터가 쓰는 `MonsterActionsRegistry` 에는 없어요. 회복 규칙은 없어요.

## 6. MonsterStunAction (몬스터 기절)

- 들어오는 길은 하나예요. `BombProjectile.PerformAttack` 이 `MonsterAI.GetStun` 을 부르면 `GetStunServerRpc` 가 STUN(6)으로 바꿔요.
- 조건: 몬스터가 IsBoss 가 아니고 HP > 0. 원거리 투사체도 몬스터에 부딪히면 6번이 되지만 원거리 공격이 꺼져 있어 해당이 없어요.
- 폭탄 범위:
  - `Physics.OverlapSphere(폭탄 위치, AttackRange)` 안의 살아 있는 `"Monster"` 와 `"Player"` 태그예요.
  - `ServerCharacter.CharType == 0`(PLAYER)이면 플레이어 6번(Stun 3초)이에요. 폭탄은 범위 안 아군 캐릭터도 기절시켜요.
  - 그 밖은 `MonsterAI.GetStun` 이에요. 폭탄 자체 피해는 없어요(`PerformAttack` 에 피해 코드 없음).
- 기절 동안:
  - `Duration 3` 초 동안 `MoveStop` 해요. 끝나면 `MoveStart` 후 MOVE 예요.
  - 끼어들기 불가라 HIT 경직이나 다시 기절해도 시간이 갱신되지 않아요. 같은 행동으로 바꾸는 건 무시돼요.
  - 공격 중이던 몬스터도 기절해요. 공격 행동은 CanbeInterrupted 1 이라 쳐 가던 세계수 공격이 끊겨요. 기절이 끝나면 MOVE 로 가서 도착 상태면 바로 ATTACK1 이에요.
  - HP 0 이 되면 `MonsterStunAction.OnUpdateServer` 가 DEATH 로 보내요.
- 기절 중 받는 피해 1.5배: `MonsterAI.ApplyDamage @1~14` 가 `IsStunned` 면 `ScaleStunnedDamage(d) = (d*3+1)/2`(정수 나눗셈)를 적용해요.
  - 독 피해도 같은 배율이에요(`ReceivePoisonDamageOnServer @72`, `s_ScaleStunned`).

## 7. 그 밖에 시뮬 결과에 영향을 주는 몬스터 쪽 규칙

- HIT 경직(일반 · 중간보스만):
  - 피해를 받을 때마다(`ReceiveHPOnServer`) HIT 로 바꿔요. 이미 HIT 면 `RestartAction` 으로 0.37초를 다시 세요. 연속으로 맞으면 계속 멈춰 있어요.
  - `MonsterHitAction.CanStart` 는 ATTACK1/ATTACK2 중이면 false 라 세계수를 치는 0.8초(Attack Duration) 동안은 경직이 안 걸려요.
  - IDLE 중에 맞으면 경직이 끝난 뒤 IDLE 경과를 이어서 셈해요(`ResumeIdleMs`). 경직 시간만큼 다음 세계수 공격이 늦어져요.
  - 독 틱 피해(`ReceivePoisonDamageOnServer`)는 HIT 를 만들지 않아요.
- 사망 판정은 `ApplyDamage` 가 HP ≤ 0 이면 true 를 돌려주고 DEATH(5)로 가요. Death 는 끼어들기 불가예요.
- 보스 스킬 1초 정지, 원거리 공격(꺼짐), 기절 3초, HIT 0.37초가 이동을 멈추는 원인의 전부예요. 감속은 `MonsterAI.SetSlow`(식물 쪽 효과)로만 바뀌어요.
- 이동: `navMeshAgent.speed = MaxSpeed`, `acceleration = AccSpeed`(`MonsterAI.OnNetworkSpawn`). 일반 몬스터 기본값은 MaxSpeed 5 · AccSpeed 10 · Rad 0.5(`MonsterTypeData..ctor`)예요.
- 참고로 독 · 감속 상수(`MonsterEffectData`): PoisonSubTime 3 · PoisonDamageTime 1 · PoisonDamage 4 · slowLevel1~5 = 0.6 · 0.55 · 0.5 · 0.45 · 0.4 예요(식물 규칙 쪽이라 참고만).

## 8. 특수 값을 가진 몬스터 타입 (build.json MonsterTypeData)

AttackType 과 Damage 는 327개 전부 0 이라 표에서 구분에 쓰지 않았어요. IsBoss · IsMiddleBoss · PlantStunSkill 중 하나라도 0 이 아닌 타입이에요.

| 이름 | AttackType | Species | AttackTime | RangeAttackTime | AttackRange | Damage | MaxHP | IsBoss | IsMiddleBoss | PlantStunSkill |
|---|---|---|---|---|---|---|---|---|---|---|
| B1_TempMiddleBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 635 | 0 | 1 | - |
| B1_RabbitBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 4000 | 1 | 0 | Hard |
| B1_2_TempMiddleBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 635 | 0 | 1 | - |
| B1_2_RabbitBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 5000 | 1 | 0 | Hell |
| B2_TempMiddleBossMonsterTypeData | 0 | 0 GHOST | 1 | 0 | 0 | 0 | 300 | 0 | 1 | - |
| B2_CobraBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 2750 | 1 | 0 | Normal |
| B2_2_TempMiddleBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 635 | 0 | 1 | - |
| B2_2_RabbitBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 4000 | 1 | 0 | Hard |
| B3_TempMiddleBossMonsterTypeData | 0 | 1 RANGE | 1 | 0 | 0 | 0 | 80 | 0 | 1 | - |
| B3_MonsterGhostBigData_Wave6 | 0 | 0 GHOST | 2 | 0 | 0 | 0 | 1500 | 1 | 0 | Easy |
| B3_RabbitBossMonsterTypeData | 0 | 1 RANGE | 1 | 0 | 0 | 0 | 700 | 1 | 0 | - |
| B3_2_TempMiddleBossMonsterTypeData | 0 | 0 GHOST | 1 | 0 | 0 | 0 | 300 | 0 | 1 | - |
| B3_2_CobraBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 2750 | 1 | 0 | Normal |
| B4_TempMiddleBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 350 | 0 | 1 | - |
| B4_TempMiddleBossMonsterTypeData_6 | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 1000 | 0 | 1 | - |
| B4_RabbitBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 5000 | 1 | 0 | Hell |
| B4_2_TempMiddleBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 350 | 0 | 1 | - |
| B4_2_TempMiddleBossMonsterTypeData_6 | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 1000 | 0 | 1 | - |
| B4_2_RabbitBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 5000 | 1 | 0 | Hell |
| B5_TempMiddleBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 635 | 0 | 1 | - |
| B5_RabbitBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 4000 | 1 | 0 | Hard |
| B5_2_TempMiddleBossMonsterTypeData | 0 | 0 GHOST | 1 | 0 | 0 | 0 | 300 | 0 | 1 | - |
| B5_2_CobraBossMonsterTypeData | 0 | 2 REDDEVIL | 1 | 0 | 0 | 0 | 2750 | 1 | 0 | Hard |
| Tutorial_GhostBigBossData | 0 | 0 GHOST | 2 | 0 | 0 | 0 | 100 | 1 | 0 | - |

보스 웨이브(WaveData.BossMonster): B1 · B1_2 · B2 · B2_2 · B3 · B3_2 · B5 · B5_2 는 웨이브6, B4 · B4_2 는 웨이브7, 튜토리얼 1개예요.
`B3_RabbitBossMonsterTypeData`(PlantStunSkill 없음)는 보스 웨이브 프리팹(`B3_MonsterGhostBig_Wave6_boss`)과 이름이 달라요. 실제로 나오는지는 확인 못 했어요.

RangeAttackTime 8 · AttackRange 8 인 타입(56종, 모두 `*_MonsterRangeDevilData_WaveN`). 원거리 공격이 꺼져 있어 효과는 없어요. 괄호는 Species 예요.

| 맵 | 웨이브(Species) |
|---|---|
| B1 · B1_2 · B2_2 · B5 | 1(1), 2~6(2) |
| B2 · B3_2 · B5_2 | 2~6(2) |
| B3 | 2~6(1) |
| B4 · B4_2 | 1~5 · 7(2) |

죽을 때 소환하는 타입: SLIME(5) 35종(`*_MonsterSlimeData_WaveN`, 2마리 소환), MIMIC(3) 16종(`*_MonsterMimicData_Wave N`, 1마리 소환). 전체 목록은 `il/out/build_monsters.txt` 에 있어요.

## 9. 인원수 (12-11 · FQS-F1-02)

시작 인원수는 `BossroomManager.StartPlayerNum`(정적 필드 · `CaptureStartPlayerNum` 이 판 시작 때 정한다)이에요.

- 적 체력: `MonsterNetworkHP.OnNetworkSpawn` 이 나올 때 `MonsterTypeData.MaxHP` 에 인원수 배율을 곱해요. 1인 1배 · 2인 1.5배(`ldc.r4 1.5`) · 3인 1.75배(`ldc.r4 1.75`) · 4인 2배(`ldc.r4 2`)이고 `conv.i4` 로 정수로 버려요. 그 밖의 인원은 1배예요. 죽을 때 소환된 적도 같은 길로 나와요
- 웨이브 사이 쉬는 시간: `MonsterSpawner.TimerUpdateServerRPC` 가 `WaitTime = BreakTimes[Clamp(StartPlayerNum - 1, 0, BreakTimes.Length - 1)]` 로 잡아요. `BreakTimes` 는 맵(장면) 출현기 값이라 빌드 데이터에 없어요. 계산 파일의 쉬는초는 1인 값 하나뿐이라, 실제 플레이(`real.ts`)가 판에 들어갈 때 배열을 읽어 기록 `쉬는시간` 에 남겨요
- 투표 웨이브: `MonsterSpawner.IsWaveSkipped` 는 `WaveData.IsVoteWave` 이고 `GlobalSetting.IsVoteModeAvailable(StartPlayerNum)` 이 false 면 건너뛰어요. 이 빌드의 `IsVoteModeAvailable`(`Crawler.Utils.dll`)은 늘 false 를 돌려줘서, 투표 웨이브는 인원수와 상관없이 늘 건너뛰어요(맵 모델 웨이브에도 없어요)
- 모델: 세계 코드(`build-stages.ts` `세계글고치기` 4번)가 모델 `인원`(기본 1)으로 체력 배율을 곱해요

## 10. 고양이 체력 · 기절 (12-11 · FQS-F2-03)

- 고양이 체력을 깎는 코드는 없어요. 근접 공격은 세계수만 치고(1절) 원거리 공격은 꺼져 있어요(2절). 그래서 모델 캐릭터 체력이 없고 고양이가 쓰러지는 일도 없어요.
- 고양이가 못 움직이는 경우는 폭탄 기절 하나예요(6절). 범위 안의 `"Player"` 는 6번 `PlayerStunAction`(`LumiStunAction` Duration 3초 · 끼어들기 불가)으로 가요.
  - 시작할 때 `m_ImmuneUntil = time + 7` 을 잡고 `CanStart` 는 그 전까지 false 예요. 그래서 7초 안에 다시 맞아도 기절하지 않아요.
  - 가진 고기 `MeatNum` 이 0 보다 크면 `DropMeatCount = (MeatNum + 3) / 4`(정수 나눗셈)만큼 빼서 그 자리에 떨어뜨려요(`SpawnMeat`). 떨어지는 동안은 `IsDropping` 이라 못 줍고, 땅에 닿은 뒤에는 다시 들어와야(`OnTriggerEnter`) 주워요.
- 폭탄 값: 반지름 `PlayerData.ExplosionRange` 5 · 쿨 `set_BombCoolTime 5`(고양이마다 `PlayerStatus`). 떨어지는 자리는 던진 고양이 앞 `BombRange`(6) × 1.1 = 6.6 이에요(`PlayerBombAction.OnStartClient`). 6.6 이 반지름 5 보다 커서 던진 고양이는 자기 폭탄에 안 걸려요.
- 모델: 세계 코드(`build-stages.ts` `세계글고치기` 5번)가 고양이마다 체력 · 쓰러짐 · 면역 · 아이템 쿨을 따로 두고, 폭탄은 범위 안의 다른 고양이를 기절시켜 고기를 떨어뜨려요(`줍기만` 덩이). 모델에 적 공격이 있으면 사거리 안의 쓰러지지 않은 고양이 가운데 가장 가까운 고양이를 쳐요(`FindTarget`). 재화함께 모델이면 팀 고기를 인원으로 나눈 몫을 그 고양이 고기로 봐요. 고양이 기절 시간은 폭탄의 기절 값(지금 3초 · 몬스터 기절과 같은 값)을 그대로 써요.
- 시뮬과 다른 점 하나: 시뮬의 폭탄 중심은 노린 적 자리예요. 실제는 던진 고양이 앞 6.6 이에요. 중심을 옮기면 1P 결과가 바뀌어 이번에는 두었어요.

## 11. 출현 순서와 첫 웨이브 대기 (12-12 · FQS-F4-04)

- 첫 웨이브 대기: `MonsterSpawner.OnNetworkSpawn` 이 `WaitTime = PreTime` · `m_WavesStarted = StartOnSpawn`(기본 true)으로 잡아요. 인원별 `BreakTimes` 는 웨이브 사이에만 써요(9절). `PreTime` 은 장면 값이라 기록에 없고, 맵 모델은 계산 파일의 첫 웨이브 쉬는초를 그대로 써요
- 출현 순서: `SpawnWave` 코루틴이 웨이브의 출현 목록(`MonsterSpawnInfo` · Number · Interval · Delay)을 돌아가며, 한 줄에 들를 때마다 `Interval` 마리까지 내보내요. 한 번 내보낼 때 모든 길(`WaypointList`)에 한 마리씩 나오고, 그 뒤 `Delay` 초를 기다려요. 다 나온 줄은 기다리지 않고 건너뛰어요. 계산 파일의 `간격` 이 `SpawnInverval`, `처음초` 가 `SpawnDelay` 예요
- 실측: 지옥 고요한 유적지 4인 1웨이브(유령 15 · 2 · 0.4 / 원거리 악마 5 · 1 · 0.4 / 빨간 악마 3 · 1 · 0.3)는 23번 출현(길 4개라 92마리)이 첫 출현 뒤 8.75초에 끝났어요. 같은 규칙에 아래 한 프레임을 더하면 8.87초예요. 1스테이지 소심한 눈사람은 `Delay` 가 1.5 라 예전 "차례대로 1.52초" 와 같아 보였어요
- 첫 적과 한 프레임 (12-23 · FQS-F4-02): `SpawnWave` 는 내보내기부터 하고 기다려서 첫 적은 웨이브가 시작하자마자 나와요. 기다림(`WaitForSeconds`)은 한 프레임 늦게 끝나 60프레임 PC 에서 1.0초가 1.017초, 0.4초가 0.417초예요. 실제 기록 22건의 출현 간격과 17건의 웨이브 시작이 모두 그랬어요
- 보스: 목록의 마지막 적을 내보내고 그 기다림이 끝나면 바로 `SpawnBossServerRPC` 를 불러요(`SpawnWave @516~551`). 길은 `Random.Range(0, SpawnPos.Length)` 로 골라 판마다 달라요. 실제 기록 16건 모두 마지막 일반 적 1.02초(메리 크리스마스) · 1.52초(1스테이지) 뒤에 나왔어요
- 모델: `build-stages.ts` `출현다시매기기` 가 이 순서로 출현을 다시 매기고, 세계 코드는 첫 웨이브에 인원별 쉬는 시간을 쓰지 않아요

## 12. 출현 자리와 세계수 앞 몰림 (12-14 · LEFT-F1-87)

- 출현 자리: `MonsterSpawner.SpawnMonsterServerRPC @175~370` 은 적을 `SpawnPos[spanwposIdx]` 자리(2 안의 NavMesh 점으로 맞춤)에 만들고, 그다음 `MonsterAI.Init(WaypointList[spanwposIdx])` 로 첫 웨이포인트를 목적지로 잡아요. 그래서 적은 출현 자리에서 첫 웨이포인트까지 먼저 걸어요. 메리 크리스마스 왼쪽 길(BossRoom3_2 의 둘)만 첫 지점을 안 거치고 둘째 지점으로 곧장 가요(적 정밀 좌표 다섯으로 확인 · 12-23 · `spawn-points.json` 의 건너뜀). 길마다 NavMesh agent 종류도 따로예요(`NavMesh.GetSettingsByIndex(spanwposIdx + 2)`)
- `SpawnPos` 좌표는 장면 값이라 빌드 데이터에 없어요. 실제 플레이 적 표본에서 잰 값을 `spawn-points.json` 에 적었어요. 고요한 유적지(BossRoom4)는 첫 웨이포인트에서 6.5~9.4, 메리 크리스마스(BossRoom3_2)는 1.9 · 9.5 떨어져 있어요. 1스테이지 소심한 눈사람은 실제 플레이로 맞춘 보정 길이라 따로 붙이지 않아요
- 몰림: 세계수 공격은 마지막 웨이포인트에서 `Rad + 0.3` 안이면 도착(`MonsterAI.OnWayPoint`)이고, 공격(`MonsterAttackAction`)은 다른 적을 보지 않고 `DamageLumikantle(1)` 을 불러요. 몰려서 피해가 늦게 들어가는 규칙은 코드에 없어요. 지옥 4인 실제 표본에서도 세계수 앞 끝점 네 곳에 적이 같은 좌표로 수십 마리씩 겹쳐 서 있었어요
- 실측: 지옥 고요한 유적지 4인 실제 행동 재현 6회에서 시뮬 세계수가 0 이 되는 시각은 실제보다 평균 2.85초 일렀어요. 출현 자리를 붙인 뒤 평균 +0.17초(절댓값 평균 0.4초)예요. 첫 피해도 3초 이르던 것이 1초 안으로 맞아요
- 모델: `build-stages.ts` `출현자리붙이기` 가 계산 파일 길 앞에 출현 자리를 붙이고, 건너뜀에 든 길은 첫 지점을 빼요. 자리 후보도 그 길로 다시 만들어 출현 구간 옆 칸이 더해져요

## 13. 고양이 마을 2 다섯째 웨이브의 큰 유령 (12-23 · CGQ-5)

- 실제로는 첫 고양이 마을 것(`B1_MonsterGhostBig_Wave5` · 체력 249)이 21마리 나와요. 넷째 웨이브는 고양이 마을 2 것(`B1_2_MonsterGhostBig_Wave4` · 체력 350)이에요. PC 에서 웨이브를 넘기며 읽었어요(빌드 2.1.3)
- 계산 파일과 `spring2_lumi.json` 은 다섯째도 체력 350 으로 적어 실제보다 세요. 이 맵을 실제로 플레이하게 되면 먼저 맞춰요. 기획서는 고양이 마을 2 것이 나온다고 확정돼 있어 게임을 고치면 지금 값이 맞게 될 수 있어요

## 확인 못 한 것

- 슬라임 · 미믹이 소환하는 프리팹(`MonsterAI.DeathSpawns`)의 MonsterTypeData. build.json 에 프리팹의 MonsterAI 필드가 없어서 4절의 짝은 이름으로 짐작한 거예요.
- 원거리 투사체의 물리 충돌 레이어. `OnTriggerEnter` 가 몬스터 · 식물과도 부딪히는지는 레이어 설정에 달렸어요. 원거리 공격이 꺼져 있어 지금은 영향이 없어요. 프리팹(`tempRangeMonsterProjectile`)의 Speed 덮어쓰기 값도 확인 못 했어요(생성자 기본 10).
- 보스 스킬이 미뤄질 때 실제 시각. IDLE/MOVE 일 때만 쓰므로 세계수 앞에서 공격 중이면 다음 IDLE 프레임까지 미뤄져요. 보스는 IDLE 이 길어서(AttackTime 1초) 길어야 1초 안쪽으로 짐작해요.
- 식물이 기절 중에 업그레이드 · 먹이 주기 · 회수되면 기절이 어떻게 되는지(`PlantStatus.Upgrade` · `TryRetrieve` 미확인).
- `B3_RabbitBossMonsterTypeData` 가 실제 웨이브에 나오는지와 `B4_*_TempMiddleBossMonsterTypeData_6` 이 어느 웨이브에 쓰이는지(MonsterSpawnData → 프리팹 → TypeData 연결이 build.json 에 없음).
- 출현 자리(`SpawnPos`)를 실제 기록으로 잰 맵은 고요한 유적지 · 메리 크리스마스 둘이에요. 나머지 7개 맵(1스테이지 제외)은 기록이 없어 첫 웨이포인트에서 출발하는 그대로라, 그 맵 시뮬 적은 실제보다 몇 초 일찍 세계수에 닿을 수 있어요. 그 맵을 실제 플레이하면 표본으로 재서 `spawn-points.json` 에 더해요.
