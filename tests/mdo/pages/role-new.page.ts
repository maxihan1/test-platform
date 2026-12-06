import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 역할추가화면 {
  static readonly 주소 = '/admin/roles/new';

  readonly 틀: 관리틀;
  readonly 이름칸: Locator;
  readonly 우선순위칸: Locator;
  readonly 배지색상칸: Locator;
  readonly 배지표시: Locator;
  readonly 이단계인증: Locator;
  readonly 컬렉션개수칸: Locator;
  readonly 저장버튼: Locator;
  readonly 오류요약: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.이름칸 = this.틀.본문.getByRole('textbox', { name: '이름', exact: true });
    this.우선순위칸 = this.틀.본문.getByRole('spinbutton', { name: '우선순위', exact: true });
    this.배지색상칸 = this.틀.본문.getByRole('textbox', { name: '배지 색상', exact: true });
    this.배지표시 = this.틀.본문.getByRole('checkbox', { name: '역할 배지를 사용자 프로필에 표시', exact: true });
    this.이단계인증 = this.틀.본문.getByRole('checkbox', { name: '2단계 인증 필요', exact: true });
    this.컬렉션개수칸 = this.틀.본문.getByRole('spinbutton', { name: '사용자당 최대 컬렉션 개수', exact: true });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '역할 추가', exact: true });
    this.오류요약 = this.틀.본문.getByText(/오류가 발생했습니다/);
  }

  async 열기(): Promise<void> {
    await this.page.goto(역할추가화면.주소);
    await this.이름칸.waitFor();
  }

  권한(이름: string): Locator {
    return this.틀.본문.getByRole('checkbox', { name: new RegExp(`^${이름} `) });
  }

  async 권한묶음이름(권한이름: string): Promise<string> {
    return this.권한(권한이름).evaluate((상자) => {
      for (let 단: Element | null = 상자; 단 !== null; 단 = 단.parentElement) {
        for (let 앞 = 단.previousElementSibling; 앞 !== null; 앞 = 앞.previousElementSibling) {
          if (/^H\d$/.test(앞.tagName)) return (앞.textContent ?? '').trim();
        }
      }
      return '';
    });
  }

  async 권한묶음이름들(): Promise<string[]> {
    return this.틀.본문.getByRole('heading', { level: 2 }).allInnerTexts().then((이름들) => 이름들.map((이름) => 이름.trim()));
  }

  async 채우기(이름: string, 우선순위?: number): Promise<void> {
    await this.이름칸.fill(이름);
    if (우선순위 !== undefined) await this.우선순위칸.fill(String(우선순위));
  }

  async 막힌권한켜기(이름: string): Promise<void> {
    await this.권한(이름).evaluate((상자) => {
      const 칸 = 상자 as HTMLInputElement;
      칸.disabled = false;
      칸.checked = true;
    });
  }

  글자(글: string): Locator {
    return this.틀.본문.getByText(글).first();
  }

  async 저장(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.저장버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 두번저장(): Promise<void> {
    await this.저장버튼.dblclick();
    await this.page.waitForURL((u) => u.pathname === '/admin/roles');
    await this.틀.제목.waitFor();
  }

  async 저장후새로고침(): Promise<void> {
    await this.저장버튼.click();
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 저장후뒤로가기(): Promise<void> {
    await this.저장();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }
}
