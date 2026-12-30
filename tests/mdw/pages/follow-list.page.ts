import type { Locator, Page } from '@playwright/test';

export class 팔로워목록화면 {
  static readonly 주소 = '/@hana_photo/followers';

  readonly 본문: Locator;
  readonly 구역: Locator;
  readonly 제목: Locator;
  readonly 카드들: Locator;
  readonly 빈안내: Locator;
  readonly 숨김안내: Locator;
  readonly 누락안내: Locator;
  readonly 더많은팔로워: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.구역 = this.본문.getByRole('region').first();
    this.제목 = this.구역.getByRole('heading', { level: 1 }).first();
    this.카드들 = this.구역.getByRole('article');
    this.빈안내 = this.구역.getByText('아직 아무도 이 사용자를 팔로우하고 있지 않습니다.').first();
    this.누락안내 = this.본문.getByText('일부 누락되었을 수 있습니다');
    this.더많은팔로워 = this.본문.getByRole('link', { name: /더 많은 팔로워 보기$/ });
    this.숨김안내 = this.구역.getByText('이 사용자는 이 정보를 사용할 수 없도록 설정했습니다').first();
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  카드(사용자명: string): Locator {
    return this.카드들.filter({ hasText: `@${사용자명}@` }).first();
  }

  async 팔로워열기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}/followers`);
    await this.제목.waitFor();
    await this.카드들.first().or(this.본문.getByText(/아직|사용할 수 없도록/).first()).waitFor();
  }

  async 다른서버팔로워열기(계정: string): Promise<void> {
    await this.page.goto(`/@${계정}/followers`);
    await this.더많은팔로워.waitFor();
  }

  async 누락안내글(): Promise<string | null> {
    return (await this.누락안내.allInnerTexts()).join(' ') || null;
  }

  async 더많은팔로워글(): Promise<string | null> {
    return (await this.더많은팔로워.allInnerTexts()).join(' ') || null;
  }

  async 팔로잉열기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}/following`);
    await this.제목.waitFor();
    await this.카드들.first().or(this.본문.getByText(/아직|사용할 수 없도록/).first()).waitFor();
  }
}
