// 디바이스 실행이 띄운 Playwright 의 모든 프로세스에 먼저 실려, PLATFORM_APP 을 읽는 순간의 링크 파일 값을 준다 (도메인/작성 §3.6 "링크 갈아 끼우기")
// kit 은 세션을 열 때마다 process.env.PLATFORM_APP 을 읽는다. 링크는 1~2시간이면 만료되는데 한 실행이 그보다 길 수 있어, 띄울 때 넘긴 값을 실행 내내 쓰면 도중에 403 이 난다(MDA #16153)
import { readFileSync } from 'node:fs';

const 파일 = process.env.AUTHORING_APP_FILE;

function 파일링크() {
  try {
    return readFileSync(파일, 'utf8').trim();
  } catch {
    // 파일이 없거나 읽을 수 없으면 띄울 때 받은 값을 쓴다 (§3.6 "파일이 없으면 PLATFORM_APP")
    return '';
  }
}

if (파일) {
  // ponytail: get · set 만 가로챈다. getOwnPropertyDescriptor 로 env 를 복사하는 라이브러리는 시작 값을 본다. kit · Playwright · child_process 는 get 을 거친다
  process.env = new Proxy(process.env, {
    get: (원래, 키) => (키 === 'PLATFORM_APP' && 파일링크()) || Reflect.get(원래, 키),
    // 기본 set 은 proxy 를 받는 쪽으로 넘겨 defineProperty 로 바뀌는데, process.env 는 그 형태를 거절한다(npm · npx 가 값을 쓰다 죽는다)
    set: (원래, 키, 값) => Reflect.set(원래, 키, 값),
  });
}
