import type { Locator, Page } from '@playwright/test';

export class 내비게이션 {
  readonly 메인: Locator;
  readonly 더보기: Locator;
  readonly 검색칸: Locator;

  constructor(page: Page) {
    this.메인 = page.getByRole('navigation', { name: '메인' });
    this.더보기 = this.메인.getByRole('button', { name: '더 보기' });
    this.검색칸 = page.getByRole('textbox', { name: '검색하거나 URL 붙여넣기' });
  }

  메뉴(이름: string | RegExp): Locator {
    return this.메인.getByRole('link', { name: 이름 }).first();
  }

  async 그려질때까지(): Promise<void> {
    await this.메인.waitFor();
  }
}

export class 펼침메뉴 {
  readonly 상자: Locator;

  constructor(page: Page) {
    this.상자 = page.locator('.dropdown-menu').first();
  }

  항목(이름: string | RegExp): Locator {
    return this.상자.getByRole('menuitem', { name: 이름 }).or(this.상자.getByRole('link', { name: 이름 })).or(this.상자.getByRole('button', { name: 이름 })).first();
  }
}

export class 창 {
  readonly 상자: Locator;
  readonly 제목: Locator;

  constructor(page: Page) {
    this.상자 = page.getByRole('dialog').first();
    this.제목 = this.상자.getByRole('heading').first();
  }

  버튼(이름: string | RegExp): Locator {
    return this.상자.getByRole('button', { name: 이름 }).first();
  }

  글(문구: string | RegExp): Locator {
    return this.상자.getByText(문구).first();
  }
}
