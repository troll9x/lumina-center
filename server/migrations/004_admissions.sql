ALTER TABLE branches ADD COLUMN public_enquiries_enabled INTEGER NOT NULL DEFAULT 0 CHECK(public_enquiries_enabled IN(0,1));
CREATE TABLE public_enquiries (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id),
 applicant TEXT NOT NULL, guardian TEXT NOT NULL, phone TEXT NOT NULL, message TEXT NOT NULL,
 consent_at TEXT NOT NULL, created_at TEXT NOT NULL, converted_record_id TEXT REFERENCES records(id)
) STRICT;
