import type { Locator, Page } from '@playwright/test';

export class 시작하기화면 {
  static readonly 주소 = '/start';

  readonly 본문: Locator;
  readonly 팔로우제목: Locator;
  readonly 다음프로필설정: Locator;
  readonly 프로필설정제목: Locator;
  readonly 발견가능: Locator;
  readonly 완료: Locator;
  readonly 추천없음: Locator;
  readonly 추천들: Locator;

  constructor(private readonly page: Page) {
    this.본문 = page.getByRole('main');
    this.팔로우제목 = this.본문.getByRole('heading', { name: '사람들을 팔로우하기', level: 1 });
    this.다음프로필설정 = this.본문.getByRole('link', { name: '다음: 프로필 설정' });
    this.프로필설정제목 = this.본문.getByRole('heading', { name: '프로필 설정', level: 1 });
    this.발견가능 = this.본문.getByRole('checkbox', { name: /내 프로필을 발견 가능하도록 설정/ });
    this.완료 = this.본문.getByRole('button', { name: '완료', exact: true });
    this.추천없음 = this.본문.getByText('안타깝지만 아직은 아무 것도 보여드릴 수 없습니다').first();
    this.추천들 = this.본문.getByRole('region', { name: '사람들을 팔로우하기' }).getByRole('article');
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(시작하기화면.주소);
    await this.팔로우제목.waitFor();
  }

  async 추천그려질때까지(): Promise<void> {
    await this.추천들.first().or(this.추천없음).waitFor();
  }

  async 프로필설정열기(): Promise<void> {
    await this.page.goto(`${시작하기화면.주소}/profile`);
    await this.프로필설정제목.waitFor();
  }
}
