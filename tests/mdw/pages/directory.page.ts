import type { Locator, Page } from '@playwright/test';

export class 프로필책자화면 {
  static readonly 주소 = '/directory';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '프로필 둘러보기', level: 1 });
    this.구역 = this.본문.getByRole('region', { name: '프로필 둘러보기' });
  }

  필터(이름: string): Locator {
    return this.구역.getByRole('radio', { name: 이름, exact: true });
  }

  필터칸(이름: string): Locator {
    return this.구역.getByLabel(이름, { exact: true });
  }

  필터글(이름: string): Locator {
    return this.구역.getByText(이름, { exact: true });
  }

  카드(사용자명: string): Locator {
    return this.구역.getByRole('link', { name: new RegExp(`@${사용자명}$`) }).first();
  }

  현재주소(): URL {
    return new URL(this.page.url());
  }

  async 열기(): Promise<void> {
    await this.page.goto(프로필책자화면.주소);
    await this.제목.waitFor();
    await this.구역.getByRole('link').first().waitFor();
  }

  async 필터선택(이름: string): Promise<void> {
    const 응답 = this.page.waitForResponse((r) => new URL(r.url()).pathname === '/api/v1/directory');
    await this.구역.getByText(이름, { exact: true }).click();
    await 응답;
  }
}
