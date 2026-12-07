import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 서버상세화면계정 {
  static readonly 주소 = '/admin/instances/:도메인';

  readonly 틀: 관리틀;
  readonly 참고사항제목: Locator;
  readonly 참고사항칸: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.참고사항제목 = this.틀.본문.getByRole('heading', { name: '중재 참고사항', exact: true });
    this.참고사항칸 = this.틀.본문.getByRole('textbox', { name: /^이 인스턴스에 대한 정보/ });
  }

  async 열기(도메인: string): Promise<void> {
    await this.page.goto(서버상세화면계정.주소.replace(':도메인', 도메인));
    await this.틀.제목.waitFor();
  }

  async 참고사항쓰기(글: string): Promise<void> {
    await this.참고사항칸.fill(글);
  }

  async 참고사항글자수(): Promise<number> {
    return this.참고사항칸.evaluate((e) => (e as HTMLTextAreaElement).value.length);
  }
}
