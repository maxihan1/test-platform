import type { Locator, Page } from '@playwright/test';

export class 팔로우요청화면 {
  static readonly 주소 = '/follow_requests';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 요청들: Locator;
  readonly 빈안내: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '팔로우 요청', level: 1 });
    this.구역 = this.본문.getByRole('region').first();
    this.요청들 = this.구역.getByRole('article');
    this.빈안내 = this.구역.getByText('아직 팔로우 요청이 없습니다. 요청을 받았을 때 여기에 나타납니다.').first();
  }

  요청(사용자명: string): Locator {
    return this.요청들.filter({ hasText: `@${사용자명}` }).first();
  }

  요청버튼(사용자명: string, 이름: string): Locator {
    return this.요청(사용자명).getByRole('button', { name: 이름, exact: true });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(팔로우요청화면.주소);
    await this.제목.waitFor();
    await this.요청들.first().or(this.빈안내).waitFor();
  }

  async 요청처리(사용자명: string, 이름: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && /^\/api\/v1\/follow_requests\/\d+\/(authorize|reject)$/.test(new URL(r.url()).pathname));
    await this.요청버튼(사용자명, 이름).click();
    await 응답;
  }
}
