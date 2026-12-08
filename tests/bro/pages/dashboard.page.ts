import type { Locator, Page } from '@playwright/test';

import { 머리줄 } from '../components/header.component.js';
import { 입력창 } from '../components/modal.component.js';
import { 토스트 } from '../components/toast.component.js';

export class 대시보드화면 {
  static readonly 주소 = '/';

  readonly 머리: 머리줄;
  readonly 알림: 토스트;
  readonly 제목: Locator;
  readonly 안내: Locator;
  readonly 창: 입력창;
  readonly 안내전문: Locator;

  constructor(private readonly page: Page) {
    this.머리 = new 머리줄(page);
    this.알림 = new 토스트(page);
    this.제목 = page.getByRole('heading', { name: '대시보드', level: 1 });
    this.안내 = page.getByText(/^시각은 이 브라우저 시간대로 보입니다\./);
    this.창 = new 입력창(page);
    this.안내전문 = page.getByText('시각은 이 브라우저 시간대로 보입니다. 게임 서버가 읽는 공지 · 점검 상태는 /api/serverstatus 와 같습니다.', { exact: true });
  }

  카드(이름: string): Locator {
    return this.page.getByRole('main').getByRole('link').filter({ hasText: 이름 });
  }

  카드숫자(이름: string): Locator {
    return this.카드(이름).locator('strong');
  }

  async 열기(): Promise<void> {
    await this.page.goto(대시보드화면.주소);
    await this.그려질때까지();
  }

  async 그려질때까지(): Promise<void> {
    await this.제목.waitFor();
    await this.카드숫자('게임 계정').waitFor();
  }

  async 머리배지뜨나(): Promise<boolean> {
    return this.머리.점검배지.getByText('점검 중', { exact: true }).waitFor({ timeout: 10_000 }).then(() => true, () => false);
  }

  async 점검카드글(): Promise<string> {
    const 글 = (await this.카드('점검').first().innerText()).replace(/\s+/g, ' ').trim();
    return 글.replace(/^점검 /, '');
  }

  async 숫자읽기(이름: string): Promise<number> {
    const 글 = (await this.카드숫자(이름).innerText()).replace(/,/g, '');
    return Number(글);
  }

  async 탭제목(): Promise<string> {
    return this.page.title();
  }

  async 떠날때까지주소(떠난경로: string): Promise<string> {
    await this.page.waitForURL((u) => u.pathname !== 떠난경로, { timeout: 10_000 }).then(() => true, () => false);
    return new URL(this.page.url()).pathname;
  }

  async 카드눌러도착주소(이름: string): Promise<string> {
    await this.카드(이름).first().click();
    return this.떠날때까지주소(대시보드화면.주소);
  }

  async 메뉴눌러도착주소(이름: string): Promise<string> {
    const 떠난경로 = new URL(this.page.url()).pathname;
    await this.머리.메뉴(이름).click();
    return this.떠날때까지주소(떠난경로);
  }

  async 로고눌러도착주소(): Promise<string> {
    const 떠난경로 = new URL(this.page.url()).pathname;
    await this.머리.로고.click();
    return this.떠날때까지주소(떠난경로);
  }

  async 메뉴눌러제목읽기(이름: string): Promise<string> {
    await this.머리.메뉴(이름).click();
    await this.머리.현재메뉴.filter({ hasText: 이름 }).waitFor();
    await this.머리.본문제목.waitFor();
    return (await this.머리.본문제목.innerText()).trim();
  }

  async 메뉴이름들(): Promise<string> {
    await this.머리.메뉴영역.waitFor();
    return (await this.머리.메뉴영역.getByRole('link').allInnerTexts()).map((t) => t.trim()).join(', ');
  }

  async 현재메뉴이름(): Promise<string> {
    return (await this.머리.현재메뉴.innerText()).trim();
  }

  async 운영자이름읽기(): Promise<string> {
    await this.머리.운영자이름.filter({ hasText: /\S/ }).waitFor({ timeout: 10_000 }).then(() => true, () => false);
    return (await this.머리.운영자이름.innerText()).trim();
  }

  async 로그아웃창열기(): Promise<void> {
    await this.머리.로그아웃버튼.click();
    await this.창.창.waitFor();
  }

  async 창본문글(): Promise<string> {
    return (await this.창.본문.innerText()).trim();
  }

  async 창닫기(버튼: string): Promise<void> {
    await this.창.버튼(버튼).click();
    await this.창.닫힐때까지();
  }

  async 로그아웃확인누르기(): Promise<string> {
    await this.창.버튼('확인').click();
    await this.page.waitForURL((u) => u.pathname.startsWith('/login'), { timeout: 10_000 }).then(() => true, () => false);
    return new URL(this.page.url()).pathname;
  }
}
