import type { Locator, Page, Response } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import type { 올릴파일 } from './settings-branding.page.js';

export class 에모지추가화면 {
  static readonly 주소 = '/admin/custom_emojis/new';

  readonly 틀: 관리틀;
  readonly 짧은코드칸: Locator;
  readonly 이미지칸: Locator;
  readonly 업로드버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.짧은코드칸 = this.틀.본문.getByRole('textbox', { name: '짧은 코드', exact: true });
    this.이미지칸 = this.틀.본문.getByLabel('Image', { exact: true });
    this.업로드버튼 = this.틀.본문.getByRole('button', { name: '업로드', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(에모지추가화면.주소);
    await this.짧은코드칸.waitFor();
  }

  async 입력(코드: string, 파일: 올릴파일): Promise<void> {
    await this.짧은코드칸.fill(코드);
    await this.이미지칸.setInputFiles(파일);
  }

  async 제출(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.업로드버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 에모지만들기(코드: string, 파일: 올릴파일): Promise<void> {
    await this.열기();
    await this.입력(코드, 파일);
    await this.제출();
    await this.틀.알림.성공.waitFor();
  }

  async 두번눌러제출(): Promise<void> {
    const 응답들: Promise<Response | null>[] = [];
    const 듣기 = (요청: { method: () => string; response: () => Promise<Response | null> }): void => {
      if (요청.method() === 'POST') 응답들.push(요청.response());
    };
    this.page.on('request', 듣기);
    try {
      await this.업로드버튼.dblclick();
      await this.page.waitForEvent('load');
      await this.틀.제목.waitFor();
      await Promise.all(응답들);
    } finally {
      this.page.off('request', 듣기);
    }
  }

  async 제출후새로고침(): Promise<void> {
    await this.제출();
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 제출후뒤로가기(): Promise<void> {
    await this.제출();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }
}
