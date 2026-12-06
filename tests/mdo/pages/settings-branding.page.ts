import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';
import { 오류화면 } from '../components/error-page.component.js';

export interface 올릴파일 {
  name: string;
  mimeType: string;
  buffer: Buffer;
}

export class 서버설정브랜딩화면 {
  static readonly 주소 = '/admin/settings/branding';

  readonly 틀: 관리틀;
  readonly 오류: 오류화면;
  readonly 서버이름칸: Locator;
  readonly 연락사용자명칸: Locator;
  readonly 연락처이메일칸: Locator;
  readonly 서버설명칸: Locator;
  readonly 서버썸네일: Locator;
  readonly 파비콘: Locator;
  readonly 파비콘파일: Locator;
  readonly 앱아이콘: Locator;
  readonly 랜딩페이지제목: Locator;
  readonly 썸네일대체텍스트칸: Locator;
  readonly 업로드한파일삭제: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.오류 = new 오류화면(page);
    this.서버이름칸 = this.틀.본문.getByRole('textbox', { name: '서버 이름', exact: true });
    this.연락사용자명칸 = this.틀.본문.getByRole('textbox', { name: '연락 받을 관리자 사용자명', exact: true });
    this.연락처이메일칸 = this.틀.본문.getByRole('textbox', { name: '연락처 이메일', exact: true });
    this.서버설명칸 = this.틀.본문.getByRole('textbox', { name: '서버 설명', exact: true });
    this.서버썸네일 = this.틀.본문.getByRole('button', { name: '서버 썸네일', exact: true });
    this.파비콘 = this.틀.본문.getByRole('button', { name: '파비콘', exact: true });
    this.파비콘파일 = this.틀.본문.getByLabel('파비콘', { exact: true });
    this.앱아이콘 = this.틀.본문.getByRole('button', { name: '앱 아이콘', exact: true });
    this.랜딩페이지제목 = this.틀.본문.getByText('새 방문자를 위한 랜딩 페이지', { exact: true });
    this.썸네일대체텍스트칸 = this.틀.본문.getByLabel('썸네일 대체 텍스트');
    this.업로드한파일삭제 = this.틀.본문.getByRole('link', { name: '업로드한 파일 삭제', exact: true });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(주소 = 서버설정브랜딩화면.주소): Promise<void> {
    await this.page.goto(주소);
    await this.틀.제목.waitFor();
  }

  글자(글: string): Locator {
    return this.틀.본문.getByText(글);
  }

  탭(이름: string): Locator {
    return this.틀.본문.getByRole('link', { name: 이름, exact: true });
  }

  랜딩선택지(이름: string): Locator {
    return this.틀.본문.getByRole('radio', { name: new RegExp(`^${이름} `) });
  }

  async 고른랜딩(): Promise<string> {
    for (const 이름 of ['유행중', '개요', '로컬 실시간 피드', '정보 페이지']) {
      if (await this.랜딩선택지(이름).isChecked()) return 이름;
    }
    throw new Error('랜딩 페이지 선택지가 하나도 골라져 있지 않다');
  }

  async 랜딩바꾸기(이름: string): Promise<void> {
    await this.열기();
    await this.랜딩선택지(이름).check();
    await this.저장();
  }

  async 파비콘올리기(파일: 올릴파일): Promise<void> {
    await this.파비콘파일.setInputFiles(파일);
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

  async 업로드한파일지우기(): Promise<void> {
    await Promise.all([this.page.waitForEvent('load'), this.업로드한파일삭제.first().click()]);
    await this.틀.알림.모두.first().waitFor();
  }
}
