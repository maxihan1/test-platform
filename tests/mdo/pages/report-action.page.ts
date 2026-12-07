import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 신고조치확인화면 {
  static readonly 주소 = '/admin/reports/:번호/actions/preview';

  readonly 틀: 관리틀;
  readonly 요약문: Locator;
  readonly 행동줄들: Locator;
  readonly 경고미리보기: Locator;
  readonly 추가이유칸: Locator;
  readonly 취소: Locator;
  readonly 확정: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.요약문 = this.틀.본문.getByRole('paragraph').filter({ hasText: '하려고 합니다' });
    this.행동줄들 = this.틀.본문.getByRole('listitem');
    this.경고미리보기 = this.틀.본문.getByRole('paragraph').filter({ hasText: '다음 내용의 경고를 받게 됩니다' });
    this.추가이유칸 = this.틀.본문.getByRole('textbox', { name: '중재 결정에 대한 추가적인 이유.' });
    this.취소 = this.틀.본문.getByRole('link', { name: '취소', exact: true });
    this.확정 = this.틀.본문.getByRole('button', { name: '확정', exact: true });
  }

  async 그려질때까지(): Promise<void> {
    await this.확정.waitFor();
  }

  행동줄(글: string): Locator {
    return this.행동줄들.filter({ hasText: 글 });
  }

  async 요약문글(): Promise<string> {
    return (await this.요약문.innerText()).replace(/\s+/g, ' ').trim();
  }

  async 취소누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.취소.click()]);
  }

  async 확정누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.확정.click()]);
    await this.틀.제목.waitFor();
  }
}
