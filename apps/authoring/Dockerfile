# 작성 에이전트 컨테이너. 화면이 세운 줄을 서버 안에서 집어 claude -p 로 케이스를 만들고 PR 을 낸다 (SPEC 도메인/작성 §3.6)
# 러너와 같은 Playwright 이미지에서 시작한다 — 관문 3회 실행이 브라우저를 쓰고, 태그가 @playwright/test 와 같아야 한다
FROM mcr.microsoft.com/playwright:v1.63.0-jammy

# gh 는 배포판 것이 너무 낡아(`--match-head-commit` 등) GitHub 공식 저장소에서 받는다.
# pandoc 은 docx 를 글자로 바꾼다 — 맥의 textutil 자리다 (2026-09-23 게이트 1)
RUN apt-get update \
 && apt-get install -y --no-install-recommends ca-certificates curl git pandoc \
 && curl -fsSL https://cli.github.com/packages/githubcli-archive-keyring.gpg -o /usr/share/keyrings/githubcli-archive-keyring.gpg \
 && echo "deb [arch=$(dpkg --print-architecture) signed-by=/usr/share/keyrings/githubcli-archive-keyring.gpg] https://cli.github.com/packages stable main" \
      > /etc/apt/sources.list.d/github-cli.list \
 && apt-get update && apt-get install -y --no-install-recommends gh \
 && rm -rf /var/lib/apt/lists/*

# 게임 작성이 빌드 zip 안 데이터 묶음(악마 · 웨이브 · 식물 값)과 dll 칸 이름을 꺼내 전략 계산에 쓴다 (도메인/게임 §3.10 「게임 정보 먼저 쌓기」 · 2026-11-27 사용자).
# TypeTreeGeneratorAPI 는 dll 을 읽는 네이티브 라이브러리를 품어 .NET 이 필요 없다. 판은 맥에서 실측한 것으로 고정한다
RUN apt-get update \
 && apt-get install -y --no-install-recommends python3 python3-venv \
 && rm -rf /var/lib/apt/lists/* \
 && python3 -m venv /opt/unitypy \
 && /opt/unitypy/bin/pip install --no-cache-dir UnityPy==1.25.4 TypeTreeGeneratorAPI==0.0.10

# 이미지의 바탕 판 — `-p`·`--disallowedTools` 인자 동작을 실측한 판이다(2026-12-23 에 2.1.354 로 다시 확인).
# 메인 기본값 Opus 5.6 은 2.1.354 이상이 필요하니 이 값을 그 아래로 적지 않는다. 켜면 에이전트가 stable 로 올리고
# 점검(깃발)을 못 넘으면 이 판으로 되돌린다 (2026-09-24 게이트 1). claude 의 자체 업데이터는 compose 가 끈다
RUN npm install -g @anthropic-ai/claude-code@2.1.354

# 바탕 이미지의 브라우저 폴더는 0777 이다 — 자식(자리 uid)이 브라우저를 바꿔치기하면 다음 건(다른 서비스)의 관문이
# 그 코드를 돌린다. 읽기·실행만 남긴다 (2026-09-24 재검사)
RUN chmod -R go-w /ms-playwright

# 저장소는 실행할 때 /repo 로 붙는다. node_modules 는 그 위에 리눅스용 볼륨으로 덮는다 —
# 호스트(맥)의 것은 네이티브 부품이 달라 못 쓴다. 소유는 시작 스크립트가 HOST_UID 로 넘긴다(자식 uid 는 못 쓴다)
RUN mkdir -p /repo/node_modules

COPY apps/authoring/start.sh /usr/local/bin/authoring-start
RUN chmod 0755 /usr/local/bin/authoring-start

WORKDIR /repo
CMD ["authoring-start"]
