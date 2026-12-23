# 앱 화면 · 눌러 가며 읽기 · appium-cli (§5)

> app.md 의 이 절을 옮겨 온 파일이다. 글은 그대로 옮겼다(2026-12-06 · app.md 가 약 5만 자라 필요한 절만 열게 나눴다). 색인과 §1 은 [app.md](app.md). 절 번호(§2 ~ §7)는 원래 번호 그대로다.
> 옮긴 글의 "위" · "아래" · "§N" 이 가리키는 절은 다른 `app-*.md` 에 있을 수 있다. 절 번호로 [app.md](app.md) 색인에서 찾는다.

---

## 5. 눌러 가며 읽기 — appium-cli

절에 `npx appium-cli` 줄이 있으면 디바이스 팜 폰에서 앱을 직접 눌러 가며 로그인 뒤 화면 같은 다른 화면을 읽을 수 있다. 웹의 `playwright-cli` 와 같은 루프다. 명령 전체는 `node_modules/appium-cli/skill/SKILL.md` 다.

```bash
npx appium-cli hold --minutes 30                 # 빈 폰 하나를 잡는다 — --udid 를 주지 않는다
npx appium-cli -s=probe open --udid "$(cat .appium-cli/held)" --app "$(cat "$AUTHORING_APP_FILE" 2>/dev/null || printf %s "$PLATFORM_APP")" --cap appium:disableIdLocatorAutocompletion=true   # 잡은 그 폰에서 앱을 띄우고 첫 화면을 파일로 — --app 은 늘 링크 파일에서 읽는다(아래), --url 은 주지 않는다(환경값이 있다). --cap 은 케이스 실행(kit)과 같은 id 찾기 설정이다
npx appium-cli -s=probe find --regex "로그인|가입"
npx appium-cli -s=probe tap '~로그인'             # Ran: await driver.$('~로그인').click() + 새 화면 경로
npx appium-cli -s=probe fill e5 "${TARGET_LOGIN_ID:-$(node -p 'JSON.parse(process.env.PLATFORM_ACCOUNTS || "[]").find((a) => a.role === "일반 회원")?.loginId ?? ""')}"
npx appium-cli -s=probe generate-locator e8
npx appium-cli -s=probe long-press '~상품 카드'    # 길게 누르기 → Ran: await 길게누르기(driver, '~상품 카드'). 두 번 누르기는 double-tap
npx appium-cli -s=probe swipe-in '~추천 상품' left  # 그 요소 안에서만 민다(up · down · left · right) → Ran: await 요소안에서밀기(driver, '~추천 상품', '왼쪽')
npx appium-cli -s=probe drag e7 e9                # 앞 요소를 뒤 요소 가운데로 끈다 → Ran: await 끌어놓기(driver, '<집을>', '<놓을>')
npx appium-cli -s=probe pinch-open '~지도'         # 두 손가락 벌리기(pinch-close 는 오므리기) → Ran: await 벌리기(driver, '~지도')
npx appium-cli -s=probe draw '~서명 칸' 10,50 50,30 90,60  # 칸 안 %(0~100) 자리를 이어 긋는다(점 하나면 누르기) → Ran: await 요소위에그리기(driver, '~서명 칸', [[10, 50], [50, 30], [90, 60]])
npx appium-cli -s=probe tap-xy 540 1200           # 좌표 누르기 — 눌러 보기만. Ran 줄은 주석뿐이라 케이스에 못 옮긴다
npx appium-cli -s=probe exec 'mobile: getNotifications'  # 읽기만 하는 Appium 명령 — 살펴보기 전용. Ran 줄은 주석뿐이라 케이스에 못 옮긴다
npx appium-cli -s=probe clear '~검색'             # 칸을 비운다 → Ran: await 칸비우기(await driver.$('~검색').getElement())
npx appium-cli -s=probe press home                # 폰 키(home · recent · delete · tab · paste) → Ran: await 키누르기(driver, '홈')
npx appium-cli -s=probe type 123456               # 포커스 칸에 키를 하나씩(첫 칸을 먼저 tap) → Ran: await 포커스칸에치기(driver, '123456')
npx appium-cli -s=probe clipboard                 # 클립보드 읽기(write <글> 은 쓰기) → Ran: await 클립보드읽기(driver) · Clipboard: 「글」
npx appium-cli -s=probe background 5              # 앱을 5초 뒤로 보냈다 돌아온다 → Ran: await 뒤로보냈다오기(driver, 5)
npx appium-cli -s=probe deeplink 'shop://item/7'  # 딥 링크로 시험 대상 앱의 그 화면 → Ran: await 딥링크열기(driver, 'shop://item/7')
npx appium-cli -s=probe screen-off-on             # 화면을 껐다 켠다 → Ran: await 화면껐다켜기(driver)
npx appium-cli -s=probe reinstall                 # 시험 대상 앱을 지우고 다시 깐다 → Ran: await 앱다시깔기(driver)
npx appium-cli -s=probe wait '~주문 완료'          # 뜰 때까지(--gone 은 사라질 때까지 · --text "글자" · --timeout ms). 못 뜨면 종료 코드 1
npx appium-cli -s=probe toast                     # 지금부터 뜨는 토스트 · 스낵바 글. 못 보면 종료 코드 1
npx appium-cli -s=probe count 'android=new UiSelector().resourceId("com.shop:id/tags").childSelector(new UiSelector().text("할인"))'   # Count: 1 — 하나만 맞는다 + 맞은 자리의 ref (§2)
npx appium-cli -s=probe wait-any '~로그인' 'id=com.shop:id/home'   # 먼저 보이는 것 → Ran: await 먼저뜨는것(driver, { … }) · Found: … 못 뜨면 종료 코드 1
npx appium-cli -s=probe visible '~쿠폰 배너'        # 기다리지 않고 지금 보이나 → Ran: await 보이나(driver, '~쿠폰 배너')
npx appium-cli -s=probe scroll-to '리뷰'           # 굴려야 보이는 요소 → Ran: await 스크롤해서찾기(driver, '리뷰')
npx appium-cli -s=probe info                      # 앱이 떠 있나 · 지금 화면 · 키보드 · 폰 기종 · 배터리
npx appium-cli -s=probe contexts                  # 앱 안 웹 화면(웹뷰) 맥락 — WEBVIEW_… 가 없으면 웹뷰 디버깅을 안 켠 빌드다(§2)
npx appium-cli -s=probe context WEBVIEW_com.shop  # 웹 맥락으로 — 웹 화면 줄은 [ref=wN]
npx appium-cli -s=probe generate-locator w3       # driver.$('aria/구매하기') — §2 웹뷰 순서로 그 요소 하나만 맞는 주소. tap · fill · wait · visible · count 도 웹 맥락에서 돈다
npx appium-cli -s=probe context NATIVE_APP        # 네이티브로 돌아온다
npx appium-cli -s=probe permission                # 시험 대상 앱이 요청한 권한마다 줌 · 안 줌
npx appium-cli -s=probe permission revoke ACCESS_FINE_LOCATION   # 창 없이 뺀다(grant 는 준다) → Ran: // … 권한상태에서(driver, { 뺀다: […] }, …) · Was: · 되돌릴 명령
npx appium-cli -s=probe phone                     # 폰 상태 — 방향 · 와이파이 · 모바일 데이터 · 어두운 화면 · 글자 크기 · 시각
npx appium-cli -s=probe phone network off         # 끊는다(rotate landscape · location 37.56 126.97 · dark on · font 1.3 도) → Ran: // … 폰상태에서(driver, { … }, …) · Was: · 되돌릴 명령
npx appium-cli -s=probe file push 사진             # 사진첩에 qa- 이름으로 넣는다(영상 · 파일 · --size <바이트> 도) → Ran: const 파일 = await 폰에파일넣기(driver, '사진') · 지울 명령
npx appium-cli -s=probe file ls /sdcard/Download receipt.pdf   # 앱이 받은 파일이 있나(이름을 빼면 폴더 목록) → Ran: await 폰파일있나(driver, '/sdcard/Download', 'receipt.pdf')
npx appium-cli -s=probe notifications             # 알림 창을 내린다 → Ran: await 알림창열기(driver). 푸시는 tap, 닫기는 back
npx appium-cli -s=probe app front                 # 다른 앱 · 시스템 화면에서 시험 대상 앱으로 → Ran: await driver.activateApp('com.shop')
npx appium-cli -s=probe close
npx appium-cli release                           # 놓아야 팜이 깐 앱 · 앱 데이터를 지우고 정식 실행이 폰을 잡는다 — 언제 부르나는 아래 「폰은 언제 놓나」(Android 앱 작성은 부르지 않는다)
```

- 길게 누르기 · 두 번 누르기 · 기다리기 · 토스트. `Ran:` 줄은 `tap` 과 같이 케이스에 옮긴다. `Ran: // 주소 없음 …(좌표 …)` 가 나오면 CLI 가 좌표를 누른 것이라 케이스 주소는 §2 로 따로 정하고 폰 돌려 보기로 맞는지 본다.
  - `wait` 의 `Ran:` 줄(`뜰때까지` · `사라질때까지`)은 케이스에서 던지지 않고 참 · 거짓을 준다. 받은 값을 `verify` 하거나 다음 줄의 앵커로 쓴다. `id=` 는 화면 글의 id 를 글자 그대로 적는다(`id=com.shop:id/order_done`).
  - 토스트는 누르기 출력 끝의 `Toast: 「글」` 줄을 먼저 본다. 누른 뒤 `toast` 를 따로 부르면 짧은 토스트는 이미 사라져 「못 봤다」가 나온다(토스트가 없다는 뜻이 아니다). 보이는 것은 글뿐이다. 케이스의 `토스트글` 선택자는 그 글을 스냅샷에서 찾아 `snackbar_text` id 면 그 id, 없으면 `//android.widget.Toast` 로 고른다. 사진에는 보이는데 스냅샷에 없으면 따로 뜬 창이라 `모든창에서` 로 읽는다(`tpx-cases` `5-stable-app.md` 표). **본 글은 기대값의 근거가 아니다.**
- 찾기 · 확인. 선택자를 받는 명령(`tap` · `fill` · `long-press` · `double-tap` · `wait` · `wait-any` · `visible` · `count` · `generate-locator` · `screenshot`)은 `~` · `id=` 에 더해 §2 의 부모 형태 · 뜨는 창 형태(`android=…`)도 받는다. 따옴표로 묶어 준다.
  - `wait-any` · `visible` · `scroll-to` 의 `Ran:` 줄은 kit 부품(`먼저뜨는것` · `보이나` · `스크롤해서찾기`)이다. 케이스에 옮긴다. `먼저뜨는것` 의 열쇠는 선택자 그대로 찍히니 케이스에서는 화면 이름(`로그인` · `홈`)으로 바꾼다. `먼저뜨는것` · `보이나` 는 던지지 않고 값을 준다. 받은 값을 `verify` 하거나 다음 줄의 분기에 쓴다. `스크롤해서찾기` 는 찾은 요소를 주고 못 찾으면 던진다. 「없으면 다른 길」 분기에는 쓰지 않는다. `목록` 을 안 주면 화면의 첫 스크롤 목록만 굴리니, 목록이 여럿인 화면은 `{ 목록: '<resource-id>' }` 를 준다(§6). CLI `scroll-to` 는 목록을 처음으로 되감고 kit `스크롤해서찾기` 는 지금 자리에서 밀어, 찾은 뒤 목록 위치가 다를 수 있다. 케이스에 되감기를 흉내 내는 우회를 넣지 않는다. CLI 의 `Visible: 아니오` 는 화면이 바뀌는 중이었을 수도 있다. 케이스에서는 화면이 멈춘 뒤(`뜰때까지` 다음)에 `보이나` 를 부른다
  - 화면 줄의 `선택됨`(선택된 탭) · `포커스`(입력을 받는 필드)는 지금 상태를 읽는 데만 쓴다. 기대값의 근거가 아니다(§2)
  - `settings` 는 탐색에서만 쓴다. 계속 움직이는 화면에서 명령마다 10초씩 걸리면 `settings waitForIdleTimeout=1000` 으로 확인해 볼 수 있다. 다만 케이스에는 `Ran:` 줄이 알려 주는 `움직이는화면에서` 구간으로 쓴다(`tpx-cases` `5-stable.md` 「앱(Appium) — 공용 부품을 쓴다」). **확인한 바로 뒤 `settings waitForIdleTimeout=10000` 으로 되돌린다.** 낮춘 채 다른 화면으로 가면 반쯤 뜬 화면을 읽어 있는 요소를 「없음」으로 본다
  - `info` 와 `screenshot <ref|선택자>`(요소만 찍기)는 보는 데만 쓴다. `Ran:` 줄이 없다. `info` 괄호 안의 `driver.queryAppState` · `driver.isKeyboardShown` 은 같은 값을 읽는 WebdriverIO 한 줄일 뿐 케이스 판정의 근거가 아니다(§2)
- 웹뷰. 웹 맥락 출력의 `Ran:` 줄은 WebdriverIO 한 줄이다. 케이스에서는 `웹뷰에서` 구간 안에 옮긴다(§2). `context` 의 `Ran:` 줄은 구간을 쓰라는 알림일 뿐 옮길 코드가 아니다. `Ran: // 주소 없음 …(ref 로 눌렀다)` 는 CLI 가 화면에 단 표로 누른 것이라 케이스에 못 쓴다. §2 웹뷰 순서로 따로 짓고 `count` 로 하나만 맞는지 본다. 웹 맥락에서는 `swipe` · `swipe-in` · `drag` · `pinch-open` · `pinch-close` · `tap-xy` · `draw` · `press` · `type` · `scroll-to` · `long-press` · `double-tap` · `wait-any` · `toast` · `hide-keyboard` · `app` · `crawl` 이 막힌다. `context NATIVE_APP` 으로 돌아가서 쓴다. 웹 맥락의 `fill` 은 `--submit` 을 받지 않는다. 보내기 단추를 `tap` 한다
- 손동작. `swipe-in` · `drag` · `pinch-open` · `pinch-close` 의 `Ran:` 줄은 kit 부품이라 그대로 옮긴다(쓰는 법은 §3 「요소 안 손동작」). 주소 없는 ref 를 주면 화면 글의 위치로 움직이고 `Ran: // 주소 없음 …` 을 낸다. 케이스 주소는 §2 로 따로 짓는다. `tap-xy` 는 요소가 없는 자리를 눌러 보는 데만 쓴다. 그 자리가 필요한 케이스는 보류다. 서명란 · 패턴 잠금처럼 요소 하나 안의 위치는 `draw <ref|선택자> x,y …` 로 그어 보고 `Ran:` 줄(`요소위에그리기`)을 옮긴다(2026-11-16 APP-F3-11 · §3 「요소 안 손동작」). 패턴 잠금의 점 위치는 `screenshot <ref>` 로 영역을 찍어 % 를 어림하고 긋고 나서 풀렸는지 화면으로 본다. 밀어서 삭제처럼 손동작 뒤에 뜬 토스트도 출력 끝 `Toast: 「글」` 줄로 보인다. 웹 맥락에서는 `draw` 까지 여섯 다 막힌다
- 읽기 명령 살펴보기. `exec 'mobile: <이름>' ['<JSON>']` 은 지금 화면 이름 · 받은 알림 목록(`getNotifications`) · 상태 바 높이 · 앱 상태처럼 읽기만 하는 Appium 명령을 부른다. 받는 명령 목록은 출력이 알려 준다. **케이스에 옮기지 않는다.** `Ran:` 은 주석이고 케이스는 `driver.execute('mobile: …')` 를 직접 부르지 않는다(SPEC 공통/2-명세선언 「부품이 있는 동작은 부품으로 부른다」). 폰 셸과 CLI 명령 · kit 부품이 있는 명령은 거절하고 쓸 명령을 알려 준다. 읽은 값은 기대값의 근거가 아니다(§2). 케이스에 그 동작이 꼭 필요하면 보류다(`앱 — <요구 번호> — 부품 없는 명령(<이름>)`)
- 입력. `clear` · `press` · `type` · `clipboard` 의 `Ran:` 줄은 kit 부품이라 그대로 옮긴다(쓰는 법은 §3 「입력」). `type` · `clipboard write` 의 `Ran:` 줄은 친 글을 그대로 찍는다. 케이스에는 값을 기획서 · 입력값 칸에서 쓰고 계정 값은 옮기지 않는다(아래 `fill` 과 같다). `fill` 은 칸을 누르지 않아 칸을 누르거나 벗어날 때만 뜨는 오류 문구 · 검색 결과가 안 뜬다. 그런 화면은 `tap` 뒤 `type`, 또는 `fill` 뒤 다른 입력 칸 `tap` 으로 보고, 안 뜬다고 기획서와 다름으로 적지 않는다(`tpx-cases` `5-stable-app.md` "누르기 · 읽기" 절 첫 줄의 예외). `Clipboard: 「글」` 은 기대값의 근거가 아니다(§2). 웹 맥락에서는 `press` · `type` 이 막히고 `clear` · `clipboard` 는 돈다
- 입력 칸 글자 수 한도. 웹이 `4-selector.md` 의 playwright `eval` 로 읽는 자리를 앱은 `attrs <ref>` 로 읽는다. 그 칸의 원래 속성을 한 줄에 하나씩 낸다(UiAutomator2 가 주는 것만 나오니 없는 제약을 지어내지 않는다). 글자 수 경계 줄의 칸은 케이스를 쓰기 전에 경계 줄의 시험 값(한도 + 1 글자)을 `fill <ref> '<값>'` 으로 넣고 다시 `attrs <ref>` 의 `text` 로 남은 길이를 센다. 한도까지만 남으면 칸이 막는 것이라 "한도 + 1 을 넣으면 한도까지만 들어간다" 경계 케이스로 쓰고, 다 남으면 기획서가 적은 결과(오류 문구 · 등록 안 됨)로 쓴다. 측정한 길이는 케이스 형태를 정하는 데만 쓴다. 기대 결과의 숫자는 기획서에서 온다(§2). 비밀번호 칸은 `text` 를 안 내서 못 센다. 칸이 막는데 기획서가 넘었을 때의 오류 문구를 적었으면 그 경계 케이스는 차이 · 미확정이다(`tpx-cases` `two-kinds.md` "화면에만 있는 입력 규칙"). 남은 길이가 한도도 한도 + 1 도 아니면 칸이 받는 글자로 다시 넣고, 그래도 다르면 표에서 수정할 것으로 돌려준다(웹 `4-selector.md` 표와 같다)
- 앱 생명 주기. `background` · `deeplink` · `screen-off-on` · `reinstall` 의 `Ran:` 줄은 kit 부품이라 그대로 옮긴다(쓰는 법은 §3 「앱 생명 주기」). `app restart` · `app clear` 의 `Ran:` 줄도 `앱다시켜기` · `앱비우기` · `인자로켜기` 다. `mobile:` 을 직접 부르는 줄이 나오면(글이 아닌 intent 인자) 케이스에는 그 인자를 글로 바꿔 부품으로 쓴다. `reinstall` · `app clear` 는 앱 데이터를 지워 로그인이 풀린다. 다 보면 다시 로그인한다. 이전 버전에서 올리기는 CLI 로 눌러 보지 않는다(§3)
- 폰 상태. `phone rotate|network|location|dark|font` 는 그 상태에서 화면이 어떻게 보이는지 보는 데 쓴다. `Ran:` 줄은 구간을 쓰라는 알림이다. §3 「폰 상태」대로 `폰상태에서` 구간으로 쓴다. **탐색에서 바꾼 상태는 그 화면을 다 본 바로 뒤 출력의 `되돌린다:` 명령으로 되돌린다.** 같은 할당에서 이어 도는 케이스가 이 폰을 그대로 쓰고, 팜은 반납받을 때만 되돌린다. `phone time YYYY-MM-DD` 의 `Ran:` 줄(`폰시각`)은 그대로 옮긴다. 글자 크기가 「폰 셸 …」로 막히면 그 케이스는 보류다(`앱 — <요구 번호> — 폰 셸 닫힘`)
- 폰 파일. 첨부 · 사진 선택 화면은 `file push` 로 넣고 선택 화면에서 출력의 `qa-…` 이름을 고른다. `Ran:` 줄은 §3 「폰에 사진 · 영상 · 파일」대로 `finally` 의 `지우기()` 와 함께 옮긴다. **다 보면 출력의 `file rm <경로>` 로 지운다**(넣은 파일만 지운다. 남기면 다음 화면의 선택기에 섞인다). 앱이 받은 파일은 받기를 누른 뒤 `file ls <폴더>` 로 이름을 보고 `file ls <폴더> <이름>` 의 `Ran:` 줄(`폰파일있나`)을 옮긴다. 다운로드 폴더 밖(앱 전용 폴더)이면 폴더는 기획서 · 서비스 가이드에 적힌 자리만 쓴다. 「폰 셸 …」로 막히면 그 케이스는 보류다
- 시스템 화면 · 다른 앱. 화면이 시험 대상 앱이 아니면(권한 창 · 알림 창 · 공유 창 · 선택기 · Chrome) 출력 끝에 `- 앞 앱: <꾸러미>` 줄이 붙는다. 그 화면도 `snapshot` · `tap` 으로 읽고 누르고, 다 보면 `app front` 로 돌아온다. 쓰는 법은 §3 「권한 · 알림 창 · 다른 앱」이다.
  - 권한 창 단추를 `tap` 하면 `Ran:` 이 `권한창답하기(driver, '허용' | '거부')` 다. 그대로 옮긴다. 「이번만 허용」을 눌렀으면 알림 줄이 붙는다. 부품은 「앱 사용 중에만 허용」을 먼저 누르니 그 차이가 판정에 걸리면 폰 돌려 보기로 본다
  - `permission grant|revoke` 의 `Ran:` 줄은 구간을 쓰라는 알림이다. §3 대로 `권한상태에서` 구간으로 쓴다. **탐색에서 바꾼 권한은 그 화면을 다 본 바로 뒤 출력의 `되돌린다:` 명령으로 되돌린다.** 남기면 같은 연결로 읽는 다음 화면이 바뀐 권한으로 보인다. 권한은 시험 대상 앱 것만 바뀐다
  - 다른 앱 화면에서 로그인 · 결제를 끝까지 하지 않는다. 그러면 폰에 원래 깔린 앱의 계정 · 설정을 바꾸게 된다. 주소만 읽고 `back` · `app front` 로 돌아온다
- 폰은 언제 놓나: 작성 종류로 갈린다(2026-11-20 APP-F4-06 · 07 · 명세 `작성-앱-탐색.md` §3.6 「★ 앱 탐색」 결정 7 · 「에이전트 쪽」 3).
  - **Android 앱 작성(입구 `tpx-author-app`)은 놓지 않는다.** 에이전트가 5분마다 팜 잡기를 늘리고 탐색 세션 → 케이스 세션 사이에도 안 놓는다. 작성이 끝날 때 한 번 놓는다. 다 보면 `close` 만 하고 `release` 는 부르지 않는다. 30분이 지나도 놓고 다시 잡지 않는다. 놓으면 팜이 앱 데이터를 지우고 그 사이 다른 실행이 폰을 가져가며 에이전트는 놓인 폰을 다시 늘리지 못한다. 폰 명령이 「그 폰을 잡고 있지 않다」는 팜 오류(403 · 409)를 내면 늘리기를 못 해 팜이 푼 것이다. 그때만 다시 `hold` 한다. `.appium-cli/held` 파일은 팜이 풀어도 남으니 파일이 있다고 잡혀 있다고 보지 않는다. `hold` 출력 끝의 「다 쓰면 close 뒤 release」는 appium-cli 가 늘 찍는 글이라 Android 앱 작성에서는 따르지 않는다
  - 웹 · 게임 작성에 딸린 앱 케이스는 30분이다. 에이전트가 늘리지 않는다. 필요한 화면을 먼저 추려 한 번 잡은 동안 다 읽고 놓는다. 폰 돌려 보기(§4 의 3)는 도는 동안 명령이 잡기를 늘린다. 다 돌면 놓는다. 실패하든 멈추든 작성을 끝내기 전에 `close` → `release` 로 놓는다. 에이전트가 끝에 남은 잡기를 놓지만 그때까지 앱 정식 실행이 그 폰을 못 쓴다
- **작업 폴더(처음 띄워진 자리)에서만 부르고 `--minutes 30` 그대로 잡는다.** 잡은 폰 번호가 그 폴더의 `.appium-cli/held` 에 남아야 에이전트가 늘리고 끝에 놓는다. 다른 폴더로 `cd` 해서 부르면 아무도 못 늘리고 못 놓는다.
- 메인 세션만, 한 번에 하나다. 서브에이전트에 맡기지 않는다. 폰이 한 대면 session 이 서로 가로챈다.
- 눌러 가며 읽기는 앱 조작 맵에 없는 곳만 한다. 자료 폴더에 맵 글(`app-route.txt`)이 있으면 그 화면까지 가는 경로를 §7 의 경로 검색으로 먼저 받는다. 경로가 나면 그 차례대로 가서 요소 주소만 읽는다.
- **팜의 다른 폰 · 다른 앱을 건드리지 않는다.** `hold` 에는 `--udid` 를 주지 않는다(빈 폰 하나를 고른다. 「폰 차이」 케이스를 살필 때만 그 폰 번호를 준다. §4). `open` 에는 잡은 폰 번호만 준다. 안 주면 폰이 여럿일 때 다른 실행이 잡은 폰에 붙을 수 있다. `--url` 을 주지 않는다(`--app` 은 위 형태 그대로 링크 파일에서만 읽는다). `mobile: shell`(adb 명령)도 쓰지 않는다. **`appium-cli crawl` 은 직접 부르지 않는다.** crawl 은 `npx tsx scripts/authoring-app-crawl.ts <자료 폴더>` 로만 돌린다(명령 한 번 한도 10분에 끊기면 본 것이 안 남아 명령이 뒤에 띄운다). 부르는 것은 탐색 세션(§7)과 「실제 화면과 대조」 · 화면만(§6)뿐이다. 폰에 원래 깔린 앱은 지우거나 다시 깔지 않는다.
- **계정 값은 환경값으로만 넣는다.** Android 앱의 대조가 아닌 요청은 `TARGET_LOGIN_*` 이 비어 있다(대조 요청은 그 줄 계정이 들어 있다. §6). 에이전트가 앱 줄(앱 첫 화면과 같은 대상 서버 줄) 계정을 `PLATFORM_ACCOUNTS` 맨 앞에 넘긴다. 일반 회원은 첫 「일반 회원」 줄이다(반영 행은 다른 대상 서버 줄도 뒤에 실린다). 그래서 위 `fill` 처럼 `"${TARGET_LOGIN_ID:-…}"` 형태로 쓰면 대조 계정이 없을 때 그 줄을 쓰게 된다. 비밀번호는 같은 형태에 `TARGET_LOGIN_PASSWORD` · `loginPassword` 를 쓰고 역할 계정은 `"<역할>"` 자리만 바꾼다. 셸은 명령마다 새로 뜨니 변수에 담아 두지 말고 `fill` 명령 안에 그대로 쓴다. 값을 명령 · 파일 · 결과 요약에 글자로 적지 않는다. 그 값이 비어 있으면(계정이 없는 요청) 로그인 뒤 화면은 읽지 않고 §2 대로 보류한다. `echo` 로 값을 찍어 보지 말고 `[ -n "…" ] && echo 있음` 으로만 본다.
- `fill` 의 `Ran:` 줄은 넣은 값을 글자로 찍는다(`setValue('<값>')`). 케이스에는 선택자만 옮기고 값은 기획서 · 입력값 칸에서 쓴다. 계정 값을 케이스로 옮기지 않는다.
- 주소는 `Ran:` 줄에서 옮긴다. `~desc` · `id=` 다. `// 주소 없음` 이 붙은 요소는 §2 의 부모 형태로 짓고 뜨는 창 항목이면 §2 의 뜨는 창 형태(클래스+글자)로 짓는다(지은 주소는 `count` 로 하나만 맞는지 먼저 보고 폰 1번 돌려 보기로 한 번 더 본다). `// 주소가 겹친다` 는 이름표 · id 가 있는데 여럿이라는 뜻이다. 부모 형태로 돌리지 않고 지금처럼 쓰지 않는다(§2).
- 앱 링크는 `$AUTHORING_APP_FILE` 에서 읽는다. 환경의 `PLATFORM_APP` 은 시작 때 받은 서명 링크라 2시간 안에 403 이 된다. 에이전트가 이 파일을 30분마다 새 링크로 바꾼다. 폰 돌려 보기(`authoring:run -- 앱`)는 알아서 이 파일을 읽는다(2026-11-12 · MTA #15303 이 앱 케이스 455개 가운데 2개만 폰에서 돌렸다)
- 팜 토큰은 손대지 않는다. `--token` 을 주지 않고 `PLATFORM_APPIUM_TOKEN` 을 셸에서 바꾸지 않는다. 에이전트가 30분마다 새 토큰을 파일에 갈아 끼운다. `npx appium-cli` · `authoring:run` 같은 node 명령은 뜰 때 그 파일을 읽는다(2026-11-14 · MTA #15375 가 3시간째 401 로 앱 케이스 320개 가운데 35개만 돌렸다)
- 읽은 화면은 기대값이 아니다(§2). 화면 파일은 작업 폴더 `.appium-cli/` 에 쌓이고 올리는 변경에서 빠진다(`.gitignore`). 케이스 폴더로 옮기지 않는다.
- 못 쓰면 첫 화면만으로 쓴다. `hold` 가 거절되거나(빈 폰 없음 · 스토어 앱이 깔린 폰 없음) 팜에 못 닿으면 결과 요약 `못 읽은 자료` 줄에 `앱 탐색 — <이유>` 를 적고 §2 대로 보류한다. 이 줄은 「폰을 아예 못 써 탐색 · 눌러 가며 읽기를 못 했다」는 뜻이다. 탐색을 한 결과는 따로 `앱 탐색:` 줄이다(§7). 같은 거절로 세 번 넘게 다시 걸지 않는다.
- 잡자마자 서버부터 본다(§4 의 1). `open` 하기 전이다. 서버 확인 · 케이스 돌려 보기는 앱 없이 · 앱을 깔며 새로 붙어서 열린 `-s=probe` 세션과 같은 폰을 두고 다툰다.
