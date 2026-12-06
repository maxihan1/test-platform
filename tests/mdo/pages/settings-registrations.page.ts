import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 서버설정가입화면 {
  static readonly 주소 = '/admin/settings/registrations';

  readonly 틀: 관리틀;
  readonly 중재팀경고: Locator;
  readonly 최소연령칸: Locator;
  readonly 가입방식선택: Locator;
  readonly 가입이유필수체크: Locator;
  readonly 불가메시지칸: Locator;
  readonly 캡차체크: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.중재팀경고 = this.틀.본문.getByText('모두에게 가입을 열기 전에 적절하고 반응이 빠른 중재 팀을 데리고 있는지 확인해 주세요!');
    this.최소연령칸 = this.틀.본문.getByRole('textbox', { name: '최소 연령 제한', exact: true });
    this.가입방식선택 = this.틀.본문.getByRole('combobox', { name: '누가 가입할 수 있는지', exact: true });
    this.가입이유필수체크 = this.틀.본문.getByRole('checkbox', { name: '가입 하는 이유를 필수로 입력하게 하기', exact: true });
    this.불가메시지칸 = this.틀.본문.getByRole('textbox', { name: '가입이 불가능 할 때의 사용자 지정 메시지', exact: true });
    this.캡차체크 = this.틀.본문.getByRole('checkbox', { name: /CAPTCHA/i });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버설정가입화면.주소);
    await this.틀.제목.waitFor();
  }

  async 선택지글(선택: Locator): Promise<string[]> {
    return (await 선택.getByRole('option').allInnerTexts()).map((글) => 글.trim());
  }

  async 고른가입방식(): Promise<string> {
    return (await this.가입방식선택.evaluate((선택) => (선택 as HTMLSelectElement).selectedOptions[0]?.text ?? '')).trim();
  }
}
