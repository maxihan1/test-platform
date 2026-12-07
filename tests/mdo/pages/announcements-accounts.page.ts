import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 공지사항화면계정 {
  static readonly 주소 = '/admin/announcements';

  readonly 틀: 관리틀;
  readonly 공지칸: Locator;
  readonly 공지생성: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.공지칸 = this.틀.본문.getByRole('textbox', { name: '공지사항', exact: true });
    this.공지생성 = this.틀.본문.getByRole('button', { name: '공지사항 생성', exact: true });
  }

  공지(글: string): Locator {
    return this.틀.본문.getByRole('link', { name: new RegExp(글) });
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

  async 만들기(글: string): Promise<void> {
    await this.page.goto(`${공지사항화면계정.주소}/new`);
    await this.틀.제목.waitFor();
    await this.공지칸.fill(글);
    await Promise.all([this.page.waitForEvent('load'), this.공지생성.click()]);
    await this.틀.제목.waitFor();
  }

  async 지우기(글: string): Promise<void> {
    await this.page.goto(공지사항화면계정.주소);
    await this.틀.제목.waitFor();
    if ((await this.공지(글).count()) === 0) return;
    const 링크 = await this.삭제링크(글);
    if (링크 === null) return;
    this.page.once('dialog', (창) => void 창.accept());
    await Promise.all([this.page.waitForEvent('load'), 링크.click()]);
    await this.틀.제목.waitFor();
  }
}
