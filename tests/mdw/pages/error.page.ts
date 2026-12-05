import type { Locator, Page } from '@playwright/test';

export class 오류화면 {
  static readonly 주소 = '/404';

  readonly 다시시도: Locator;
  readonly 홈으로: Locator;
  readonly 에러리포트복사: Locator;
  readonly 문제신고: Locator;
  readonly 알림막대: Locator;

  constructor(private readonly page: Page) {
    this.다시시도 = page.getByRole('button', { name: '다시 시도' }).first();
    this.홈으로 = page.getByRole('link', { name: '홈으로 돌아가기' }).or(page.getByRole('button', { name: '홈으로 돌아가기' })).first();
    this.에러리포트복사 = page.getByRole('button', { name: /에러 리포트 복사하기/ }).first();
    this.문제신고 = page.getByRole('link', { name: '문제 신고' }).or(page.getByRole('button', { name: '문제 신고' })).first();
    this.알림막대 = page.getByRole('alert').first();
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  알림띠(글: string): Locator {
    return this.page.getByRole('status').filter({ hasText: 글 }).first();
  }

  알림띠제목(글: string): Locator {
    return this.page.getByRole('status').getByText(글, { exact: true }).first();
  }

  async 웹앱열기(경로: string): Promise<void> {
    await this.page.goto(경로);
    await this.page.getByRole('navigation', { name: '메인' }).waitFor();
  }

  async 토큰없이로그인제출(이메일: string, 암호: string): Promise<number> {
    await this.page.goto('/auth/sign_in');
    await this.page.getByRole('button', { name: '로그인' }).waitFor();
    await this.page.evaluate(() => {
      document.querySelectorAll('input[name="authenticity_token"]').forEach((칸) => {
        칸.remove();
      });
    });
    await this.page.getByRole('textbox', { name: '이메일 주소' }).fill(이메일);
    await this.page.getByRole('textbox', { name: '암호' }).fill(암호);
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/auth/sign_in');
    await this.page.getByRole('button', { name: '로그인' }).click();
    const 받음 = await 응답;
    await this.page.waitForLoadState('load');
    return 받음.status();
  }

  async 화면글(): Promise<string> {
    return this.page.innerText('body');
  }

  알림(글: string): Locator {
    return this.page.getByRole('alert').filter({ hasText: 글 }).first();
  }

  async 열기(경로: string): Promise<number> {
    const 응답 = await this.page.goto(경로);
    return 응답?.status() ?? 0;
  }
}
