import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 경고프리셋화면계정 {
  static readonly 주소 = '/admin/warning_presets';

  readonly 틀: 관리틀;
  readonly 제목칸: Locator;
  readonly 본문칸: Locator;
  readonly 새로추가: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.제목칸 = this.틀.본문.getByRole('textbox', { name: '제목', exact: true });
    this.본문칸 = this.틀.본문.getByRole('textbox', { name: '프리셋 텍스트', exact: true });
    this.새로추가 = this.틀.본문.getByRole('button', { name: '새로 추가', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(경고프리셋화면계정.주소);
    await this.틀.제목.waitFor();
  }

  프리셋(제목: string): Locator {
    return this.틀.본문.getByRole('link', { name: 제목, exact: true });
  }

  async 삭제링크(글: string): Promise<Locator | null> {
    const 링크들 = this.틀.본문.getByRole('link', { name: '삭제', exact: true });
    const 개수 = await 링크들.count();
    for (let 차례 = 0; 차례 < 개수; 차례 += 1) {
      const 링크 = 링크들.nth(차례);
      const 맞음 = await 링크.evaluate((e, 찾을글) => {
        let 묶음 = e.parentElement;
        while (묶음 !== null && !(묶음.textContent ?? '').includes(찾을글)) 묶음 = 묶음.parentElement;
        if (묶음 === null) return false;
        return [...묶음.getElementsByTagName('a')].filter((a) => (a.textContent ?? '').trim() === '삭제').length === 1;
      }, 글);
      if (맞음) return 링크;
    }
    return null;
  }

  async 만들기(제목: string, 글: string): Promise<void> {
    await this.열기();
    await this.제목칸.fill(제목);
    await this.본문칸.fill(글);
    await Promise.all([this.page.waitForEvent('load'), this.새로추가.click()]);
    await this.프리셋(제목).waitFor();
  }

  async 삭제누르기(제목: string): Promise<void> {
    const 링크 = await this.삭제링크(제목);
    if (링크 === null) throw new Error(`"${제목}" 의 [삭제] 링크가 없다`);
    await 링크.click();
  }

  async 지우기(제목: string): Promise<void> {
    await this.열기();
    if ((await this.프리셋(제목).count()) === 0) return;
    const 링크 = await this.삭제링크(제목);
    if (링크 === null) return;
    this.page.once('dialog', (창) => void 창.accept());
    await Promise.all([this.page.waitForEvent('load'), 링크.click()]);
    await this.틀.제목.waitFor();
  }
}
