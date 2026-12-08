import type { AppDriver } from '@platform/kit/app';
import { 권한창답하기, 뜰때까지, 먼저뜨는것, 앱비우기, 움직이는화면에서 } from '@platform/kit/parts';

import { 꾸러미, 앱id } from './app.helper.js';

const 홈탭 = '~홈 타임라인';
const 시작버튼 = 앱id('btn_get_started');
const 권한창꾸러미 = /permissioncontroller|packageinstaller/;

async function 앞화면한겹닫기(driver: AppDriver): Promise<void> {
  const 앞 = await driver.getCurrentPackage();
  if (앞 === 꾸러미) await driver.back();
  else if (!권한창꾸러미.test(앞)) await driver.activateApp(꾸러미);
}

export async function 홈에들어가기(driver: AppDriver, 시간 = 45_000): Promise<void> {
  const 끝 = Date.now() + 시간;
  let 닫음 = 0;
  for (let 번 = 0; Date.now() < 끝; 번 += 1) {
    const 뜬것 = await 먼저뜨는것(driver, { 홈: 홈탭, 시작: 시작버튼 }, 4_000);
    if (뜬것 === '시작') throw new Error('로그인된 채 켜기가 안 먹어 시작 화면이 떴다 — 앱 밖(Chrome) 웹 로그인은 하지 않는다');
    if (뜬것 === '홈') {
      await driver.$(홈탭).click();
      if (await 뜰때까지(driver, 앱id('fab'), 15_000)) return;
    }
    await 권한창답하기(driver, '허용', 2_000);
    if (뜬것 === undefined && 번 > 0 && 닫음 < 6) {
      await 앞화면한겹닫기(driver);
      닫음 += 1;
    }
  }
  throw new Error(`홈 타임라인이 ${String(시간)}ms 안에 안 떴다`);
}

export async function 시작화면열기(driver: AppDriver): Promise<void> {
  await 앱비우기(driver);
  const 떴다 = await 움직이는화면에서(driver, async () => 뜰때까지(driver, 시작버튼, 30_000));
  if (!떴다) throw new Error('앱 데이터를 비운 뒤 시작 화면 [다른 서버 선택하기] 버튼이 30초 안에 안 떴다');
}
