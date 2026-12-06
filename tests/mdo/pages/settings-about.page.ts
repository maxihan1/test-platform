import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 서버설정정보화면 {
  static readonly 주소 = '/admin/settings/about';

  readonly 틀: 관리틀;
  readonly 확장된설명칸: Locator;
  readonly 서버규칙관리: Locator;
  readonly 도메인차단보여주기: Locator;
  readonly 상태페이지URL칸: Locator;
  readonly 개인정보처리방침칸: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.확장된설명칸 = this.틀.본문.getByRole('textbox', { name: '확장된 설명', exact: true });
    this.서버규칙관리 = this.틀.본문.getByRole('link', { name: '서버 규칙 관리', exact: true });
    this.도메인차단보여주기 = this.틀.본문.getByRole('combobox', { name: '도메인 차단 보여주기', exact: true });
    this.상태페이지URL칸 = this.틀.본문.getByRole('textbox', { name: '상태 페이지 URL', exact: true });
    this.개인정보처리방침칸 = this.틀.본문.getByRole('textbox', { name: '개인정보처리방침', exact: true });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버설정정보화면.주소);
    await this.틀.제목.waitFor();
  }

  async 선택지글(선택: Locator): Promise<string[]> {
    return (await 선택.getByRole('option').allInnerTexts()).map((글) => 글.trim());
  }

  async 아래에있나(위: Locator, 아래: Locator): Promise<boolean> {
    const 위상자 = await 위.boundingBox();
    const 아래상자 = await 아래.boundingBox();
    if (위상자 === null || 아래상자 === null) return false;
    return 아래상자.y >= 위상자.y + 위상자.height;
  }

  async 맨아래인가(대상: Locator): Promise<boolean> {
    const 대상상자 = await 대상.boundingBox();
    if (대상상자 === null) return false;
    const 다른칸들 = this.틀.본문.getByRole('textbox').or(this.틀.본문.getByRole('combobox'));
    for (const 칸 of await 다른칸들.all()) {
      const 상자 = await 칸.boundingBox();
      if (상자 !== null && 상자.y > 대상상자.y) return false;
    }
    return true;
  }

  async 넣기(칸: Locator, 값: string): Promise<void> {
    await 칸.fill(값);
  }

  async 오류칸인가(칸: Locator): Promise<boolean> {
    if ((await 칸.count()) === 0) return false;
    return (await 칸.getAttribute('aria-invalid')) === 'true';
  }

  async 저장(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.저장버튼.click()]);
    await this.틀.알림.모두.first().waitFor();
  }
}
