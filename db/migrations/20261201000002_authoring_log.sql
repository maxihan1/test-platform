-- 작성 상세 「AI 작업 기록」 — 메인 AI 가 한 말과 대기 · 결과 · 세션 · 중단 · 응답 없음 같은 에이전트 기록을 쌓는다 (docs/spec/공통/4-데이터모델.md 「작성 기록 칸」 · 도메인/작성 §7 「작성 모니터링」)

-- migrate:up

-- 에이전트가 30초 신호(PATCH …/stage)에 새 줄만 실어 보낸다. 요청 행이 지워질 때만 같이 지운다(폐기는 행을 남긴다)
-- grafana_ro 에는 안 준다 — 작성 상세 응답만 읽고 어느 패널도 안 읽는다. 메인 AI 의 말이 그대로 남는 표다
CREATE TABLE authoring_log (
  id         BIGSERIAL   PRIMARY KEY,
  request_id BIGINT      NOT NULL REFERENCES authoring_request(id) ON DELETE CASCADE,
  at         TIMESTAMPTZ NOT NULL,
  -- SAID 메인 AI 가 한 말 · WAIT 대기 · RESULT 실행 확인 결과 · SESSION 세션 시작 · STOP 세션 중단 · SILENT 응답 없음
  kind       TEXT        NOT NULL CHECK (kind IN ('SAID', 'WAIT', 'RESULT', 'SESSION', 'STOP', 'SILENT')),
  text       TEXT        NOT NULL CHECK (char_length(text) BETWEEN 1 AND 300),
  -- 응답 없음(SILENT)만 — 출력이 다시 나온 때. 화면이 「16:27~16:51」로 적는다
  until_at   TIMESTAMPTZ
);
CREATE INDEX authoring_log_request_idx ON authoring_log (request_id, id);

-- migrate:down

DROP TABLE IF EXISTS authoring_log;
