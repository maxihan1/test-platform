import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 계정상세화면 {
  static readonly 주소 = '/admin/accounts/:번호';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 로그인상태: Locator;
  readonly 역할줄: Locator;
  readonly 참고칸: Locator;
  readonly 참고남기기: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.로그인상태 = this.틀.본문.getByRole('link', { name: / 로그인 상태$/ });
    this.역할줄 = this.틀.본문.getByRole('row', { name: /^역할 / });
    this.참고칸 = this.틀.본문.getByRole('textbox', { name: '어떤 대응을 했는지 설명 또는 그 밖의 관련된 갱신 사항들', exact: true });
    this.참고남기기 = this.틀.본문.getByRole('button', { name: '참고사항 남기기', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(계정상세화면.주소.replace(':번호', 번호));
    await this.틀.제목.waitFor();
  }

  async 그려질때까지(아이디: string): Promise<void> {
    await this.틀.본문.getByRole('heading', { name: 아이디, exact: true, level: 1 }).waitFor();
  }

  버튼(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true }).or(this.틀.본문.getByRole('button', { name: 이름, exact: true })).first();
  }

  async 로그인상태글(): Promise<string> {
    return (await this.로그인상태.innerText()).replace(/\s+/g, ' ').replace(/ ?로그인 상태$/, '').trim();
  }

  async 역할글(): Promise<string> {
    return (await this.역할줄.getByRole('cell').first().innerText()).trim();
  }

  async 역할변경주소(): Promise<string> {
    return (await this.버튼('역할 변경').getAttribute('href')) ?? '';
  }

  async 누르기(이름: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.버튼(이름).click()]);
    await this.틀.제목.waitFor();
  }

  async 참고남기기선택(글: string): Promise<void> {
    await this.참고칸.fill(글);
    await Promise.all([this.page.waitForEvent('load'), this.참고남기기.click()]);
    await this.틀.제목.waitFor();
  }

  참고사항(글: string): Locator {
    return this.틀.본문.getByText(글, { exact: true });
  }

  async 참고삭제(글: string): Promise<void> {
    await Promise.all([
      this.page.waitForEvent('load'),
      this.참고사항(글).evaluate((문단) => {
        let 항목: HTMLElement | null = 문단 as HTMLElement;
        for (let 단 = 0; 단 < 4 && 항목 !== null; 단 += 1) {
          const 삭제 = Array.from(항목.getElementsByTagName('a')).find((a) => (a.textContent ?? '').trim() === '삭제');
          if (삭제 !== undefined) {
            삭제.click();
            return;
          }
          항목 = 항목.parentElement;
        }
        throw new Error('참고사항 삭제 링크를 못 찾았다');
      }),
    ]);
    await this.틀.제목.waitFor();
  }
}
