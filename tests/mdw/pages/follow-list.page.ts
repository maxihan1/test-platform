import type { Locator, Page } from '@playwright/test';

export class 팔로워목록화면 {
  static readonly 주소 = '/@hana_photo/followers';

  readonly 본문: Locator;
  readonly 구역: Locator;
  readonly 제목: Locator;
  readonly 카드들: Locator;
  readonly 빈안내: Locator;
  readonly 숨김안내: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.구역 = this.본문.getByRole('region').first();
    this.제목 = this.구역.getByRole('heading', { level: 1 }).first();
    this.카드들 = this.구역.getByRole('article');
    this.빈안내 = this.구역.getByText('아직 아무도 이 사용자를 팔로우하고 있지 않습니다.').first();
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

  async 팔로잉열기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}/following`);
    await this.제목.waitFor();
    await this.카드들.first().or(this.본문.getByText(/아직|사용할 수 없도록/).first()).waitFor();
  }
}
