import type { AppDriver } from '@platform/kit/app';
import { 뜰때까지 } from '@platform/kit/parts';

export type 탭이름 = '홈' | '검색' | '알림' | '프로필';

const 탭주소: Record<탭이름, string> = {
  홈: '~홈 타임라인',
  검색: '~검색',
  알림: '~알림',
  프로필: '~내 프로필',
};

export class 하단탭 {
  constructor(private readonly driver: AppDriver) {}

  주소(탭: 탭이름): string {
    return 탭주소[탭];
  }

  async 보이나(탭: 탭이름, 시간 = 15_000): Promise<boolean> {
    return 뜰때까지(this.driver, 탭주소[탭], 시간);
  }

  async 누르기(탭: 탭이름): Promise<void> {
    if (!(await 뜰때까지(this.driver, 탭주소[탭], 15_000))) throw new Error(`하단 [${탭}] 탭이 안 보인다`);
    await this.driver.$(탭주소[탭]).click();
  }

  async 선택됐나(탭: 탭이름): Promise<boolean> {
    if (!(await 뜰때까지(this.driver, 탭주소[탭], 15_000))) return false;
    return (await this.driver.$(탭주소[탭]).getAttribute('selected')) === 'true';
  }
}
