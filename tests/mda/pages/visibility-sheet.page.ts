import type { AppDriver } from '@platform/kit/app';
import { 글자들, 뜰때까지 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르기, 앱id } from '../helpers/app.helper.js';
import { 부모안글자들 } from '../helpers/locator.helper.js';

const 아래 = (부모: string, 자식: string): string =>
  `android=new UiSelector().resourceId("${꾸러미}:id/${부모}").childSelector(${자식})`;
const 뜬항목 = (글: string): string => `android=new UiSelector().className("android.widget.TextView").text(${JSON.stringify(글)})`;

export class 공개범위시트 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/visibility_spinner_wrap';
  static readonly 공개범위칸 = 앱id('visibility_spinner');
  static readonly 인용범위칸 = 앱id('quote_policy_spinner');
  static readonly 제목 = 'android=new UiSelector().resourceId("android:id/content").childSelector(new UiSelector().className("android.widget.TextView").instance(0))';
  static readonly 위설명 = 앱id('subtitle');
  static readonly 공개범위값 = 아래('visibility_spinner', 'new UiSelector().resourceId("android:id/text1")');
  static readonly 인용범위값 = 아래('quote_policy_spinner', 'new UiSelector().resourceId("android:id/text1")');
  static readonly 공개범위항목들 = 앱id('title');
  static readonly 공개범위설명들 = 앱id('subtitle');
  static readonly 인용범위항목들 = 'id=android:id/text1';
  static readonly 저장버튼 = 앱id('save');
  static readonly 취소버튼 = 앱id('cancel');

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 공개범위시트.공개범위칸, 시간);
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 공개범위시트.제목);
  }

  async 위설명읽기(): Promise<string> {
    return 글읽기(this.driver, 공개범위시트.위설명);
  }

  async 공개범위읽기(): Promise<string> {
    return 글읽기(this.driver, 공개범위시트.공개범위값);
  }

  async 인용범위읽기(): Promise<string> {
    return 글읽기(this.driver, 공개범위시트.인용범위값);
  }

  async 인용칸글들읽기(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 부모안글자들(this.driver, 'quote_policy_spinner_wrap', 'new UiSelector().className("android.widget.TextView")');
  }

  async 인용범위켜졌나(): Promise<boolean> {
    if (!(await this.떴나())) return false;
    return (await this.driver.$(공개범위시트.인용범위칸).getAttribute('enabled')) === 'true';
  }

  async 공개범위목록열기(): Promise<void> {
    await 누르기(this.driver, 공개범위시트.공개범위칸);
    if (!(await 뜰때까지(this.driver, 공개범위시트.공개범위항목들, 10_000))) throw new Error('공개 범위 목록이 안 떴다');
  }

  async 공개범위항목들읽기(): Promise<{ 이름: string; 설명: string }[]> {
    const 이름들 = await 글자들(this.driver, 공개범위시트.공개범위항목들);
    const 설명들 = await 글자들(this.driver, 공개범위시트.공개범위설명들);
    return 이름들.map((이름, 순서) => ({ 이름, 설명: 설명들[순서] ?? '' }));
  }

  async 목록닫기(): Promise<void> {
    await this.driver.back();
    if (!(await this.떴나())) throw new Error('목록을 닫은 뒤 [공개 범위 및 상호작용] 시트가 안 보인다');
  }

  async 공개범위고르기(이름: string): Promise<void> {
    await this.공개범위목록열기();
    await 누르기(this.driver, 뜬항목(이름));
    if (!(await this.떴나())) throw new Error(`공개 범위 "${이름}"을 고른 뒤 시트가 안 보인다`);
  }

  async 인용범위목록열기(): Promise<void> {
    await 누르기(this.driver, 공개범위시트.인용범위칸);
    if (!(await 뜰때까지(this.driver, 공개범위시트.인용범위항목들, 10_000))) throw new Error('인용 가능한 사용자 목록이 안 떴다');
  }

  async 인용범위항목들읽기(): Promise<string[]> {
    return 글자들(this.driver, 공개범위시트.인용범위항목들);
  }

  async 인용범위고르기(이름: string): Promise<void> {
    await this.인용범위목록열기();
    await 누르기(this.driver, 뜬항목(이름));
    if (!(await this.떴나())) throw new Error(`인용 가능한 사용자 "${이름}"을 고른 뒤 시트가 안 보인다`);
  }

  async 저장보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 공개범위시트.저장버튼, 10_000);
  }

  async 취소보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 공개범위시트.취소버튼, 10_000);
  }

  async 저장누르기(): Promise<void> {
    await 누르기(this.driver, 공개범위시트.저장버튼);
  }

  async 취소누르기(): Promise<void> {
    await 누르기(this.driver, 공개범위시트.취소버튼);
  }
}
