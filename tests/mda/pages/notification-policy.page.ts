import type { AppDriver } from '@platform/kit/app';
import { 두번누르기, 뜰때까지, 사라질때까지, 요소안에서밀기 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르기 } from '../helpers/app.helper.js';
import { 부모안글자들, 부모안순서 } from '../helpers/locator.helper.js';

const 창id = 'android:id/custom';
const 창안 = (자식: string): string => `android=new UiSelector().resourceId("${창id}").childSelector(${자식})`;
const 조건제목자식 = `new UiSelector().resourceId("${꾸러미}:id/title")`;

export class 알림제외조건창 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/title';
  static readonly 창 = 'id=android:id/custom';
  static readonly 제목 = `android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 조건제목들 = 창안(`new UiSelector().resourceId("${꾸러미}:id/title")`);
  static readonly 조건부제들 = 창안(`new UiSelector().resourceId("${꾸러미}:id/subtitle")`);
  static readonly 창글들 = 창안('new UiSelector().className("android.widget.TextView")');
  static readonly 저장버튼 = 'id=android:id/button1';

  constructor(private readonly driver: AppDriver) {}

  static 조건(이름: string): string {
    return 창안(`new UiSelector().resourceId("${꾸러미}:id/title").text(${JSON.stringify(이름)})`);
  }

  async 떴나(시간 = 15_000): Promise<boolean> {
    return (await 뜰때까지(this.driver, 알림제외조건창.조건부제들, 시간)) && 뜰때까지(this.driver, 알림제외조건창.저장버튼, 5_000);
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 알림제외조건창.제목);
  }

  async 조건제목들(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 부모안글자들(this.driver, 창id, 조건제목자식);
  }

  async 조건부제들(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 부모안글자들(this.driver, 창id, `new UiSelector().resourceId("${꾸러미}:id/subtitle")`);
  }

  async 창글자들(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 부모안글자들(this.driver, 창id, 'new UiSelector().className("android.widget.TextView")');
  }

  async 조건보이나(이름: string, 시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 알림제외조건창.조건(이름), 시간);
  }

  async 조건누르기(이름: string): Promise<void> {
    await 누르기(this.driver, 알림제외조건창.조건(이름), 10_000);
  }

  async 체크됐나(이름: string): Promise<boolean> {
    if (!(await this.조건보이나(이름, 10_000))) throw new Error(`[${이름}] 조건이 창에 안 보인다`);
    const 번 = (await 부모안글자들(this.driver, 창id, 조건제목자식)).indexOf(이름);
    if (번 < 0) throw new Error(`[${이름}] 조건 제목을 창 안에서 못 읽었다`);
    const 줄 = 부모안순서(창id, 'new UiSelector().checkable(true)', 번);
    if (!(await 뜰때까지(this.driver, 줄, 3_000))) throw new Error(`[${이름}] 조건 줄(${String(번)}번째 checkable)을 못 찾았다`);
    return (await this.driver.$(줄).getAttribute('checked')) === 'true';
  }

  async 아래로굴리기(횟수 = 3): Promise<void> {
    for (let 번 = 0; 번 < 횟수; 번 += 1) await 요소안에서밀기(this.driver, 알림제외조건창.창, '위');
  }

  async 위로굴리기(횟수 = 3): Promise<void> {
    for (let 번 = 0; 번 < 횟수; 번 += 1) await 요소안에서밀기(this.driver, 알림제외조건창.창, '아래');
  }

  async 저장버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, 알림제외조건창.저장버튼, 시간);
  }

  async 저장누르기(): Promise<void> {
    await 누르기(this.driver, 알림제외조건창.저장버튼);
    await 사라질때까지(this.driver, 알림제외조건창.창, 15_000);
  }

  async 저장두번누르기(): Promise<void> {
    if (!(await 뜰때까지(this.driver, 알림제외조건창.저장버튼, 10_000))) throw new Error('[알림 제외 조건...] 창 [저장] 버튼이 안 보인다');
    await 두번누르기(await this.driver.$(알림제외조건창.저장버튼).getElement());
  }

  async 닫혔나(시간 = 15_000): Promise<boolean> {
    return 사라질때까지(this.driver, 알림제외조건창.창, 시간);
  }
}
