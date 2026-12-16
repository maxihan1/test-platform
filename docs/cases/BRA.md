# BRA 요구별 케이스 목록

**덮는 범위** — 원장: 요구 403 → 케이스 386 · 제외 17(환경 한계 9 · 테스트 가치 없음 3 · 만들 수 없는 응답 5) · 빠짐 0 · 번호 가족 BRA-REQ 265 · API 138

## 요구사항

| 요구 | 축 | 항목 | 전제 | 조작 | 결과 | 출처 | tcId | 작성 시점 |
|------|----|------|------|------|------|------|------|----------|
| 1 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/summary 를 고정 운영 키로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-001 · API GET /opsapi/summary 200 | BRA-FN-AUTH-001 | 2026-12-08 |
| 2 | 정상 | N1 | 고정 운영 키로 "[QA]" 공지 1건 생성 상태 | GET /opsapi/logs/audit?area=NOTICE 호출 | 그 공지 작업 기록의 operator 가 "qa-admin-key" 로 반환된다 | BRA-REQ-002 · API GET /opsapi/logs/audit 200 | BRA-FN-AUTH-002 | 2026-12-08 |
| 3 | 예외 | E1 | 비로그인 상태 | GET /opsapi/summary 를 틀린 고정 운영 키로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-003 · 보류 — 틀린 키를 실을 헤더 이름(케이스에 적지 않는 값이다) | 제거함(BRA-FN-AUTH-003) | 2026-12-08 |
| 4 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /api/getallplayercharacters 를 고정 운영 키로 호출 | 응답 코드가 401 로 반환된다 | BRA-REQ-005 · API POST /api/getallplayercharacters 401 | BRA-FN-AUTH-004 | 2026-12-08 |
| 5 | 예외 | E1 | 고정 운영 키 설정 상태 | GET /opsapi/me 를 고정 운영 키로 호출 | "UNAUTHORIZED" 코드와 "운영자 로그인이 필요합니다" 문구의 401 응답이 반환된다 | BRA-REQ-006 · API GET /opsapi/me 401 | BRA-FN-AUTH-005 | 2026-12-08 |
| 6 | 예외 | E1 | 운영자 계정 로그인 상태 | GET /opsapi/me 를 서명을 바꾼 운영자 토큰으로 호출 | 응답 코드가 401 로 반환된다 | BRA-REQ-011 · API GET /opsapi/me 401 | BRA-FN-AUTH-006 | 2026-12-08 |
| 7 | 예외 | E1 | 일반 회원 계정 로그인 상태 | POST /api/getallplayercharacters 를 서명을 바꾼 게임 계정 토큰으로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-012 | BRA-FN-AUTH-007 | 2026-12-08 |
| 8 | 정상 | N1 | 일반 회원 계정 | POST /api/login 으로 받은 토큰 본문 해석 | 토큰의 id 가 응답의 accountId 와 같은 값으로 반환된다 | BRA-REQ-013 | BRA-FN-AUTH-008 | 2026-12-08 |
| 9 | 정상 | N1 | 운영자 계정 | POST /opsapi/login 으로 받은 토큰 본문 해석 | 토큰의 operatorId · operatorName 이 응답의 운영자 id · userName 과 같은 값으로 반환된다 | BRA-REQ-014 | BRA-FN-AUTH-009 | 2026-12-08 |
| 10 | 예외 | E1 | 일반 회원 계정 로그인 상태 | POST /api/getallplayercharacters 를 게임 계정 토큰으로 호출 | "invalid shared secret" 본문의 401 응답이 반환된다 | BRA-REQ-015 | BRA-FN-AUTH-010 | 2026-12-08 |
| 11 | 예외 | E1 | 일반 회원 계정 로그인 상태 | POST /api/getaccountrestrictions 를 게임 계정 토큰으로 호출 | "invalid shared secret" 본문의 401 응답이 반환된다 | BRA-REQ-017 · API POST /api/getaccountrestrictions 401 | BRA-FN-AUTH-011 | 2026-12-08 |
| 12 | 예외 | E1 | 일반 회원 계정 로그인 상태 | GET /opsapi/summary 를 게임 계정 토큰으로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-018 · API GET /opsapi/summary 401 | BRA-FN-AUTH-012 | 2026-12-08 |
| 13 | 예외 | E1 | 운영자 계정 로그인 상태 | POST /api/getallplayercharacters 를 운영자 토큰으로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-022 | BRA-FN-AUTH-013 | 2026-12-08 |
| 14 | 예외 | E1 | 운영자 계정 로그인 상태 | POST /api/getaccountrestrictions 를 운영자 토큰으로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-023 | BRA-FN-AUTH-014 | 2026-12-08 |
| 15 | 정상 | N1 | 운영자 계정 로그인 상태 | GET /opsapi/summary 를 운영자 토큰으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-024 | BRA-FN-AUTH-015 | 2026-12-08 |
| 16 | 예외 | E1 | 비로그인 상태 | POST /api/getallplayercharacters 를 토큰 없이 호출 | 본문 없는 401 응답과 "WWW-Authenticate: Bearer" 헤더가 반환된다 | BRA-REQ-025 · API POST /api/getallplayercharacters 401 | BRA-FN-AUTH-016 | 2026-12-08 |
| 17 | 예외 | E1 | 비로그인 상태 | GET /opsapi/summary 를 토큰 없이 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-026 · API GET /opsapi/summary 401 | BRA-FN-AUTH-017 | 2026-12-08 |
| 18 | 정상 | N1 | 일반 회원 계정 | POST /api/login 을 맞는 아이디와 비밀번호로 호출 | 응답에 "Set-Cookie" 헤더가 반환된다 | BRA-REQ-028 | BRA-FN-AUTH-018 | 2026-12-08 |
| 19 | 정상 | N1 | 일회용 계정 정지 상태 | POST /api/login 을 맞는 비밀번호로 호출 | 403 응답에 "Set-Cookie" 헤더가 반환된다 | BRA-REQ-029 | BRA-FN-AUTH-019 | 2026-12-08 |
| 20 | 정상 | N1 | 일회용 계정이 점검 허용 목록 밖 | POST /api/login 을 맞는 비밀번호로 호출 | 503 응답에 "Set-Cookie" 헤더가 반환된다 | BRA-REQ-030 | BRA-FN-AUTH-020 | 2026-12-08 |
| 21 | 정상 | N1 | 일반 회원 계정 | POST /api/login 을 소문자 필드 이름(username · password)으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-032 | BRA-FN-AUTH-021 | 2026-12-08 |
| 22 | 정상 | N1 | 일반 회원 계정 | POST /API/LOGIN 을 대문자 경로로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-033 | BRA-FN-AUTH-022 | 2026-12-08 |
| 23 | 예외 | E1 | 비로그인 상태 | POST /api/login 을 text/plain 본문으로 호출 | 응답 코드가 415 로 반환된다 | BRA-REQ-034 | BRA-FN-AUTH-023 | 2026-12-08 |
| 24 | 예외 | E1 | 비로그인 상태 | POST /api/login 을 깨진 JSON 본문으로 호출 | application/problem+json 형식의 400 응답이 반환된다 | BRA-REQ-035 · API POST /api/login 400 | BRA-FN-AUTH-024 | 2026-12-08 |
| 25 | 정상 | N1 | 일반 회원 계정 | POST /api/login 을 맞는 아이디와 비밀번호로 호출 | 응답 필드 이름이 accountId · token 으로 반환된다 | BRA-REQ-036 | BRA-FN-AUTH-025 | 2026-12-08 |
| 26 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 공백만 든 제목으로 호출 | 본문이 code · message 칸의 JSON 으로 반환된다 | BRA-REQ-037 | BRA-FN-OPNOTICE-001 | 2026-12-08 |
| 27 | 정상 | N1 | 일반 회원 계정 | POST /api/login 을 맞는 아이디와 비밀번호로 호출 | 계정 번호와 토큰이 든 200 응답이 반환된다 | BRA-REQ-038 · API POST /api/login 200 | BRA-FN-AUTH-026 | 2026-12-08 |
| 28 | 예외 | E1 | 비로그인 상태 | POST /api/login 을 없는 아이디로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-040 · API POST /api/login 401 | BRA-FN-AUTH-027 | 2026-12-08 |
| 29 | 예외 | E1 | 일회용 계정 가입 상태 | POST /api/login 을 틀린 비밀번호로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-041 | BRA-FN-AUTH-028 | 2026-12-08 |
| 30 | 예외 | E1 | 비로그인 상태 | POST /api/serverlogin 을 틀린 공유 비밀로 호출 | "Invalid password" 본문의 400 응답이 반환된다 | BRA-REQ-042 · API POST /api/serverlogin 400 | BRA-FN-AUTH-029 | 2026-12-08 |
| 31 | 예외 | E2 | 비로그인 상태 | POST /api/login 을 빈 아이디로 호출 | 응답 코드가 401 로 반환된다 | BRA-REQ-043 | BRA-FN-AUTH-031 | 2026-12-08 |
| 32 | 예외 | E1 | 일회용 계정 가입 상태 | POST /api/login 을 빈 비밀번호로 호출 | 응답 코드가 401 로 반환된다 | BRA-REQ-043 | BRA-FN-AUTH-030 | 2026-12-08 |
| 33 | 정상 | N1 | 틀린 비밀번호로 5번 로그인 실패 상태 | POST /api/login 을 맞는 비밀번호로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-044 | BRA-FN-AUTH-032 | 2026-12-08 |
| 34 | 예외 | E1 | 일회용 계정 정지 상태 | POST /api/login 을 맞는 비밀번호로 호출 | "SUSPENDED" 코드와 제재 사유가 든 403 응답이 반환된다 | BRA-REQ-045 · API POST /api/login 403 | BRA-FN-AUTH-033 | 2026-12-08 |
| 35 | 예외 | E1 | 일회용 계정 정지 상태 | POST /api/login 을 틀린 비밀번호로 호출 | 응답 코드가 401 로 반환된다 | BRA-REQ-046 | BRA-FN-AUTH-034 | 2026-12-08 |
| 36 | 예외 | E1 | 일회용 계정이 점검 허용 목록 밖 | POST /api/login 을 맞는 비밀번호로 호출 | "MAINTENANCE" 코드와 점검 문구가 든 503 응답이 반환된다 | BRA-REQ-047 | BRA-FN-AUTH-035 | 2026-12-08 |
| 37 | 정상 | N1 | 일회용 계정이 점검 허용 목록 밖 | POST /api/login 을 맞는 비밀번호로 호출 | "SUSPENDED" 코드의 403 응답이 반환된다 | BRA-REQ-048 | BRA-FN-AUTH-036 | 2026-12-08 |
| 38 | 예외 | E1 | 비로그인 상태 | POST /api/createplayercharacter 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/createplayercharacter 401 | BRA-FN-DATA-022 | 2026-12-08 |
| 39 | 예외 | E1 | 비로그인 상태 | POST /api/saveplayercharacter 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/saveplayercharacter 401 | BRA-FN-DATA-021 | 2026-12-08 |
| 40 | 예외 | E1 | 비로그인 상태 | POST /api/deleteplayercharacter 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/deleteplayercharacter 401 | BRA-FN-DATA-023 | 2026-12-08 |
| 41 | 예외 | E1 | 비로그인 상태 | POST /api/getplayercharacters 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/getplayercharacters 401 | BRA-FN-DATA-020 | 2026-12-08 |
| 42 | 예외 | E1 | 비로그인 상태 | POST /api/createguild 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/createguild 401 | BRA-FN-DATA-003 | 2026-12-08 |
| 43 | 예외 | E1 | 비로그인 상태 | POST /api/saveguild 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/saveguild 401 | BRA-FN-DATA-002 | 2026-12-08 |
| 44 | 예외 | E1 | 비로그인 상태 | POST /api/deleteguild 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/deleteguild 401 | BRA-FN-DATA-004 | 2026-12-08 |
| 45 | 예외 | E1 | 비로그인 상태 | POST /api/getguilds 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/getguilds 401 | BRA-FN-DATA-001 | 2026-12-08 |
| 46 | 예외 | E1 | 비로그인 상태 | POST /api/savefriendlist 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/savefriendlist 401 | BRA-FN-DATA-007 | 2026-12-08 |
| 47 | 예외 | E1 | 비로그인 상태 | POST /api/getfriendlists 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/getfriendlists 401 | BRA-FN-DATA-005 | 2026-12-08 |
| 48 | 예외 | E1 | 비로그인 상태 | POST /api/createauctionitem 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/createauctionitem 401 | BRA-FN-DATA-014 | 2026-12-08 |
| 49 | 예외 | E1 | 비로그인 상태 | POST /api/saveauctionitem 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/saveauctionitem 401 | BRA-FN-DATA-010 | 2026-12-08 |
| 50 | 예외 | E1 | 비로그인 상태 | POST /api/deleteauctionitem 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/deleteauctionitem 401 | BRA-FN-DATA-016 | 2026-12-08 |
| 51 | 예외 | E1 | 비로그인 상태 | POST /api/getauctionitems 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/getauctionitems 401 | BRA-FN-DATA-008 | 2026-12-08 |
| 52 | 예외 | E1 | 비로그인 상태 | POST /api/createiteminstance 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/createiteminstance 401 | BRA-FN-DATA-018 | 2026-12-08 |
| 53 | 예외 | E1 | 비로그인 상태 | POST /api/saveiteminstance 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/saveiteminstance 401 | BRA-FN-DATA-013 | 2026-12-08 |
| 54 | 예외 | E1 | 비로그인 상태 | POST /api/deleteiteminstance 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/deleteiteminstance 401 | BRA-FN-DATA-019 | 2026-12-08 |
| 55 | 예외 | E1 | 비로그인 상태 | POST /api/getiteminstances 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/getiteminstances 401 | BRA-FN-DATA-012 | 2026-12-08 |
| 56 | 예외 | E1 | 비로그인 상태 | POST /api/createmailmessage 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/createmailmessage 401 | BRA-FN-DATA-015 | 2026-12-08 |
| 57 | 예외 | E1 | 비로그인 상태 | POST /api/savemailmessage 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/savemailmessage 401 | BRA-FN-DATA-011 | 2026-12-08 |
| 58 | 예외 | E1 | 비로그인 상태 | POST /api/deletemailmessage 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/deletemailmessage 401 | BRA-FN-DATA-017 | 2026-12-08 |
| 59 | 예외 | E1 | 비로그인 상태 | POST /api/getmailmessages 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/getmailmessages 401 | BRA-FN-DATA-009 | 2026-12-08 |
| 60 | 예외 | E1 | 비로그인 상태 | POST /api/getmailmessage 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /api/getmailmessage 401 | BRA-FN-DATA-006 | 2026-12-08 |
| 61 | 정상 | N1 | 비로그인 상태 | GET /api/serverstatus 를 인증 없이 호출 | maintenance · notices · serverTime 이 든 200 응답이 반환된다 | BRA-REQ-109 · API GET /api/serverstatus 200 | BRA-FN-STATUS-001 | 2026-12-08 |
| 62 | 정상 | N1 | 점검 시작 시각이 지금보다 앞 · 끝 시각이 지금보다 뒤 | GET /api/serverstatus 호출 | maintenance.active 가 true 로 반환된다 | BRA-REQ-110 | BRA-FN-STATUS-002 | 2026-12-08 |
| 63 | 예외 | E2 | 점검 시작 시각이 지금보다 뒤 | GET /api/serverstatus 호출 | maintenance.active 가 false 로 반환된다 | BRA-REQ-110 | BRA-FN-STATUS-004 | 2026-12-08 |
| 64 | 예외 | E1 | 점검 끝 시각이 지금보다 앞 | GET /api/serverstatus 호출 | maintenance.active 가 false 로 반환된다 | BRA-REQ-110 | BRA-FN-STATUS-003 | 2026-12-08 |
| 65 | 정상 | N1 | 점검 시작 · 끝 시각 없음 | GET /api/serverstatus 호출 | maintenance.active 가 true 로 반환된다 | BRA-REQ-111 | BRA-FN-STATUS-005 | 2026-12-08 |
| 66 | 정상 | N1 | 점검 시작 · 끝 시각 없음 | GET /api/serverstatus 호출 | maintenance.startsAt · endsAt 이 null 로 반환된다 | BRA-REQ-112 | BRA-FN-STATUS-006 | 2026-12-08 |
| 67 | 정상 | N1 | 켜져 있고 기간 안인 "[QA]" 공지 1건 | GET /api/serverstatus 호출 | 그 공지가 notices 에 반환된다 | BRA-REQ-113 | BRA-FN-STATUS-007 | 2026-12-08 |
| 68 | 예외 | E2 | 꺼져 있는 "[QA]" 공지 1건 | GET /api/serverstatus 호출 | 그 공지가 notices 에 반환되지 않는다 | BRA-REQ-113 | BRA-FN-STATUS-009 | 2026-12-08 |
| 69 | 예외 | E1 | 켜져 있고 기간이 끝난 "[QA]" 공지 1건 | GET /api/serverstatus 호출 | 그 공지가 notices 에 반환되지 않는다 | BRA-REQ-113 | BRA-FN-STATUS-008 | 2026-12-08 |
| 70 | 정상 | N1 | 시작 시각이 다른 켜진 "[QA]" 공지 2건 | GET /api/serverstatus 호출 | 시작이 늦은 공지가 notices 에 먼저 반환된다 | BRA-REQ-114 | BRA-FN-STATUS-010 | 2026-12-08 |
| 71 | 정상 | N1 | 비로그인 상태 | GET /api/serverstatus 를 인증 없이 호출 | serverTime 이 Z 로 끝나는 UTC 시각으로 반환된다 | BRA-REQ-115 | BRA-FN-STATUS-011 | 2026-12-08 |
| 72 | 예외 | E1 | 비로그인 상태 | POST /api/getaccountrestrictions 를 토큰 없이 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-117 · API POST /api/getaccountrestrictions 401 | BRA-FN-STATUS-012 | 2026-12-08 |
| 73 | 예외 | E1 | 비로그인 상태 | GET /opsapi/users 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/users 401 | BRA-FN-OPUSER-041 | 2026-12-08 |
| 74 | 예외 | E1 | 비로그인 상태 | GET /opsapi/users/{id} 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/users/{id} 401 | BRA-FN-OPUSER-043 | 2026-12-08 |
| 75 | 예외 | E1 | 비로그인 상태 | POST /opsapi/users/{id}/sanctions 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /opsapi/users/{id}/sanctions 401 | BRA-FN-OPUSER-044 | 2026-12-08 |
| 76 | 예외 | E1 | 비로그인 상태 | POST /opsapi/sanctions/{id}/release 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /opsapi/sanctions/{id}/release 401 | BRA-FN-OPUSER-045 | 2026-12-08 |
| 77 | 예외 | E1 | 비로그인 상태 | GET /opsapi/characters 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/characters 401 | BRA-FN-OPUSER-042 | 2026-12-08 |
| 78 | 예외 | E1 | 비로그인 상태 | GET /opsapi/items/known 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/items/known 401 | BRA-FN-OPGRANT-063 | 2026-12-08 |
| 79 | 예외 | E1 | 비로그인 상태 | GET /opsapi/grants 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/grants 401 | BRA-FN-OPGRANT-061 | 2026-12-08 |
| 80 | 예외 | E1 | 비로그인 상태 | POST /opsapi/grants 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /opsapi/grants 401 | BRA-FN-OPGRANT-062 | 2026-12-08 |
| 81 | 예외 | E1 | 비로그인 상태 | POST /opsapi/grants/{id}/recall 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /opsapi/grants/{id}/recall 401 | BRA-FN-OPGRANT-064 | 2026-12-08 |
| 82 | 예외 | E1 | 비로그인 상태 | GET /opsapi/notices 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/notices 401 | BRA-FN-OPNOTICE-022 | 2026-12-08 |
| 83 | 예외 | E1 | 비로그인 상태 | POST /opsapi/notices 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API POST /opsapi/notices 401 | BRA-FN-OPNOTICE-023 | 2026-12-08 |
| 84 | 예외 | E1 | 비로그인 상태 | PUT /opsapi/notices/{id} 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API PUT /opsapi/notices/{id} 401 | BRA-FN-OPNOTICE-025 | 2026-12-08 |
| 85 | 예외 | E1 | 비로그인 상태 | DELETE /opsapi/notices/{id} 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API DELETE /opsapi/notices/{id} 401 | BRA-FN-OPNOTICE-026 | 2026-12-08 |
| 86 | 예외 | E1 | 비로그인 상태 | GET /opsapi/maintenance 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/maintenance 401 | BRA-FN-OPMAINT-010 | 2026-12-08 |
| 87 | 예외 | E1 | 비로그인 상태 | PUT /opsapi/maintenance 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API PUT /opsapi/maintenance 401 | BRA-FN-OPMAINT-011 | 2026-12-08 |
| 88 | 예외 | E1 | 비로그인 상태 | GET /opsapi/logs/audit 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/logs/audit 401 | BRA-FN-OPLOG-008 | 2026-12-08 |
| 89 | 예외 | E1 | 비로그인 상태 | GET /opsapi/logs/items 를 토큰 없이 호출 | 응답 코드가 401 로 반환된다 | API GET /opsapi/logs/items 401 | BRA-FN-OPLOG-009 | 2026-12-08 |
| 90 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 로 "[QA]" 공지 생성 | createdAt 이 Z 로 끝나는 시각으로 반환된다 | BRA-REQ-119 | BRA-FN-OPNOTICE-002 | 2026-12-08 |
| 91 | 정상 | N1 | 운영자 계정 | POST /opsapi/login 을 맞는 아이디와 비밀번호로 호출 | 토큰과 운영자 id · userName · displayName 이 든 200 응답이 반환된다 | BRA-REQ-120 · API POST /opsapi/login 200 | BRA-FN-OPUSER-001 | 2026-12-08 |
| 92 | 정상 | N1 | 운영자 계정 로그인 상태 | GET /opsapi/me 를 운영자 토큰으로 호출 | 로그인한 운영자의 userName 이 든 200 응답이 반환된다 | BRA-REQ-121 · API GET /opsapi/me 200 | BRA-FN-OPUSER-002 | 2026-12-08 |
| 93 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/summary 호출 | users · characters · suspended · chatMuted · maintenance · noticesShowing · grantsToday · unclaimedGrantMails 칸이 반환된다 | BRA-REQ-122 | BRA-FN-OPUSER-003 | 2026-12-08 |
| 94 | 정상 | N1 | 일회용 계정 가입 상태 | 일회용 계정 정지 후 GET /opsapi/summary 호출 | suspended 가 정지 전보다 1 크게 반환된다 | BRA-REQ-123 | BRA-FN-OPUSER-004 | 2026-12-08 |
| 95 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/users 를 두 번째 플레이어 아이디로 검색 | 두 번째 플레이어 계정이 items 에 반환된다 | BRA-REQ-124 · API GET /opsapi/users 200 | BRA-FN-OPUSER-005 | 2026-12-08 |
| 96 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/users 호출 | items 가 계정 번호가 큰 것부터 반환된다 | BRA-REQ-125 | BRA-FN-OPUSER-006 | 2026-12-08 |
| 97 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/users 를 size 없이 호출 | items 가 20건 반환된다 | BRA-REQ-126 | BRA-FN-OPUSER-007 | 2026-12-08 |
| 98 | 경계 | B1 | 고정 운영 키 설정 상태 | GET /opsapi/users?size=0 호출 | items 가 1건 반환된다 | BRA-REQ-126 | BRA-FN-OPUSER-008 | 2026-12-08 |
| 99 | 경계 | B2 | 고정 운영 키 설정 상태 | GET /opsapi/users?size=1 호출 | items 가 1건 반환된다 | BRA-REQ-126 | BRA-FN-OPUSER-009 | 2026-12-08 |
| 100 | 경계 | B3 | 고정 운영 키 설정 상태 | GET /opsapi/users?size=100 호출 | items 가 100건 반환된다 | BRA-REQ-126 | BRA-FN-OPUSER-010 | 2026-12-08 |
| 101 | 경계 | B4 | 고정 운영 키 설정 상태 | GET /opsapi/users?size=101 호출 | items 가 100건 반환된다 | BRA-REQ-126 | BRA-FN-OPUSER-011 | 2026-12-08 |
| 102 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/users?page=0 호출 | page=1 과 같은 계정 목록이 반환된다 | BRA-REQ-127 | BRA-FN-OPUSER-012 | 2026-12-08 |
| 103 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/users?size=1000 호출 | items 가 한도인 100건 반환된다 | BRA-REQ-128 | BRA-FN-OPUSER-013 | 2026-12-08 |
| 104 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/users/{id} 를 두 번째 플레이어 계정 번호로 호출 | userName 이 두 번째 플레이어 아이디이고 characters · sanctions 가 든 200 응답이 반환된다 | BRA-REQ-129 · API GET /opsapi/users/{id} 200 | BRA-FN-OPUSER-014 | 2026-12-08 |
| 105 | 예외 | E1 | 고정 운영 키 설정 상태 | GET /opsapi/users/{id} 를 없는 계정 번호로 호출 | "NOT_FOUND" 코드의 404 응답이 반환된다 | BRA-REQ-196 · API GET /opsapi/users/{id} 404 | BRA-FN-OPUSER-039 | 2026-12-08 |
| 106 | 정상 | N1 | 일회용 계정 가입 상태 | POST /opsapi/users/{id}/sanctions 로 정지 제재 걸기 | type 이 SUSPEND 인 제재 한 건이 반환된다 | BRA-REQ-130 · API POST /opsapi/users/{id}/sanctions 200 · API GET /opsapi/users/{id} 200 | BRA-FN-OPUSER-015 | 2026-12-08 |
| 107 | 정상 | N1 | 일회용 계정 가입 상태 | endsAt 없이 정지 제재 걸기 | endsAt 이 null 인 제재가 반환된다 | BRA-REQ-131 | BRA-FN-OPUSER-016 | 2026-12-08 |
| 108 | 정상 | N1 | 일회용 계정 정지 상태 | POST /opsapi/sanctions/{id}/release 로 제재 풀기 | releasedAt · releasedBy · releaseReason 이 채워진 제재가 반환된다 | BRA-REQ-132 · API POST /opsapi/sanctions/{id}/release 200 | BRA-FN-OPUSER-017 | 2026-12-08 |
| 109 | 정상 | N2 | 고정 운영 키 설정 상태 | GET /opsapi/characters 를 두 번째 플레이어 캐릭터 이름으로 검색 | 두 번째 플레이어 캐릭터가 반환된다 | BRA-REQ-133 · API GET /opsapi/characters 200 | BRA-FN-OPUSER-019 | 2026-12-08 |
| 110 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/characters 를 두 번째 플레이어 캐릭터 번호로 호출 | 두 번째 플레이어 캐릭터가 반환된다 | BRA-REQ-133 | BRA-FN-OPUSER-018 | 2026-12-08 |
| 111 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/characters?q= 호출 | 캐릭터가 이름 순으로 반환된다 | BRA-REQ-134 | BRA-FN-OPUSER-020 | 2026-12-08 |
| 112 | 경계 | B1 | 이름이 겹치는 캐릭터 50명 | GET /opsapi/characters 를 50명이 걸리는 q 로 호출 | 캐릭터가 50명 반환된다 | BRA-REQ-134 · 보류 — 이름이 중복인 캐릭터 50명(캐릭터 만들기 API 는 가이드가 케이스에 못 쓰게 한 게임 서버 토큰이 필요하다) | 제거함(BRA-FN-OPUSER-021) | 2026-12-08 |
| 113 | 경계 | B2 | 서버 전체 캐릭터 51명 이상 | GET /opsapi/characters 를 51명이 걸리는 q 로 호출 | 캐릭터가 50명까지만 반환된다 | BRA-REQ-134 · 보류 — 서버 전체 캐릭터 51명 이상(지금 서버에 51명이 없고 캐릭터 만들기 API 는 가이드가 케이스에 못 쓰게 한 게임 서버 토큰이 필요하다) | 제거함(BRA-FN-OPUSER-022) | 2026-12-08 |
| 114 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/items/known 호출 | 아이템 이름 문자열 배열이 반환된다 | BRA-REQ-135 · API GET /opsapi/items/known 200 | BRA-FN-OPGRANT-001 | 2026-12-08 |
| 115 | 정상 | N1 | 두 번째 플레이어 캐릭터에 골드 지급 상태 | GET /opsapi/items/known 호출 | "System Currency Loot Item" 이 목록에 노출되지 않는다 | BRA-REQ-136 | BRA-FN-OPGRANT-002 | 2026-12-08 |
| 116 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/grants 호출 | total 과 지급 건 목록이 든 200 응답이 반환된다 | BRA-REQ-137 · API GET /opsapi/grants 200 | BRA-FN-OPGRANT-003 | 2026-12-08 |
| 117 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/grants 를 size 없이 호출 | items 가 20건 반환된다 | BRA-REQ-138 | BRA-FN-OPGRANT-004 | 2026-12-08 |
| 118 | 경계 | B1 | 고정 운영 키 설정 상태 | GET /opsapi/grants?size=0 호출 | items 가 1건 반환된다 | BRA-REQ-138 | BRA-FN-OPGRANT-005 | 2026-12-08 |
| 119 | 경계 | B2 | 고정 운영 키 설정 상태 | GET /opsapi/grants?size=1 호출 | items 가 1건 반환된다 | BRA-REQ-138 | BRA-FN-OPGRANT-006 | 2026-12-08 |
| 120 | 경계 | B3 | 고정 운영 키 설정 상태 | GET /opsapi/grants?size=100 호출 | items 가 100건 반환된다 | BRA-REQ-138 | BRA-FN-OPGRANT-007 | 2026-12-08 |
| 121 | 경계 | B4 | 고정 운영 키 설정 상태 | GET /opsapi/grants?size=101 호출 | items 가 100건 반환된다 | BRA-REQ-138 | BRA-FN-OPGRANT-008 | 2026-12-08 |
| 122 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 로 두 번째 플레이어 캐릭터에 체력 물약 1개 지급 | 지급 번호가 든 200 응답이 반환된다 | BRA-REQ-139 · API POST /opsapi/grants 200 · API GET /opsapi/grants 200 · API POST /opsapi/grants/{id}/recall 200 | BRA-FN-OPGRANT-009 | 2026-12-08 |
| 123 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 로 두 번째 플레이어 캐릭터 1명에게 지급 | 지급 건의 mails 가 1통 반환된다 | BRA-REQ-140 | BRA-FN-OPGRANT-010 | 2026-12-08 |
| 124 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 로 게임에 없는 아이템 이름 지급 | 응답 코드가 200 으로 반환된다 | BRA-REQ-141 | BRA-FN-OPGRANT-011 | 2026-12-08 |
| 125 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 로 두 번째 플레이어 캐릭터에 10 골드 지급 | 아이템 흐름 기록의 재화 이름이 "Gold" 로 반환된다 | BRA-REQ-142 | BRA-FN-OPGRANT-012 | 2026-12-08 |
| 126 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 로 두 번째 플레이어 캐릭터에 지급 | 지급 건의 우편 상태가 "SENT" 로 반환된다 | BRA-REQ-143 | BRA-FN-OPGRANT-013 | 2026-12-08 |
| 127 | 정상 | N1 | 두 번째 플레이어 캐릭터에 지급 상태 | POST /opsapi/grants/{id}/recall 호출 | recalled · partlyRecalled · alreadyTaken 이 든 200 응답이 반환된다 | BRA-REQ-144 | BRA-FN-OPGRANT-014 | 2026-12-08 |
| 128 | 정상 | N1 | 두 번째 플레이어 캐릭터에 지급 상태 | POST /opsapi/grants/{id}/recall 로 안 가져간 지급 회수 | recalled 가 1 로 반환된다 | BRA-REQ-145 | BRA-FN-OPGRANT-015 | 2026-12-08 |
| 129 | 정상 | N1 | "[QA]" 공지 2건 생성 상태 | GET /opsapi/notices 호출 | 공지가 번호가 큰 것부터 반환된다 | BRA-REQ-147 · API GET /opsapi/notices 200 | BRA-FN-OPNOTICE-003 | 2026-12-08 |
| 130 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 로 "[QA]" 공지 생성 | 공지 한 건이 든 200 응답이 반환된다 | BRA-REQ-148 · API POST /opsapi/notices 200 · API GET /opsapi/notices 200 · API DELETE /opsapi/notices/{id} 204 | BRA-FN-OPNOTICE-004 | 2026-12-08 |
| 131 | 정상 | N1 | "[QA]" 공지 1건 생성 상태 | PUT /opsapi/notices/{id} 로 제목 변경 | 변경한 제목의 공지가 반환된다 | BRA-REQ-149 · API PUT /opsapi/notices/{id} 200 | BRA-FN-OPNOTICE-005 | 2026-12-08 |
| 132 | 정상 | N1 | "[QA]" 공지 1건 생성 상태 | DELETE /opsapi/notices/{id} 호출 | 본문 없는 204 응답이 반환된다 | BRA-REQ-150 · API DELETE /opsapi/notices/{id} 204 | BRA-FN-OPNOTICE-006 | 2026-12-08 |
| 133 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/maintenance 호출 | id 가 1 인 점검 설정이 반환된다 | BRA-REQ-151 · API GET /opsapi/maintenance 200 | BRA-FN-OPMAINT-001 | 2026-12-08 |
| 134 | 정상 | N1 | 고정 운영 키 설정 상태 | PUT /opsapi/maintenance 로 내일 시작하는 점검 켜기 | 보낸 문구와 enabled true 가 든 점검 설정이 반환된다 | BRA-REQ-153 · API PUT /opsapi/maintenance 200 | BRA-FN-OPMAINT-002 | 2026-12-08 |
| 135 | 정상 | N1 | 고정 운영 키 설정 상태 | PUT /opsapi/maintenance 로 allowedAccountIds [1, 2] 저장 | allowedAccountIds 가 "1,2" 문자열로 반환된다 | BRA-REQ-154 | BRA-FN-OPMAINT-003 | 2026-12-08 |
| 136 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/logs/audit 호출 | 작업 기록이 최신순으로 반환된다 | BRA-REQ-155 · API GET /opsapi/logs/audit 200 | BRA-FN-OPLOG-001 | 2026-12-08 |
| 137 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/logs/audit 를 size 없이 호출 | items 가 50건 반환된다 | BRA-REQ-156 | BRA-FN-OPLOG-002 | 2026-12-08 |
| 138 | 경계 | B1 | 고정 운영 키 설정 상태 | GET /opsapi/logs/audit?size=0 호출 | items 가 1건 반환된다 | BRA-REQ-156 | BRA-FN-OPLOG-003 | 2026-12-08 |
| 139 | 경계 | B2 | 고정 운영 키 설정 상태 | GET /opsapi/logs/audit?size=1 호출 | items 가 1건 반환된다 | BRA-REQ-156 | BRA-FN-OPLOG-004 | 2026-12-08 |
| 140 | 경계 | B3 | 고정 운영 키 설정 상태 | GET /opsapi/logs/audit?size=200 호출 | items 가 200건 반환된다 | BRA-REQ-156 | BRA-FN-OPLOG-005 | 2026-12-08 |
| 141 | 경계 | B4 | 고정 운영 키 설정 상태 | GET /opsapi/logs/audit?size=201 호출 | items 가 200건 반환된다 | BRA-REQ-156 | BRA-FN-OPLOG-006 | 2026-12-08 |
| 142 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/logs/items 호출 | 아이템 흐름 기록이 최신순으로 반환된다 | BRA-REQ-157 · API GET /opsapi/logs/items 200 | BRA-FN-OPGRANT-016 | 2026-12-08 |
| 143 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/logs/items 를 size 없이 호출 | items 가 50건 반환된다 | BRA-REQ-158 | BRA-FN-OPGRANT-017 | 2026-12-08 |
| 144 | 경계 | B1 | 고정 운영 키 설정 상태 | GET /opsapi/logs/items?size=0 호출 | items 가 1건 반환된다 | BRA-REQ-158 | BRA-FN-OPGRANT-018 | 2026-12-08 |
| 145 | 경계 | B2 | 고정 운영 키 설정 상태 | GET /opsapi/logs/items?size=1 호출 | items 가 1건 반환된다 | BRA-REQ-158 | BRA-FN-OPGRANT-019 | 2026-12-08 |
| 146 | 경계 | B3 | 고정 운영 키 설정 상태 | GET /opsapi/logs/items?size=200 호출 | items 가 200건 반환된다 | BRA-REQ-158 | BRA-FN-OPGRANT-020 | 2026-12-08 |
| 147 | 경계 | B4 | 고정 운영 키 설정 상태 | GET /opsapi/logs/items?size=201 호출 | items 가 200건 반환된다 | BRA-REQ-158 | BRA-FN-OPGRANT-021 | 2026-12-08 |
| 148 | 예외 | E1 | 두 번째 플레이어 캐릭터에 지급 상태 | POST /opsapi/grants/{id}/recall 을 빈 사유로 호출 | "INVALID" 코드와 한국어 문구가 든 400 응답이 반환된다 | BRA-REQ-159 · API POST /opsapi/grants/{id}/recall 400 | BRA-FN-OPGRANT-022 | 2026-12-08 |
| 149 | 예외 | E1 | 일회용 계정 가입 상태 | POST /opsapi/users/{id}/sanctions 를 type "BAN" 으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-160 | BRA-FN-OPUSER-023 | 2026-12-08 |
| 150 | 경계 | B1 | 일회용 계정 가입 상태 | POST /opsapi/users/{id}/sanctions 를 0자 사유로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-161 · API POST /opsapi/users/{id}/sanctions 400 | BRA-FN-OPUSER-024 | 2026-12-08 |
| 151 | 경계 | B2 | 일회용 계정 가입 상태 | POST /opsapi/users/{id}/sanctions 를 1자 사유로 호출 | 제재 한 건이 든 200 응답이 반환된다 | BRA-REQ-161 | BRA-FN-OPUSER-025 | 2026-12-08 |
| 152 | 경계 | B3 | 일회용 계정 가입 상태 | POST /opsapi/users/{id}/sanctions 를 200자 사유로 호출 | 제재 한 건이 든 200 응답이 반환된다 | BRA-REQ-161 | BRA-FN-OPUSER-026 | 2026-12-08 |
| 153 | 경계 | B4 | 일회용 계정 가입 상태 | POST /opsapi/users/{id}/sanctions 를 201자 사유로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-161 | BRA-FN-OPUSER-027 | 2026-12-08 |
| 154 | 예외 | E1 | 일회용 계정 가입 상태 | POST /opsapi/users/{id}/sanctions 를 지금보다 앞인 endsAt 으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-162 | BRA-FN-OPUSER-028 | 2026-12-08 |
| 155 | 예외 | E1 | 일회용 계정 정지 상태 | POST /opsapi/users/{id}/sanctions 로 정지 제재 다시 걸기 | "ALREADY_ACTIVE" 코드의 409 응답이 반환된다 | BRA-REQ-163 · API POST /opsapi/users/{id}/sanctions 409 | BRA-FN-OPUSER-029 | 2026-12-08 |
| 156 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/users/{id}/sanctions 를 없는 계정 번호로 호출 | 응답 코드가 404 로 반환된다 | BRA-REQ-164 · API POST /opsapi/users/{id}/sanctions 404 | BRA-FN-OPUSER-030 | 2026-12-08 |
| 157 | 경계 | B1 | 일회용 계정 정지 상태 | POST /opsapi/sanctions/{id}/release 를 0자 사유로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-165 · API POST /opsapi/sanctions/{id}/release 400 | BRA-FN-OPUSER-031 | 2026-12-08 |
| 158 | 경계 | B2 | 일회용 계정 정지 상태 | POST /opsapi/sanctions/{id}/release 를 1자 사유로 호출 | 해제 정보가 채워진 제재가 든 200 응답이 반환된다 | BRA-REQ-165 | BRA-FN-OPUSER-032 | 2026-12-08 |
| 159 | 경계 | B3 | 일회용 계정 정지 상태 | POST /opsapi/sanctions/{id}/release 를 200자 사유로 호출 | 해제 정보가 채워진 제재가 든 200 응답이 반환된다 | BRA-REQ-165 | BRA-FN-OPUSER-033 | 2026-12-08 |
| 160 | 경계 | B4 | 일회용 계정 정지 상태 | POST /opsapi/sanctions/{id}/release 를 201자 사유로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-165 | BRA-FN-OPUSER-034 | 2026-12-08 |
| 161 | 예외 | E1 | 일회용 계정의 제재가 풀린 상태 | POST /opsapi/sanctions/{id}/release 로 풀린 제재 다시 풀기 | "NOT_ACTIVE" 코드의 409 응답이 반환된다 | BRA-REQ-166 · API POST /opsapi/sanctions/{id}/release 409 | BRA-FN-OPUSER-035 | 2026-12-08 |
| 162 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/sanctions/{id}/release 를 없는 제재 번호로 호출 | 응답 코드가 404 로 반환된다 | BRA-REQ-167 · API POST /opsapi/sanctions/{id}/release 404 | BRA-FN-OPUSER-036 | 2026-12-08 |
| 163 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 받는 캐릭터 0명으로 호출 | 응답 코드가 400 으로 반환된다 | BRA-REQ-168 · API POST /opsapi/grants 400 | BRA-FN-OPGRANT-023 | 2026-12-08 |
| 164 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 받는 캐릭터 1명으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-168 | BRA-FN-OPGRANT-024 | 2026-12-08 |
| 165 | 경계 | B3 | 서로 다른 캐릭터 50명 | POST /opsapi/grants 를 받는 캐릭터 50명으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-168 · 보류 — 지급을 받아도 되는 서로 다른 캐릭터 50명(캐릭터 만들기 API 는 가이드가 케이스에 못 쓰게 한 게임 서버 토큰이 필요하다) | 제거함(BRA-FN-OPGRANT-025) | 2026-12-08 |
| 166 | 경계 | B4 | 서로 다른 캐릭터 51명 | POST /opsapi/grants 를 받는 캐릭터 51명으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-168 · 보류 — 지급을 받아도 되는 서로 다른 캐릭터 51명(캐릭터 만들기 API 는 가이드가 케이스에 못 쓰게 한 게임 서버 토큰이 필요하다) | 제거함(BRA-FN-OPGRANT-026) | 2026-12-08 |
| 167 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 두 번째 플레이어 캐릭터 번호 51개로 호출 | 우편 1통의 200 응답이 반환된다 | BRA-REQ-169 | BRA-FN-OPGRANT-027 | 2026-12-08 |
| 168 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 빈 characterIds 로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-170 | BRA-FN-OPGRANT-028 | 2026-12-08 |
| 169 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 없는 캐릭터 번호가 섞인 characterIds 로 호출 | "NOT_FOUND" 코드의 404 응답이 반환된다 | BRA-REQ-171 · API POST /opsapi/grants 404 | BRA-FN-OPGRANT-029 | 2026-12-08 |
| 170 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 아이템 5종으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-172 | BRA-FN-OPGRANT-030 | 2026-12-08 |
| 171 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 아이템 6종으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-172 | BRA-FN-OPGRANT-031 | 2026-12-08 |
| 172 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 0자 아이템 이름으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-173 | BRA-FN-OPGRANT-032 | 2026-12-08 |
| 173 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 1자 아이템 이름으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-173 | BRA-FN-OPGRANT-033 | 2026-12-08 |
| 174 | 경계 | B3 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 100자 아이템 이름으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-173 | BRA-FN-OPGRANT-034 | 2026-12-08 |
| 175 | 경계 | B4 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 101자 아이템 이름으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-173 | BRA-FN-OPGRANT-035 | 2026-12-08 |
| 176 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 수량 0개로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-174 | BRA-FN-OPGRANT-036 | 2026-12-08 |
| 177 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 수량 1개로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-174 | BRA-FN-OPGRANT-037 | 2026-12-08 |
| 178 | 경계 | B3 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 수량 99개로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-174 | BRA-FN-OPGRANT-038 | 2026-12-08 |
| 179 | 경계 | B4 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 수량 100개로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-174 | BRA-FN-OPGRANT-039 | 2026-12-08 |
| 180 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 아이템 1종과 재화 0 으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-175 | BRA-FN-OPGRANT-040 | 2026-12-08 |
| 181 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 재화 1,000,000 으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-175 | BRA-FN-OPGRANT-041 | 2026-12-08 |
| 182 | 경계 | B3 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 재화 1,000,001 로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-175 | BRA-FN-OPGRANT-042 | 2026-12-08 |
| 183 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 재화 -1 로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-175 | BRA-FN-OPGRANT-065 | 2026-12-08 |
| 184 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 아이템 없이 재화 0 으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-176 | BRA-FN-OPGRANT-043 | 2026-12-08 |
| 185 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 0자 제목으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-177 | BRA-FN-OPGRANT-044 | 2026-12-08 |
| 186 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 1자 제목으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-177 | BRA-FN-OPGRANT-045 | 2026-12-08 |
| 187 | 경계 | B3 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 50자 제목으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-177 | BRA-FN-OPGRANT-046 | 2026-12-08 |
| 188 | 경계 | B4 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 51자 제목으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-177 | BRA-FN-OPGRANT-047 | 2026-12-08 |
| 189 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 500자 본문으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-178 | BRA-FN-OPGRANT-048 | 2026-12-08 |
| 190 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 501자 본문으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-178 | BRA-FN-OPGRANT-049 | 2026-12-08 |
| 191 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 0자 사유로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-179 | BRA-FN-OPGRANT-050 | 2026-12-08 |
| 192 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 1자 사유로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-179 | BRA-FN-OPGRANT-051 | 2026-12-08 |
| 193 | 경계 | B3 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 200자 사유로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-179 | BRA-FN-OPGRANT-052 | 2026-12-08 |
| 194 | 경계 | B4 | 고정 운영 키 설정 상태 | POST /opsapi/grants 를 201자 사유로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-179 | BRA-FN-OPGRANT-053 | 2026-12-08 |
| 195 | 경계 | B1 | 두 번째 플레이어 캐릭터에 지급 상태 | POST /opsapi/grants/{id}/recall 을 0자 사유로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-180 | BRA-FN-OPGRANT-054 | 2026-12-08 |
| 196 | 경계 | B2 | 두 번째 플레이어 캐릭터에 지급 상태 | POST /opsapi/grants/{id}/recall 을 1자 사유로 호출 | 회수 결과가 든 200 응답이 반환된다 | BRA-REQ-180 | BRA-FN-OPGRANT-055 | 2026-12-08 |
| 197 | 경계 | B3 | 두 번째 플레이어 캐릭터에 지급 상태 | POST /opsapi/grants/{id}/recall 을 200자 사유로 호출 | 회수 결과가 든 200 응답이 반환된다 | BRA-REQ-180 | BRA-FN-OPGRANT-056 | 2026-12-08 |
| 198 | 경계 | B4 | 두 번째 플레이어 캐릭터에 지급 상태 | POST /opsapi/grants/{id}/recall 을 201자 사유로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-180 | BRA-FN-OPGRANT-057 | 2026-12-08 |
| 199 | 예외 | E1 | 회수한 지급 1건 | POST /opsapi/grants/{id}/recall 로 다시 회수 | "ALREADY_RECALLED" 코드의 409 응답이 반환된다 | BRA-REQ-181 · API POST /opsapi/grants/{id}/recall 409 | BRA-FN-OPGRANT-058 | 2026-12-08 |
| 200 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/grants/{id}/recall 을 없는 지급 번호로 호출 | 응답 코드가 404 로 반환된다 | BRA-REQ-182 · API POST /opsapi/grants/{id}/recall 404 | BRA-FN-OPGRANT-059 | 2026-12-08 |
| 201 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 0자 제목으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-183 | BRA-FN-OPNOTICE-007 | 2026-12-08 |
| 202 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 1자 제목으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-183 | BRA-FN-OPNOTICE-008 | 2026-12-08 |
| 203 | 경계 | B3 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 60자 제목으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-183 | BRA-FN-OPNOTICE-009 | 2026-12-08 |
| 204 | 경계 | B4 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 61자 제목으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-183 | BRA-FN-OPNOTICE-010 | 2026-12-08 |
| 205 | 경계 | B1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 0자 내용으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-184 | BRA-FN-OPNOTICE-011 | 2026-12-08 |
| 206 | 경계 | B2 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 1자 내용으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-184 | BRA-FN-OPNOTICE-012 | 2026-12-08 |
| 207 | 경계 | B3 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 1,000자 내용으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-184 | BRA-FN-OPNOTICE-013 | 2026-12-08 |
| 208 | 경계 | B4 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 1,001자 내용으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-184 | BRA-FN-OPNOTICE-014 | 2026-12-08 |
| 209 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 시작보다 앞인 endsAt 으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-185 | BRA-FN-OPNOTICE-015 | 2026-12-08 |
| 210 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 startsAt 없이 호출 | startsAt 이 호출 전후 서버 시각 사이로 반환된다 | BRA-REQ-186 | BRA-FN-OPNOTICE-016 | 2026-12-08 |
| 211 | 정상 | N2 | 시작 시각이 내일인 "[QA]" 공지 1건 | PUT /opsapi/notices/{id} 를 startsAt 없이 호출 | startsAt 이 호출 전후 서버 시각 사이로 반환된다 | BRA-REQ-186 | BRA-FN-OPNOTICE-017 | 2026-12-08 |
| 212 | 정상 | N1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 enabled 없이 호출 | enabled 가 false 로 반환된다 | BRA-REQ-187 | BRA-FN-OPNOTICE-018 | 2026-12-08 |
| 213 | 예외 | E1 | 고정 운영 키 설정 상태 | PUT /opsapi/notices/{id} 를 없는 번호로 호출 | 응답 코드가 404 로 반환된다 | BRA-REQ-188 · API PUT /opsapi/notices/{id} 404 | BRA-FN-OPNOTICE-019 | 2026-12-08 |
| 214 | 예외 | E1 | 고정 운영 키 설정 상태 | DELETE /opsapi/notices/{id} 를 없는 번호로 호출 | 응답 코드가 404 로 반환된다 | API DELETE /opsapi/notices/{id} 404 | BRA-FN-OPNOTICE-027 | 2026-12-08 |
| 215 | 예외 | E1 | "[QA]" 공지 1건 생성 상태 | PUT /opsapi/notices/{id} 를 빈 제목으로 호출 | 응답 코드가 400 으로 반환된다 | API PUT /opsapi/notices/{id} 400 | BRA-FN-OPNOTICE-024 | 2026-12-08 |
| 216 | 경계 | B1 | 점검 꺼짐 상태 | PUT /opsapi/maintenance 를 300자 문구로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-189 | BRA-FN-OPMAINT-004 | 2026-12-08 |
| 217 | 경계 | B2 | 점검 꺼짐 상태 | PUT /opsapi/maintenance 를 301자 문구로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-189 · API PUT /opsapi/maintenance 400 | BRA-FN-OPMAINT-005 | 2026-12-08 |
| 218 | 경계 | B3 | 고정 운영 키 설정 상태 | PUT /opsapi/maintenance 를 enabled true 와 0자 문구로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-189 | BRA-FN-OPMAINT-006 | 2026-12-08 |
| 219 | 경계 | B4 | 고정 운영 키 설정 상태 | PUT /opsapi/maintenance 를 enabled true 와 1자 문구로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-189 | BRA-FN-OPMAINT-007 | 2026-12-08 |
| 220 | 예외 | E1 | 고정 운영 키 설정 상태 | PUT /opsapi/maintenance 를 시작보다 앞인 endsAt 으로 호출 | "INVALID" 코드의 400 응답이 반환된다 | BRA-REQ-190 | BRA-FN-OPMAINT-008 | 2026-12-08 |
| 221 | 정상 | N1 | 고정 운영 키 설정 상태 | PUT /opsapi/maintenance 를 없는 계정 번호 999999 가 든 allowedAccountIds 로 호출 | 999999 가 허용 목록에 저장된다 | BRA-REQ-191 | BRA-FN-OPMAINT-009 | 2026-12-08 |
| 222 | 정상 | N1 | 일회용 계정이 점검 허용 목록 안 | POST /api/login 을 맞는 비밀번호로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-192 | BRA-FN-AUTH-037 | 2026-12-08 |
| 223 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/logs/audit?size=200 호출 | 모든 작업 기록의 area 가 AUTH · SANCTION · GRANT · NOTICE · MAINTENANCE 가운데 하나로 반환된다 | BRA-REQ-193 | BRA-FN-OPLOG-007 | 2026-12-08 |
| 224 | 정상 | N1 | 고정 운영 키 설정 상태 | GET /opsapi/logs/items?size=200 호출 | 모든 아이템 흐름의 kind 가 GRANTED · TAKEN · RECALLED 가운데 하나로 반환된다 | BRA-REQ-194 | BRA-FN-OPGRANT-060 | 2026-12-08 |
| 225 | 예외 | E1 | 비로그인 상태 | POST /opsapi/login 을 없는 아이디로 호출 | "UNAUTHORIZED" 코드와 "아이디 또는 비밀번호가 맞지 않습니다" 문구의 401 응답이 반환된다 | BRA-REQ-195 · API POST /opsapi/login 401 | BRA-FN-OPUSER-037 | 2026-12-08 |
| 226 | 예외 | E2 | 운영자 계정 | POST /opsapi/login 을 틀린 비밀번호로 호출 | "UNAUTHORIZED" 코드와 "아이디 또는 비밀번호가 맞지 않습니다" 문구의 401 응답이 반환된다 | BRA-REQ-195 | BRA-FN-OPUSER-038 | 2026-12-08 |
| 227 | 예외 | E1 | 일회용 계정 채팅 금지 상태 | POST /opsapi/users/{id}/sanctions 로 채팅 금지 다시 걸기 | 409 응답의 code 가 "ALREADY_ACTIVE" 로 반환된다 | BRA-REQ-197 | BRA-FN-OPUSER-040 | 2026-12-08 |
| 228 | 예외 | E1 | 고정 운영 키 설정 상태 | POST /opsapi/notices 를 깨진 JSON 본문으로 호출 | application/problem+json 형식의 400 응답이 반환된다 | BRA-REQ-198 · API POST /opsapi/notices 400 | BRA-FN-OPNOTICE-020 | 2026-12-08 |
| 229 | 정상 | N1 | "[QA]" 공지를 만들고 지운 상태 | POST /opsapi/notices 로 "[QA]" 공지 하나 더 생성 | 새 공지 번호가 지운 번호보다 크게 반환된다 | BRA-REQ-199 | BRA-FN-OPNOTICE-021 | 2026-12-08 |
| 230 | 정상 | N1 | 비로그인 상태 | GET / 호출 | "AnyMMO Account" 큰 제목과 Username · Password 입력 · [Login] 버튼 · "or" · [Create Account] 버튼이 반환된다 | BRA-REQ-200 | BRA-FN-WEB-001 | 2026-12-08 |
| 231 | 정상 | N1 | 비로그인 상태 | GET /Account 호출 | 홈으로 302 이동한다 | BRA-REQ-201 | BRA-FN-WEB-002 | 2026-12-08 |
| 232 | 정상 | N1 | 비로그인 상태 | GET /Account/RegisterSuccess 호출 | "Success" 큰 제목 · "You have successfully registered. You may now login." 안내 · [Proceed to Login] 버튼이 반환된다 | BRA-REQ-202 | BRA-FN-WEB-003 | 2026-12-08 |
| 233 | 정상 | N1 | 일반 회원 웹 로그인 상태 | GET /Account/Logout 호출 | 홈으로 302 이동한다 | BRA-REQ-203 | BRA-FN-WEB-004 | 2026-12-08 |
| 234 | 예외 | E1 | 비로그인 상태 | GET /Account/Dashboard 를 쿠키 없이 호출 | "/Home?ReturnUrl=/Account/Dashboard" 로 302 이동한다 | BRA-REQ-204 | BRA-FN-WEB-005 | 2026-12-08 |
| 235 | 예외 | E1 | 비로그인 상태 | GET /Account/Edit 를 쿠키 없이 호출 | "/Home?ReturnUrl=/Account/Edit" 로 302 이동한다 | BRA-REQ-205 | BRA-FN-WEB-006 | 2026-12-08 |
| 236 | 예외 | E1 | 비로그인 상태 | GET /Account/ChangePassword 를 쿠키 없이 호출 | "/Home?ReturnUrl=/Account/ChangePassword" 로 302 이동한다 | BRA-REQ-206 | BRA-FN-WEB-007 | 2026-12-08 |
| 237 | 예외 | E1 | 비로그인 상태 | GET /Account/Delete 를 쿠키 없이 호출 | "/Home?ReturnUrl=/Account/Delete" 로 302 이동한다 | BRA-REQ-207 | BRA-FN-WEB-008 | 2026-12-08 |
| 238 | 정상 | N1 | 비로그인 상태 | GET /Home/Privacy 호출 | "Use this page to detail your site's privacy policy." 문구가 곧은 따옴표로 반환된다 | BRA-REQ-208 | BRA-FN-WEB-009 | 2026-12-08 |
| 239 | 정상 | N1 | 비로그인 상태 | GET /Home/Error 호출 | 오류 화면이 200 응답으로 반환된다 | BRA-REQ-209 | BRA-FN-WEB-010 | 2026-12-08 |
| 240 | 정상 | N1 | 비로그인 상태 | 홈 화면 GET / 호출 | 탭 제목이 "Home Page - Account Manager" 로 반환된다 | BRA-REQ-210 | BRA-FN-WEB-011 | 2026-12-08 |
| 241 | 정상 | N1 | 비로그인 상태 | 계정 만들기 화면 GET /Account/Create 호출 | 탭 제목이 "Create Account - Account Manager" 로 반환된다 | BRA-REQ-211 | BRA-FN-WEB-012 | 2026-12-08 |
| 242 | 정상 | N1 | 비로그인 상태 | 가입 완료 화면 GET /Account/RegisterSuccess 호출 | 탭 제목이 "Details - Account Manager" 로 반환된다 | BRA-REQ-212 | BRA-FN-WEB-013 | 2026-12-08 |
| 243 | 정상 | N1 | 비로그인 상태 | 로그인 화면 GET /Account/Login 호출 | 탭 제목이 "Login - Account Manager" 로 반환된다 | BRA-REQ-213 | BRA-FN-WEB-014 | 2026-12-08 |
| 244 | 정상 | N1 | 일반 회원 웹 로그인 상태 | 대시보드 화면 GET /Account/Dashboard 호출 | 탭 제목이 "Dashboard - Account Manager" 로 반환된다 | BRA-REQ-214 | BRA-FN-WEB-015 | 2026-12-08 |
| 245 | 정상 | N1 | 일반 회원 웹 로그인 상태 | 정보 수정 화면 GET /Account/Edit 호출 | 탭 제목이 "Edit Account Details - Account Manager" 로 반환된다 | BRA-REQ-215 | BRA-FN-WEB-016 | 2026-12-08 |
| 246 | 정상 | N1 | 일반 회원 웹 로그인 상태 | 비밀번호 바꾸기 화면 GET /Account/ChangePassword 호출 | 탭 제목이 "Change Password - Account Manager" 로 반환된다 | BRA-REQ-216 | BRA-FN-WEB-017 | 2026-12-08 |
| 247 | 정상 | N1 | 비로그인 상태 | 계정 상세 화면 GET /Account/Details/1 호출 | 탭 제목이 "Details - Account Manager" 로 반환된다 | BRA-REQ-217 | BRA-FN-WEB-018 | 2026-12-08 |
| 248 | 정상 | N1 | 비로그인 상태 | 개인정보 화면 GET /Home/Privacy 호출 | 탭 제목이 "Privacy Policy - Account Manager" 로 반환된다 | BRA-REQ-218 | BRA-FN-WEB-019 | 2026-12-08 |
| 249 | 정상 | N1 | 비로그인 상태 | 오류 화면 GET /Home/Error 호출 | 탭 제목이 "Error - Account Manager" 로 반환된다 | BRA-REQ-219 | BRA-FN-WEB-020 | 2026-12-08 |
| 250 | 정상 | N1 | 비로그인 상태 | 홈 화면 GET / 의 상단 메뉴 읽기 | [AccountService] · [Home] · [Account] · [Downloads] 링크가 반환된다 | BRA-REQ-221 | BRA-FN-WEB-021 | 2026-12-08 |
| 251 | 정상 | N1 | 비로그인 상태 | 홈 화면 GET / 의 하단 읽기 | "© 2023 - AccountService - Privacy" 하단 문구와 [Privacy] 링크가 반환된다 | BRA-REQ-222 | BRA-FN-WEB-022 | 2026-12-08 |
| 252 | 정상 | N1 | 비로그인 상태 | 홈 화면 GET / 의 이름 읽기 | 브랜드 "AccountService" · 탭 제목 "Account Manager" · 큰 제목 "AnyMMO Account" 가 반환된다 | BRA-REQ-223 · 화면 검사 — 브랜드 이름 | BRA-FN-WEB-023 | 2026-12-08 |
| 253 | 정상 | N1 | 임시 데이터 ErrorMessage 있음 | ErrorMessage 를 담는 화면 호출 | 본문 위에 빨간 알림이 반환된다 | BRA-REQ-224 · 보류 — ErrorMessage 를 채우는 동작(기획서에 그 동작이 없다) | 제거함(BRA-FN-WEB-024) | 2026-12-08 |
| 254 | 정상 | N1 | 비로그인 상태 | GET /Account/Create 호출 | UserName · Email · Password · Repeat Password 입력과 [Create] · [Back to Login] 버튼이 반환된다 | BRA-REQ-225 | BRA-FN-WEB-025 | 2026-12-08 |
| 255 | 예외 | E1 | 비로그인 상태 | POST /Account/Create 를 이미 있는 일반 회원 아이디로 호출 | "Username not available" 본문의 400 응답이 반환된다 | BRA-REQ-227 | BRA-FN-WEB-026 | 2026-12-08 |
| 256 | 정상 | N1 | 비로그인 상태 | POST /Account/Create 를 새 아이디로 호출 | "/Account/RegisterSuccess" 로 302 이동한다 | BRA-REQ-228 | BRA-FN-WEB-027 | 2026-12-08 |
| 257 | 정상 | N1 | 비로그인 상태 | POST /Account/Create 를 특수문자가 든 120자 아이디로 호출 | "/Account/RegisterSuccess" 로 302 이동한다 | BRA-REQ-229 | BRA-FN-WEB-028 | 2026-12-08 |
| 258 | 예외 | E1 | 비로그인 상태 | POST /Account/Create 를 일반 회원 아이디를 대문자로 바꾼 값으로 호출 | 응답 코드가 400 으로 반환된다 | BRA-REQ-230 | BRA-FN-WEB-029 | 2026-12-08 |
| 259 | 정상 | N1 | 비로그인 상태 | POST /Account/Create 를 빈 비밀번호로 호출 | "/Account/RegisterSuccess" 로 302 이동한다 | BRA-REQ-231 | BRA-FN-WEB-030 | 2026-12-08 |
| 260 | 정상 | N1 | 비로그인 상태 | POST /Account/Create 를 서로 다른 비밀번호 · 확인 칸으로 호출 | "/Account/RegisterSuccess" 로 302 이동한다 | BRA-REQ-232 | BRA-FN-WEB-031 | 2026-12-08 |
| 261 | 정상 | N1 | 비로그인 상태 | POST /Account/Create 를 이메일 "not-an-email" 로 호출 | "/Account/RegisterSuccess" 로 302 이동한다 | BRA-REQ-233 | BRA-FN-WEB-032 | 2026-12-08 |
| 262 | 정상 | N1 | 같은 이메일로 가입한 계정 1개 | POST /Account/Create 를 같은 이메일의 새 아이디로 호출 | "/Account/RegisterSuccess" 로 302 이동한다 | BRA-REQ-234 | BRA-FN-WEB-033 | 2026-12-08 |
| 263 | 예외 | E1 | 비로그인 상태 | POST /Account/Create 를 위조 방지 토큰 없이 호출 | 응답 코드가 400 으로 반환된다 | BRA-REQ-235 | BRA-FN-WEB-034 | 2026-12-08 |
| 264 | 정상 | N1 | 비로그인 상태 | GET /Account/Login 호출 | Username · Password 입력 · [Login] 버튼 · "Login" 큰 제목 · [Home] 링크가 반환된다 | BRA-REQ-236 | BRA-FN-WEB-035 | 2026-12-08 |
| 265 | 정상 | N1 | 일반 회원 계정 | POST /Account/Login 을 맞는 아이디와 비밀번호로 호출 | "/Account/Dashboard" 로 302 이동한다 | BRA-REQ-237 | BRA-FN-WEB-036 | 2026-12-08 |
| 266 | 정상 | N1 | 일반 회원 계정 | POST /Account/Login?page=1 을 맞는 아이디와 비밀번호로 호출 | "Login" 큰 제목의 로그인 화면이 200 으로 반환된다 | BRA-REQ-238 | BRA-FN-WEB-037 | 2026-12-08 |
| 267 | 예외 | E1 | 일회용 계정 가입 상태 | POST /Account/Login 을 틀린 비밀번호로 호출 | 오류 알림이 든 로그인 화면이 반환된다 | BRA-REQ-239 · 화면 검사 — 웹 로그인 실패 알림 | 제거함(BRA-FN-WEB-038) | 2026-12-08 |
| 268 | 정상 | N1 | 틀린 비밀번호로 5번 웹 로그인 실패 상태 | POST /Account/Login 을 맞는 비밀번호로 호출 | "/Account/Dashboard" 로 302 이동한다 | BRA-REQ-240 | BRA-FN-WEB-039 | 2026-12-08 |
| 269 | 정상 | N1 | 일회용 계정 정지 상태 | POST /Account/Login 을 맞는 비밀번호로 호출 | "/Account/Dashboard" 로 302 이동한다 | BRA-REQ-241 | BRA-FN-WEB-040 | 2026-12-08 |
| 270 | 정상 | N1 | 일반 회원 웹 로그인 상태 | GET /Account/Dashboard 호출 | "Account Dashboard" 큰 제목 · "Account Settings" 상자 · [Edit Details] · [Change Password] 버튼 · "Your Characters" · [Logout] 버튼이 반환된다 | BRA-REQ-242 | BRA-FN-WEB-041 | 2026-12-08 |
| 271 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | GET /Account/Dashboard 호출 | "Welcome back, " 뒤에 로그인한 일회용 계정 아이디가 든 환영 문구가 반환된다 | BRA-REQ-243 | BRA-FN-WEB-042 | 2026-12-08 |
| 272 | 정상 | N1 | 캐릭터 없는 계정 | GET /Account/Dashboard 호출 | "No characters found." 문구가 반환된다 | BRA-REQ-244 | BRA-FN-WEB-043 | 2026-12-08 |
| 273 | 정상 | N1 | 일반 회원 웹 로그인 상태 | GET /Account/Dashboard 호출 | 캐릭터 목록에 일반 회원 계정의 캐릭터 이름만 반환된다 | BRA-REQ-245 | BRA-FN-WEB-044 | 2026-12-08 |
| 274 | 정상 | N1 | 일반 회원 웹 로그인 상태 | GET /Account/Edit 호출 | "Edit Account Details" 큰 제목 · 읽기 전용 UserName · "Username cannot be changed." · Email 입력 · [Save Changes] · [Cancel] 버튼 · [Logout] 링크가 반환된다 | BRA-REQ-246 | BRA-FN-WEB-045 | 2026-12-08 |
| 275 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | POST /Account/Edit 로 새 이메일 저장 | "Profile updated successfully!" 알림의 대시보드로 이동한다 | BRA-REQ-247 | BRA-FN-WEB-046 | 2026-12-08 |
| 276 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | POST /Account/Edit 로 이메일 "not-an-email" 저장 | "/Account/Dashboard" 로 302 이동한다 | BRA-REQ-248 | BRA-FN-WEB-047 | 2026-12-08 |
| 277 | 예외 | E1 | 다른 일회용 계정 1개 | POST /Account/Edit 를 다른 계정 Id 로 제출 | 다른 계정의 이메일이 변경되지 않는다 | BRA-REQ-249 · 화면 검사 — 정보 수정 숨은 Id | 제거함(BRA-FN-WEB-048) | 2026-12-08 |
| 278 | 정상 | N1 | 일반 회원 웹 로그인 상태 | GET /Account/ChangePassword 호출 | "Security Settings" 큰 제목 · "Update Password" 카드 · Current Password · New Password · Confirm New Password 입력 · [Update Password] · [Cancel] 버튼이 반환된다 | BRA-REQ-250 | BRA-FN-WEB-049 | 2026-12-08 |
| 279 | 예외 | E1 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 현재 비밀번호 없이 호출 | 비밀번호 바꾸기 화면이 200 으로 다시 반환된다 | BRA-REQ-251 | BRA-FN-WEB-050 | 2026-12-08 |
| 280 | 예외 | E1 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 새 비밀번호 없이 호출 | 비밀번호 바꾸기 화면이 200 으로 다시 반환된다 | BRA-REQ-252 | BRA-FN-WEB-051 | 2026-12-08 |
| 281 | 경계 | B1 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 5자 새 비밀번호로 호출 | "The password must be at least 6 characters long." 문구가 반환된다 | BRA-REQ-253 | BRA-FN-WEB-052 | 2026-12-08 |
| 282 | 경계 | B2 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 6자 새 비밀번호로 호출 | "Password changed successfully!" 알림의 대시보드로 이동한다 | BRA-REQ-253 | BRA-FN-WEB-053 | 2026-12-08 |
| 283 | 경계 | B3 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 100자 새 비밀번호로 호출 | "Password changed successfully!" 알림의 대시보드로 이동한다 | BRA-REQ-253 | BRA-FN-WEB-054 | 2026-12-08 |
| 284 | 경계 | B4 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 101자 새 비밀번호로 호출 | "The password must be at least 6 characters long." 문구가 반환된다 | BRA-REQ-253 | BRA-FN-WEB-055 | 2026-12-08 |
| 285 | 예외 | E1 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 서로 다른 새 비밀번호 · 확인으로 호출 | "The new password and confirmation password do not match." 문구가 반환된다 | BRA-REQ-254 | BRA-FN-WEB-056 | 2026-12-08 |
| 286 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 소문자 6자 새 비밀번호로 호출 | "/Account/Dashboard" 로 302 이동한다 | BRA-REQ-255 | BRA-FN-WEB-057 | 2026-12-08 |
| 287 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 현재와 같은 새 비밀번호로 호출 | "/Account/Dashboard" 로 302 이동한다 | BRA-REQ-256 | BRA-FN-WEB-058 | 2026-12-08 |
| 288 | 예외 | E1 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 를 틀린 현재 비밀번호로 호출 | "Current password is incorrect." 문구가 반환된다 | BRA-REQ-257 | BRA-FN-WEB-059 | 2026-12-08 |
| 289 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | POST /Account/ChangePassword 로 새 비밀번호 저장 | "Password changed successfully!" 알림의 대시보드로 이동한다 | BRA-REQ-258 | BRA-FN-WEB-060 | 2026-12-08 |
| 290 | 정상 | N1 | 비밀번호를 바꾼 상태 | 바꾸기 전 쿠키로 GET /Account/Dashboard 호출 | 대시보드가 200 으로 반환된다 | BRA-REQ-259 | BRA-FN-WEB-061 | 2026-12-08 |
| 291 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | GET /Account/Delete 호출 | 계정 삭제 화면이 200 으로 반환된다 | BRA-REQ-260 · 화면 검사 — 계정 삭제 화면 | 제거함(BRA-FN-WEB-062) | 2026-12-08 |
| 292 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | POST /Account/Delete 호출 | 홈으로 302 이동한다 | BRA-REQ-261 | BRA-FN-WEB-063 | 2026-12-08 |
| 293 | 정상 | N1 | 비로그인 상태 | GET /Account/Details/1 을 쿠키 없이 호출 | 탭 제목 "Details - Account Manager" 화면이 200 으로 반환된다 | BRA-REQ-262 | BRA-FN-WEB-064 | 2026-12-08 |
| 294 | 정상 | N1 | 비로그인 상태 | GET /Authentication 호출 | 인증 인덱스 화면이 200 으로 반환된다 | BRA-REQ-263 · 화면 검사 — 인증 인덱스 화면 | 제거함(BRA-FN-WEB-065) | 2026-12-08 |
| 295 | 정상 | N1 | 게임 서버 공유 비밀 보유 | POST /api/serverlogin 으로 받은 서버 토큰 본문 해석 | 토큰 본문의 sharedSecret 이 공유 비밀과 같은 값으로 반환된다 | BRA-REQ-016 | BRA-FN-AUTH-039 | 2026-12-08 |
| 296 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/getallplayercharacters 를 게임 서버 토큰으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-019 | BRA-FN-AUTH-040 | 2026-12-08 |
| 297 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/getaccountrestrictions 를 게임 서버 토큰으로 호출 | 응답 코드가 200 으로 반환된다 | BRA-REQ-020 · API POST /api/getaccountrestrictions 200 | BRA-FN-AUTH-041 | 2026-12-08 |
| 298 | 예외 | E1 | 게임 서버 토큰 발급 상태 | GET /opsapi/summary 를 게임 서버 토큰으로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-021 · API GET /opsapi/summary 401 | BRA-FN-AUTH-042 | 2026-12-08 |
| 299 | 정상 | N1 | 게임 서버 공유 비밀 보유 | POST /api/serverlogin 을 맞는 공유 비밀로 호출 | 토큰과 accountId 0 이 든 200 응답이 반환된다 | BRA-REQ-039 · API POST /api/serverlogin 200 | BRA-FN-AUTH-043 | 2026-12-08 |
| 300 | 예외 | E1 | 운영자 로그인 전 상태 | GET /opsapi/summary 를 틀린 고정 운영 키로 호출 | 본문 없는 401 응답이 반환된다 | BRA-REQ-003 · 보류 — 틀린 키를 실을 헤더 이름(케이스에 적을 수 없는 비밀값이다) | BRA-FN-AUTH-038 | 2026-12-08 |
| 301 | 정상 | N1 | 일회용 계정 정지 상태 | POST /api/getaccountrestrictions 를 그 계정 번호로 호출 | suspended 가 true 로 반환된다 | BRA-REQ-116 | BRA-FN-STATUS-013 | 2026-12-08 |
| 302 | 정상 | N1 | 제재 없는 일반 회원 계정 | POST /api/getaccountrestrictions 를 없는 계정 번호로 호출 | 일반 회원 계정과 같은 suspended · chatMuted · maintenanceBlocked 값의 200 응답이 반환된다 | BRA-REQ-118 | BRA-FN-STATUS-014 | 2026-12-08 |
| 303 | 정상 | N1 | 일회용 계정 가입 상태 | POST /api/createplayercharacter 로 그 계정에 "qa-" 이름 캐릭터 생성 | 캐릭터 번호가 든 200 응답이 반환된다 | BRA-REQ-049 · API POST /api/createplayercharacter 200 · API POST /api/getplayercharacters 200 · API POST /api/deleteplayercharacter 200 | BRA-FN-DATA-024 | 2026-12-08 |
| 304 | 정상 | N1 | 일회용 계정 가입 상태 | POST /api/createplayercharacter 로 캐릭터 생성 | 그 캐릭터의 친구 목록이 getfriendlists 에 반환된다 | BRA-REQ-050 | BRA-FN-DATA-025 | 2026-12-08 |
| 305 | 정상 | N1 | 일회용 계정의 캐릭터 1명 | POST /api/saveplayercharacter 로 이름과 저장 데이터 변경 | 변경한 이름과 저장 데이터가 캐릭터 목록에 반환된다 | BRA-REQ-051 · API POST /api/saveplayercharacter 200 | BRA-FN-DATA-026 | 2026-12-08 |
| 306 | 정상 | N1 | 일회용 계정의 캐릭터 1명 | POST /api/deleteplayercharacter 로 그 캐릭터 삭제 | 그 캐릭터와 친구 목록이 목록에 반환되지 않는다 | BRA-REQ-052 · API POST /api/deleteplayercharacter 200 | BRA-FN-DATA-027 | 2026-12-08 |
| 307 | 정상 | N1 | 일회용 계정의 캐릭터 1명 | POST /api/getplayercharacters 를 그 계정 번호로 호출 | 그 캐릭터 1명만 반환된다 | BRA-REQ-053 · API POST /api/getplayercharacters 200 | BRA-FN-DATA-028 | 2026-12-08 |
| 308 | 정상 | N1 | 일회용 계정의 캐릭터 1명 | POST /api/getallplayercharacters 호출 | 일회용 계정 캐릭터와 일반 회원 캐릭터가 함께 반환된다 | BRA-REQ-054 · API POST /api/getallplayercharacters 200 | BRA-FN-DATA-029 | 2026-12-08 |
| 309 | 예외 | E1 | "qa-" 이름 캐릭터 1명 | POST /api/createplayercharacter 를 같은 이름으로 호출 | 응답 코드가 400 으로 반환된다 | BRA-REQ-055 · API POST /api/createplayercharacter 400 | BRA-FN-DATA-030 | 2026-12-08 |
| 310 | 예외 | E2 | "qa-" 소문자 이름 캐릭터 1명 | POST /api/createplayercharacter 를 대문자로만 바꾼 같은 이름으로 호출 | 응답 코드가 400 으로 반환된다 | BRA-REQ-055 | BRA-FN-DATA-031 | 2026-12-08 |
| 311 | 정상 | N2 | 일회용 계정 가입 상태 | POST /api/createplayercharacter 를 빈 이름으로 호출 | 빈 이름 캐릭터가 그 계정의 캐릭터 목록에 반환된다 | BRA-REQ-056 | BRA-FN-DATA-032 | 2026-12-08 |
| 312 | 정상 | N1 | 일회용 계정 가입 상태 | POST /api/createplayercharacter 를 100자 이름으로 호출 | 100자 이름 캐릭터가 그 계정의 캐릭터 목록에 반환된다 | BRA-REQ-056 | BRA-FN-DATA-033 | 2026-12-08 |
| 313 | 정상 | N3 | 일회용 계정 가입 상태 | POST /api/createplayercharacter 를 "<>&;%" 가 든 이름으로 호출 | 그 이름 그대로 캐릭터가 그 계정의 캐릭터 목록에 반환된다 | BRA-REQ-056 | BRA-FN-DATA-034 | 2026-12-08 |
| 314 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/createplayercharacter 를 없는 계정 번호로 호출 | 그 계정 번호의 캐릭터 목록에 만든 캐릭터가 반환된다 | BRA-REQ-057 | BRA-FN-DATA-035 | 2026-12-08 |
| 315 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/saveplayercharacter 를 없는 캐릭터 번호로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-058 · API POST /api/saveplayercharacter 400 | BRA-FN-DATA-036 | 2026-12-08 |
| 316 | 예외 | E1 | 다른 일회용 계정의 캐릭터 1명 | POST /api/saveplayercharacter 로 그 캐릭터 이름 변경 | 변경한 이름이 캐릭터 목록에 반환된다 | BRA-REQ-059 | BRA-FN-DATA-037 | 2026-12-08 |
| 317 | 예외 | E1 | 이름이 다른 "qa-" 캐릭터 2명 | POST /api/saveplayercharacter 로 둘째 캐릭터 이름을 첫째 이름으로 변경 | 두 캐릭터가 같은 이름으로 캐릭터 목록에 반환된다 | BRA-REQ-060 | BRA-FN-DATA-038 | 2026-12-08 |
| 318 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/deleteplayercharacter 를 없는 캐릭터 번호로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-061 · API POST /api/deleteplayercharacter 400 | BRA-FN-DATA-039 | 2026-12-08 |
| 319 | 예외 | E1 | 친구 목록이 없는 캐릭터 1명 | POST /api/deleteplayercharacter 로 그 캐릭터 삭제 | 캐릭터만 지워진 채 400 응답이 반환된다 | BRA-REQ-062 · 보류 — 친구 목록이 없는 캐릭터(API 로 만든 캐릭터는 늘 친구 목록이 같이 생긴다) | BRA-FN-DATA-040 | 2026-12-08 |
| 320 | 정상 | N3 | "qa-" 캐릭터 1명에게 보낸 우편 1통 | POST /api/deleteplayercharacter 로 그 캐릭터 삭제 | 그 우편이 getmailmessage 에 200 으로 반환된다 | BRA-REQ-063 | BRA-FN-DATA-041 | 2026-12-08 |
| 321 | 정상 | N2 | 가방에 아이템 인스턴스 1개가 든 "qa-" 캐릭터 1명 | POST /api/deleteplayercharacter 로 그 캐릭터 삭제 | 그 아이템 인스턴스가 getiteminstances 에 반환된다 | BRA-REQ-063 | BRA-FN-DATA-042 | 2026-12-08 |
| 322 | 정상 | N1 | 길드 MemberList 에 든 "qa-" 캐릭터 1명 | POST /api/deleteplayercharacter 로 그 캐릭터 삭제 | 길드 저장 데이터의 MemberList 에 그 캐릭터 번호가 반환된다 | BRA-REQ-063 | BRA-FN-DATA-043 | 2026-12-08 |
| 323 | 정상 | N1 | 캐릭터가 없는 일회용 계정 | POST /api/getplayercharacters 를 그 계정 번호로 호출 | playerCharacters 가 빈 배열인 200 응답이 반환된다 | BRA-REQ-064 | BRA-FN-DATA-044 | 2026-12-08 |
| 324 | 정상 | N1 | 두 번째 플레이어 계정의 캐릭터 보유 | POST /api/getplayercharacters 를 두 번째 플레이어 계정 번호로 호출 | 두 번째 플레이어의 캐릭터가 반환된다 | BRA-REQ-065 | BRA-FN-DATA-045 | 2026-12-08 |
| 325 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/getplayercharacters 를 글자 AccountId 로 호출 | 응답 코드가 400 으로 반환된다 | API POST /api/getplayercharacters 400 | BRA-FN-DATA-102 | 2026-12-08 |
| 326 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/createguild 로 GuildName 이 "qa-" 인 길드 생성 | 길드 번호가 든 200 응답이 반환된다 | BRA-REQ-066 · API POST /api/createguild 200 · API POST /api/getguilds 200 · API POST /api/deleteguild 200 | BRA-FN-DATA-046 | 2026-12-08 |
| 327 | 정상 | N1 | "qa-" 길드 1개 | POST /api/saveguild 로 저장 데이터 변경 | 변경한 저장 데이터가 길드 목록에 반환된다 | BRA-REQ-067 · API POST /api/saveguild 200 | BRA-FN-DATA-047 | 2026-12-08 |
| 328 | 정상 | N1 | "qa-" 길드 1개 | POST /api/deleteguild 로 그 길드 삭제 | 그 길드가 길드 목록에 반환되지 않는다 | BRA-REQ-068 · API POST /api/deleteguild 200 | BRA-FN-DATA-048 | 2026-12-08 |
| 329 | 정상 | N1 | "qa-" 길드 2개 | POST /api/getguilds 호출 | 두 길드가 길드 목록에 반환된다 | BRA-REQ-069 · API POST /api/getguilds 200 | BRA-FN-DATA-049 | 2026-12-08 |
| 330 | 예외 | E1 | GuildName 이 "qa-" 인 길드 1개 | POST /api/createguild 를 같은 GuildName 으로 호출 | 같은 GuildName 의 길드 2개가 길드 목록에 반환된다 | BRA-REQ-070 | BRA-FN-DATA-050 | 2026-12-08 |
| 331 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/createguild 로 "qa-" 길드 생성 | 그 길드의 name 이 빈 문자열로 반환된다 | BRA-REQ-071 | BRA-FN-DATA-051 | 2026-12-08 |
| 332 | 예외 | E2 | 게임 서버 토큰 발급 상태 | POST /api/saveguild 를 없는 길드 번호로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-072 · API POST /api/saveguild 400 | BRA-FN-DATA-052 | 2026-12-08 |
| 333 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/deleteguild 를 없는 길드 번호로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-072 · API POST /api/deleteguild 400 | BRA-FN-DATA-053 | 2026-12-08 |
| 334 | 정상 | N1 | 저장 데이터 GuildId 가 "qa-" 길드인 캐릭터 1명 | POST /api/deleteguild 로 그 길드 삭제 | 캐릭터 저장 데이터의 GuildId 가 지운 길드 번호로 반환된다 | BRA-REQ-073 | BRA-FN-DATA-054 | 2026-12-08 |
| 335 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/createguild 를 숫자 SaveData 로 호출 | 응답 코드가 400 으로 반환된다 | API POST /api/createguild 400 | BRA-FN-DATA-097 | 2026-12-08 |
| 336 | 정상 | N1 | "qa-" 캐릭터 1명 | POST /api/savefriendlist 로 친구 목록 저장 데이터 변경 | 변경한 저장 데이터가 친구 목록에 반환된다 | BRA-REQ-074 · API POST /api/savefriendlist 200 | BRA-FN-DATA-055 | 2026-12-08 |
| 337 | 정상 | N1 | "qa-" 캐릭터 2명 | POST /api/getfriendlists 호출 | 두 캐릭터의 친구 목록이 반환된다 | BRA-REQ-075 · API POST /api/getfriendlists 200 | BRA-FN-DATA-056 | 2026-12-08 |
| 338 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/savefriendlist 를 없는 캐릭터 번호로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-076 · API POST /api/savefriendlist 400 | BRA-FN-DATA-057 | 2026-12-08 |
| 339 | 정상 | N1 | 일회용 계정 가입 상태 | POST /api/createplayercharacter 로 캐릭터 생성 | 그 캐릭터 친구 목록의 saveData 가 빈 문자열로 반환된다 | BRA-REQ-077 | BRA-FN-DATA-058 | 2026-12-08 |
| 340 | 예외 | E1 | "qa-" 캐릭터 1명 | POST /api/savefriendlist 로 없는 캐릭터 번호를 친구로 저장 | 없는 캐릭터 번호가 든 친구 목록이 반환된다 | BRA-REQ-078 | BRA-FN-DATA-059 | 2026-12-08 |
| 341 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/createauctionitem 으로 경매 물품 생성 | 경매 물품 번호가 든 200 응답이 반환된다 | BRA-REQ-079 · API POST /api/createauctionitem 200 · API POST /api/getauctionitems 200 · API POST /api/deleteauctionitem 200 | BRA-FN-DATA-060 | 2026-12-08 |
| 342 | 정상 | N1 | 경매 물품 1개 | POST /api/saveauctionitem 으로 저장 데이터 변경 | 변경한 저장 데이터가 경매 물품 목록에 반환된다 | BRA-REQ-080 · API POST /api/saveauctionitem 200 | BRA-FN-DATA-061 | 2026-12-08 |
| 343 | 정상 | N1 | 경매 물품 1개 | POST /api/deleteauctionitem 으로 그 경매 물품 삭제 | 그 경매 물품이 경매 물품 목록에 반환되지 않는다 | BRA-REQ-081 · API POST /api/deleteauctionitem 200 | BRA-FN-DATA-062 | 2026-12-08 |
| 344 | 정상 | N1 | 경매 물품 2개 | POST /api/getauctionitems 호출 | 두 경매 물품이 경매 물품 목록에 반환된다 | BRA-REQ-082 · API POST /api/getauctionitems 200 | BRA-FN-DATA-063 | 2026-12-08 |
| 345 | 예외 | E2 | 게임 서버 토큰 발급 상태 | POST /api/saveauctionitem 을 없는 경매 물품 번호로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-083 · API POST /api/saveauctionitem 400 | BRA-FN-DATA-064 | 2026-12-08 |
| 346 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/deleteauctionitem 을 없는 경매 물품 번호로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-083 · API POST /api/deleteauctionitem 400 | BRA-FN-DATA-065 | 2026-12-08 |
| 347 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/createauctionitem 을 CurrencyAmount 가 -100 인 저장 데이터로 호출 | CurrencyAmount 가 -100 인 저장 데이터가 경매 물품 목록에 반환된다 | BRA-REQ-084 | BRA-FN-DATA-066 | 2026-12-08 |
| 348 | 예외 | E1 | 경매 물품 1개 | POST /api/createauctionitem 을 같은 저장 데이터로 다시 호출 | 같은 저장 데이터의 경매 물품 2개가 경매 물품 목록에 반환된다 | BRA-REQ-085 | BRA-FN-DATA-067 | 2026-12-08 |
| 349 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/createauctionitem 을 숫자 SaveData 로 호출 | 응답 코드가 400 으로 반환된다 | API POST /api/createauctionitem 400 | BRA-FN-DATA-099 | 2026-12-08 |
| 350 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/createiteminstance 로 아이템 인스턴스 생성 | 행 번호가 든 200 응답이 반환된다 | BRA-REQ-086 · API POST /api/createiteminstance 200 · API POST /api/getiteminstances 200 · API POST /api/deleteiteminstance 200 | BRA-FN-DATA-068 | 2026-12-08 |
| 351 | 정상 | N1 | 아이템 인스턴스 1개 | POST /api/saveiteminstance 로 저장 데이터 변경 | 변경한 저장 데이터가 아이템 인스턴스 목록에 반환된다 | BRA-REQ-087 · API POST /api/saveiteminstance 200 | BRA-FN-DATA-069 | 2026-12-08 |
| 352 | 정상 | N1 | 아이템 인스턴스 1개 | POST /api/deleteiteminstance 로 그 아이템 인스턴스 삭제 | 그 아이템 인스턴스가 아이템 인스턴스 목록에 반환되지 않는다 | BRA-REQ-088 · API POST /api/deleteiteminstance 200 | BRA-FN-DATA-070 | 2026-12-08 |
| 353 | 정상 | N1 | 아이템 인스턴스 2개 | POST /api/getiteminstances 호출 | 두 아이템 인스턴스가 아이템 인스턴스 목록에 반환된다 | BRA-REQ-089 · API POST /api/getiteminstances 200 | BRA-FN-DATA-071 | 2026-12-08 |
| 354 | 정상 | N1 | ItemInstanceId 가 2의 53제곱을 넘는 아이템 인스턴스 1개 | POST /api/getiteminstances 호출 | 그 ItemInstanceId 가 끝자리까지 같은 글자로 반환된다 | BRA-REQ-090 | BRA-FN-DATA-072 | 2026-12-08 |
| 355 | 예외 | E1 | 아이템 인스턴스 1개 | POST /api/createiteminstance 를 같은 ItemInstanceId 로 다시 호출 | 같은 ItemInstanceId 의 행 2개가 아이템 인스턴스 목록에 반환된다 | BRA-REQ-091 | BRA-FN-DATA-075 | 2026-12-08 |
| 356 | 정상 | N2 | 같은 ItemInstanceId 의 행 2개 | POST /api/saveiteminstance 로 저장 데이터 변경 | 첫 행의 저장 데이터만 변경된다 | BRA-REQ-091 | BRA-FN-DATA-073 | 2026-12-08 |
| 357 | 정상 | N1 | 같은 ItemInstanceId 의 행 2개 | POST /api/deleteiteminstance 로 그 ItemInstanceId 삭제 | 둘째 행만 아이템 인스턴스 목록에 반환된다 | BRA-REQ-091 | BRA-FN-DATA-074 | 2026-12-08 |
| 358 | 예외 | E2 | 게임 서버 토큰 발급 상태 | POST /api/saveiteminstance 를 없는 ItemInstanceId 로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-092 · API POST /api/saveiteminstance 400 | BRA-FN-DATA-076 | 2026-12-08 |
| 359 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/deleteiteminstance 를 없는 ItemInstanceId 로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-092 · API POST /api/deleteiteminstance 400 | BRA-FN-DATA-077 | 2026-12-08 |
| 360 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/createiteminstance 를 게임에 없는 아이템 이름으로 호출 | 그 아이템 이름의 저장 데이터가 아이템 인스턴스 목록에 반환된다 | BRA-REQ-093 | BRA-FN-DATA-078 | 2026-12-08 |
| 361 | 정상 | N2 | 게임 서버 토큰 발급 상태 | POST /api/createiteminstance 를 게임에 없는 ItemQuality 로 호출 | 그 ItemQuality 의 저장 데이터가 아이템 인스턴스 목록에 반환된다 | BRA-REQ-093 | BRA-FN-DATA-079 | 2026-12-08 |
| 362 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/createiteminstance 를 글자 ItemInstanceId 로 호출 | 응답 코드가 400 으로 반환된다 | API POST /api/createiteminstance 400 | BRA-FN-DATA-101 | 2026-12-08 |
| 363 | 정상 | N1 | "qa-" 캐릭터 1명 | POST /api/createmailmessage 로 그 캐릭터에게 우편 생성 | 우편 번호가 든 200 응답이 반환된다 | BRA-REQ-094 · API POST /api/createmailmessage 200 · API POST /api/getmailmessage 200 · API POST /api/deletemailmessage 200 | BRA-FN-DATA-080 | 2026-12-08 |
| 364 | 정상 | N1 | "qa-" 캐릭터에게 보낸 우편 1통 | POST /api/savemailmessage 로 저장 데이터 변경 | 변경한 저장 데이터가 우편 조회에 반환된다 | BRA-REQ-095 · API POST /api/savemailmessage 200 | BRA-FN-DATA-081 | 2026-12-08 |
| 365 | 정상 | N1 | "qa-" 캐릭터에게 보낸 우편 1통 | POST /api/deletemailmessage 로 그 우편 삭제 | 그 우편이 캐릭터 우편 목록에 반환되지 않는다 | BRA-REQ-096 · API POST /api/deletemailmessage 200 | BRA-FN-DATA-082 | 2026-12-08 |
| 366 | 정상 | N1 | 우편 2통을 받은 "qa-" 캐릭터 1명 | POST /api/getmailmessages 를 그 캐릭터 번호로 호출 | 그 캐릭터의 우편 2통만 반환된다 | BRA-REQ-097 · API POST /api/getmailmessages 200 | BRA-FN-DATA-083 | 2026-12-08 |
| 367 | 정상 | N1 | "qa-" 캐릭터에게 보낸 우편 1통 | POST /api/getmailmessage 를 그 우편 번호로 호출 | 보낸 저장 데이터의 우편이 반환된다 | BRA-REQ-098 · API POST /api/getmailmessage 200 | BRA-FN-DATA-084 | 2026-12-08 |
| 368 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/savemailmessage 를 없는 우편 번호로 호출 | "Error occured on server.  See server logs for more details." 본문의 400 응답이 반환된다 | BRA-REQ-099 · API POST /api/savemailmessage 400 | BRA-FN-DATA-085 | 2026-12-08 |
| 369 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/deletemailmessage 를 없는 우편 번호로 호출 | "Delete mail message failed.  Message not found." 본문의 400 응답이 반환된다 | BRA-REQ-100 · API POST /api/deletemailmessage 400 | BRA-FN-DATA-086 | 2026-12-08 |
| 370 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/getmailmessage 를 없는 우편 번호로 호출 | "Mail message not found." 본문의 400 응답이 반환된다 | BRA-REQ-101 · API POST /api/getmailmessage 400 | BRA-FN-DATA-087 | 2026-12-08 |
| 371 | 정상 | N1 | 우편이 없는 "qa-" 캐릭터 1명 | POST /api/getmailmessages 를 그 캐릭터 번호로 호출 | mailMessages 가 빈 배열인 200 응답이 반환된다 | BRA-REQ-102 | BRA-FN-DATA-088 | 2026-12-08 |
| 372 | 정상 | N1 | 게임 서버 토큰 발급 상태 | POST /api/createmailmessage 를 없는 캐릭터 번호로 호출 | 만든 우편이 우편 조회에 반환된다 | BRA-REQ-103 | BRA-FN-DATA-089 | 2026-12-08 |
| 373 | 예외 | E2 | 다른 일회용 계정 캐릭터에게 보낸 우편 1통 | POST /api/getmailmessage 로 그 우편 조회 | 그 우편이 200 으로 반환된다 | BRA-REQ-104 | BRA-FN-DATA-090 | 2026-12-08 |
| 374 | 예외 | E1 | 다른 일회용 계정 캐릭터에게 보낸 우편 1통 | POST /api/deletemailmessage 로 그 우편 삭제 | 응답 코드가 200 으로 반환된다 | BRA-REQ-104 | BRA-FN-DATA-091 | 2026-12-08 |
| 375 | 정상 | N2 | "qa-" 캐릭터 1명 | POST /api/createmailmessage 를 첨부 칸 30개인 저장 데이터로 호출 | 첨부 칸 30개인 저장 데이터가 우편 조회에 반환된다 | BRA-REQ-105 | BRA-FN-DATA-092 | 2026-12-08 |
| 376 | 정상 | N1 | "qa-" 캐릭터 1명 | POST /api/createmailmessage 를 500자 제목의 저장 데이터로 호출 | 500자 제목의 저장 데이터가 우편 조회에 반환된다 | BRA-REQ-105 | BRA-FN-DATA-093 | 2026-12-08 |
| 377 | 정상 | N1 | 두 번째 플레이어 캐릭터에 체력 물약 1개 지급 상태 | POST /api/savemailmessage 로 그 지급 우편을 첨부 없이 저장 | 지급 기록의 우편 상태가 "TAKEN" 으로 반환된다 | BRA-REQ-106 | BRA-FN-DATA-094 | 2026-12-08 |
| 378 | 정상 | N1 | 두 번째 플레이어 캐릭터에 체력 물약 1개 지급 상태 | POST /api/deletemailmessage 로 그 지급 우편 삭제 | 지급 기록의 우편 상태가 "TAKEN" 또는 "DELETED_BY_PLAYER" 로 반환된다 | BRA-REQ-107 | BRA-FN-DATA-095 | 2026-12-08 |
| 379 | 정상 | N1 | "qa-" 캐릭터 1명 | POST /api/createmailmessage 를 JSON 이 아닌 글 SaveData 로 호출 | 보낸 글 그대로 우편 조회에 반환된다 | BRA-REQ-108 | BRA-FN-DATA-096 | 2026-12-08 |
| 380 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/getmailmessages 를 글자 PlayerCharacterId 로 호출 | 응답 코드가 400 으로 반환된다 | API POST /api/getmailmessages 400 | BRA-FN-DATA-098 | 2026-12-08 |
| 381 | 예외 | E1 | 게임 서버 토큰 발급 상태 | POST /api/createmailmessage 를 글자 PlayerCharacterId 로 호출 | 응답 코드가 400 으로 반환된다 | API POST /api/createmailmessage 400 | BRA-FN-DATA-100 | 2026-12-08 |
| 382 | 정상 | N1 | 두 번째 플레이어 캐릭터에 아이템 2개 지급 후 1개만 가져간 상태 | POST /opsapi/grants/{id}/recall 호출 | 지급 기록의 우편 상태가 "PARTLY_RECALLED" 로 반환된다 | BRA-REQ-146 | BRA-FN-OPGRANT-066 | 2026-12-08 |
| 383 | 정상 | N2 | 두 번째 플레이어 캐릭터에 아이템 2개 지급 후 1개만 가져간 상태 | POST /opsapi/grants/{id}/recall 호출 | 그 우편이 getmailmessage 에 200 으로 반환된다 | BRA-REQ-146 | BRA-FN-OPGRANT-067 | 2026-12-08 |
| 384 | 정상 | N1 | ErrorMessage 가 든 임시 데이터 | ErrorMessage 를 채운 뒤 보여 주는 화면 호출 | 본문 위에 빨간 오류 알림이 노출된다 | BRA-REQ-224 · 보류 — ErrorMessage 를 채우는 동작(채우는 곳은 웹 로그인 실패뿐인데 넣는 값이 비어 있다) | BRA-FN-WEB-066 | 2026-12-08 |
| 385 | 예외 | E1 | 일회용 계정 가입 상태 | POST /Account/Login 을 틀린 비밀번호로 호출 | 로그인 화면의 빨간 오류 알림 노출 여부가 기대값과 일치한다 | BRA-REQ-239 · 화면 검사 — 웹 로그인 실패 알림 | BRA-FN-WEB-067 | 2026-12-08 |
| 386 | 예외 | E1 | 일회용 계정 웹 로그인 상태 | POST /Account/Edit 를 다른 일회용 계정 Id 로 제출 | 다른 계정 이메일 변경 여부가 기대값과 일치한다 | BRA-REQ-249 · 화면 검사 — 정보 수정 숨은 Id | BRA-FN-WEB-068 | 2026-12-08 |
| 387 | 정상 | N1 | 일회용 계정 웹 로그인 상태 | GET /Account/Delete 호출 | 응답 코드가 기대값과 일치한다 | BRA-REQ-260 · 화면 검사 — 계정 삭제 화면 | BRA-FN-WEB-069 | 2026-12-08 |
| 388 | 정상 | N1 | 비로그인 상태 | GET /Authentication 호출 | 응답 코드가 기대값과 일치한다 | BRA-REQ-263 · 화면 검사 — 인증 인덱스 화면 | BRA-FN-WEB-070 | 2026-12-08 |

## 제외

| 요구 | 종류 | 사유 |
|------|------|------|
| BRA-REQ-004 | 환경 한계 | 게임 서버 다시 켜기 — API 서버 설정의 AdminKey 를 32자 미만으로 바꿔 다시 띄워야 한다 |
| BRA-REQ-007 | 환경 한계 | 케이스 한도를 넘는 기다림 — 쿠키 만료를 보려면 10분 동안 아무 요청 없이 기다려야 한다 |
| BRA-REQ-008 | 환경 한계 | 시계 넘기기 — 게임 계정 토큰 만료 1일을 보려면 서버 시계를 앞으로 돌려야 한다 |
| BRA-REQ-009 | 환경 한계 | 시계 넘기기 — 게임 서버 토큰 만료 1일을 보려면 서버 시계를 앞으로 돌려야 한다 |
| BRA-REQ-010 | 환경 한계 | 시계 넘기기 — 운영자 토큰 만료 12시간을 보려면 서버 시계를 앞으로 돌려야 한다 |
| BRA-REQ-027 | 환경 한계 | 게임 서버 다시 켜기 — API 서버의 운영자 서명 키를 바꿔 다시 띄워야 한다 |
| BRA-REQ-031 | 테스트 가치 없음 | 겪는 것 없음 — 비밀번호 해시 방식은 API 응답 어디에도 드러나지 않는다 |
| BRA-REQ-152 | 환경 한계 | 서버 전체 초기화 — 점검 설정을 한 번도 바꾸지 않은 처음 상태로 되돌려야 한다 |
| BRA-REQ-220 | 테스트 가치 없음 | 겪는 것 없음 — 계정 안내는 홈으로 302 이동해 탭 제목이 화면에 나오지 않는다 |
| BRA-REQ-226 | 테스트 가치 없음 | 겪는 것 없음 — 전화번호는 화면 · API 어디에도 나오지 않는다 |
| BRA-REQ-264 | 환경 한계 | 게임 서버 다시 켜기 — 운영자 계정은 서버를 처음 켤 때 설정 값으로만 만들고 만드는 API 가 없다 |
| BRA-REQ-265 | 환경 한계 | 게임 서버 다시 켜기 — 저장 중 DB 오류를 내려면 DB 연결을 끊은 채 서버를 다시 띄워야 한다 |
| API POST /api/getguilds 400 | 만들 수 없는 응답 | 본문을 읽지 않는 API 라 400 을 내는 요청 조건이 문서에 없다 |
| API POST /api/getfriendlists 400 | 만들 수 없는 응답 | 본문을 읽지 않는 API 라 400 을 내는 요청 조건이 문서에 없다 |
| API POST /api/getauctionitems 400 | 만들 수 없는 응답 | 본문을 읽지 않는 API 라 400 을 내는 요청 조건이 문서에 없다 |
| API POST /api/getiteminstances 400 | 만들 수 없는 응답 | 본문을 읽지 않는 API 라 400 을 내는 요청 조건이 문서에 없다 |
| API POST /api/getallplayercharacters 400 | 만들 수 없는 응답 | 본문을 읽지 않는 API 라 400 을 내는 요청 조건이 문서에 없다 |
