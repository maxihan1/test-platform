-- 가이드에 준비 경로가 없어 테스트를 못 쓴 요구 · 작성 실행이 받아 간 가이드 버전 (공통/4-데이터모델 "준비 경로 요청 표")

-- migrate:up

-- 사본이다. 스캔마다 그 서비스 몫을 지우고 요구사항 표 "제외" 의 준비 경로 없음 줄에서 다시 채운다(req_hold 와 같다)
CREATE TABLE req_prep_need (
  service_id BIGINT NOT NULL REFERENCES service(id),
  req_id     TEXT   NOT NULL,
  need       TEXT   NOT NULL,
  PRIMARY KEY (service_id, req_id)
);

-- 에이전트가 가이드를 받을 때 서버가 적는다. 0 은 가이드가 없었다, NULL 은 이 필드 전 실행이다
ALTER TABLE authoring_request ADD COLUMN guide_version INTEGER CHECK (guide_version IS NULL OR guide_version >= 0);

-- migrate:down

ALTER TABLE authoring_request DROP COLUMN IF EXISTS guide_version;
DROP TABLE IF EXISTS req_prep_need;
