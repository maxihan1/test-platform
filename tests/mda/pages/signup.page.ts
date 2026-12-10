import type { AppDriver } from '@platform/kit/app';
import { 두번누르기, 뜰때까지, 보이나, 사라질때까지, 요소안에서밀기, 요소위에그리기, type 요소안점, 칸비우기, 칸에적기 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from '../helpers/app.helper.js';
import { 부모안요소들읽기, 부모안클래스글자 } from '../helpers/locator.helper.js';
import { 제목줄 } from '../helpers/system.helper.js';
import { 개인정보화면 } from './privacy-policy.page.js';
import { 서버고르기화면 } from './server-pick.page.js';
import { 서버규칙화면 } from './server-rules.page.js';
import { 시작화면 } from './start.page.js';

export type 가입칸 = '이름' | '사용자명' | '이메일' | '암호' | '암호 확인';

const 칸id: Record<가입칸, string> = {
  이름: 'display_name',
  사용자명: 'username',
  이메일: 'email',
  암호: 'password',
  '암호 확인': 'password_confirm',
};

export class 계정만들기화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/fragment_wrap/계정 만들기';
  static readonly 제목 = 제목줄();
  static readonly 사용자명칸 = 앱id('username');
  static readonly 도메인 = 앱id('domain');
  static readonly 생년월일칸 = 앱id('bdate');
  static readonly 가입사유칸 = `android=new UiSelector().resourceId("${꾸러미}:id/reason_wrap").childSelector(new UiSelector().className("android.widget.EditText"))`;
  static readonly 스크롤영역 = 앱id('scroller');
  static readonly 다음버튼 = 앱id('btn_next');
  static readonly 상위메뉴버튼 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  칸주소(칸: 가입칸): string {
    return 앱id(칸id[칸]);
  }

  private async 칸오류글칸들(칸: 가입칸): Promise<{ 주소: string; 글: string }[]> {
    const 부모 = `${칸id[칸]}_wrap`;
    const 글칸들 = await 부모안요소들읽기(this.driver, 부모, 'android.widget.TextView');
    return 글칸들
      .filter((글칸) => 글칸.id === '' && 글칸.글.trim() !== '' && 글칸.글 !== 칸)
      .map((글칸) => ({ 주소: 부모안클래스글자(부모, 'android.widget.TextView', 글칸.글), 글: 글칸.글 }));
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 계정만들기화면.사용자명칸, 시간);
  }

  async 초대링크로열기(링크: string, 시간 = 20_000): Promise<void> {
    await new 시작화면(this.driver).다른서버고르기열기(시간);
    await new 서버고르기화면(this.driver).초대링크로규칙열기(링크, 시간);
    await new 서버규칙화면(this.driver).동의해서개인정보열기(시간);
    await new 개인정보화면(this.driver).동의해서가입열기(시간);
  }

  async 제목읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 계정만들기화면.제목, 10_000))) return '';
    return this.driver.$(계정만들기화면.제목).getText();
  }

  async 칸보이나(칸: 가입칸): Promise<boolean> {
    return 뜰때까지(this.driver, this.칸주소(칸), 10_000);
  }

  async 칸적기(칸: 가입칸, 값: string): Promise<void> {
    if (!(await 뜰때까지(this.driver, this.칸주소(칸), 10_000))) throw new Error(`[계정 만들기] 화면 [${칸}] 입력칸이 안 보인다`);
    await 칸에적기(await this.driver.$(this.칸주소(칸)).getElement(), 값);
  }

  async 칸비우기(칸: 가입칸): Promise<void> {
    await 칸비우기(await this.driver.$(this.칸주소(칸)).getElement());
  }

  async 칸누르기(칸: 가입칸): Promise<void> {
    if (!(await 뜰때까지(this.driver, this.칸주소(칸), 10_000))) throw new Error(`[계정 만들기] 화면 [${칸}] 입력칸이 안 보인다`);
    await this.driver.$(this.칸주소(칸)).click();
  }

  async 칸읽기(칸: 가입칸): Promise<string> {
    if (!(await 뜰때까지(this.driver, this.칸주소(칸), 10_000))) return '';
    return this.driver.$(this.칸주소(칸)).getText();
  }

  async 칸포커스됐나(칸: 가입칸): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, this.칸주소(칸), 10_000))) return false;
    return (await this.driver.$(this.칸주소(칸)).getAttribute('focused')) === 'true';
  }

  async 칸오류글들(칸: 가입칸): Promise<string[]> {
    return (await this.칸오류글칸들(칸)).map((칸글) => 칸글.글);
  }

  async 칸오류누르기(칸: 가입칸): Promise<boolean> {
    const 첫것 = (await this.칸오류글칸들(칸))[0];
    if (첫것 === undefined || !(await this.driver.$(첫것.주소).isExisting())) return false;
    await this.driver.$(첫것.주소).click();
    return true;
  }

  async 칸오류링크누르기(칸: 가입칸, 링크자리들: readonly 요소안점[], 시간 = 8_000): Promise<boolean> {
    for (const 자리 of 링크자리들) {
      const 첫것 = (await this.칸오류글칸들(칸))[0];
      if (첫것 === undefined) return false;
      await 요소위에그리기(this.driver, 첫것.주소, [자리]);
      if (await 사라질때까지(this.driver, 첫것.주소, 시간)) return true;
    }
    return false;
  }

  async 칸눌러적기(칸: 가입칸, 값: string): Promise<void> {
    await this.칸누르기(칸);
    await this.칸적기(칸, 값);
  }

  async 모두적기(값: Partial<Record<가입칸, string>>): Promise<void> {
    for (const [칸, 글] of Object.entries(값) as [가입칸, string][]) await this.칸적기(칸, 글);
  }

  async 도메인읽기(): Promise<string> {
    if (!(await 뜰때까지(this.driver, 계정만들기화면.도메인, 10_000))) return '';
    return this.driver.$(계정만들기화면.도메인).getText();
  }

  async 끝까지굴리기(횟수 = 3): Promise<void> {
    for (let i = 0; i < 횟수; i++) await 요소안에서밀기(this.driver, 계정만들기화면.스크롤영역, '위');
  }

  async 생년월일칸보이나(): Promise<boolean> {
    return 보이나(this.driver, 계정만들기화면.생년월일칸);
  }

  async 가입사유칸보이나(): Promise<boolean> {
    return 보이나(this.driver, 계정만들기화면.가입사유칸);
  }

  async 다음켜졌나(): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 계정만들기화면.다음버튼, 10_000))) throw new Error(`버튼 · 스위치가 안 보여 켜짐을 읽을 수 없다 — ${계정만들기화면.다음버튼}`);
    return (await this.driver.$(계정만들기화면.다음버튼).getAttribute('enabled')) === 'true';
  }

  async 다음누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 계정만들기화면.다음버튼, 10_000))) throw new Error('[계정 만들기] 화면 [다음] 버튼이 안 보인다');
    await this.driver.$(계정만들기화면.다음버튼).click();
  }

  async 다음두번누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 계정만들기화면.다음버튼, 10_000))) throw new Error('[계정 만들기] 화면 [다음] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(계정만들기화면.다음버튼).getElement());
  }

  async 상위메뉴누르기(): Promise<void> {
    await this.driver.$(계정만들기화면.상위메뉴버튼).click();
  }
}
