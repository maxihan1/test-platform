import type { Locator, Page } from '@playwright/test';

export class 태그편집화면 {
  static readonly 주소 = '/profile/featured_tags';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 입력칸: Locator;
  readonly 태그들: Locator;
  readonly 오류알림: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '태그 편집', level: 1 });
    this.입력칸 = this.본문.getByRole('combobox', { name: '해시태그를 입력하세요…' });
    this.태그들 = this.본문.getByRole('listitem').filter({ has: page.getByRole('heading', { level: 4 }) });
    this.오류알림 = page.getByRole('alert').first();
  }

  문구(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(태그편집화면.주소);
    await this.제목.waitFor();
  }

  async 태그추가(이름: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/featured_tags');
    await this.입력칸.fill(이름);
    await this.입력칸.press('Enter');
    await 응답;
  }
}
