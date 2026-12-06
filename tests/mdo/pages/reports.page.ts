import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 신고목록화면 {
  static readonly 주소 = '/admin/reports';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 미해결필터: Locator;
  readonly 해결필터: Locator;
  readonly 소속전체: Locator;
  readonly 소속로컬: Locator;
  readonly 소속리모트: Locator;
  readonly 도메인칸: Locator;
  readonly 검색버튼: Locator;
  readonly 초기화: Locator;
  readonly 신고줄들: Locator;
  readonly 다음쪽: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.미해결필터 = this.틀.본문.getByRole('link', { name: '미해결', exact: true });
    this.해결필터 = this.틀.본문.getByRole('link', { name: '해결', exact: true });
    this.소속전체 = this.틀.본문.getByRole('link', { name: '전체', exact: true });
    this.소속로컬 = this.틀.본문.getByRole('link', { name: '로컬', exact: true });
    this.소속리모트 = this.틀.본문.getByRole('link', { name: '리모트', exact: true });
    this.도메인칸 = this.틀.본문.getByRole('textbox', { name: '신고된 계정의 도메인' });
    this.검색버튼 = this.틀.본문.getByRole('button', { name: '검색', exact: true });
    this.초기화 = this.틀.본문.getByRole('link', { name: '초기화', exact: true });
    this.신고줄들 = this.틀.본문.getByRole('link').filter({ has: page.getByTitle('게시물', { exact: true }) });
    this.다음쪽 = this.틀.본문.getByRole('navigation').getByRole('link', { name: '다음' });
  }

  async 열기(조건 = ''): Promise<number> {
    const 응답 = await this.page.goto(`${신고목록화면.주소}${조건}`);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  async 해결목록선택(): Promise<void> {
    await Promise.all([this.page.waitForURL((u) => u.searchParams.get('resolved') === '1'), this.해결필터.click()]);
    await this.틀.제목.waitFor();
  }

  async 밑줄있나(필터: Locator): Promise<boolean> {
    return 필터.evaluate((e) => e.classList.contains('selected') && parseFloat(getComputedStyle(e).borderBottomWidth) > 0);
  }

  계정링크(아이디: string): Locator {
    return this.틀.본문.getByRole('link', { name: `@${아이디}` });
  }

  async 카드정보(아이디: string): Promise<카드정보> {
    return this.계정링크(아이디).evaluate((계정) => {
      let 카드: Element = 계정;
      while (카드.parentElement !== null && ![...카드.getElementsByTagName('span')].some((칸) => 칸.getAttribute('title') === '게시물')) 카드 = 카드.parentElement;
      const 링크들 = [...카드.getElementsByTagName('a')];
      const 참고 = 링크들.find((a) => /\d+ 개의 참고사항/.test(a.textContent ?? ''));
      const 신고 = 링크들.find((a) => [...a.getElementsByTagName('span')].some((칸) => 칸.getAttribute('title') === '게시물'));
      const 줄 = 신고?.parentElement?.parentElement ?? null;
      const 줄링크들 = 줄 === null ? [] : [...줄.getElementsByTagName('a')];
      const 게시물칸 = 신고 === undefined ? undefined : [...신고.getElementsByTagName('span')].find((s) => s.getAttribute('title') === '게시물');
      return {
        참고사항: 참고 !== undefined,
        상태: (참고?.parentElement?.textContent ?? '').replace(참고?.textContent ?? '', '').trim(),
        신고자: 줄링크들.some((a) => a !== 신고 && (a.textContent ?? '').trim() !== ''),
        사유: (신고?.firstElementChild?.textContent ?? '').trim() !== '',
        게시물수: /^\d+$/.test((게시물칸?.textContent ?? '').trim()),
        중재자: (줄?.lastElementChild?.textContent ?? '').trim() !== '',
      };
    });
  }

  async 카드신고줄선택(아이디: string): Promise<void> {
    await Promise.all([
      this.page.waitForURL(/\/admin\/reports\/\d+$/),
      this.계정링크(아이디).evaluate((계정) => {
        let 카드: Element = 계정;
        while (카드.parentElement !== null && ![...카드.getElementsByTagName('span')].some((칸) => 칸.getAttribute('title') === '게시물')) 카드 = 카드.parentElement;
        const 신고 = [...카드.getElementsByTagName('a')].find((a) => [...a.getElementsByTagName('span')].some((칸) => 칸.getAttribute('title') === '게시물'));
        if (신고 === undefined) throw new Error('신고 줄을 못 찾았다');
        신고.click();
      }),
    ]);
    await this.틀.제목.waitFor();
  }

  신고줄(메모: string): Locator {
    return this.신고줄들.filter({ hasText: 메모 });
  }

  async 신고줄선택(메모: string): Promise<void> {
    await this.신고줄(메모).first().click();
    await this.page.waitForURL(/\/admin\/reports\/\d+$/);
    await this.틀.제목.waitFor();
  }
}

export interface 카드정보 {
  참고사항: boolean;
  상태: string;
  신고자: boolean;
  사유: boolean;
  게시물수: boolean;
  중재자: boolean;
}
