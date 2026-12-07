import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 웹훅상세화면 {
  static readonly 주소 = '/admin/webhooks/:번호';

  readonly 틀: 관리틀;
  readonly 상태: Locator;
  readonly 이벤트: Locator;
  readonly 비밀키서명: Locator;
  readonly 비밀키회전: Locator;
  readonly 비밀키칸: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.상태 = this.틀.본문.getByRole('rowheader', { name: '상태', exact: true });
    this.이벤트 = this.틀.본문.getByRole('rowheader', { name: '이벤트', exact: true });
    this.비밀키서명 = this.틀.본문.getByRole('rowheader', { name: '비밀키 서명', exact: true });
    this.비밀키회전 = this.틀.본문.getByRole('link', { name: '비밀키 회전', exact: true });
    this.비밀키칸 = this.틀.본문.getByRole('row', { name: /^비밀키 서명/ }).getByRole('cell');
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(웹훅상세화면.주소.replace(':번호', 번호));
    await this.비밀키서명.waitFor();
  }

  async 비밀키(): Promise<string> {
    return ((await this.비밀키칸.innerText()).trim().split(/\s+/)[0] ?? '').trim();
  }
}
