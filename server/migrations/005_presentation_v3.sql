ALTER TABLE branches ADD COLUMN signer_account_id TEXT REFERENCES accounts(id);
ALTER TABLE branches ADD COLUMN is_demo INTEGER NOT NULL DEFAULT 0 CHECK(is_demo IN(0,1));
ALTER TABLE outbox ADD COLUMN channel TEXT NOT NULL DEFAULT 'zalo';
UPDATE branches SET signer_account_id=(SELECT g.account_id FROM grants g JOIN accounts a ON a.id=g.account_id WHERE g.branch_id=branches.id AND g.role='owner' ORDER BY a.created_at LIMIT 1);
CREATE TABLE contributions (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), member_id TEXT NOT NULL REFERENCES records(id),
 kind TEXT NOT NULL CHECK(kind IN('capital','labor')), amount INTEGER NOT NULL CHECK(amount>0),
 agreed_percent REAL NOT NULL CHECK(agreed_percent>=0 AND agreed_percent<=100), effective_date TEXT NOT NULL,
 terms TEXT NOT NULL, actor_id TEXT NOT NULL REFERENCES accounts(id), created_at TEXT NOT NULL
) STRICT;
CREATE TABLE profit_periods (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), period TEXT NOT NULL,
 income INTEGER NOT NULL, expenses INTEGER NOT NULL, profit INTEGER NOT NULL, reserve INTEGER NOT NULL,
 distributable INTEGER NOT NULL CHECK(distributable>=0), remainder INTEGER NOT NULL CHECK(remainder>=0),
 allocations TEXT NOT NULL CHECK(json_valid(allocations)),
 status TEXT NOT NULL CHECK(status IN('awaiting_confirmation','confirmed')),
 created_by TEXT NOT NULL REFERENCES accounts(id), created_at TEXT NOT NULL, confirmed_at TEXT,
 revision INTEGER NOT NULL DEFAULT 1,
 UNIQUE(branch_id,period)
) STRICT;
CREATE TABLE profit_confirmations (
 period_id TEXT NOT NULL REFERENCES profit_periods(id), member_id TEXT NOT NULL REFERENCES records(id),
 actor_id TEXT NOT NULL REFERENCES accounts(id), note TEXT NOT NULL, created_at TEXT NOT NULL,
 revision INTEGER NOT NULL,
 PRIMARY KEY(period_id,member_id,revision)
) STRICT;
CREATE TABLE period_locks (
 branch_id TEXT NOT NULL REFERENCES branches(id), period TEXT NOT NULL,
 status TEXT NOT NULL CHECK(status IN('locked','open')), reason TEXT NOT NULL,
 actor_id TEXT NOT NULL REFERENCES accounts(id), changed_at TEXT NOT NULL,
 PRIMARY KEY(branch_id,period)
) STRICT;
CREATE TABLE reopen_requests (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), period TEXT NOT NULL,
 reason TEXT NOT NULL, actor_id TEXT NOT NULL REFERENCES accounts(id),
 status TEXT NOT NULL CHECK(status IN('pending','approved')), approved_by TEXT REFERENCES accounts(id), created_at TEXT NOT NULL
) STRICT;
CREATE TABLE evidence (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), expense_id TEXT NOT NULL,
 filename TEXT NOT NULL, mime TEXT NOT NULL CHECK(mime IN('image/png','image/jpeg','image/webp')),
 sha256 TEXT NOT NULL, bytes BLOB NOT NULL, size INTEGER NOT NULL CHECK(size>0 AND size<=3145728),
 actor_id TEXT NOT NULL REFERENCES accounts(id), created_at TEXT NOT NULL
) STRICT;
CREATE TABLE bank_statement_rows (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id), reference TEXT NOT NULL,
 received_date TEXT NOT NULL, amount INTEGER NOT NULL CHECK(amount>0), description TEXT NOT NULL,
 matched_invoice_id TEXT, receipt_id TEXT, actor_id TEXT NOT NULL REFERENCES accounts(id), created_at TEXT NOT NULL,
 UNIQUE(branch_id,reference)
) STRICT;

CREATE TABLE profit_revisions (
 period_id TEXT NOT NULL REFERENCES profit_periods(id), revision INTEGER NOT NULL,
 snapshot TEXT NOT NULL CHECK(json_valid(snapshot)), actor_id TEXT NOT NULL REFERENCES accounts(id), created_at TEXT NOT NULL,
 PRIMARY KEY(period_id,revision)
) STRICT;
ALTER TABLE branches ADD COLUMN care_enabled INTEGER NOT NULL DEFAULT 0 CHECK(care_enabled IN(0,1));
CREATE TABLE care_runs (
 branch_id TEXT NOT NULL REFERENCES branches(id), week_start TEXT NOT NULL,
 completed_at TEXT NOT NULL, PRIMARY KEY(branch_id,week_start)
) STRICT;
