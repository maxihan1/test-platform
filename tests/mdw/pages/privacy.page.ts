import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 개인정보화면 {
  static readonly 주소 = '/settings/privacy';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 저장: Locator;
  readonly 발견추천: Locator;
  readonly 자동수락: Locator;
  readonly 검색포함: Locator;
  readonly 검색엔진포함: Locator;
  readonly 앱표시: Locator;
  readonly 편집안내: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '개인정보와 도달', level: 1 });
    this.저장 = this.본문.getByRole('button', { name: '변경 사항을 저장' });
    this.발견추천 = this.본문.getByRole('checkbox', { name: /^나를 발견하기 기능에서 추천/ });
    this.자동수락 = this.본문.getByRole('checkbox', { name: '새 팔로워를 자동으로 수락하기' });
    this.검색포함 = this.본문.getByRole('checkbox', { name: '공개 게시물을 검색 결과에 포함시키기' });
    this.검색엔진포함 = this.본문.getByRole('checkbox', { name: '검색엔진에 프로필 페이지 포함하기' });
    this.앱표시 = this.본문.getByRole('checkbox', { name: '어떤 앱으로 게시물을 보냈는지 표시' });
    this.편집안내 = this.본문.getByRole('complementary').getByText('새로운 프로필 편집 경험이 기다립니다');
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(개인정보화면.주소);
    await this.저장.waitFor();
  }

  async 저장하기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.저장.click();
    });
    await this.저장.waitFor();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 켜짐(칸: Locator): Promise<boolean> {
    await 칸.waitFor();
    return 칸.isChecked();
  }
}
