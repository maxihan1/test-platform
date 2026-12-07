import type { Locator, Page } from '@playwright/test';

export class 리스트목록화면 {
  static readonly 주소 = '/lists';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 만들기: Locator;
  readonly 구역: Locator;
  readonly 리스트들: Locator;
  readonly 빈안내: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '리스트', level: 1 });
    this.만들기 = this.본문.getByRole('link', { name: '리스트 만들기' });
    this.구역 = this.본문.getByRole('region', { name: '리스트' });
    this.리스트들 = this.구역.getByRole('article');
    this.빈안내 = this.구역.getByText('아직 아무 리스트도 없습니다.').first();
  }

  리스트(이름: string): Locator {
    return this.리스트들.filter({ has: this.page.getByRole('link', { name: 이름, exact: true }) }).first();
  }

  리스트링크(이름: string): Locator {
    return this.구역.getByRole('link', { name: 이름, exact: true }).first();
  }

  같은이름리스트(이름: string): Locator {
    return this.구역.getByRole('link', { name: 이름, exact: true });
  }

  구성원수(이름: string): Locator {
    return this.리스트(이름).getByText(/\d+\s*명/).first();
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(리스트목록화면.주소);
    await this.제목.waitFor();
    await this.리스트들.first().or(this.빈안내).waitFor();
  }

  async 리스트선택(이름: string): Promise<void> {
    await this.리스트링크(이름).click();
    await this.page.getByRole('main').getByRole('heading', { name: 이름, level: 1 }).waitFor();
  }
}
