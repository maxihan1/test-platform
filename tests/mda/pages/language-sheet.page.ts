import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

import { 글읽기, 꾸러미, 누르기 } from '../helpers/app.helper.js';
import { 부모안글자들, 부모안순서 } from '../helpers/locator.helper.js';

const 목록안 = (자식: string): string =>
  `android=new UiSelector().resourceId("android:id/custom").childSelector(${자식})`;
const 위줄자식 = 'new UiSelector().className("android.widget.LinearLayout").checkable(true)';
const 언어자식 = 'new UiSelector().className("android.widget.CheckedTextView")';

export interface 언어위줄 {
  이름: string;
  글: string;
  켜짐: boolean;
}

export class 언어선택창 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/title';
  static readonly 제목 = `android=new UiSelector().resourceId("android:id/topPanel").childSelector(new UiSelector().resourceId("${꾸러미}:id/title"))`;
  static readonly 전체언어들 = 목록안(언어자식);
  static readonly 취소버튼 = 'android=new UiSelector().resourceId("android:id/buttonPanel").childSelector(new UiSelector().className("android.widget.Button"))';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 10_000): Promise<boolean> {
    return 뜰때까지(this.driver, 언어선택창.전체언어들, 시간);
  }

  async 제목읽기(): Promise<string> {
    return 글읽기(this.driver, 언어선택창.제목);
  }

  async 위줄들읽기(): Promise<언어위줄[]> {
    if (!(await this.떴나())) return [];
    const 줄들: 언어위줄[] = [];
    for (let 번 = 0; 번 < 10; 번 += 1) {
      const 줄 = this.driver.$(부모안순서('android:id/custom', 위줄자식, 번));
      if (!(await 줄.isExisting())) break;
      const 이름칸 = 줄.$(`id=${꾸러미}:id/title`);
      const 글칸 = 줄.$(`id=${꾸러미}:id/text`);
      줄들.push({
        이름: (await 이름칸.isExisting()) ? await 이름칸.getText() : '',
        글: (await 글칸.isExisting()) ? await 글칸.getText() : '',
        켜짐: (await 줄.getAttribute('enabled')) === 'true',
      });
    }
    return 줄들;
  }

  async 위줄켜졌나(순서: number): Promise<boolean> {
    const 줄 = (await this.위줄들읽기())[순서 - 1];
    if (줄 === undefined) throw new Error(`언어 창 위쪽 ${String(순서)}번째 줄이 안 보여 켜짐을 읽을 수 없다`);
    return 줄.켜짐;
  }

  async 전체언어들읽기(): Promise<string[]> {
    if (!(await this.떴나())) return [];
    return 부모안글자들(this.driver, 'android:id/custom', 언어자식);
  }

  async 취소보이나(): Promise<boolean> {
    return 뜰때까지(this.driver, 언어선택창.취소버튼, 10_000);
  }

  async 취소버튼읽기(): Promise<string> {
    return 글읽기(this.driver, 언어선택창.취소버튼);
  }

  async 취소누르기(): Promise<void> {
    await 누르기(this.driver, 언어선택창.취소버튼);
  }
}
