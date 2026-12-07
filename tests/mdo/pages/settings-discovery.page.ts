import type { Locator, Page } from '@playwright/test';

import { 관리틀 } from '../components/admin-layout.component.js';

export class 서버설정발견하기화면 {
  static readonly 주소 = '/admin/settings/discovery';

  readonly 틀: 관리틀;
  readonly 유행활성화체크: Locator;
  readonly 사전리뷰없이체크: Locator;
  readonly 추천하지않음배지: Locator;
  readonly 로컬피드접근선택: Locator;
  readonly 리모트피드접근선택: Locator;
  readonly 리모트해시태그피드선택: Locator;
  readonly 서버목록발행체크: Locator;
  readonly 검색엔진체크: Locator;
  readonly 통계발행제목: Locator;
  readonly 연합인증체크: Locator;
  readonly 프로필책자체크: Locator;
  readonly 랩스토돈체크: Locator;
  readonly 추천계정칸: Locator;
  readonly 저장버튼: Locator;

  constructor(private readonly page: Page) {
    this.틀 = new 관리틀(page);
    this.유행활성화체크 = this.틀.본문.getByRole('checkbox', { name: '유행 활성화', exact: true });
    this.사전리뷰없이체크 = this.틀.본문.getByRole('checkbox', { name: /^사전 리뷰 없이 트렌드에 오르는 것을 허용/ });
    this.추천하지않음배지 = this.틀.본문.getByText('추천하지 않음', { exact: true });
    this.로컬피드접근선택 = this.틀.본문.getByRole('combobox', { name: '로컬 게시물에 대한 실시간 피드 접근', exact: true });
    this.리모트피드접근선택 = this.틀.본문.getByRole('combobox', { name: '리모트 게시물에 대한 실시간 피드 접근', exact: true });
    this.리모트해시태그피드선택 = this.틀.본문.getByRole('combobox', { name: '리모트 게시물에 대한 해시태그와 링크 피드 접근', exact: true });
    this.서버목록발행체크 = this.틀.본문.getByRole('checkbox', { name: 'API에 발견 된 서버들의 목록 발행 추천함', exact: true });
    this.검색엔진체크 = this.틀.본문.getByRole('checkbox', { name: '사용자들이 기본적으로 검색엔진에 인덱싱되지 않도록 합니다', exact: true });
    this.통계발행제목 = this.틀.본문.getByRole('heading', { name: '통계 발행', exact: true });
    this.연합인증체크 = this.틀.본문.getByRole('checkbox', { name: '연합된 서버들에게서 인증 필수', exact: true });
    this.프로필책자체크 = this.틀.본문.getByRole('checkbox', { name: '프로필 책자 활성화', exact: true });
    this.랩스토돈체크 = this.틀.본문.getByRole('checkbox', { name: '랩스토돈 활성화', exact: true });
    this.추천계정칸 = this.틀.본문.getByRole('textbox', { name: '새로운 사용자들에게 추천할 계정들', exact: true });
    this.저장버튼 = this.틀.본문.getByRole('button', { name: '변경 사항을 저장', exact: true });
  }

  async 열기(): Promise<void> {
    await this.page.goto(서버설정발견하기화면.주소);
    await this.틀.제목.waitFor();
  }

  async 선택지글(선택: Locator): Promise<string[]> {
    return (await 선택.getByRole('option').allInnerTexts()).map((글) => 글.trim());
  }

  async 고른로컬피드접근(): Promise<string> {
    return (await this.로컬피드접근선택.evaluate((선택) => (선택 as HTMLSelectElement).selectedOptions[0]?.text ?? '')).trim();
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

  async 유행켜고끄기(켬: boolean): Promise<void> {
    await this.열기();
    await this.유행활성화체크.setChecked(켬);
    await this.저장();
  }

  async 로컬피드접근바꾸기(이름: string): Promise<void> {
    await this.열기();
    await this.로컬피드접근선택.selectOption({ label: 이름 });
    await this.저장();
  }

  async 추천계정바꾸기(값: string): Promise<void> {
    await this.열기();
    await this.추천계정칸.fill(값);
    await this.저장();
  }
}
