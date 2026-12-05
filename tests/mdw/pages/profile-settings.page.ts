import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';

export class 공개프로필설정화면 {
  static readonly 주소 = '/settings/profile';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 프로필편집탭: Locator;
  readonly 검증탭: Locator;
  readonly 웹사이트인증: Locator;
  readonly 기여자허용칸: Locator;
  readonly 사용자명칸: Locator;
  readonly 이동배너: Locator;
  readonly 이동: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '공개 프로필', level: 1 });
    this.프로필편집탭 = this.본문.getByRole('link', { name: '프로필 편집' }).first();
    this.검증탭 = this.본문.getByRole('link', { name: '검증' });
    this.웹사이트인증 = this.본문.getByRole('heading', { name: '웹사이트 인증' });
    this.기여자허용칸 = this.본문.getByRole('textbox', { name: '나를 기여자로 올릴 수 있도록 허용된 웹사이트들' });
    this.사용자명칸 = this.본문.getByRole('textbox', { name: /사용자명/ });
    this.이동배너 = this.본문.getByRole('complementary').filter({ hasText: '새로운 프로필 편집 경험이 기다립니다' }).first();
    this.이동 = this.이동배너.getByRole('link', { name: '이동' });
  }

  async 열기(): Promise<void> {
    await this.page.goto(공개프로필설정화면.주소);
    await this.제목.waitFor();
  }

  async 검증탭누르기(): Promise<void> {
    await this.검증탭.click();
    await this.웹사이트인증.waitFor();
  }

  async 이동누르기(): Promise<void> {
    await this.이동.click();
    await this.page.getByRole('main').getByRole('heading', { name: '프로필 편집', level: 1 }).waitFor();
  }
}
