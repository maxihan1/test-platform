// 안드로이드 디바이스 하나를 한 번에 한 일만 쓰게 하는 잠금 (SPEC 실행 §3.2 「디바이스 줄」)
// 같은 디바이스에 연결 둘이 겹치면 뒤 연결이 앞 연결을 가로챈다. 잠금은 관리 서버 메모리에 줄마다 하나고, 잡은 디바이스마다도 하나다

function 줄을만든다() {
  let 쓰는중 = false;
  const 기다림: (() => void)[] = [];

  // 기다리는 것이 있으면 비어 있어도 거절한다 — 줄 선 쪽이 먼저다
  function 바로잡는다(): boolean {
    if (쓰는중 || 기다림.length > 0) return false;
    쓰는중 = true;
    return true;
  }

  // 기다리는 첫째에게 잠금을 그대로 넘긴다. 풀었다가 다시 잡게 하면 그 틈에 새치기가 들어온다
  function 놓는다(): void {
    const 다음 = 기다림.shift();
    if (다음 === undefined) {
      쓰는중 = false;
      return;
    }
    다음();
  }

  async function 차례<T>(일: () => Promise<T>): Promise<T> {
    if (쓰는중 || 기다림.length > 0) {
      await new Promise<void>((깨운다) => 기다림.push(깨운다));
    } else {
      쓰는중 = true;
    }
    try {
      return await 일();
    } finally {
      놓는다();
    }
  }

  // 잡지 않고 보기만 한다 — 기기 성능이 측정을 만들 때 PC 를 쓰는 실행이 있으면 기다리지 않고 409 로 거절한다 (도메인/성능 §3.9 「PC 게임」)
  const 비었나 = (): boolean => !쓰는중 && 기다림.length === 0;

  return { 바로잡는다, 놓는다, 차례, 비었나 };
}

/**
 * 케이스 시험 실행 · 작성 앱 화면 읽기 · E2E 시나리오끼리 쓰는 줄 — 정식 실행의 앱 · 게임 항목은 이 줄을 안 쓰고 잡은 디바이스마다 잠금(아래)을 쓴다.
 * Device VISION 의 잡기가 디바이스를 한 주인에게만 주므로 두 길이 같은 디바이스에 붙을 일은 없다 (도메인/실행 §3.2 "멀티 디바이스 실행" "디바이스 줄이 디바이스마다로 바뀐다")
 */
const 디바이스줄 = 줄을만든다();
export const 폰을바로잡는다 = 디바이스줄.바로잡는다;
export const 폰을놓는다 = 디바이스줄.놓는다;
export const 폰차례 = 디바이스줄.차례;

// 잡은 디바이스마다 잠금 하나 — 같은 디바이스에 연결 둘이 겹치면 뒤 연결이 앞을 가로챈다. 디바이스 수만큼만 생겨 지우지 않는다
const 디바이스마다 = new Map<string, ReturnType<typeof 줄을만든다>>();
const 그디바이스줄 = (serial: string): ReturnType<typeof 줄을만든다> => {
  const 있던 = 디바이스마다.get(serial);
  if (있던 !== undefined) return 있던;
  const 새 = 줄을만든다();
  디바이스마다.set(serial, 새);
  return 새;
};
/** 그 디바이스가 비었으면 잡는다. 쓰이는 중이면 기다리지 않고 false */
export const 디바이스를바로잡는다 = (serial: string): boolean => 그디바이스줄(serial).바로잡는다();
export const 디바이스를놓는다 = (serial: string): void => 그디바이스줄(serial).놓는다();
/**
 * 이 서버가 지금 디바이스를 쥐었나 — 정식 실행이 쥔 디바이스나 시험 실행 · 앱 화면 읽기 · E2E 의 줄. 한 대도 못 잡은 정식 실행이 기다릴지 본다(devicesRun.ts).
 * 옛 전역 줄에서는 이 둘이 놓일 때까지 기다렸다 — 그 동작을 지킨다 (실행 §3.2 "멀티 디바이스 실행" "덜 잡히면")
 */
export const 이서버가쥐었나 = (): boolean => !디바이스줄.비었나() || [...디바이스마다.values()].some((줄) => !줄.비었나());

/**
 * 실제 폰 모바일 웹(Chrome 연결)의 줄 — 디바이스 줄과 따로 선다. 게임 실행이 실행 내내 디바이스 줄을 쥐어도 모바일 웹이 막히지 않게 하고,
 * 이 서버의 실제 폰 항목끼리는 하나씩 돌아 서로 빈 폰을 빼앗다 미실행이 되지 않게 한다. 폰을 잡고 놓는 것은 그대로 팜이 가른다 (도메인/실행 §3.2 「모바일 웹 실행 위치」)
 */
// ponytail: 실제 폰 Chrome 항목은 서버 하나에 한 번에 하나다. 팜 폰이 늘어 나란히 돌려야 하면 줄 대신 폰 수만큼의 자리
export const Chrome차례 = 줄을만든다().차례;

/**
 * 윈도우 PC 게임 항목의 줄 — 디바이스 줄과 따로 선다. 몇 시간 도는 PC 실행이 폰 테스트를 막지 않게 하고,
 * 빌드 · 정기 실행이 UI · 기능 실행 둘을 한꺼번에 세워도 PC 한 대를 차례로 쓰게 한다. 남과의 다툼은 VISION 잡기가 가른다 (도메인/게임 §3.10 「윈도우 PC」)
 */
// ponytail: PC 가 여러 대여도 서버 하나에 한 번에 한 실행이다. 나란히 돌려야 하면 줄 대신 PC 수만큼의 자리
const PC줄 = 줄을만든다();
export const PC를바로잡는다 = PC줄.바로잡는다;
export const PC를놓는다 = PC줄.놓는다;
export const PC차례 = PC줄.차례;
export const PC가비었나 = PC줄.비었나;
