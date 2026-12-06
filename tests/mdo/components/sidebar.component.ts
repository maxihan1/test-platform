import type { Locator, Page } from '@playwright/test';

export class 사이드바 {
  readonly 머리: Locator;
  readonly 토글: Locator;
  readonly 메뉴판: Locator;

  constructor(private readonly page: Page) {
    this.머리 = page.getByRole('banner');
    this.토글 = this.머리.getByRole('link', { name: '토글 메뉴' });
    this.메뉴판 = this.머리.getByRole('navigation');
  }

  메뉴(이름: string): Locator {
    return this.메뉴판.getByRole('link', { name: 이름, exact: true });
  }

  묶음(이름: string): Locator {
    return this.메뉴판.getByRole('listitem').filter({ has: this.page.getByRole('link', { name: 이름, exact: true }) }).first();
  }

  묶음메뉴(묶음이름: string, 이름: string): Locator {
    return this.묶음(묶음이름).getByRole('list').getByRole('link', { name: 이름, exact: true });
  }

  async 묶음메뉴선택(묶음이름: string, 이름: string): Promise<void> {
    await this.펼치기();
    if ((await this.묶음메뉴(묶음이름, 이름).count()) === 0) {
      await this.메뉴(묶음이름).click();
      await this.펼치기();
      await this.묶음메뉴(묶음이름, 이름).waitFor();
    }
    const 갈곳 = (await this.묶음메뉴(묶음이름, 이름).getAttribute('href')) ?? '';
    await this.묶음메뉴(묶음이름, 이름).click();
    await this.page.waitForURL((u) => `${u.pathname}${u.search}` === 갈곳 || u.pathname === 갈곳.split('?')[0]);
  }

  async 펼치기(): Promise<void> {
    if ((await this.토글.isVisible()) && !(await this.메뉴('로그아웃').isVisible())) {
      await this.토글.click();
      await this.메뉴('로그아웃').waitFor();
    }
  }
}
