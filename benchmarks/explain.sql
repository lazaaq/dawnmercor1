-- Query bantu untuk phpMyAdmin (tab SQL) saat menganalisis rekap nilai.
-- Ganti @event dengan id event benchmark:  SELECT id FROM events WHERE slug = 'bench-recap';
SET @event = (SELECT id FROM events WHERE slug = 'bench-recap');

-- 1. Indeks yang ada di tabel-tabel panas.
SELECT table_name, index_name, GROUP_CONCAT(column_name ORDER BY seq_in_index) AS columns
FROM information_schema.statistics
WHERE table_schema = DATABASE()
  AND table_name IN ('attempts', 'attempt_sections', 'attempt_answers', 'participants', 'questions', 'question_options')
GROUP BY table_name, index_name
ORDER BY table_name, index_name;

-- 2. Ukuran data event benchmark.
SELECT
  (SELECT COUNT(*) FROM attempts WHERE event_id = @event) AS attempts,
  (SELECT COUNT(*) FROM attempt_sections s JOIN attempts a ON a.id = s.attempt_id WHERE a.event_id = @event) AS sections,
  (SELECT COUNT(*) FROM attempt_answers x JOIN attempt_sections s ON s.id = x.attempt_section_id
     JOIN attempts a ON a.id = s.attempt_id WHERE a.event_id = @event) AS answers;

-- 3. Query yang dijalankan baseline berulang kali (N+1). Lihat kolom type/key/rows.
EXPLAIN SELECT * FROM attempts WHERE event_id = @event;
EXPLAIN SELECT * FROM attempt_sections WHERE attempt_id = 1 ORDER BY sort;
EXPLAIN SELECT * FROM attempt_answers WHERE attempt_section_id = 1;

-- 4. Contoh agregasi set-based (kandidat optimasi) — cek rencana eksekusinya sebelum/sesudah menambah indeks.
EXPLAIN
SELECT s.tryout_section_id, COUNT(*) AS taken, AVG(s.score), MAX(s.score), MIN(s.score),
       SUM(s.correct), SUM(s.wrong), SUM(s.blank)
FROM attempt_sections s
JOIN attempts a ON a.id = s.attempt_id
WHERE a.event_id = @event AND s.finished_at IS NOT NULL
GROUP BY s.tryout_section_id;

EXPLAIN
SELECT x.question_id, SUM(x.is_correct = 1) AS correct, SUM(x.is_correct = 0) AS wrong
FROM attempt_answers x
JOIN attempt_sections s ON s.id = x.attempt_section_id
JOIN attempts a ON a.id = s.attempt_id
WHERE a.event_id = @event AND s.finished_at IS NOT NULL
GROUP BY x.question_id;
