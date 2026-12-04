// 디바이스 실행이 띄운 Playwright 의 모든 프로세스에 먼저 실려, PLATFORM_APP 을 읽는 순간의 링크 파일 값을 준다 (도메인/작성 §3.6 "링크 갈아 끼우기")
// kit 은 세션을 열 때마다 process.env.PLATFORM_APP 을 읽는다. 링크는 1~2시간이면 만료되는데 한 실행이 그보다 길 수 있어, 띄울 때 넘긴 값을 실행 내내 쓰면 도중에 403 이 난다(MDA #16153)
import { existsSync, readFileSync } from 'node:fs';

const 파일 = process.env.AUTHORING_APP_FILE;
if (파일) {
  process.env = new Proxy(process.env, {
    get(원래, 키) {
      // 에이전트는 새 이름에 쓰고 이름을 바꿔 갱신한다. 빈 파일을 읽을 일이 없다
      const 링크 = 키 === 'PLATFORM_APP' && existsSync(파일) ? readFileSync(파일, 'utf8').trim() : '';
      return 링크 || Reflect.get(원래, 키);
    },
    // 기본 set 은 proxy 를 받는 쪽으로 넘겨 defineProperty 로 바뀌는데, process.env 는 그 형태를 거절한다(npm · npx 가 값을 쓰다 죽는다)
    set: (원래, 키, 값) => Reflect.set(원래, 키, 값),
  });
}
