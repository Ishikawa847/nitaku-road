-- 結果ごとの挑戦回数だけを数える（個人やIPアドレスは保存しない）
CREATE TABLE tally (
  correct INTEGER NOT NULL,            -- 正解数 0〜10
  tenths  INTEGER NOT NULL DEFAULT 0,  -- 全問正解のタイム（0.1秒単位）。それ以外は 0
  plays   INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (correct, tenths)
) WITHOUT ROWID;
