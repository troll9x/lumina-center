CREATE TABLE staff_payrolls (
 id TEXT PRIMARY KEY, branch_id TEXT NOT NULL REFERENCES branches(id),
 contract_id TEXT NOT NULL REFERENCES records(id), staff_id TEXT NOT NULL, period TEXT NOT NULL,
 base INTEGER NOT NULL CHECK(base>=0), allowance INTEGER NOT NULL CHECK(allowance>=0),
 deduction INTEGER NOT NULL CHECK(deduction>=0), total INTEGER NOT NULL CHECK(total>=0),
 note TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN('draft','approved','paid')),
 created_by TEXT NOT NULL REFERENCES accounts(id), approved_by TEXT REFERENCES accounts(id),
 expense_id TEXT, created_at TEXT NOT NULL, paid_at TEXT,
 UNIQUE(branch_id,staff_id,period)
) STRICT;
