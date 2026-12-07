import type { Locator, Page } from '@playwright/test';

import { 내비게이션 } from '../components/nav.component.js';
import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export type 환경설정탭 = '외관' | '게시물 기본설정' | '이메일 알림' | '기타';

const 탭주소: Record<환경설정탭, string> = {
  외관: '/settings/preferences/appearance',
  '게시물 기본설정': '/settings/preferences/posting_defaults',
  '이메일 알림': '/settings/preferences/notifications',
  기타: '/settings/preferences/other',
};

export class 환경설정화면 {
  static readonly 주소 = '/settings/preferences';

  readonly 안내: 설정메뉴;
  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 저장들: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { level: 1 });
    this.저장들 = this.본문.getByRole('button', { name: '변경 사항을 저장' });
  }

  확인칸(이름: string | RegExp): Locator {
    return this.본문.getByRole('checkbox', { name: 이름, exact: typeof 이름 === 'string' }).first();
  }

  선택칸(이름: string): Locator {
    return this.본문.getByRole('combobox', { name: 이름 });
  }

  단일선택(이름: string | RegExp): Locator {
    return this.본문.getByRole('radio', { name: 이름 }).first();
  }

  구획(이름: string): Locator {
    return this.본문.getByRole('heading', { name: 이름 });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(탭: 환경설정탭): Promise<void> {
    await this.page.goto(탭주소[탭]);
    await this.저장들.first().waitFor();
  }

  async 주소로열기(): Promise<void> {
    await this.page.goto(환경설정화면.주소);
    await this.본문.waitFor();
  }

  async 선택값(이름: string): Promise<string> {
    return this.선택칸(이름).evaluate((el) => (el as HTMLSelectElement).selectedOptions[0]?.textContent?.trim() ?? '');
  }

  async 고르기(이름: string, 보이는글: string): Promise<void> {
    await this.선택칸(이름).selectOption({ label: 보이는글 });
  }

  async 언어만남기기(언어들: string[]): Promise<void> {
    const 체크된것 = this.본문.getByRole('list').getByRole('checkbox', { checked: true });
    for (let 남음 = await 체크된것.count(); 남음 > 0; 남음 -= 1) await 체크된것.first().uncheck();
    for (const 언어 of 언어들) await this.확인칸(언어).check();
  }

  async 저장하기(): Promise<void> {
    await 화면바뀔때까지(this.page, async () => {
      await this.저장들.first().click();
    });
    await this.저장들.first().waitFor();
  }

  async 웹으로돌아가기(): Promise<void> {
    await this.안내.항목('마스토돈으로 돌아가기').click();
    await this.메뉴.그려질때까지();
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }

  async 위아래저장버튼(): Promise<{ 위: boolean; 아래: boolean }> {
    return this.본문.evaluate((영역) => {
      const 버튼들 = [...영역.querySelectorAll('button')].filter((b) => b.textContent?.trim() === '변경 사항을 저장');
      const 칸들 = [...영역.querySelectorAll('input, select, textarea')].filter((e) => (e as HTMLInputElement).type !== 'hidden');
      const 첫칸 = 칸들[0]?.getBoundingClientRect();
      const 끝칸 = 칸들.at(-1)?.getBoundingClientRect();
      if (!첫칸 || !끝칸) return { 위: false, 아래: false };
      const 틀 = 영역.getBoundingClientRect();
      return {
        위: 버튼들.some((b) => {
          const 자리 = b.getBoundingClientRect();
          return 자리.bottom <= 첫칸.top && 자리.left > 틀.left + 틀.width / 2;
        }),
        아래: 버튼들.some((b) => b.getBoundingClientRect().top >= 끝칸.bottom),
      };
    });
  }

  async 켜짐(칸: Locator): Promise<boolean> {
    await 칸.waitFor();
    return 칸.isChecked();
  }
}
