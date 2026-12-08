import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지, 될때까지, 보이나 } from '@platform/kit/parts';

import { 앱id, 누르기, 글읽기 } from '../helpers/app.helper.js';

export class QR화면 {
  static readonly 주소 = 'app:.MainActivity/org.joinmastodon.android:id/particle_animation_container';
  static readonly 코드 = 앱id('code_container');
  static readonly 공유버튼 = 앱id('share_btn');
  static readonly 저장버튼 = 앱id('save_btn');
  static readonly 저장글 = 앱id('save_text');
  static readonly 스캔버튼 = '~QR 코드 스캔';
  static readonly 위로 = '~상위 메뉴로 이동';

  constructor(private readonly driver: AppDriver) {}

  async 떴나(시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, QR화면.코드, 시간);
  }

  async 공유버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, QR화면.공유버튼, 시간);
  }

  async 저장버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, QR화면.저장버튼, 시간);
  }

  async 저장글읽기(): Promise<string> {
    return 글읽기(this.driver, QR화면.저장글);
  }

  async 저장누르기(): Promise<void> {
    const 이전 = await this.저장글읽기();
    await 누르기(this.driver, QR화면.저장버튼);
    await 될때까지(this.driver, async () => (await 보이나(this.driver, QR화면.저장글)) && (await this.driver.$(QR화면.저장글).getText()) !== 이전, 10_000);
  }

  async 스캔버튼보이나(시간 = 5_000): Promise<boolean> {
    return 뜰때까지(this.driver, QR화면.스캔버튼, 시간);
  }

  async 스캔누르기(): Promise<void> {
    await 누르기(this.driver, QR화면.스캔버튼);
  }

  async 닫기(): Promise<void> {
    await 누르기(this.driver, QR화면.위로);
  }
}
