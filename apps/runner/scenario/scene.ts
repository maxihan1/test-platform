// E2E 실행의 장면 자리 하나 — 웹 단계는 그 탭에, 앱 · 게임 단계는 폰(Appium)에 장면을 걸고 단계가 바뀌면 앞 것을 끈다 (SPEC 도메인/러너 §5.2 「테스트 모드 — 실시간 장면」)

import { 장면걸기, 폰장면걸기, type 장면, type 탭장면, type 폰찍개 } from '@platform/kit/scenario';
import type { Page } from '@playwright/test';

// 첫 탭은 러너가 준 경로 그대로, 그다음 탭은 phone-video-2.webm … 이다. 러너가 farm 의 video-N.webm 으로 옮긴다 (src/realPhone.ts 폰증적을둔다)
export const 영상번호경로 = (영상: string, 번호: number): string => (번호 === 1 ? 영상 : 영상.replace(/\.webm$/, `-${String(번호)}.webm`));

/**
 * 영상은 정식 실행에 러너가 준 첫 탭 경로다(아니면 빈 값). 탭이 바뀌면 다음 번호로 이어 찍는다. screencast 는 탭마다 하나다
 * (러너 §5.2 "데스크톱 웹 · 에뮬레이션 모바일 웹 실패 영상")
 */
export function 장면자리(영상 = '') {
  // 실제 폰 Chrome 첫 탭 — 창을 열 때 증거 영상과 장면을 한 호출로 이미 걸었다(realPhone.ts 폰창을연다). screencast 는 탭마다 하나라 다시 안 건다
  let 건탭: Page | undefined;
  let 탭: Page | undefined;
  let 지금: 장면 | undefined;
  let 웹: 탭장면 | undefined;
  let 폰중 = false;
  let 영상수 = 0;
  const 끄기 = async (): Promise<void> => {
    const 앞 = 지금;
    지금 = undefined;
    웹 = undefined;
    탭 = undefined;
    폰중 = false;
    await 앞?.끄기();
  };
  return {
    끄기,
    // 창을 닫기 전에 웹 탭의 영상을 마무리한다. 장면 파일은 남긴다. 러너가 실행 끝에 지운다(끄기는 파일까지 지운다)
    async 멈추기(): Promise<void> {
      const 앞 = 웹;
      if (앞 === undefined) return;
      지금 = undefined;
      웹 = undefined;
      탭 = undefined;
      await 앞.멈추기();
    },
    이미건탭(p: Page): void {
      건탭 = p;
      // 첫 탭이 첫 영상 번호를 썼다
      if (영상 !== '') 영상수 = 1;
    },
    // 탭이 바뀌면 새 탭에 다시 건다
    async 탭에(새탭: Page): Promise<void> {
      if (탭 === 새탭) return;
      await 끄기();
      if (새탭 === 건탭) return;
      웹 = await 장면걸기(새탭, undefined, 영상 === '' ? undefined : 영상번호경로(영상, ++영상수));
      지금 = 웹;
      탭 = 새탭;
    },
    // 거는 사이 단계가 닫혔으면(한도에 걸려 끊김) 건 것을 바로 끈다 — 아무도 안 끄는 찍기가 시나리오 끝까지 남지 않게.
    // 정식 실행도 찍는다 — Appium 찍기가 그 단계 명령을 잠깐 세우지만 2026-11-11 사용자가 정식 실행에도 폰 화면을 보이게 했다 (SPEC 도메인/실행 §3.2)
    async 폰에(driver: 폰찍개, 닫혔나: () => boolean): Promise<void> {
      if (폰중 || 닫혔나()) return;
      폰중 = true;
      const 건 = await 폰장면걸기(driver);
      if (!폰중 || 닫혔나()) {
        await 건?.끄기();
        return;
      }
      지금 = 건;
    },
  };
}
