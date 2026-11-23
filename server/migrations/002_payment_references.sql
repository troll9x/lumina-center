CREATE TABLE payment_references (
 branch_id TEXT NOT NULL REFERENCES branches(id), reference TEXT NOT NULL,
 receipt_id TEXT NOT NULL, PRIMARY KEY(branch_id,reference),
 FOREIGN KEY(branch_id,receipt_id) REFERENCES receipt_index(branch_id,id)
) STRICT;
ALTER TABLE adjustments ADD COLUMN receipt_id TEXT;
CREATE TABLE lesson_rooms (
 branch_id TEXT NOT NULL REFERENCES branches(id), lesson_id TEXT NOT NULL, room_id TEXT NOT NULL REFERENCES records(id),
 PRIMARY KEY(branch_id,lesson_id)
) STRICT;
