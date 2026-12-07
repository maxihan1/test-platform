import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 계정이동화면 {
  static readonly 주소 = '/settings/migration';
  static readonly 리디렉션주소 = '/settings/migration/redirect/new';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 새핸들: Locator;
  readonly 현재암호: Locator;
  readonly 팔로워이동: Locator;
  readonly 리디렉션설정: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '계정 이동', level: 1 });
    this.새핸들 = this.본문.getByRole('textbox', { name: '새 계정의 핸들' });
    this.현재암호 = this.본문.getByRole('textbox', { name: '현재 암호 입력' });
    this.팔로워이동 = this.본문.getByRole('button', { name: '팔로워 이동' });
    this.리디렉션설정 = this.본문.getByRole('button', { name: '리디렉션 설정' });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(계정이동화면.주소);
    await this.팔로워이동.waitFor();
  }

  async 리디렉션열기(): Promise<void> {
    await this.page.goto(계정이동화면.리디렉션주소);
    await this.리디렉션설정.waitFor();
  }

  async 이동요청(핸들: string, 암호: string): Promise<void> {
    await this.새핸들.fill(핸들);
    await this.현재암호.fill(암호);
    await 화면바뀔때까지(this.page, async () => {
      await this.팔로워이동.click();
    });
    await this.본문.waitFor();
  }

  async 리디렉션저장(핸들: string, 암호: string): Promise<void> {
    await this.새핸들.fill(핸들);
    await this.현재암호.fill(암호);
    await 화면바뀔때까지(this.page, async () => {
      await this.리디렉션설정.click();
    });
    await this.본문.waitFor();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }

  리디렉트취소(): Locator {
    return this.본문.getByRole('link', { name: '리디렉트 취소하기' }).or(this.본문.getByRole('button', { name: '리디렉트 취소하기' })).first();
  }

  async 리디렉트취소확정(): Promise<void> {
    await this.page.goto(계정이동화면.주소);
    await this.팔로워이동.waitFor();
    if (!(await this.리디렉트취소().isVisible())) return;
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.리디렉트취소().click();
    });
    await this.본문.waitFor();
  }
}
