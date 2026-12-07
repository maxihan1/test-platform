import type { Locator, Page } from '@playwright/test';

export class 컬렉션목록화면 {
  static readonly 주소 = '/@qa_user1/collections';

  readonly 본문: Locator;
  readonly 구역: Locator;
  readonly 제목: Locator;
  readonly 새컬렉션: Locator;
  readonly 컬렉션들: Locator;
  readonly 빈안내: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.구역 = this.본문.getByRole('region').first();
    this.제목 = this.구역.getByRole('heading', { level: 1 }).first();
    this.새컬렉션 = this.본문.getByRole('link', { name: '새 컬렉션' }).first();
    this.컬렉션들 = this.구역.getByRole('article');
    this.빈안내 = this.구역.getByRole('heading', { name: '좋아하는 계정을 남들에게 소개하세요' }).first();
  }

  탭(이름: string): Locator {
    return this.구역.getByRole('link', { name: 이름, exact: true }).first();
  }

  화면제목(이름: string): Locator {
    return this.구역.getByRole('heading', { name: 이름, level: 1 }).first();
  }

  개수제목(글: string): Locator {
    return this.구역.getByRole('heading', { name: 글, level: 2 }).first();
  }

  컬렉션(이름: string): Locator {
    return this.컬렉션들.filter({ has: this.page.getByRole('heading', { name: 이름, exact: true }) }).first();
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(사용자명: string): Promise<void> {
    await this.page.goto(`/@${사용자명}/collections`);
    await this.제목.waitFor();
    await this.컬렉션들.first().or(this.빈안내).or(this.본문.getByText(/컬렉션을 생성하지 않았습니다|아직/).first()).waitFor();
  }
}
