import type { Locator, Page } from '@playwright/test';

import { 알림 } from './flash.component.js';
import { 사이드바 } from './sidebar.component.js';

export class 관리틀 {
  readonly 사이드바: 사이드바;
  readonly 알림: 알림;
  readonly 본문: Locator;
  readonly 제목: Locator;

  constructor(page: Page) {
    this.사이드바 = new 사이드바(page);
    this.알림 = new 알림(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { level: 1 }).first();
  }
}
