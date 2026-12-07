import type { Locator, Page } from '@playwright/test';

export class 뮤트목록화면 {
  static readonly 주소 = '/mutes';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 줄들: Locator;
  readonly 빈안내: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '뮤트한 사용자', level: 1 });
    this.구역 = this.본문.getByRole('region').first();
    this.줄들 = this.구역.getByRole('article');
    this.빈안내 = this.구역.getByText(/아직 아무도/).first();
  }

  줄(사용자명: string): Locator {
    return this.줄들.filter({ hasText: `@${사용자명}` }).first();
  }

  줄버튼(사용자명: string, 이름: string): Locator {
    return this.줄(사용자명).getByRole('button', { name: 이름, exact: true });
  }

  남은기간(사용자명: string): Locator {
    return this.줄(사용자명).getByText(/(시간|분|일) ?(후|남음)|남은/).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(뮤트목록화면.주소);
    await this.제목.waitFor();
    await this.줄들.first().or(this.빈안내).waitFor();
  }
}
