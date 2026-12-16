import type { Page, Request } from '@playwright/test';

export function 고유표시(): string {
  return `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36).padStart(2, '0')}`;
}

export function 고유제목(머리: string): string {
  return `${머리} ${Date.now().toString(36)}${Math.random().toString(36).slice(2, 5)}`;
}

export function 글자채우기(머리: string, 수: number): string {
  if (수 <= 0) return '';
  if (수 < 머리.length) return '가'.repeat(수);
  return 머리 + '가'.repeat(수 - 머리.length);
}

export async function 기기표시(page: Page): Promise<string> {
  const 크기 = page.viewportSize();
  return 크기 !== null && 크기.width < 768 ? '휴대폰' : 'PC';
}

export function 날짜칸값(오늘부터일수: number, 시: number, 분 = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + 오늘부터일수);
  const 두자리 = (n: number): string => String(n).padStart(2, '0');
  return `${String(d.getFullYear())}-${두자리(d.getMonth() + 1)}-${두자리(d.getDate())}T${두자리(시)}:${두자리(분)}`;
}

export async function 며칠뒤브라우저시각(page: Page, 날수: number): Promise<string> {
  return page.evaluate((n) => {
    const d = new Date(Date.now() + n * 86_400_000);
    const p = (x: number): string => String(x).padStart(2, '0');
    return `${String(d.getFullYear())}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
  }, 날수);
}

export function 보낸지급모으기(page: Page): { 번호들: number[]; 오류: string[] } {
  const 모음 = { 번호들: [] as number[], 오류: [] as string[] };
  page.on('response', (답) => {
    if (답.request().method() !== 'POST' || new URL(답.url()).pathname !== '/api/ops/grants' || !답.ok()) return;
    답.json().then(
      (몸: { id?: number }) => {
        if (typeof 몸.id === 'number') 모음.번호들.push(몸.id);
        else 모음.오류.push(`지급 응답에 번호가 없다 — ${JSON.stringify(몸).slice(0, 200)}`);
      },
      (e: unknown) => {
        모음.오류.push(`지급 응답 몸을 못 읽었다 — ${String(e)}`);
      },
    );
  });
  return 모음;
}

export function 요청모으기(page: Page, 방법: string, 경로: RegExp): { 수: () => number; 끝날때까지: () => Promise<void> } {
  const 요청들: Request[] = [];
  page.on('request', (요청) => {
    if (요청.method() === 방법 && 경로.test(new URL(요청.url()).pathname)) 요청들.push(요청);
  });
  return {
    수: () => 요청들.length,
    끝날때까지: async () => {
      await Promise.all(요청들.map((요청) => 요청.response()));
    },
  };
}
