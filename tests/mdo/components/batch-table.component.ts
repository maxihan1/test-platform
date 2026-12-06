import type { Locator, Page } from '@playwright/test';

export class 일괄표 {
  readonly 줄들: Locator;
  readonly 전체선택: Locator;
  readonly 도구줄: Locator;

  constructor(private readonly page: Page) {
    this.줄들 = page.locator('.batch-table__row');
    this.도구줄 = page.locator('.batch-table__toolbar');
    this.전체선택 = this.도구줄.getByRole('checkbox').first();
  }

  줄(글: string): Locator {
    return this.줄들.filter({ hasText: 글 });
  }

  줄체크(글: string): Locator {
    return this.줄(글).getByRole('checkbox').first();
  }

  버튼(이름: string): Locator {
    return this.도구줄.getByRole('button', { name: 이름, exact: true });
  }

  async 버튼누르기(이름: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.버튼(이름).click()]);
  }
}
