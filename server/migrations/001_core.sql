CREATE TABLE branches (
 id TEXT PRIMARY KEY, name TEXT NOT NULL, address TEXT NOT NULL DEFAULT '',
 legal_form TEXT NOT NULL, created_at TEXT NOT NULL
) STRICT;
CREATE TABLE accounts (
 id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE COLLATE NOCASE, name TEXT NOT NULL,
 password_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1 CHECK(active IN(0,1)),
 created_at TEXT NOT NULL
) STRICT;
CREATE TABLE grants (
 account_id TEXT NOT NULL REFERENCES accounts(id), branch_id TEXT NOT NULL REFERENCES branches(id),
 role TEXT NOT NULL CHECK(role IN('owner','director','branch_manager','accountant','admissions','teacher','student','parent')),
 teacher_id TEXT, student_id TEXT,
 PRIMARY KEY(account_id,branch_id)
) STRICT;
CREATE TABLE sessions (
 token_hash TEXT PRIMARY KEY, account_id TEXT NOT NULL REFERENCES accounts(id), csrf TEXT NOT NULL,
 expires_at INTEGER NOT NULL
) STRICT;
CREATE TABLE branch_state (
 branch_id TEXT PRIMARY KEY REFERENCES branches(id), revision INTEGER NOT NULL CHECK(revision>=0),
 data TEXT NOT NULL CHECK(json_valid(data))
) STRICT;
-- Projections are written in the SAME transaction as branch_state. They enforce
-- financial references/uniqueness; the legacy domain still consumes AppState.
CREATE TABLE invoice_index (
 branch_id TEXT NOT NULL REFERENCES branches(id), id TEXT NOT NULL, enrollment_id TEXT NOT NULL,
 student_id TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>=0),
 PRIMARY KEY(branch_id,id), UNIQUE(branch_id,enrollment_id)
) STRICT;
CREATE TABLE receipt_index (
 branch_id TEXT NOT NULL, id TEXT NOT NULL, invoice_id TEXT NOT NULL,
 amount INTEGER NOT NULL CHECK(amount>0), data TEXT NOT NULL CHECK(json_valid(data)),
 PRIMARY KEY(branch_id,id), FOREIGN KEY(branch_id,invoice_id) REFERENCES invoice_index(branch_id,id)
) STRICT;
CREATE TABLE payroll_expense_index (
 branch_id TEXT NOT NULL REFERENCES branches(id), payroll_id TEXT NOT NULL, expense_id TEXT NOT NULL,
 PRIMARY KEY(branch_id,payroll_id), UNIQUE(branch_id,expense_id)
) STRICT;
CREATE TABLE requests (
 account_id TEXT NOT NULL REFERENCES accounts(id), branch_id TEXT NOT NULL REFERENCES branches(id),
 request_key TEXT NOT NULL, fingerprint TEXT NOT NULL, result TEXT NOT NULL CHECK(json_valid(result)),
 created_at TEXT NOT NULL, PRIMARY KEY(account_id,branch_id,request_key)
) STRICT;
CREATE TABLE audit_log (
 id TEXT PRIMARY KEY, branch_id TEXT REFERENCES branches(id), actor_id TEXT NOT NULL REFERENCES accounts(id),
 action TEXT NOT NULL, detail TEXT NOT NULL, created_at TEXT NOT NULL
) STRICT;
CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit_log BEGIN SELECT RAISE(ABORT,'Audit is append-only'); END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit_log BEGIN SELECT RAISE(ABORT,'Audit is append-only'); END;
CREATE TRIGGER receipts_no_update BEFORE UPDATE ON receipt_index BEGIN SELECT RAISE(ABORT,'Receipts are immutable'); END;
CREATE TRIGGER receipts_no_delete BEFORE DELETE ON receipt_index BEGIN SELECT RAISE(ABORT,'Receipts are immutable'); END;
CREATE TABLE records (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id),
 kind TEXT NOT NULL CHECK(kind IN('member','agreement','decision','staff','contract','work','lead','assessment','program','room','equipment','reconciliation','recognition','distribution','bank')),
 data TEXT NOT NULL CHECK(json_valid(data)), created_by TEXT NOT NULL REFERENCES accounts(id), created_at TEXT NOT NULL
) STRICT;
CREATE INDEX records_scope ON records(branch_id,kind);
CREATE TABLE adjustments (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL, invoice_id TEXT NOT NULL,
 kind TEXT NOT NULL CHECK(kind IN('refund','discount','increase')), amount INTEGER NOT NULL CHECK(amount>0),
 reason TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN('pending','approved','rejected')),
 requested_by TEXT NOT NULL REFERENCES accounts(id), approved_by TEXT REFERENCES accounts(id),
 created_at TEXT NOT NULL, approved_at TEXT,
 CHECK(approved_by IS NULL OR approved_by<>requested_by),
 FOREIGN KEY(branch_id,invoice_id) REFERENCES invoice_index(branch_id,id)
) STRICT;
CREATE TABLE outbox (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), student_id TEXT NOT NULL,
 type TEXT NOT NULL, content TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'pending_configuration',
 created_at TEXT NOT NULL
) STRICT;
CREATE TABLE enrollment_events (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), enrollment_id TEXT NOT NULL,
 action TEXT NOT NULL, reason TEXT NOT NULL, actor_id TEXT NOT NULL REFERENCES accounts(id), created_at TEXT NOT NULL
) STRICT;
