// 작성 실행 전 준비 잠금 — 정식 실행과 같은 열쇠로 기다리고, 같은 작성끼리는 같이 들어가고, 풀거나 유지 신호가 끊기면 놓는다 (작성-환경.md "작성 중 실행 전 준비" · ARL-F5-01)

import { describe, expect, it, vi } from 'vitest';

import { 차례를잡는다, type 준비답 } from '../execution/prep.js';

import { type 작성준비, 쓸기, 요청다풀기, 유지한도_ms, 이어기다리기, 쥐기, 풀기 } from './prepHold.js';

let 번호 = 0;
const 새열쇠 = () => `https://prep.invalid/${String(++번호)}`;
const 준비 = (열쇠: string, 답: 준비답 = { ok: true }) => {
  const 부르기 = vi.fn(async (_끊김: AbortSignal) => 답);
  return { 준비: { 열쇠, 부르기 } satisfies 작성준비, 부르기 };
};
const 짧게 = 20;
/** 정식 실행처럼 같은 열쇠를 쥔다 — 받았는지는 받음으로 본다 */
const 정식실행 = (열쇠: string) => {
  let 받음 = false;
  const 잡기 = 차례를잡는다([열쇠], new AbortController().signal).then((r) => {
    받음 = true;
    return r;
  });
  return { 잡기, 받았나: () => 받음 };
};

describe('작성 실행 전 준비 잠금', () => {
  it('같은 준비 주소의 정식 실행이 도는 동안 기다리고, 끝나면 그때 준비를 부른다', async () => {
    const 열쇠 = 새열쇠();
    const 정식 = 정식실행(열쇠);
    const { 놓기 } = await 정식.잡기;
    const p = 준비(열쇠);
    const 첫 = await 쥐기(1, [p.준비], 짧게);
    expect(첫.state).toBe('WAITING');
    expect(p.부르기).not.toHaveBeenCalled();
    놓기();
    const 둘 = await 이어기다리기(1, (첫 as { hold: string }).hold, 1000);
    expect(둘).toEqual({ state: 'READY', hold: (첫 as { hold: string }).hold });
    expect(p.부르기).toHaveBeenCalledTimes(1);
    풀기(1, (첫 as { hold: string }).hold);
  });

  it('같은 작성의 다음 실행은 준비를 다시 부르지 않고 같이 들어가고, 마지막이 나가야 정식 실행이 잠금을 받는다', async () => {
    const 열쇠 = 새열쇠();
    const p = 준비(열쇠);
    const 가 = (await 쥐기(2, [p.준비], 1000)) as { state: string; hold: string };
    const 나 = (await 쥐기(2, [p.준비], 1000)) as { state: string; hold: string };
    expect([가.state, 나.state]).toEqual(['READY', 'READY']);
    expect(p.부르기).toHaveBeenCalledTimes(1);
    const 정식 = 정식실행(열쇠);
    풀기(2, 가.hold);
    await new Promise((r) => setTimeout(r, 짧게));
    expect(정식.받았나()).toBe(false);
    풀기(2, 나.hold);
    (await 정식.잡기).놓기();
    expect(정식.받았나()).toBe(true);
  });

  it('잠금을 쥔 뒤 정식 실행이 뒤에 줄을 서면 같은 작성의 새 실행은 붙지 않고 그 정식 실행 뒤에 선다', async () => {
    const 열쇠 = 새열쇠();
    const p = 준비(열쇠);
    const 앞 = (await 쥐기(10, [p.준비], 1000)) as { hold: string };
    const 정식 = 정식실행(열쇠);
    const 뒤 = (await 쥐기(10, [p.준비], 짧게)) as { state: string; hold: string };
    expect(뒤.state).toBe('WAITING');
    풀기(10, 앞.hold);
    const { 놓기 } = await 정식.잡기;
    expect((await 이어기다리기(10, 뒤.hold, 짧게))?.state).toBe('WAITING');
    놓기();
    expect((await 이어기다리기(10, 뒤.hold, 1000))?.state).toBe('READY');
    expect(p.부르기).toHaveBeenCalledTimes(2);
    풀기(10, 뒤.hold);
  });

  it('한 묶음의 준비 실패는 붙은 실행 모두에 같은 묶음 번호로 알린다', async () => {
    const 열쇠 = 새열쇠();
    let 끝내기!: (답: 준비답) => void;
    const 부르기 = vi.fn(() => new Promise<준비답>((r) => (끝내기 = r)));
    const 가 = 쥐기(11, [{ 열쇠, 부르기 }], 1000);
    const 나 = 쥐기(11, [{ 열쇠, 부르기 }], 1000);
    await new Promise((r) => setTimeout(r, 짧게));
    끝내기({ ok: false, 끊김: false, note: '500' });
    const [답가, 답나] = (await Promise.all([가, 나])) as { state: string; bundle: string }[];
    expect([답가!.state, 답나!.state]).toEqual(['FAILED', 'FAILED']);
    expect(답가!.bundle).toBe(답나!.bundle);
    expect(부르기).toHaveBeenCalledTimes(1);
  });

  it('다른 작성은 같은 준비 주소면 앞 작성이 풀 때까지 기다리고 준비를 다시 부른다', async () => {
    const 열쇠 = 새열쇠();
    const p = 준비(열쇠);
    const 앞 = (await 쥐기(3, [p.준비], 1000)) as { hold: string };
    const 뒤 = (await 쥐기(4, [p.준비], 짧게)) as { state: string; hold: string };
    expect(뒤.state).toBe('WAITING');
    풀기(3, 앞.hold);
    expect(await 이어기다리기(4, 뒤.hold, 1000)).toEqual({ state: 'READY', hold: 뒤.hold });
    expect(p.부르기).toHaveBeenCalledTimes(2);
    풀기(4, 뒤.hold);
  });

  it('준비가 실패하면 이유를 한 번 알리고 잠금을 놓는다. 다음 실행은 준비를 다시 부른다', async () => {
    const 열쇠 = 새열쇠();
    const 실패 = 준비(열쇠, { ok: false, 끊김: false, note: 'HTTP 500 · 시드 실패' });
    expect(await 쥐기(5, [실패.준비], 1000)).toEqual({ state: 'FAILED', note: 'HTTP 500 · 시드 실패', bundle: expect.any(String) });
    const 정식 = 정식실행(열쇠);
    (await 정식.잡기).놓기();
    const 다시 = 준비(열쇠);
    const 답 = (await 쥐기(5, [다시.준비], 1000)) as { state: string; hold: string };
    expect(답.state).toBe('READY');
    expect(다시.부르기).toHaveBeenCalledTimes(1);
    풀기(5, 답.hold);
  });

  it('다른 요청의 hold 나 풀린 hold 로는 이어 기다릴 수 없다', async () => {
    const p = 준비(새열쇠());
    const 답 = (await 쥐기(6, [p.준비], 1000)) as { hold: string };
    expect(await 이어기다리기(7, 답.hold, 짧게)).toBeNull();
    풀기(7, 답.hold);
    expect(await 이어기다리기(6, 답.hold, 짧게)).not.toBeNull();
    풀기(6, 답.hold);
    expect(await 이어기다리기(6, 답.hold, 짧게)).toBeNull();
  });

  it('유지 신호가 5분 끊기거나 작성이 끝나면 잠금을 놓는다', async () => {
    const 열쇠 = 새열쇠();
    const p = 준비(열쇠);
    const 끊긴 = (await 쥐기(8, [p.준비], 1000)) as { hold: string };
    쓸기(Date.now() + 유지한도_ms - 1_000);
    expect(await 이어기다리기(8, 끊긴.hold, 짧게)).not.toBeNull();
    쓸기(Date.now() + 유지한도_ms + 1_000);
    expect(await 이어기다리기(8, 끊긴.hold, 짧게)).toBeNull();

    const 끝날 = (await 쥐기(9, [p.준비], 1000)) as { hold: string };
    요청다풀기(9);
    expect(await 이어기다리기(9, 끝날.hold, 짧게)).toBeNull();
    const 정식 = 정식실행(열쇠);
    (await 정식.잡기).놓기();
    expect(정식.받았나()).toBe(true);
  });
});
