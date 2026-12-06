import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';

export class 도메인차단불러오기화면 {
  static readonly 주소 = '/admin/export_domain_blocks/new';

  readonly 틀: 관리틀;
  readonly 표: 일괄표;
  readonly 파일칸: Locator;
  readonly 업로드: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.표 = new 일괄표(page);
    this.파일칸 = this.틀.본문.getByLabel('데이터');
    this.업로드 = this.틀.본문.getByRole('button', { name: '업로드', exact: true });
  }

  async 올리기(파일이름: string, 내용: string): Promise<void> {
    await this.파일칸.setInputFiles({ name: 파일이름, mimeType: 'text/csv', buffer: Buffer.from(내용) });
    await Promise.all([this.page.waitForEvent('load'), this.업로드.click()]);
    await this.틀.제목.waitFor();
  }

  async 불러오기확인(): Promise<void> {
    this.page.once('dialog', (창) => void 창.accept());
    await this.표.버튼누르기('불러오기');
    await this.틀.제목.waitFor();
  }

  오류문구(글: string | RegExp): Locator {
    return this.틀.본문.getByText(글).first();
  }
}
