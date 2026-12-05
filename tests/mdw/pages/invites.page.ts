import type { Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 초대화면 {
  static readonly 주소 = '/invites';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 사용횟수: Locator;
  readonly 만기: Locator;
  readonly 생성: Locator;
  readonly 표: Locator;
  readonly 링크칸들: Locator;
  readonly 비활성화들: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.사용횟수 = this.본문.getByRole('combobox', { name: '사용 횟수 제한' });
    this.만기 = this.본문.getByRole('combobox', { name: '만기' });
    this.생성 = this.본문.getByRole('button', { name: '초대 링크 생성하기' });
    this.표 = this.본문.getByRole('table');
    this.링크칸들 = this.표.getByRole('textbox');
    this.비활성화들 = this.표.getByRole('link', { name: '비활성화' });
  }

  표머리(글: string): Locator {
    return this.표.getByRole('columnheader', { name: 글 });
  }

  줄(링크: string): Locator {
    return this.표.getByRole('row', { name: new RegExp(링크.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')) });
  }

  async 열기(): Promise<void> {
    await this.page.goto(초대화면.주소);
    await this.생성.waitFor();
  }

  async 선택값(상자: Locator): Promise<string> {
    return 상자.evaluate((el) => (el as HTMLSelectElement).selectedOptions[0]?.textContent?.trim() ?? '');
  }

  async 생성누르기(): Promise<string> {
    await 화면바뀔때까지(this.page, async () => {
      await this.생성.click();
    });
    await this.링크칸들.first().waitFor();
    return this.링크칸들.first().inputValue();
  }

  async 하나뿐인초대비활성화(): Promise<void> {
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.비활성화들.first().click();
    });
    await this.생성.waitFor();
  }

  줄비활성화(링크: string): Locator {
    return this.줄(링크).getByRole('link', { name: '비활성화' });
  }

  async 초대비활성화(링크: string): Promise<void> {
    this.page.once('dialog', (창) => void 창.accept());
    await 화면바뀔때까지(this.page, async () => {
      await this.줄비활성화(링크).click();
    });
    await this.생성.waitFor();
  }

  async 새초대만들기(): Promise<string> {
    const 읽기 = async (): Promise<string[]> => this.링크칸들.evaluateAll((칸들) => 칸들.map((칸) => (칸 as HTMLInputElement).value));
    const 전 = new Set(await 읽기());
    await 화면바뀔때까지(this.page, async () => {
      await this.생성.click();
    });
    await this.링크칸들.first().waitFor();
    const 새것 = (await 읽기()).find((값) => !전.has(값));
    if (!새것) throw new Error('새로 만든 초대 링크를 못 찾았다');
    return 새것;
  }
}
