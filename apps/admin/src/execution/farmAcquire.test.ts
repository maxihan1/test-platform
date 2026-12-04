// 조건 할당의 답을 못 받았을 때 같은 번호표로 다시 보내 VISION 이 할당해 둔 디바이스를 반납하는지 (러너 §5.2 "번호표" · LEFT-F1-47)

import { describe, expect, it, vi } from 'vitest';

import { 조건잡기 } from './farmAcquire.js';

const 팜 = 'http://farm.test';
const 답 = (status: number, value: unknown): Response => new Response(JSON.stringify({ value }), { status });

/** 첫 조건 할당은 VISION 이 할당하고도 답이 끊긴다. 같은 번호표로 다시 보내면 그 할당을 돌려준다 */
function 끊기는팜(다시답: () => Response | Promise<Response>) {
  const 불림: { 방법: string; 길: string; ticket?: unknown }[] = [];
  const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
    const 길 = String(주소).replace(팜, '');
    const 방법 = 설정?.method ?? 'GET';
    불림.push({ 방법, 길, ticket: (JSON.parse(String(설정?.body ?? '{}')) as { ticket?: unknown }).ticket });
    if (길 === '/api/devices/acquire') {
      if (불림.filter((x) => x.길 === 길).length === 1) throw new Error('The operation was aborted due to timeout');
      return 다시답();
    }
    return 답(200, {});
  });
  return { 부르기: 부르기 as unknown as typeof fetch, 불림 };
}

describe('조건잡기: 답을 못 받았을 때', () => {
  it('중간 서버의 5xx 도 답을 못 받은 것으로 보고 같은 번호표로 다시 보내 받은 디바이스를 반납한다', async () => {
    const 불림: string[] = [];
    let 조건 = 0;
    const 부르기 = vi.fn(async (주소: string | URL | Request, 설정?: RequestInit) => {
      const 길 = String(주소).replace(팜, '');
      불림.push(`${설정?.method ?? 'GET'} ${길}`);
      if (길 !== '/api/devices/acquire') return 답(200, {});
      조건 += 1;
      return 조건 === 1 ? new Response('Bad Gateway', { status: 504 }) : 답(200, { held: { serial: 'R5CT' } });
    }) as unknown as typeof fetch;
    expect(await 조건잡기(팜, 30, undefined, undefined, 부르기)).toEqual({ 거절: 'Device VISION 이 디바이스를 할당하지 않았습니다: HTTP 504', 다시: false });
    expect(불림).toEqual(['POST /api/devices/acquire', 'POST /api/devices/acquire', 'DELETE /api/devices/R5CT/hold']);
  });

  it('같은 번호표로 한 번 더 보내 돌려받은 디바이스를 같은 번호표로 반납하고 처음 오류를 던진다', async () => {
    const { 부르기, 불림 } = 끊기는팜(() => 답(200, { held: { serial: 'R5CT' } }));
    await expect(조건잡기(팜, 30, undefined, undefined, 부르기)).rejects.toThrow('aborted due to timeout');
    expect(불림.map((x) => `${x.방법} ${x.길}`)).toEqual(['POST /api/devices/acquire', 'POST /api/devices/acquire', 'DELETE /api/devices/R5CT/hold']);
    expect(불림[0]!.ticket).toEqual(expect.any(String));
    expect(new Set(불림.map((x) => x.ticket)).size).toBe(1);
  });

  it('다시 보낸 요청이 거절(409)되거나 또 끊기면 반납하지 않고 처음 오류를 던진다', async () => {
    for (const 다시답 of [() => 답(409, { refused: '모두 사용 중(kim)' }), () => Promise.reject(new Error('fetch failed'))]) {
      const { 부르기, 불림 } = 끊기는팜(다시답);
      await expect(조건잡기(팜, 30, undefined, undefined, 부르기)).rejects.toThrow('aborted due to timeout');
      expect(불림.filter((x) => x.방법 === 'DELETE')).toEqual([]);
      expect(불림.filter((x) => x.길 === '/api/devices/acquire')).toHaveLength(2);
    }
  });
});
