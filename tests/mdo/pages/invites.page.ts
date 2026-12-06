import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export class 초대화면 {
  static readonly 주소 = '/admin/invites';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 필터모두: Locator;
  readonly 필터사용가능: Locator;
  readonly 필터만료됨: Locator;
  readonly 설명: Locator;
  readonly 횟수: Locator;
  readonly 만기: Locator;
  readonly 초대를통한팔로우: Locator;
  readonly 생성버튼: Locator;
  readonly 코멘트칸: Locator;
  readonly 표: Locator;
  readonly 이용수머리: Locator;
  readonly 만료머리: Locator;
  readonly 전부비활성화: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.필터모두 = this.틀.본문.getByRole('link', { name: '모두', exact: true });
    this.필터사용가능 = this.틀.본문.getByRole('link', { name: '사용가능', exact: true });
    this.필터만료됨 = this.틀.본문.getByRole('link', { name: '만료됨', exact: true });
    this.설명 = this.틀.본문.getByText('이 서버에 대한 초대 링크를 만들고 공유합니다', { exact: true });
    this.횟수 = this.틀.본문.getByRole('combobox', { name: '사용 횟수 제한' });
    this.만기 = this.틀.본문.getByRole('combobox', { name: '만기' });
    this.초대를통한팔로우 = this.틀.본문.getByRole('checkbox', { name: '초대를 통한 팔로우' });
    this.생성버튼 = this.틀.본문.getByRole('button', { name: '초대 링크 생성하기', exact: true });
    this.코멘트칸 = this.틀.본문.getByRole('textbox', { name: /코멘트/ });
    this.표 = this.틀.본문.getByRole('table');
    this.이용수머리 = this.표.getByRole('columnheader', { name: '이용 수', exact: true });
    this.만료머리 = this.표.getByRole('columnheader', { name: '만료', exact: true });
    this.전부비활성화 = this.틀.본문.getByRole('link', { name: '전부 비활성화', exact: true });
  }

  async 열기(): Promise<number> {
    const 응답 = await this.page.goto(초대화면.주소);
    await this.틀.제목.waitFor();
    return 응답?.status() ?? 0;
  }

  async 선택지들(칸: Locator): Promise<string> {
    return (await 칸.getByRole('option').allInnerTexts()).map((글) => 글.trim()).join(', ');
  }

  async 초대주소들(): Promise<string[]> {
    return this.표.getByRole('textbox').evaluateAll((칸들) => 칸들.map((칸) => (칸 as HTMLInputElement).value));
  }

  async 횟수선택(이름: string): Promise<void> {
    await this.횟수.selectOption({ label: 이름 });
  }

  async 생성하기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.생성버튼.click()]);
    await this.틀.제목.waitFor();
  }

  async 생성두번누르기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.생성버튼.dblclick()]);
    await this.틀.제목.waitFor();
  }

  async 생성후새로고침(): Promise<void> {
    const 다뜸 = this.page.waitForEvent('load');
    await this.생성버튼.click();
    await 다뜸;
    await this.page.reload();
    await this.틀.제목.waitFor();
  }

  async 생성후뒤로가기(): Promise<void> {
    await this.생성하기();
    await this.page.goBack();
    await this.틀.제목.waitFor();
  }

  줄(주소: string): Locator {
    return this.표.getByRole('row', { name: 주소 });
  }

  줄칸(주소: string, 이름: string): Locator {
    return this.줄(주소).getByRole('cell', { name: 이름, exact: true });
  }

  줄복사칸(주소: string): Locator {
    return this.줄(주소).getByRole('textbox');
  }

  줄복사(주소: string): Locator {
    return this.줄(주소).getByRole('button', { name: '복사', exact: true });
  }

  줄비활성화(주소: string): Locator {
    return this.줄(주소).getByRole('link', { name: '비활성화', exact: true });
  }

  async 비활성화(주소: string): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.줄비활성화(주소).click()]);
    await this.틀.제목.waitFor();
  }

  async 전부비활성화취소(): Promise<string> {
    const 창 = this.page.waitForEvent('dialog');
    const 누름 = this.전부비활성화.click();
    const 뜬창 = await 창;
    const 글 = 뜬창.message();
    await 뜬창.dismiss();
    await 누름;
    return 글;
  }

  async 줄만든사람(주소: string): Promise<string> {
    return (await this.줄(주소).getByRole('cell', { name: /^[A-Za-z_][A-Za-z0-9_]*$/ }).innerText()).trim();
  }

  async 맨위초대주소(): Promise<string> {
    return this.표.getByRole('textbox').first().inputValue();
  }
}
