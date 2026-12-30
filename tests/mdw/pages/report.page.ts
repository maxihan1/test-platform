import type { Locator, Page } from '@playwright/test';

import { 창, 펼침메뉴 } from '../components/nav.component.js';
import type { 글카드 } from '../components/status.component.js';

export class 신고창 {
  static readonly 주소 = '/@hana_photo';

  readonly 창: 창;
  readonly 메뉴목록: 펼침메뉴;
  readonly 제목: Locator;
  readonly 다음: Locator;
  readonly 글선택들: Locator;
  readonly 추가정보: Locator;
  readonly 신고하기: Locator;
  readonly 완료: Locator;
  readonly 감사문구: Locator;
  readonly 보지않기단계: Locator;
  readonly 오류알림: Locator;
  readonly 제출실패: Locator;
  readonly 네트워크안내: Locator;

  constructor(private readonly page: Page) {
    this.창 = new 창(page);
    this.메뉴목록 = new 펼침메뉴(page);
    this.제목 = this.창.상자.getByRole('heading', { level: 1 }).first();
    this.다음 = this.창.상자.getByRole('button', { name: '다음', exact: true });
    this.글선택들 = this.창.상자.getByRole('radio');
    this.추가정보 = this.창.상자.getByRole('textbox', { name: '우리가 더 알아야 할 내용이 있나요?' });
    this.신고하기 = this.창.상자.getByRole('button', { name: '신고하기', exact: true });
    this.완료 = this.창.상자.getByRole('button', { name: '완료', exact: true });
    this.감사문구 = this.창.상자.getByText('신고해주셔서 감사합니다, 중재자분들이 확인할 예정입니다.').first();
    this.보지않기단계 = this.창.상자.getByText('이런 것을 보지 않길 원하나요?').first();
    this.오류알림 = page.getByRole('alert').first();
    this.제출실패 = page.getByText('신고를 제출할 수 없습니다').first();
    this.네트워크안내 = page.getByText('네트워크 연결을 확인하고 다시 시도해주세요.').first();
  }

  분류(이름: string): Locator {
    return this.창.상자.getByRole('radio', { name: 이름, exact: true });
  }

  알림(글: string): Locator {
    return this.page.getByRole('alert').filter({ hasText: 글 }).first();
  }

  async 글에서열기(글: 글카드, 사용자명: string): Promise<void> {
    await 글.끌어오기();
    await 글.자세히.click();
    await this.메뉴목록.항목(`@${사용자명} 신고하기`).click();
    await this.제목.waitFor();
  }

  async 프로필메뉴에서열기(사용자명: string): Promise<void> {
    const 본문 = this.page.getByRole('main');
    await this.page.goto(`/@${사용자명}`);
    await 본문.getByRole('heading', { level: 1 }).first().waitFor();
    await 본문.getByRole('button', { name: 'Menu', exact: true }).first().click();
    await this.메뉴목록.항목('계정 신고').click();
    await this.제목.waitFor();
  }

  async 컬렉션에서열기(사용자명: string, 컬렉션: string): Promise<void> {
    const 카드 = this.page.getByRole('main').getByRole('article', { name: 컬렉션 });
    await this.page.goto(`/@${사용자명}/collections`);
    await 카드.getByRole('button', { name: '자세히' }).click();
    await this.메뉴목록.항목('이 컬렉션 신고').click();
    await this.제목.waitFor();
  }

  async 신고하기선택(): Promise<void> {
    await this.신고하기.click();
  }

  async 신고하고응답코드(): Promise<number> {
    const 응답 = this.page.waitForResponse((r) => r.request().method() === 'POST' && new URL(r.url()).pathname === '/api/v1/reports');
    await this.신고하기.click();
    return (await 응답).status();
  }

  async 신고하기두번선택(): Promise<void> {
    await this.신고하기.dblclick();
  }

  async 분류선택(이름: string): Promise<void> {
    await this.창.상자.getByText(이름, { exact: true }).click();
  }

  async 다음으로(): Promise<void> {
    const 앞제목 = await this.제목.innerText();
    await this.다음.click();
    await this.창.상자.getByRole('heading', { level: 1 }).filter({ hasNotText: 앞제목 }).waitFor();
  }

  async 추가정보단계까지(): Promise<void> {
    await this.분류선택('스팸입니다');
    await this.다음으로();
    await this.다음으로();
    await this.추가정보.waitFor();
  }

  전달칸(도메인: string): Locator {
    return this.창.상자.getByRole('checkbox', { name: `${도메인}에 전달` });
  }

  async 다른서버안내글(): Promise<string | null> {
    return (await this.창.글('이 계정은 다른 서버에 있습니다').allInnerTexts()).join(' ') || null;
  }

  async 추가정보입력(글: string): Promise<void> {
    await this.추가정보.fill(글);
  }
}
