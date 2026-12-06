import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 일괄표 } from '../components/batch-table.component.js';

export class 계정목록화면 {
  static readonly 주소 = '/admin/accounts';

  readonly 틀: 관리틀;
  readonly 표: 일괄표;
  readonly 아이디칸: Locator;
  readonly 검색버튼: Locator;
  readonly 이메일칸: Locator;
  readonly 도메인칸: Locator;
  readonly 선택목록들: Locator;
  readonly 위치선택: Locator;
  readonly 관리선택: Locator;
  readonly 역할선택: Locator;
  readonly 정렬선택: Locator;
  readonly 다음쪽: Locator;
  readonly 선택안내: Locator;
  readonly 전체선택링크: Locator;
  readonly 초기화링크: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.표 = new 일괄표(page);
    this.아이디칸 = this.틀.본문.getByRole('textbox', { name: '아이디', exact: true });
    this.검색버튼 = this.틀.본문.getByRole('button', { name: '검색', exact: true });
    this.이메일칸 = this.틀.본문.getByRole('textbox', { name: '이메일', exact: true });
    this.도메인칸 = this.틀.본문.getByRole('textbox', { name: '도메인', exact: true });
    this.선택목록들 = this.틀.본문.getByRole('combobox');
    this.위치선택 = this.선택목록들.filter({ has: page.getByRole('option', { name: '리모트', exact: true }) });
    this.관리선택 = this.선택목록들.filter({ has: page.getByRole('option', { name: '활성', exact: true }) });
    this.역할선택 = this.선택목록들.filter({ has: page.getByRole('option', { name: 'Owner', exact: true }) });
    this.정렬선택 = this.선택목록들.filter({ has: page.getByRole('option', { name: '최근 활동', exact: true }) });
    this.다음쪽 = this.틀.본문.getByRole('link', { name: '다음', exact: true });
    this.선택안내 = this.틀.본문.getByText(/^현재 페이지에서/);
    this.전체선택링크 = this.틀.본문.getByRole('button', { name: /^검색에 잡힌/ });
    this.초기화링크 = this.틀.본문.getByRole('link', { name: '초기화', exact: true });
  }

  async 열기(조건 = ''): Promise<void> {
    await this.page.goto(`${계정목록화면.주소}${조건}`);
    await this.틀.제목.waitFor();
  }

  async 주소열기(조건 = ''): Promise<number> {
    const 응답 = await this.page.goto(`${계정목록화면.주소}${조건}`);
    await this.틀.본문.waitFor();
    return 응답?.status() ?? 0;
  }

  async 초기화누르기(): Promise<void> {
    const 지금 = this.page.url();
    await this.초기화링크.click();
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  주소글(): string {
    const 주소 = new URL(this.page.url());
    return `${주소.pathname}${주소.search}`;
  }

  async 대기목록열기(): Promise<void> {
    await this.열기('?status=pending');
  }

  계정링크(아이디: string): Locator {
    return this.틀.본문.getByRole('link', { name: `${아이디} @${아이디}` });
  }

  async 아이디검색(아이디: string): Promise<void> {
    await this.아이디칸.fill(아이디);
    await this.검색버튼.click();
    await this.page.waitForURL((u) => u.searchParams.get('username') === 아이디);
  }

  선택지들(선택: Locator): Locator {
    return 선택.getByRole('option');
  }

  async 선택된글(선택: Locator): Promise<string> {
    return 선택.evaluate((e) => {
      const 고른것 = (e as HTMLSelectElement).selectedOptions[0];
      return 고른것 === undefined ? '' : (고른것.textContent ?? '').trim();
    });
  }

  async 위치고르기(이름: string): Promise<void> {
    const 지금 = this.page.url();
    await this.위치선택.selectOption({ label: 이름 });
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  async 관리고르기(이름: RegExp): Promise<void> {
    const 지금 = this.page.url();
    const 글 = (await this.선택지들(this.관리선택).allInnerTexts()).find((t) => 이름.test(t.trim()));
    if (글 === undefined) throw new Error(`[관리] 선택지에 ${이름} 이 없다`);
    await this.관리선택.selectOption({ label: 글.trim() });
    await this.page.waitForURL((u) => u.toString() !== 지금);
    await this.틀.제목.waitFor();
  }

  async 이메일검색(이메일: string): Promise<void> {
    await this.이메일칸.fill(이메일);
    await this.검색버튼.click();
    await this.page.waitForURL((u) => u.searchParams.get('email') === 이메일);
    await this.틀.제목.waitFor();
  }

  async 계정열기(아이디: string): Promise<void> {
    await this.계정링크(아이디).click();
    await this.page.waitForURL((u) => /^\/admin\/accounts\/\d+$/.test(u.pathname));
    await this.틀.제목.waitFor();
  }

  async 계정글자색(아이디: string): Promise<string> {
    return this.계정링크(아이디).evaluate((e) => getComputedStyle(e).color);
  }

  async 사라질때까지(아이디: string, 한도: number): Promise<boolean> {
    const 끝 = Date.now() + 한도;
    for (;;) {
      await this.열기(`?origin=local&username=${아이디}`);
      if ((await this.표.줄(`@${아이디}`).count()) === 0) return true;
      if (Date.now() > 끝) return false;
      await new Promise((다음) => setTimeout(다음, 1000));
    }
  }

  async 줄글들(): Promise<string[]> {
    return (await this.표.줄들.allInnerTexts()).map((t) => t.replace(/\s+/g, ' ').trim());
  }

  async 끝쪽부터찾기(글: string, 최대쪽: number): Promise<boolean> {
    if ((await this.표.줄(글).count()) > 0) return true;
    const 쪽들 = await this.틀.본문.getByRole('link').evaluateAll((링크들) => 링크들.map((링크) => Number(/[?&]page=(\d+)/.exec(링크.getAttribute('href') ?? '')?.[1] ?? '0')));
    const 끝쪽 = await this.끝쪽찾기(Math.max(1, ...쪽들));
    for (let 쪽 = 끝쪽; 쪽 > 1 && 쪽 > 끝쪽 - 최대쪽; 쪽 -= 1) {
      await this.쪽열기(쪽);
      if ((await this.표.줄(글).count()) > 0) return true;
    }
    return false;
  }

  private async 쪽열기(쪽: number): Promise<boolean> {
    const 주소 = new URL(this.page.url());
    주소.searchParams.set('page', String(쪽));
    await this.page.goto(`${주소.pathname}${주소.search}`);
    await this.틀.제목.waitFor();
    return (await this.표.줄들.filter({ hasText: '@' }).count()) > 0;
  }

  private async 끝쪽찾기(보이는끝쪽: number): Promise<number> {
    let 있는쪽 = 1;
    let 없는쪽 = 보이는끝쪽 + 1;
    while (없는쪽 <= 4096 && (await this.쪽열기(없는쪽))) {
      있는쪽 = 없는쪽;
      없는쪽 *= 2;
    }
    if (있는쪽 === 1 && 보이는끝쪽 > 1) 있는쪽 = 보이는끝쪽;
    while (없는쪽 - 있는쪽 > 1) {
      const 가운데 = Math.floor((있는쪽 + 없는쪽) / 2);
      if (await this.쪽열기(가운데)) 있는쪽 = 가운데;
      else 없는쪽 = 가운데;
    }
    return 있는쪽;
  }

  async 줄없어질때까지(글: string, 한도: number): Promise<void> {
    const 끝 = Date.now() + 한도;
    while ((await this.표.줄(글).count()) > 0 && Date.now() < 끝) {
      await new Promise((다음) => setTimeout(다음, 1000));
      await this.page.reload();
      await this.틀.제목.waitFor();
    }
  }

  async 줄아이디들(): Promise<string[]> {
    return (await this.표.줄들.allInnerTexts()).map((t) => /@([\w.]+)/.exec(t)?.[1] ?? '').filter((t) => t !== '');
  }

  async 선택안내글(): Promise<string> {
    await this.선택안내.waitFor();
    return (await this.선택안내.innerText()).replace(/\s+/g, '');
  }
}
