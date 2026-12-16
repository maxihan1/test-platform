import type { AppDriver } from '@platform/kit/app';
import { 될때까지, 줄찾기 } from '@platform/kit/parts';

import { 꾸러미 } from './app.helper.js';

const 앞꾸러미에 = (driver: AppDriver, 낱말: string, 시간: number): Promise<boolean> =>
  될때까지(driver, async () => (await driver.getCurrentPackage()).includes(낱말), 시간);

export async function 사진선택기떴나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 앞꾸러미에(driver, 'photopicker', 시간);
}

export async function 파일선택기떴나(driver: AppDriver, 시간 = 15_000): Promise<boolean> {
  return 앞꾸러미에(driver, 'documentsui', 시간);
}

export async function 파일선택기에서고르기(driver: AppDriver, 이름: string, 시간 = 20_000): Promise<void> {
  if (!(await 파일선택기떴나(driver, 시간))) throw new Error('파일 선택기가 앞에 없다');
  const 줄 = await 줄찾기(driver, 이름, { 목록: 'dir_list' });
  await 줄.click();
  if (!(await 앞꾸러미에(driver, 꾸러미, 시간))) throw new Error(`"${이름}" 파일을 고른 뒤 앱으로 돌아오지 않았다`);
}
