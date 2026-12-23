// 정식 실행의 앱 · 게임 항목을 잡은 디바이스 n대에 나눠 돌린다 — 조건 잡기 · 디바이스마다 잠금 · 묶음 담기 · 혼자 도는 줄 · 멀티 디바이스 케이스 두 대
// 정본은 SPEC 도메인/실행 §3.2 "멀티 디바이스 실행". 묶음 · 계정은 실행을 만들 때 정했다(multiDevice.ts). dispatcher.ts 가 300줄에 닿아 여기 둔다

import { 담기 } from '../catalog/devicePlan.js';
import { 실행이놓는다, 회차예약들 } from '../sched/reserveRun.js';
import { type 회차예약, 예약이지났나, 예약지남 } from '../sched/reserveTicket.js';

import { 도는동안늘린다, 단위를닫는다, type 실행단위 } from './execUnit.js';
import { 거를패키지, 이서버가쓰는중, 잡기를늘린다, 팜주소, type 잡은디바이스 } from './farm.js';
import { 번호잡기, 조건잡기, 할당끝난이유, type 할당끝남 } from './farmAcquire.js';
import { 실행팜토큰, 실행표시 } from './farmToken.js';
import { 디바이스를놓는다, 디바이스를바로잡는다, 이서버가쥐었나 } from './phone.js';
import type { 잡은폰 } from './runner.js';

// 게임은 한 번 깐 빌드를 실행 내내 쓰려고 팜이 받는 가장 긴 잡기로 쥔다(도메인/게임 §3.10 결정 12). 앱은 팜이 받는 가장 짧은 잡기다 — 둘 다 항목을 보내기 전 · 도는 동안 늘린다
const 게임잡는_분 = 120;
const 앱잡는_분 = 30;
// 멀티 디바이스 케이스가 둘째 디바이스를 기다리는 한도와 다시 잡아 보는 틈
export const 멀티기다림_ms = 30 * 60_000;
const 다시_잡기_ms = 60_000;
// 한 대도 못 잡았는데 이 서버의 다른 실행이 디바이스를 쥐었으면 놓일 때까지 이 틈으로 다시 잡아 본다 — 전역 디바이스 줄에서 기다리던 것과 같다
const 차례_기다림_ms = 10_000;
// 묶음을 다 돌고 쉬는 디바이스도 잡기가 안 끝나게 이 틈으로 늘린다 — 팜은 끝나기 10분 전부터만 늘리기를 받는다
const 쉬는동안_늘리는_ms = 5 * 60_000;
export const 두대못받음 = '멀티 디바이스 케이스에 필요한 디바이스 2대를 할당받지 못했습니다';

export interface 디바이스실행설정 {
  runId: number;
  멈췄나: () => boolean;
  /** 실행 단위 하나를 그 디바이스로 보낸다 — 던지지 않는다(단위를돌린다). 끝난이유는 그 디바이스의 할당이 종료됐으면 이유와 때를 준다 */
  돌기: (단위: 실행단위, 폰: 잡은폰 | undefined, 끝난이유?: () => Promise<할당끝남 | undefined>) => Promise<void>;
  부르기?: typeof fetch;
  쉬기?: (ms: number) => Promise<void>;
}

const 첫 = (u: 실행단위) => u.케이스들[0]!;
const 표 = (u: 실행단위) => 첫(u).나눔;
const 글 = (err: unknown): string => (err instanceof Error ? err.message : String(err));

interface 묶음 {
  단위들: 실행단위[];
  시간: number;
}

/** 보통 줄을 묶음 번호로 모은다 — 처음 나온 차례다. 나눔표가 없으면(대수 1) 모두 한 묶음이다 */
function 묶음들로(단위들: readonly 실행단위[]): 묶음[] {
  const 모음 = new Map<number, 묶음>();
  for (const u of 단위들) {
    const 번호 = 표(u)?.묶음 ?? 0;
    const 앞 = 모음.get(번호) ?? { 단위들: [], 시간: 표(u)?.시간 ?? 0 };
    앞.단위들.push(u);
    모음.set(번호, 앞);
  }
  return [...모음.values()];
}

/**
 * android 실행 단위들을 돌린다. 보통 묶음을 고른 대수와 묶음 수 가운데 작은 수만큼 잡은 디바이스에 지난 시간으로 담고,
 * 그다음 혼자 도는 줄을 한 대에서, 마지막에 멀티 디바이스 케이스를 두 대에서 돌린다. 잡은 디바이스는 다 돌고 놓는다
 */
export async function 디바이스로돌린다(단위들: readonly 실행단위[], 설정: 디바이스실행설정): Promise<void> {
  const { runId, 멈췄나, 돌기 } = 설정;
  const 부르기 = 설정.부르기 ?? fetch;
  const 쉬기 = 설정.쉬기 ?? ((ms: number) => new Promise<void>((깨운다) => setTimeout(깨운다, ms)));
  const 닫는다 = async (목록: readonly 실행단위[], 이유: string, stack?: string): Promise<void> => {
    for (const u of 목록) if (!멈췄나()) await 단위를닫는다(u, 이유, stack);
  };

  // 실행을 만들 때 닫기로 한 멀티 디바이스 케이스(두 계정이 같거나 없다)는 러너에 안 보낸다
  const 남은: 실행단위[] = [];
  for (const u of 단위들) {
    const 이유 = 표(u)?.닫을까닭;
    if (이유 === undefined) 남은.push(u);
    else await 닫는다([u], 이유);
  }
  if (남은.length === 0) return;
  const 팜 = 팜주소();
  // 팜 주소가 없으면 러너 호출이 실행 단위마다 NA 로 닫는다
  if (팜 === undefined) {
    for (const u of 남은) if (!멈췄나()) await 돌기(u, undefined);
    return;
  }
  // 실행 하나의 주인은 처음 고른 사람이다. 대신 PAT 는 3시간이라 항목마다 · 놓을 때 다시 받는다 — 실패하면 처음 토큰을 그대로 쓴다 (러너 §5.2 "기억 · 수명")
  let 처음토큰: string | undefined;
  try {
    처음토큰 = await 실행팜토큰(runId);
  } catch (err) {
    return 닫는다(남은, '누른 사람의 Device VISION 토큰을 받지 못했습니다', 글(err));
  }
  const 다시받기 = (): Promise<string | undefined> => 실행팜토큰(runId).catch(() => 처음토큰);
  // VISION 목록에 요청한 사람 · 용도를 보인다 (러너 §5.2 "요청한 사람 · 용도")
  const 표시 = await 실행표시(runId);
  const 반납 = async (d: 잡은디바이스): Promise<void> => 실행이놓는다(runId, 팜, d.serial, 부르기, await 다시받기(), d.번호표);

  const 게임 = 첫(남은[0]!).engine === 'GAME';
  // 스토어 앱이면 그 앱이 남는 디바이스만 잡는다. 올린 빌드는 앱 값 없이 번호만 와 거르지 않는다 — 게임은 옛 길처럼 거르지 않는다
  const 패키지 = 게임 ? undefined : 거를패키지(첫(남은[0]!).app);
  const 잡은: 잡은디바이스[] = [];
  // 이 서버의 다른 실행이 먼저 잠가 못 쓴 할당. 할당해 보는 동안은 쥐고 있다가 끝나면 반납한다. 바로 반납하면 다시 할당해 볼 때 Device VISION 이 같은 디바이스를 또 준다
  const 진할당: 잡은디바이스[] = [];
  const 진할당반납 = async (): Promise<void> => {
    for (const d of 진할당.splice(0)) await 반납(d);
  };
  // 실행 창에서 선택한 디바이스 — 있으면 이 가운데서만 번호로 할당하고 앱 거르기는 하지 않는다(사람이 선택했다) (실행 §3.2 "디바이스 선택")
  const 고른 = 첫(남은[0]!).고른 ?? [];
  // 정기 실행 회차가 예약한 디바이스 — 그 예약의 번호표로 할당하고 실행이 끝나도 반납하지 않는다. 회차가 닫힐 때 반납한다.
  // 디바이스를 정한 세트만 예약하고 그 세트는 늘 선택한 디바이스로 실행하므로 선택이 없으면 볼 것이 없다 (정기실행 §3.16 "회차가 실행할 때")
  const 예약 = 고른.length > 0 ? await 회차예약들(runId) : new Map<string, 회차예약>();

  // 할당 한 번 — 답을 못 받으면 닿지 못한 이유고, 할당했는데 이 서버의 다른 실행이 먼저 잠갔으면 그쪽이 쓴다
  const 한번 = async (부름: () => ReturnType<typeof 조건잡기>): Promise<{ 이유: string; 다시: boolean } | null> => {
    let 답: Awaited<ReturnType<typeof 조건잡기>>;
    try {
      답 = await 부름();
    } catch (err) {
      // VISION 이 할당해 둔 디바이스는 조건잡기 · 번호잡기가 같은 번호표로 반납하고 던진다 (러너 §5.2 "번호표")
      return { 이유: `Device VISION 에 닿지 못했습니다: ${글(err)}`, 다시: false };
    }
    if ('거절' in 답) return { 이유: 답.거절, 다시: 답.다시 };
    // 이 서버의 다른 실행 · 시험 실행 · 화면 읽기가 먼저 잠갔으면 그쪽이 쓴다. 조건 할당은 빈 디바이스만 주고 번호 할당은 exclusive 라 이 할당은 이번 요청 것뿐이다.
    // 할당해 보기를 마치면 반납한다. 안 하면 할당 시간 내내 묶인다 (실행 §3.2 "디바이스 줄이 디바이스마다로 바뀐다" · LEFT-F1-08)
    if (!디바이스를바로잡는다(답.serial)) {
      진할당.push(답);
      return { 이유: 이서버가쓰는중, 다시: true };
    }
    잡은.push(답);
    return null;
  };
  // 못 잡으면 이유와 기다리면 풀릴 수 있는지(빈 디바이스가 없을 뿐인지)
  const 하나잡기 = async (): Promise<{ 이유: string; 다시: boolean } | null> => {
    const 분 = 게임 ? 게임잡는_분 : 앱잡는_분;
    if (고른.length === 0) return 한번(async () => 조건잡기(팜, 분, await 다시받기(), 패키지, 부르기, 쉬기, 표시));
    // 선택한 디바이스를 차례로 할당해 본다 — 사용 중이거나 이 서버의 다른 실행이 쥔 디바이스는 건너뛰고 다음 것으로 간다.
    // 다 안 되면 기다리면 풀릴 거절(사용 중)을 먼저 알린다 — 빠진 디바이스 하나 때문에 쓰는 중인 다른 디바이스를 안 기다리면 안 된다 (실행 §3.2 "디바이스 선택")
    let 못: { 이유: string; 다시: boolean } | null = null;
    for (const s of 고른.filter((x) => !잡은.some((d) => d.serial === x))) {
      const 받음 = await 한번(async () => 번호잡기(팜, s, 분, await 다시받기(), 부르기, 표시, 예약.get(s)?.번호표));
      if (받음 === null) return null;
      // 예약 구간이 지나 VISION 이 거절했으면 다음 예약이 쓰는 중이라 기다려도 안 풀린다 — 뒤 줄도 기다리지 않고 닫는다 (§3.16 "완료 시각을 넘기면").
      // 닿지 못함 · 이 서버의 다른 실행이 잠금은 VISION 거절이 아니라 그 이유 그대로다
      const 이번 = 받음.다시 && 받음.이유 !== 이서버가쓰는중 && 예약이지났나(예약.get(s)) ? { 이유: 예약지남, 다시: false } : 받음;
      if (못 === null || (이번.다시 && !못.다시)) 못 = 이번;
    }
    return 못 ?? { 이유: 'Device VISION 이 디바이스를 할당하지 않았습니다: 선택한 디바이스를 모두 쓰고 있습니다', 다시: false };
  };
  const 놓기 = async (d: 잡은디바이스): Promise<void> => {
    const 자리 = 잡은.indexOf(d);
    if (자리 >= 0) 잡은.splice(자리, 1);
    디바이스를놓는다(d.serial);
    await 반납(d);
  };
  const 늘리기 = async (목록: readonly 잡은디바이스[]): Promise<void> => {
    for (const d of 목록) d.끝 = (await 잡기를늘린다(팜, d.serial, 부르기, await 다시받기(), d.번호표)) ?? d.끝;
  };
  // 쓰는 디바이스 가운데 하나라도 할당이 종료됐으면 그 이유와 때 (실행 §3.2 "할당이 종료되면")
  const 끝난이유 = async (쓰는: readonly 잡은디바이스[]): Promise<할당끝남 | undefined> => {
    for (const d of 쓰는) {
      const 끝남 = await 할당끝난이유(팜, d, await 다시받기(), 부르기, 표시);
      if (끝남 !== undefined) return 끝남;
    }
    return undefined;
  };
  const 단위돌기 = async (u: 실행단위, d: 잡은디바이스, 둘째?: 잡은디바이스): Promise<void> => {
    const 쓰는 = 둘째 === undefined ? [d] : [d, 둘째];
    const 지금 = await 다시받기();
    await 늘리기(쓰는);
    // 이미 종료됐으면 이 단위부터 보내지 않고, 도는 사이에 종료되면 저장하기 전에 다시 본다
    const 끝남 = await 끝난이유(쓰는);
    if (끝남 !== undefined) return 단위를닫는다(u, 끝남.이유);
    const 폰: 잡은폰 = { udid: d.serial, 토큰: 지금, 화면: d.화면, 이름: d.이름, ...(둘째 !== undefined && { udid2: 둘째.serial }) };
    await 도는동안늘린다(() => 늘리기(쓰는), () => 돌기(u, 폰, () => 끝난이유(쓰는)));
  };

  const 멀티 = 남은.filter((u) => 표(u)?.멀티 === true);
  const 혼자 = 남은.filter((u) => 표(u)?.혼자 === true);
  const 묶음들 = 묶음들로(남은.filter((u) => 표(u)?.멀티 !== true && 표(u)?.혼자 !== true));
  // 묶음이 끝난 뒤에도 쓸 디바이스 수 — 혼자 도는 줄은 첫 디바이스, 멀티 디바이스 케이스는 첫 · 둘째 디바이스를 쓴다
  const 남길수 = 멀티.length > 0 ? 2 : 혼자.length > 0 ? 1 : 0;
  try {
    // 1. 보통 묶음 — 고른 대수와 묶음 수 가운데 작은 수만큼 잡는다. 덜 잡히면 잡힌 만큼으로 돈다. 혼자 도는 줄만 있으면 한 대다
    const 바라는 = 묶음들.length > 0 ? Math.min(표(남은[0]!)?.대수 ?? 1, 묶음들.length) : 혼자.length > 0 ? 1 : 0;
    let 못잡음: { 이유: string; 다시: boolean } | null = null;
    while (잡은.length < 바라는 && !멈췄나()) {
      못잡음 = await 하나잡기();
      if (못잡음 === null) continue;
      // 한 대도 못 잡았는데 이 서버의 다른 실행이 디바이스를 쥐었으면 그것이 놓일 때까지 기다린다 — 전역 디바이스 줄에서 기다리던 것과 같다 (실행 §3.2 "덜 잡히면")
      if (잡은.length === 0 && 못잡음.다시 && 이서버가쥐었나()) {
        await 쉬기(차례_기다림_ms);
        continue;
      }
      break;
    }
    await 진할당반납();
    if (바라는 > 0 && 잡은.length === 0) {
      // 한 대도 못 잡으면 지금 규칙 그대로다 — 그 항목들은 그 이유의 NA (러너 §5.2 "못 잡으면 그 항목만 NA 다")
      if (못잡음 !== null) await 닫는다([...묶음들.flatMap((m) => m.단위들), ...혼자], 못잡음.이유);
    } else {
      // 혼자 도는 줄이 끝날 때까지 건다 — 그동안 멀티 디바이스 케이스에 쓸 둘째 디바이스가 쉬며 기다린다
      const 쉬는동안 = setInterval(() => void 늘리기([...잡은]), 쉬는동안_늘리는_ms);
      try {
        // 묶음을 다 돈 디바이스는 뒤에 안 쓰면 바로 놓는다 — 기다리는 다른 실행이 쓴다
        const 못돈 = await 자리마다돈다(묶음들, [...잡은], 멈췄나, (d) => 끝난이유([d]), 단위돌기, (d, k) => (k >= 남길수 ? 놓기(d) : Promise.resolve()));
        await 닫는다(못돈.단위들, 못돈.이유);
        // 2. 혼자 도는 줄 — 다른 묶음이 다 끝난 뒤 한 대 · 원래 계정으로 (작성 §3.6 "묶기 · 배정 규칙" 3)
        for (const u of 혼자) {
          if (멈췄나()) return;
          await 단위돌기(u, 잡은[0]!);
        }
      } finally {
        clearInterval(쉬는동안);
      }
    }
    // 이제 안 쓸 디바이스는 먼저 놓는다 — 기다리는 다른 실행이 쓴다
    while (잡은.length > (멀티.length > 0 ? 2 : 0)) await 놓기(잡은.at(-1)!);
    // 3. 멀티 디바이스 케이스 — 두 대가 같이 빌 때. 빈 디바이스가 없으면 쥔 디바이스도 놓고 1분마다 두 대를 다시 잡아 보고 30분까지 기다린다.
    // 쥔 채 기다리면 멀티 디바이스 케이스가 든 다른 실행과 한 대씩 쥐고 서로 기다린다.
    // ponytail: 두 실행이 같은 순간에 잡아 보면 한 대씩 잡았다 놓기를 되풀이할 수 있다. 자주 나면 이 서버에서 한 실행만 쥔 채 기다리게 한다.
    // 기다려도 안 풀리는 거절(그 앱이 남는 디바이스 0대 · 토큰 · 팜에 못 닿음)은 기다리지 않고 그 이유로 닫는다
    if (멀티.length > 0 && !멈췄나()) {
      let 이유 = 두대못받음;
      // 시계 대신 횟수로 센다 — 1분마다 30번이면 30분이다
      for (let 번 = 0; 잡은.length < 2 && !멈췄나(); ) {
        const 못 = await 하나잡기();
        if (못 === null) continue;
        if (!못.다시) {
          이유 = 못.이유;
          break;
        }
        if ((번 += 1) > 멀티기다림_ms / 다시_잡기_ms) break;
        for (const d of [...잡은]) await 놓기(d);
        await 쉬기(다시_잡기_ms);
      }
      await 진할당반납();
      if (잡은.length < 2) {
        await 닫는다(멀티, 이유);
        return;
      }
      for (const u of 멀티) {
        if (멈췄나()) return;
        await 단위돌기(u, 잡은[0]!, 잡은[1]!);
      }
    }
  } finally {
    for (const d of [...잡은]) await 놓기(d);
    await 진할당반납();
  }
}

/**
 * 묶음을 지난 시간으로 디바이스 자리에 담고(담기) 자리마다 차례로 돌린다. 제 할당분을 다 돈 자리는 남은 시간이 가장 긴 자리의 맨 뒤 묶음을 가져간다 —
 * 어림이 틀리거나 한 자리가 늦어도 남은 자리가 남은 묶음을 받는다 (실행 §3.2 "배정").
 * 할당이 종료된 디바이스는 묶음을 더 가져가지 않아 살아 있는 디바이스가 남은 묶음을 받는다. 모두 종료돼 아무도 못 받은 단위는 그 이유와 함께 돌려준다
 */
async function 자리마다돈다(
  묶음들: readonly 묶음[],
  잡은: readonly 잡은디바이스[],
  멈췄나: () => boolean,
  끝난이유: (d: 잡은디바이스) => Promise<할당끝남 | undefined>,
  단위돌기: (u: 실행단위, d: 잡은디바이스) => Promise<void>,
  다돈뒤: (d: 잡은디바이스, k: number) => Promise<void>,
): Promise<{ 단위들: 실행단위[]; 이유: string }> {
  const 자리들 = 담기(묶음들, 잡은.length, (m) => m.시간);
  const 남은시간 = (목록: readonly 묶음[]): number => 목록.reduce((합, m) => 합 + m.시간, 0);
  let 이유 = '';
  const 다음 = async (d: 잡은디바이스, k: number): Promise<묶음 | undefined> => {
    const 끝남 = await 끝난이유(d);
    if (끝남 === undefined) return 자리들[k]!.shift() ?? [...자리들].filter((l) => l.length > 0).sort((a, b) => 남은시간(b) - 남은시간(a))[0]?.pop();
    이유 = 끝남.이유;
    return undefined;
  };
  await Promise.all(
    잡은.map(async (d, k) => {
      for (let m = await 다음(d, k); m !== undefined; m = await 다음(d, k)) {
        for (const u of m.단위들) {
          if (멈췄나()) return;
          await 단위돌기(u, d);
        }
      }
      // 남은 묶음이 어디에도 없거나 이 디바이스의 할당이 종료됐다
      await 다돈뒤(d, k);
    }),
  );
  return { 단위들: 자리들.flat().flatMap((m) => m.단위들), 이유 };
}
