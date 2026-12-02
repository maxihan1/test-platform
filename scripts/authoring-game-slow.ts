// 게임에 묻는 도구가 같이 쓰는 처리. 묻는 동안 게임 시간을 아주 느리게 두고 게임이 배율을 바꾸면 다시 두며 마치면 부를 때 값으로 되돌린다. 답이 안 나온 것은 모름으로 다시 묻는다 (도메인/게임 §3.10 "맵 파악")
// 게임 시간이 흘러야 답이 나오는 도구가 쓴다. 맵 훑기(길 계산 · 프레임마다) · 심기 묻기(겹침 판정 · FixedUpdate 마다).
// 웨이브 넘기기 · 승리 집계 · 조작 도우미는 게임이 제 속도로 흘러야 하고, 멈춘 채 읽기(info-frozen)는 시간이 안 흘러도 답이 나와 쓰지 않는다
import type { Game } from 'control-cli';

import { 끝에멈추기 } from './authoring-game-play-freeze.js';

/** Unity 물리 고정 간격(게임 시간 초). 배율만 낮추면 FixedUpdate 도 그만큼 드물어진다(0.01 배면 0.02초 간격이 실제 2초). Godot 은 물리 tick 이 실제 시간 기준이라 이 필드가 없다 */
const 고정간격 = 'UnityEngine.Time.fixedDeltaTime';
/** 마지막 FixedUpdate 의 게임 시각. 옮긴 뒤 물리가 실제로 돌았나 보는 데 쓴다. float 인 fixedTime 은 게임 시간 몇 시간 뒤 0.0002초 차이를 못 담아 double 을 읽는다(Unity 2020.2 부터 · SDK 는 2021.3 부터) */
const 고정때 = 'UnityEngine.Time.fixedTimeAsDouble';
/** 부를 때 물리 고정 간격이 이보다 작으면 앞 묻기가 되돌리지 못하고 꺼진 것으로 본다(1000Hz · 보통 게임은 0.02 · 0.01). 그 값을 기준으로 또 줄이면 물리가 더 잦아진다 */
const 간격하한 = 0.001;
/** 모름이 이만큼 이어지면 게임이 멈춘 것(장면을 여는 중 · 일시정지 창)으로 보고 그만둔다(첫 값). 한도를 다 쓰지 않고 끊김으로 남겨 다시 부를 때 잇는다 */
export const 모름그만 = 20;

const 글 = (e: unknown): string => (e instanceof Error ? e.message : String(e));
const 수 = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

export interface 느린시간 {
  /** 부를 때 배율 */
  readonly 앞배율: number;
  /** 줄인 물리 고정 간격(게임 시간 초). 물리를 맞추지 않았거나 그런 필드가 없는 엔진이면 null 이고, 그러면 FixedUpdate 가 배율만큼 드물다 */
  readonly 물리간격: number | null;
  /** 게임이 배율을 바꿨으면 다시 두고 게임이 둔 값을 돌려준다. 그대로거나 못 읽었으면 null */
  확인(): Promise<number | null>;
  /** 마지막 FixedUpdate 의 게임 시각. 못 읽으면 null */
  물리때(): Promise<number | null>;
  /** 부를 때 배율 · 물리 간격으로 되돌린다. 배우는 중이고 부를 때 흐르던 게임이면 멈춘 채 돌려준다(끝에멈추기). 못 되돌리면 오류 줄을 찍는다 */
  복원(): Promise<void>;
}

/**
 * 묻는 동안 게임 시간 배율을 배율로 둔다. 값은 도구가 필요한 만큼 정한다(길 계산은 0 만 아니면 프레임마다 진행돼 아주 작아도 된다).
 * 물리가 참이면(FixedUpdate 로 답이 나오는 도구) 물리 고정 간격도 배율만큼 줄여 FixedUpdate 가 부를 때와 같은 실제 간격으로 돈다.
 * 배율을 못 읽으면 건드리지 않고, 양수로 못 두면 부를 때 값으로 되돌리고 틀림이다(0 이면 게임이 답을 셈하지 않는다). 자료는 배우는 중인지 보고 멈춤 표시를 둘 자료 폴더다
 */
export async function 느리게(game: Pick<Game, 'timeScale' | 'setTimeScale' | 'getStatic' | 'setStatic'>, 배율: number, o: { 물리: boolean; 이름: string; 자료?: string }): Promise<느린시간 | { 틀림: string }> {
  const 앞배율 = await game.timeScale().catch(() => NaN);
  if (!Number.isFinite(앞배율)) return { 틀림: `시간 배율을 못 읽었다(${String(앞배율)}). 묻는 동안 둘 배율을 정할 수 없어 묻지 않는다` };
  const 앞간격 = o.물리 ? 수(await game.getStatic(고정간격).catch(() => null)) : null;
  if (앞간격 !== null && 앞간격 < 간격하한) return { 틀림: `물리 고정 간격이 ${앞간격} 초로 아주 작다. 앞 묻기가 되돌리지 못하고 꺼졌을 수 있어 묻지 않는다. 게임을 다시 켜거나 원래 간격(Unity 기본 0.02)을 알면 control-cli 로 UnityEngine.Time.fixedDeltaTime 을 되돌린 뒤 부른다` };
  const 두기 = async (): Promise<void> => {
    await game.setTimeScale(배율);
    if (앞간격 !== null) await game.setStatic(고정간격, String(앞간격 * 배율));
  };
  const 해본다 = async <T,>(무엇: string, 일: () => Promise<T>): Promise<T | null> => 일().catch((e: unknown) => (console.error(`[${o.이름}] ${무엇}: ${글(e)}`), null));
  const 복원 = async (): Promise<void> => {
    if (앞간격 !== null) await game.setStatic(고정간격, String(앞간격)).catch((e: unknown) => console.error(`[${o.이름}] 물리 고정 간격을 ${앞간격} 로 못 되돌렸다(${글(e)}). 손으로 되돌린다`));
    // 마칠 때 게임이 스스로 0 으로 두었으면(일시정지 창 · 판 끝 화면) 그대로 두고 멈춤 표시도 안 남긴다. 남기면 다음 도구가 게임의 멈춤을 푼다
    if (앞배율 > 0 && (await game.timeScale().catch(() => NaN)) === 0) {
      console.log(`[${o.이름}] 마칠 때 게임이 시간 배율을 0 으로 두어 그대로 둔다(일시정지 창 · 판 끝 화면일 수 있다)`);
      return;
    }
    // 부를 때 0 이었으면 멈춤 표시를 건드리지 않고 0 으로 둔다(앞 도구가 남긴 풀 값을 0 으로 덮지 않게)
    const 멈춤 = 앞배율 > 0 ? await 끝에멈추기(game, o.자료, 앞배율, true, 해본다, { 판중: true }) : null;
    for (const 줄 of 멈춤?.알림말 ?? []) console.error(`[${o.이름}] ${줄}`);
    if (멈춤?.멈춘뒤배율 === 0) console.log(`[${o.이름}] 배우는 중이라 게임을 멈춰 뒀다(시간 배율 0). 다음 도구가 부를 때 푼다`);
    else await game.setTimeScale(앞배율).catch((e: unknown) => console.error(`[${o.이름}] 시간 배율을 ${앞배율} 로 못 되돌렸다(${글(e)}). 게임이 ${배율} 배로 남았으니 손으로 되돌린다`));
  };
  try {
    await 두기();
  } catch (e) {
    await 복원();
    return { 틀림: `시간 배율을 ${배율} 로 못 두었다(${글(e)}). 묻지 않는다` };
  }
  const 둔 = await game.timeScale().catch(() => NaN);
  if (!(둔 > 0)) {
    await 복원();
    return { 틀림: `시간 배율을 ${배율} 로 못 두었다(지금 ${String(둔)}). 0 이면 게임이 답을 셈하지 않아 묻지 않는다` };
  }
  const 물리간격 = 앞간격 === null ? null : 수(await game.getStatic(고정간격).catch(() => null));
  return {
    앞배율,
    물리간격,
    확인: async () => {
      const 지금 = await game.timeScale().catch(() => NaN);
      if (!Number.isFinite(지금) || 지금 === 둔) return null;
      await 두기().catch((e: unknown) => console.error(`[${o.이름}] 게임이 바꾼 시간 배율 ${지금} 을 ${배율} 로 다시 못 두었다(${글(e)}). 다음 확인에서 다시 둔다`));
      return 지금;
    },
    물리때: async () => 수(await game.getStatic(고정때).catch(() => null)),
    복원,
  };
}

/**
 * 줄의 것을 차례로 묻는다. 묻기가 null(모름)이면 맨 뒤에 한 번 더 묻고, 그래도 모르면 모름에 남긴다. 묻는 중에 줄에 더한 것도 묻는다(번지며 묻기).
 * 모름이 모름그만 번 이어지거나 그만이 참이면 남은 것을 안 묻는다. 모름이 남거나 그만두면 끊김이다. 다 물었다로 남기지 않는다
 */
export async function 차례로묻기<T>(줄: T[], 열쇠: (x: T) => string, 묻기: (x: T) => Promise<boolean | null>, 그만?: () => boolean): Promise<{ 모름: T[]; 끊김: boolean }> {
  const 다시 = new Set<string>();
  const 모름: T[] = [];
  let 이어모름 = 0;
  while (줄.length > 0) {
    // 한도 · 끊음으로 그만두면 두 번 모른 것만 모름이다(다시 물으려던 것은 안 물은 것이라 다시 부르면 묻는다). 모름이 이어져 그만두면 다시 물으려던 것도 모름으로 센다
    if (그만?.() === true) return { 모름, 끊김: true };
    if (이어모름 >= 모름그만) return { 모름: [...모름, ...줄.filter((x) => 다시.has(열쇠(x)))], 끊김: true };
    const x = 줄.shift()!;
    if ((await 묻기(x)) !== null) {
      이어모름 = 0;
      continue;
    }
    이어모름 += 1;
    if (다시.has(열쇠(x))) 모름.push(x);
    else {
      다시.add(열쇠(x));
      줄.push(x);
    }
  }
  return { 모름, 끊김: 모름.length > 0 };
}

/** 셸이 한도에서 끊으면 SIGTERM 이 온다. 받으면 신호를 켜서 묻기를 그만두고 배율을 되돌릴 틈을 만든다 */
export async function 끊김받기<T>(f: (끊음: AbortSignal) => Promise<T>): Promise<T> {
  const 끊기 = new AbortController();
  const 끊음 = (): void => 끊기.abort();
  process.once('SIGTERM', 끊음);
  process.once('SIGINT', 끊음);
  try {
    return await f(끊기.signal);
  } finally {
    process.off('SIGTERM', 끊음);
    process.off('SIGINT', 끊음);
  }
}
