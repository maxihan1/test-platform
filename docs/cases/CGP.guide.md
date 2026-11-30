<!-- guide-version: 5 -->
# CGP 서비스 가이드 요약

## 서비스
〈캣츠고!〉는 한 PC 에서 1~4명이 하는 액션 디펜스 게임이다. 고양이가 식물을 심고 고기로 키우거나 치료하며, 길을 따라 오는 악마에게서 세계수(기지 /Lumikantle)를 지킨다.
Windows x64 빌드(Cats Go.exe · Unity · Input System · uGUI + TextMesh Pro)이고 게임 서버 · 로그인 · 계정이 없다. Steam 없이 켜져 리더보드 · 업적은 동작하지 않는다.

## 테스트할 때 지킬 것
- 창 훑기 · 케이스는 메인 메뉴(장면 MainMenu)에서 시작하는 한 상태로만 한다. 로그인 단계가 없다
- 메인 메뉴 「게임종료」(/MainMenu UI Canvas/Buttons/ExitBtn)는 누르지 않는다. 게임이 꺼진다
- 메인 메뉴 버튼마다 자식 Btn_Hover 가 따로 버튼으로 잡힌다. 훑을 때 --exclude Btn_Hover 를 주고 부모 버튼을 누른다
- 환경설정 닫기 버튼은 SettingExitBtn 이라 창 훑기가 안 누른다
- 리더보드 · 업적 · 랭킹은 이 환경에서 볼 수 없다(랭킹 패널 「사용할 수 없음」 · 결과 창 순위 「-」)
- 이 QA 빌드는 패드를 Switch 패드로 강제 인식한다. 버튼 그림은 마지막으로 입력한 장치를 따른다
- 스테이지는 원격 조작이 느려 들어가자마자 timescale-set 0.25 로 늦추고 끝에 1 로 되돌린다
- 기지 무적(call /Lumikantle Lumikantle.SetInvincible true)은 조작을 익힐 때만 쓰고 판정 동작에는 쓰지 않는다. 끝나면 false 로 되돌린다
- 기지 체력은 get /Lumikantle Lumikantle.LumikantleHP.Value 로 읽는다. HUD 체력 막대 fillAmount 는 늘 1 이라 쓰지 않는다
- 식물 옆에서 F 는 회수다. 카드를 닫을 때 말고는 식물 옆에서 F 를 누르지 않는다

## 배운 것
- 요령 · 데이터 — PC 를 놓으면 게임 저장이 지워져 캐릭터 선택 식물 칸이 빈다 — 판에 들어가는 케이스는 식물 칸 셋을 먼저 채운 뒤 맵을 고른다
- 요령 · 기다리기 — 판 · 튜토리얼에 막 들어가면 로딩 화면(/LoadingScreen 의 CanvasGroup.blocksRaycasts)이 걷힐 때까지 버튼이 덮여 안 눌린다 — 걷힌 뒤 누른다
- 요령 · 기다리기 — 환경설정 창은 닫혀도 사라지지 않고 화면 아래(y 1740)로 내려간다 — 닫혔나는 화면 밖으로 갔는지로 본다
- 요령 · 되돌리기 — 게임을 껐다 켜도 식물 칸 · 설정 · 고른 고양이가 남는다(PC 를 놓으면 지워진다) — 바꾼 프로시저는 정리에서 되돌린다
- 요령 · 데이터 — 튜토리얼 정보 카드(세계수 · 웨이브 · 미니맵 등)에는 과제 글 · 키 안내 글이 없다. 과제 단계만 카드를 넘긴 뒤 /TutorialHudCanvas/TutorialMessage · KeyGuide 에 뜬다
- 요령 · 데이터 — 출현기 WaveDatas 의 Monster 는 게임 오브젝트 참조라 악마 값을 못 읽고, 늦은 웨이브 악마는 판 시작에 풀에 없다 — 웨이브 표는 출현기에서 읽힌다
