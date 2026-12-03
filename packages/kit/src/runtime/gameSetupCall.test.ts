// 게임 케이스의 준비 함수 부르기(setupCall)가 준비 구간에서만 게임 함수를 부르는지 검사한다

import type { Link } from 'control-cli';
import { describe, expect, it } from 'vitest';

import { runScope, stepScope, type RunScope, type ScenarioPhase, type StepScope } from './context.js';
import { type GameDriver, openGame } from './game.js';
import { cleanup, 끝정리 } from './gameScenario.js';
import { verify } from './verify.js';

const 안쉼 = async (): Promise<void> => {};

async function 출현기게임(): Promise<{ game: GameDriver; 보낸: Record<string, unknown>[] }> {
  const 보낸: Record<string, unknown>[] = [];
  const link: Link = async (cmd) => {
    if (cmd.cmd === 'ping') return { ok: true, app: 'Cats', version: '1.0' };
    보낸.push(cmd);
    return { ok: true, value: null };
  };
  return { game: await openGame({}, link, 안쉼), 보낸 };
}

const 실행문맥 = (phase?: ScenarioPhase): RunScope => ({ seq: 0, failed: false, stopped: false, capture: async () => undefined, emit: async () => undefined, ...(phase && { phase }) });

describe('setupCall', () => {
  it('준비 구간(첫 판정 확인 전)이면 게임 함수를 부른다 — blocker 확인은 준비 구간을 끝내지 않는다', async () => {
    const { game, 보낸 } = await 출현기게임();
    const phase: ScenarioPhase = { started: true, inStep: 1, judged: false };
    const 절차: StepScope = { assertions: [] };
    await runScope.run(실행문맥(phase), () =>
      stepScope.run(절차, async () => {
        await verify('넷째 맵에 들어가 있다', true, true, { blocker: true });
        await game.setupCall('/MonsterSpawner', 'MonsterSpawner.ClearLiveMonsters');
        await game.setupCall('/MonsterSpawner', 'MonsterSpawner.SkipWave', [1]);
      }),
    );
    expect(보낸).toEqual([
      { cmd: 'call', target: '/MonsterSpawner', method: 'MonsterSpawner.ClearLiveMonsters', args: [] },
      { cmd: 'call', target: '/MonsterSpawner', method: 'MonsterSpawner.SkipWave', args: ['1'] },
    ]);
  });

  it('판정 확인이 한 번이라도 났으면 부르지 않고 던진다 — 처치 · 클리어 판정을 함수로 끝내지 않는다(결정 37)', async () => {
    const { game, 보낸 } = await 출현기게임();
    const phase: ScenarioPhase = { started: true, inStep: 1, judged: false };
    const 절차: StepScope = { assertions: [] };
    await expect(
      runScope.run(실행문맥(phase), () =>
        stepScope.run(절차, async () => {
          await verify('보스 토끼 체력이 4000 이다', 4000, 4000);
          await game.setupCall('/MonsterSpawner', 'MonsterSpawner.SkipWave');
        }),
      ),
    ).rejects.toThrow('준비 구간');
    expect(보낸).toEqual([]);
  });

  it('끝 정리면 판정 뒤에도 부른다 — 준비가 켠 무적을 끈다', async () => {
    const { game, 보낸 } = await 출현기게임();
    const phase: ScenarioPhase = { started: true, inStep: 1, judged: true };
    const 정리: StepScope = { assertions: [], 정리: true, 끝정리: true };
    await runScope.run(실행문맥(phase), () => stepScope.run(정리, () => game.setupCall('/Lumikantle', 'Lumikantle.SetInvincible', [false])));
    expect(보낸).toEqual([{ cmd: 'call', target: '/Lumikantle', method: 'Lumikantle.SetInvincible', args: ['false'] }]);
  });

  it('판정 뒤 선언한 정리의 시작 실행이면 던진다 — 그 자리에서 함수로 판정을 끝내지 않게', async () => {
    const { game, 보낸 } = await 출현기게임();
    const phase: ScenarioPhase = { started: true, inStep: 1, judged: true };
    const 정리: StepScope = { assertions: [], 정리: true };
    await expect(runScope.run(실행문맥(phase), () => stepScope.run(정리, () => game.setupCall('/Boss', 'Boss.Kill')))).rejects.toThrow('준비 구간');
    expect(보낸).toEqual([]);
  });

  it('판정 전 정리의 시작 실행이면 부른다 — 켜기 전에 건 끄는 정리가 미리 한 번 끈다', async () => {
    const { game, 보낸 } = await 출현기게임();
    const phase: ScenarioPhase = { started: true, inStep: 1, judged: false };
    const 정리: StepScope = { assertions: [], 정리: true };
    await runScope.run(실행문맥(phase), () => stepScope.run(정리, () => game.setupCall('/Lumikantle', 'Lumikantle.SetInvincible', [false])));
    expect(보낸).toHaveLength(1);
  });

  it('켜기 전에 건 정리는 시작 정리로 한 번 · 판정 뒤 끝 정리로 한 번 더 부른다', async () => {
    const { game, 보낸 } = await 출현기게임();
    const phase: ScenarioPhase = { started: true, inStep: 1, judged: false };
    const run = 실행문맥(phase);
    await runScope.run(run, async () => {
      await cleanup('무적을 끈다', async () => {
        await game.setupCall('/Lumikantle', 'Lumikantle.SetInvincible', [false]);
      });
      phase.judged = true;
      await 끝정리(run);
    });
    expect(보낸.filter((c) => c.cmd === 'call')).toHaveLength(2);
  });

  it('프로시저 · 시나리오 밖의 정리면 던진다 — 한 파일 케이스는 준비 함수를 안 쓴다', async () => {
    const { game, 보낸 } = await 출현기게임();
    const 정리: StepScope = { assertions: [], 정리: true };
    await expect(runScope.run(실행문맥(), () => stepScope.run(정리, () => game.setupCall('/Lumikantle', 'Lumikantle.SetInvincible', [false])))).rejects.toThrow('준비 구간');
    expect(보낸).toEqual([]);
  });

  it('프로시저 · 시나리오 밖이면(준비 구간을 모르면) 던진다', async () => {
    const { game, 보낸 } = await 출현기게임();
    await expect(runScope.run(실행문맥(), () => game.setupCall('/MonsterSpawner', 'MonsterSpawner.SkipWave'))).rejects.toThrow('준비 구간');
    await expect(game.setupCall('/MonsterSpawner', 'MonsterSpawner.SkipWave')).rejects.toThrow('준비 구간');
    expect(보낸).toEqual([]);
  });
});
