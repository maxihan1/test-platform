import type { Locator, Page } from '@playwright/test';

import { 내비게이션, 창 } from '../components/nav.component.js';

export class 알림화면 {
  static readonly 주소 = '/notifications';

  readonly 메뉴: 내비게이션;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 구역: Locator;
  readonly 알림들: Locator;
  readonly 걸러진배너: Locator;
  readonly 걸러진아이콘: Locator;
  readonly 빈안내: Locator;
  readonly 권한배너: Locator;
  readonly 데스크탑알림활성화: Locator;
  readonly 설정버튼: Locator;
  readonly 알림비우기: Locator;
  readonly 조건설정제목: Locator;
  readonly 조건버튼들: Locator;
  readonly 선택지들: Locator;
  readonly 모든범주표시: Locator;
  readonly 빠른필터막대: Locator;
  readonly 로그인안내: Locator;
  readonly 확인창: 창;

  constructor(private readonly page: Page) {
    this.메뉴 = new 내비게이션(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '알림', level: 1 });
    this.구역 = this.본문.getByRole('region', { name: '알림' });
    this.알림들 = this.구역.getByRole('article');
    this.걸러진배너 = this.구역.getByRole('link', { name: /^걸러진 알림/ });
    this.걸러진아이콘 = this.본문.getByRole('link', { name: '걸러진 알림', exact: true }).or(this.본문.getByRole('button', { name: '걸러진 알림', exact: true })).first();
    this.빈안내 = this.본문.getByText('아직 알림이 없습니다. 다른 사람들이 당신에게 반응했을 때, 여기에서 볼 수 있습니다.').first();
    this.권한배너 = this.본문.getByText('아무것도 놓치지 마세요').first();
    this.데스크탑알림활성화 = this.본문.getByRole('button', { name: '데스크탑 알림 활성화' });
    this.설정버튼 = this.본문.getByRole('button', { name: /^설정 (보이기|숨기기)$/ });
    this.알림비우기 = this.본문.getByRole('button', { name: '알림 비우기' });
    this.조건설정제목 = this.본문.getByRole('heading', { name: '알림 조건 설정' });
    this.조건버튼들 = this.본문.getByRole('button', { name: / (허용|필터|무시)$/ });
    this.선택지들 = page.getByRole('listbox').getByRole('option');
    this.모든범주표시 = this.본문.getByRole('checkbox', { name: '모든 범주 표시' });
    this.빠른필터막대 = this.본문.getByRole('group', { name: '빠른 필터 막대' });
    this.로그인안내 = page.getByText('이 정보에 접근하려면 로그인을 해야 합니다.').first();
    this.확인창 = new 창(page);
  }

  빠른필터(이름: string): Locator {
    return this.구역.getByRole('button', { name: 이름, exact: true });
  }

  알림(글: string | RegExp): Locator {
    return this.알림들.filter({ hasText: 글 }).first();
  }

  알림제목(글: string | RegExp): Locator {
    return this.알림들.getByRole('heading', { name: 글 }).first();
  }

  열설정항목(이름: string): Locator {
    return this.본문.getByRole('checkbox', { name: 이름, exact: true }).first();
  }

  조건버튼(조건: string): Locator {
    return this.본문.getByRole('button', { name: new RegExp(`^${조건} (허용|필터|무시)$`) });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  주소경로(): string {
    return new URL(this.page.url()).pathname;
  }

  async 열기(): Promise<void> {
    await this.page.goto(알림화면.주소);
    await this.제목.waitFor();
    await this.알림들.first().or(this.빈안내).waitFor();
  }

  async 비로그인열기(): Promise<void> {
    await this.page.goto(알림화면.주소);
    await this.메뉴.그려질때까지();
  }

  async 설정열기(): Promise<void> {
    await this.설정버튼.click();
    await this.알림비우기.waitFor();
  }

  async 조건선택지열기(조건: string): Promise<void> {
    await this.조건버튼(조건).click();
    await this.선택지들.first().waitFor();
  }

  알림버튼(글: string | RegExp, 이름: string | RegExp): Locator {
    return this.알림(글).getByRole('button', { name: 이름 }).first();
  }

  알림글(글: string | RegExp, 문구: string | RegExp): Locator {
    return this.알림(글).getByText(문구).first();
  }

  async 알림선택(글: string | RegExp): Promise<void> {
    await this.알림(글).getByText(글).first().click();
  }

  async 걸러진배너선택(): Promise<void> {
    await this.걸러진배너.click();
  }

  async 조건선택(조건: string, 선택지: string): Promise<void> {
    await this.조건선택지열기(조건);
    const 응답 = this.page.waitForResponse((r) => r.request().method() !== 'GET' && new URL(r.url()).pathname.endsWith('/notifications/policy'));
    await this.선택지들.filter({ hasText: 선택지 }).first().click();
    if (선택지 === '무시') await this.확인창.버튼(/무시/).click();
    await 응답;
  }

  async 모든범주표시켜기(): Promise<void> {
    await this.모든범주표시.check();
  }

  async 알림비우기선택(): Promise<void> {
    await this.알림비우기.click();
  }

  async 알림나올때까지다시열기(): Promise<void> {
    await this.page.reload();
    await this.제목.waitFor();
    await this.알림들.first().or(this.빈안내).waitFor();
  }

  async 선택지이름들(): Promise<string> {
    return (await this.선택지들.allInnerTexts()).map((글) => 글.split('\n')[0]?.trim() ?? '').join(', ');
  }

  async 선택지닫기(): Promise<void> {
    await this.page.keyboard.press('Escape');
    await this.선택지들.first().waitFor({ state: 'detached' });
  }
}
