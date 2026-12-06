import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 해시태그상세화면 {
  static readonly 주소 = '/admin/tags/:번호';

  readonly 틀: 관리틀;
  readonly 공개시점으로보기: Locator;
  readonly 고유한사용: Locator;
  readonly 총사용: Locator;
  readonly 다른서버들: Locator;
  readonly 표시이름칸: Locator;
  readonly 체크박스들: Locator;
  readonly 검색허용체크: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.공개시점으로보기 = this.틀.본문.getByRole('link', { name: '공개시점으로 보기', exact: true });
    this.고유한사용 = this.틀.본문.getByText('고유한 사용', { exact: true });
    this.총사용 = this.틀.본문.getByText('총 사용', { exact: true });
    this.다른서버들 = this.틀.본문.getByText('다른 서버들', { exact: true });
    this.표시이름칸 = this.틀.본문.getByRole('textbox', { name: '표시되는 이름', exact: true });
    this.체크박스들 = this.틀.본문.getByRole('checkbox');
    this.검색허용체크 = this.틀.본문.getByRole('checkbox', { name: '이 해시태그가 검색과 추천에 보여지도록 허용', exact: true });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(번호: string): Promise<void> {
    await this.page.goto(해시태그상세화면.주소.replace(':번호', 번호));
    await this.그려질때까지();
  }

  async 그려질때까지(): Promise<void> {
    await this.틀.제목.waitFor();
    await this.표시이름칸.waitFor();
  }

  상태링크(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true });
  }

  감사기록줄(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: new RegExp(`^#${이름}$`, 'i') });
  }

  async 표시이름바꾸기(이름: string): Promise<void> {
    await this.표시이름칸.fill(이름);
  }

  async 검색허용바꾸기(): Promise<void> {
    await this.검색허용체크.setChecked(!(await this.검색허용체크.isChecked()));
  }

  async 저장(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.저장버튼.click()]);
    await this.틀.알림.모두.first().waitFor();
  }
}
