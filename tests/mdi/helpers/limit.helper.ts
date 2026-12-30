export interface 한도응답 {
  status: number;
  오류: string;
  한도: string;
  남은수: string;
  초기화: string;
}

export async function 한도구간남은초(구간초: number, 필요초: number): Promise<number> {
  const 남은 = (): number => 구간초 - ((Date.now() / 1000) % 구간초);
  while (남은() < 필요초) await new Promise((r) => setTimeout(r, 500));
  return 남은();
}

export async function 여러번부르기(방식: string, 경로: (차례: number) => string, 머리: Record<string, string>, 횟수: number, 동시 = 20): Promise<Record<number, number>> {
  const 셈: Record<number, number> = {};
  let 다음 = 0;
  const 손 = async (): Promise<void> => {
    while (다음 < 횟수) {
      const 차례 = 다음;
      다음 += 1;
      const 응답 = await fetch(new URL(경로(차례), process.env.PLATFORM_BASE_URL), { method: 방식, headers: 머리, redirect: 'manual' });
      await 응답.arrayBuffer();
      셈[응답.status] = (셈[응답.status] ?? 0) + 1;
    }
  };
  await Promise.all(Array.from({ length: 동시 }, 손));
  return 셈;
}

export async function 한도읽기(응답: { status(): number; headers(): Record<string, string>; text(): Promise<string> }): Promise<한도응답> {
  const 머리 = 응답.headers();
  const 글 = await 응답.text();
  let 오류 = '';
  try {
    오류 = String((JSON.parse(글) as { error?: unknown }).error ?? '');
  } catch {
    오류 = 글;
  }
  return { status: 응답.status(), 오류, 한도: 머리['x-ratelimit-limit'] ?? '', 남은수: 머리['x-ratelimit-remaining'] ?? '', 초기화: 머리['x-ratelimit-reset'] ?? '' };
}
