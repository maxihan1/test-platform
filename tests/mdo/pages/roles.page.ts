import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 역할목록화면 {
  static readonly 주소 = '/admin/roles';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 역할추가: Locator;
  readonly 설명: Locator;
  readonly 수정링크들: Locator;
  readonly 사용자링크들: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.역할추가 = this.틀.본문.getByRole('link', { name: '역할 추가', exact: true });
    this.설명 = this.틀.본문.getByText(/을 통해, 사용자들이 마스토돈의 어떤 기능과 영역에 접근할 수 있을지 설정할 수 있습니다\./);
    this.수정링크들 = this.틀.본문.getByRole('link', { name: '수정', exact: true });
    this.사용자링크들 = this.틀.본문.getByRole('link', { name: /^\d[\d,]*명의 사용자$/ });
  }

  async 열기(): Promise<void> {
    await this.page.goto(역할목록화면.주소);
    await this.틀.제목.waitFor();
  }

  async 오른쪽에있나(왼쪽: Locator, 오른쪽: Locator): Promise<boolean> {
    const 왼상자 = await 왼쪽.boundingBox();
    const 오른상자 = await 오른쪽.boundingBox();
    if (왼상자 === null || 오른상자 === null) return false;
    const 같은줄 = 오른상자.y < 왼상자.y + 왼상자.height && 오른상자.y + 오른상자.height > 왼상자.y;
    return 같은줄 && 오른상자.x >= 왼상자.x + 왼상자.width - 1;
  }

  역할링크(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true });
  }

  async 설명글(): Promise<string> {
    return (await this.설명.innerText()).replace(/\s+/g, ' ').trim();
  }

  async 카드글(이름: string): Promise<string> {
    return (await this.역할링크(이름).evaluate((링크) => (링크.parentElement as HTMLElement | null)?.innerText ?? '')).replace(/\s+/g, ' ').trim();
  }

  async 카드링크이름들(이름: string): Promise<string[]> {
    return this.역할링크(이름).evaluate((링크) =>
      Array.from(링크.parentElement?.getElementsByTagName('a') ?? [])
        .filter((a) => a !== 링크)
        .map((a) => (a.textContent ?? '').trim()),
    );
  }

  async 사용자목록주소(이름: string): Promise<string> {
    return this.역할링크(이름).evaluate((링크) => Array.from(링크.parentElement?.getElementsByTagName('a') ?? []).find((a) => /명의 사용자/.test(a.textContent ?? ''))?.getAttribute('href') ?? '');
  }

  async 권한수(이름: string): Promise<string> {
    return /\d+개의 권한/.exec(await this.카드글(이름))?.[0] ?? '';
  }

  async 역할이름들(): Promise<string[]> {
    return this.틀.본문.getByRole('link').allInnerTexts().then((이름들) => 이름들.map((이름) => 이름.trim()));
  }

  async 수정열기(이름: string): Promise<void> {
    await this.역할링크(이름).click();
    await this.틀.본문.getByRole('heading', { name: `${이름} 역할 수정`, exact: true }).waitFor();
  }

  async 역할번호(이름: string): Promise<string> {
    return /\/admin\/roles\/(-?\d+)\/edit/.exec((await this.역할링크(이름).getAttribute('href')) ?? '')?.[1] ?? '';
  }

  async 카드수정링크(이름: string): Promise<Locator> {
    return this.주소같은링크(this.수정링크들, `/admin/roles/${await this.역할번호(이름)}/edit`);
  }

  async 카드사용자링크(이름: string): Promise<Locator> {
    return this.주소같은링크(this.사용자링크들, `/admin/accounts?role_ids=${await this.역할번호(이름)}`);
  }

  private async 주소같은링크(링크들: Locator, 주소: string): Promise<Locator> {
    await 링크들.first().waitFor();
    const 순번 = (await 링크들.evaluateAll((모두) => 모두.map((링크) => 링크.getAttribute('href')))).indexOf(주소);
    if (순번 < 0) throw new Error(`역할 화면에 주소가 ${주소} 인 링크가 없습니다`);
    return 링크들.nth(순번);
  }

  async 링크로이동(링크: Locator): Promise<void> {
    await Promise.all([this.page.waitForURL((u) => u.pathname !== 역할목록화면.주소), 링크.click()]);
    await this.틀.제목.waitFor();
  }

  현재주소(): string {
    const 지금 = new URL(this.page.url());
    return `${지금.pathname}${지금.search}`;
  }
}
