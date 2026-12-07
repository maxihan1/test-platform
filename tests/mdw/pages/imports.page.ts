import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export interface 올릴파일 {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

export class 가져오기화면 {
  static readonly 주소 = '/settings/imports';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 종류: Locator;
  readonly 파일: Locator;
  readonly 병합: Locator;
  readonly 덮어쓰기: Locator;
  readonly 업로드: Locator;
  readonly 확인: Locator;
  readonly 최근표: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { level: 1 });
    this.종류 = this.본문.getByRole('combobox').first();
    this.파일 = this.본문.getByLabel('데이터');
    this.병합 = this.본문.getByRole('radio', { name: /^병합/ });
    this.덮어쓰기 = this.본문.getByRole('radio', { name: /^덮어쓰기/ });
    this.업로드 = this.본문.getByRole('button', { name: '업로드' });
    this.확인 = this.본문.getByRole('link', { name: '확인' }).or(this.본문.getByRole('button', { name: '확인' })).first();
    this.최근표 = this.본문.getByRole('table');
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  표머리(글: string): Locator {
    return this.최근표.getByRole('columnheader', { name: 글 });
  }

  async 열기(): Promise<void> {
    await this.page.goto(가져오기화면.주소);
    await this.업로드.waitFor();
  }

  async 올리기(종류값: string, 파일: 올릴파일): Promise<void> {
    await this.종류.selectOption(종류값);
    await this.파일.setInputFiles(파일);
    await 화면바뀔때까지(this.page, async () => {
      await this.업로드.click();
    });
    await this.제목.waitFor();
  }

  async 확인누르기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.확인.click();
    });
    await this.제목.waitFor();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 올리고결과기다리기(종류값: string, 파일: 올릴파일): Promise<void> {
    await this.종류.selectOption(종류값);
    await this.파일.setInputFiles(파일);
    await 화면바뀔때까지(this.page, async () => {
      await this.업로드.click();
    });
  }
}
