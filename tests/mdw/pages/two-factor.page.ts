import type { Dialog, Locator, Page } from '@playwright/test';

import { 설정메뉴 } from '../components/settings.component.js';
import { 화면바뀔때까지 } from '../helpers/wait.helper.js';

export class 이단계인증화면 {
  static readonly 주소 = '/settings/otp_authentication';
  static readonly 방법주소 = '/settings/two_factor_authentication_methods';

  readonly 안내: 설정메뉴;
  readonly 본문: Locator;
  readonly 제목: Locator;
  readonly 설정: Locator;
  readonly 보안확인칸: Locator;
  readonly 계속: Locator;
  readonly QR코드: Locator;
  readonly 수동코드안내: Locator;
  readonly 코드칸: Locator;
  readonly 활성화: Locator;
  readonly 비활성화: Locator;
  readonly 복구코드들: Locator;
  readonly 복구코드생성: Locator;

  constructor(private readonly page: Page) {
    this.안내 = new 설정메뉴(page);
    this.본문 = page.getByRole('main');
    this.제목 = this.본문.getByRole('heading', { name: '2단계 인증', level: 1 });
    this.설정 = this.본문.getByRole('link', { name: '설정' });
    this.보안확인칸 = this.본문.getByRole('textbox', { name: '계속하려면 암호를 확인하세요' });
    this.계속 = this.본문.getByRole('button', { name: '계속' });
    this.QR코드 = this.본문.getByRole('img').first();
    this.수동코드안내 = this.본문.getByText('QR 코드를 스캔할 수 없어 수동으로 등록을 원하시는 경우');
    this.코드칸 = this.본문.getByRole('textbox', { name: '이중 인증 코드' });
    this.활성화 = this.본문.getByRole('button', { name: '활성화' });
    this.비활성화 = this.본문.getByRole('link', { name: '비활성화' });
    this.복구코드들 = this.본문.getByRole('listitem');
    this.복구코드생성 = this.본문.getByRole('link', { name: '복구 코드 생성' });
  }

  문구(글: string): Locator {
    return this.본문.getByText(글).first();
  }

  async 열기(): Promise<void> {
    await this.page.goto(이단계인증화면.주소);
    await this.제목.or(this.보안확인칸).first().waitFor();
  }

  async 방법화면열기(): Promise<void> {
    await this.page.goto(이단계인증화면.방법주소);
    await this.제목.or(this.보안확인칸).first().waitFor();
  }

  async 보안확인(암호: string | undefined): Promise<void> {
    if (!(await this.보안확인칸.isVisible())) return;
    if (!암호) throw new Error('보안 확인에 쓸 암호가 비었다');
    await this.보안확인칸.fill(암호);
    await 화면바뀔때까지(this.page, async () => {
      await this.계속.click();
    });
  }

  async 설정누르기(암호: string | undefined): Promise<void> {
    await this.설정.click();
    await this.코드칸.or(this.보안확인칸).first().waitFor();
    await this.보안확인(암호);
    await this.코드칸.waitFor();
  }

  async 비밀읽기(): Promise<string> {
    const 비밀 = /((?:[A-Z2-7]{4} ){5,}[A-Z2-7]{1,4})/.exec(await this.본문.innerText())?.[1];
    if (!비밀) throw new Error('2단계 인증 화면에서 비밀 코드를 못 읽었다');
    return 비밀;
  }

  async 활성화누르기(코드: string): Promise<void> {
    await this.코드칸.fill(코드);
    await 화면바뀔때까지(this.page, async () => {
      await this.활성화.click();
    });
    await this.제목.waitFor();
  }

  async 비활성화누르기(암호: string | undefined): Promise<void> {
    const 수락 = (창: Dialog): void => void 창.accept();
    this.page.once('dialog', 수락);
    await this.비활성화.click();
    await this.설정.or(this.보안확인칸).first().waitFor();
    await this.보안확인(암호);
    await this.설정.waitFor();
    this.page.off('dialog', 수락);
  }

  async 복구코드생성누르기(암호: string | undefined): Promise<string[]> {
    this.page.once('dialog', (창) => void 창.accept());
    await this.복구코드생성.click();
    await this.복구코드들.first().or(this.보안확인칸).first().waitFor();
    await this.보안확인(암호);
    await this.복구코드들.first().waitFor();
    return (await this.복구코드들.allInnerTexts()).map((글) => 글.trim());
  }

  알림(글: string): Locator {
    return this.page.getByText(글).first();
  }
}
