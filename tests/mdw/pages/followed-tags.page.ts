import type { Locator, Page } from '@playwright/test';

export class 팔로우해시태그화면 {
  static readonly 주소 = '/followed_tags';

  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 줄들: Locator;
  readonly 빈안내: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '팔로우 중인 해시태그', level: 1 });
    this.구역 = this.본문.getByRole('region', { name: '팔로우 중인 해시태그' });
    this.줄들 = this.구역.getByRole('article');
    this.빈안내 = this.본문.getByText('아직 아무 해시태그도 팔로우하고 있지 않습니다. 해시태그를 팔로우하면, 여기에 표시됩니다.').first();
  }

  줄(태그: string): Locator {
    return this.줄들.filter({ has: this.page.getByRole('link', { name: `#${태그}`, exact: true }) }).first();
  }

  줄버튼(태그: string, 이름: string): Locator {
    return this.줄(태그).getByRole('button', { name: 이름, exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(팔로우해시태그화면.주소);
    await this.제목.waitFor();
    await this.줄들.first().or(this.빈안내).waitFor();
  }
}
