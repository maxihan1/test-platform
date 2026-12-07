import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 이용약관초안화면 {
  static readonly 주소 = '/admin/terms_of_service/draft';

  readonly 틀: 관리틀;
  readonly 약관칸: Locator;
  readonly 바뀐내용칸: Locator;
  readonly 시행일연: Locator;
  readonly 시행일월: Locator;
  readonly 시행일일: Locator;
  readonly 시행일안내: Locator;
  readonly 초안저장버튼: Locator;
  readonly 게시버튼: Locator;
  readonly 너무이름오류: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.약관칸 = this.틀.본문.getByRole('textbox', { name: '이용 약관', exact: true });
    this.바뀐내용칸 = this.틀.본문.getByRole('textbox', { name: '무엇이 바뀌었나요?', exact: true });
    this.시행일연 = this.틀.본문.getByRole('combobox', { name: '시행일', exact: true });
    this.시행일월 = this.틀.본문.getByRole('combobox').filter({ has: page.getByRole('option', { name: '12월', exact: true }) });
    this.시행일일 = this.틀.본문.getByRole('combobox').filter({ has: page.getByRole('option', { name: '31', exact: true }) });
    this.시행일안내 = this.틀.본문.getByText(/10일에서 30일 사이가 합리적인 기간/);
    this.초안저장버튼 = this.틀.본문.getByRole('button', { name: '초안 저장', exact: true });
    this.게시버튼 = this.틀.본문.getByRole('button', { name: '게시', exact: true });
    this.너무이름오류 = this.틀.본문.getByText(/^너무 이릅니다\./);
  }

  async 열기(): Promise<void> {
    await this.page.goto(이용약관초안화면.주소);
    await this.약관칸.waitFor();
  }

  async 시행일(): Promise<string> {
    const 값 = async (선택: Locator): Promise<string> => 선택.evaluate((e) => (e as HTMLSelectElement).value);
    const [연, 월, 일] = [await 값(this.시행일연), await 값(this.시행일월), await 값(this.시행일일)];
    return `${연}-${월.padStart(2, '0')}-${일.padStart(2, '0')}`;
  }

  async 시행일넣기(날짜: string): Promise<void> {
    const [연, 월, 일] = 날짜.split('-');
    if (연 === undefined || 월 === undefined || 일 === undefined) throw new Error(`시행일 형식이 아니다 — ${날짜}`);
    await this.시행일연.selectOption({ value: 연 });
    await this.시행일월.selectOption({ value: String(Number(월)) });
    await this.시행일일.selectOption({ value: String(Number(일)) });
  }

  async 초안저장(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.초안저장버튼.click()]);
    await this.틀.제목.waitFor();
  }
}
