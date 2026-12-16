import type { Locator, Page } from '@playwright/test';

export class 머리줄 {
  readonly 머리: Locator;
  readonly 로고: Locator;
  readonly 게임운영: Locator;
  readonly 운영자이름: Locator;
  readonly 로그아웃버튼: Locator;
  readonly 점검배지: Locator;
  readonly 메뉴영역: Locator;
  readonly 현재메뉴: Locator;
  readonly 본문제목: Locator;

  constructor(page: Page) {
    this.머리 = page.locator('header.ops-head');
    this.로고 = this.머리.getByRole('link', { name: 'Boss Room', exact: true });
    this.게임운영 = this.머리.getByText('게임 운영', { exact: true });
    this.운영자이름 = this.머리.locator('#ops-who');
    this.로그아웃버튼 = this.머리.getByRole('button', { name: '로그아웃', exact: true });
    this.점검배지 = this.머리.locator('#ops-maint');
    this.메뉴영역 = page.getByRole('navigation', { name: '운영 메뉴' });
    this.현재메뉴 = this.메뉴영역.locator('[aria-current="page"]');
    this.본문제목 = page.locator('main h1');
  }

  메뉴(이름: string): Locator {
    return this.메뉴영역.getByRole('link', { name: 이름, exact: true });
  }
}
