-- 작성 결과의 기획서와 다름 판정 표
-- 본문은 공통/4-데이터모델 「기획서와 다름 판정 표」 SQL 을 그대로 옮긴 것이다 (LEFT-F1-79)

-- migrate:up

-- (작성 실행, 케이스) 한 행. 정식 실행 번호가 없어 run_case_note 와 따로 둔다
CREATE TABLE authoring_case_diff (
  request_id     BIGINT      NOT NULL REFERENCES authoring_request(id) ON DELETE CASCADE,   -- 기획서와 다름을 보고한 작성 실행
  tc_id          TEXT        NOT NULL,   -- 완료 보고 result.specDiffers 의 tcId 그대로. 반영 전 케이스라 외래 키를 걸지 않는다
  verdict        TEXT        NOT NULL CHECK (verdict IN ('BUG', 'RULE')),   -- 이슈 등록 · PRD 수정
  marked_by      TEXT        NOT NULL,
  marked_by_name TEXT        NOT NULL,   -- 스냅샷
  marked_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (request_id, tc_id)        -- 두 사람이 눌러도 한 줄 — 처음 것이 남는다
);

-- migrate:down

DROP TABLE IF EXISTS authoring_case_diff;
