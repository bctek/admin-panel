DELETE FROM invoices;
DELETE FROM projects;
DELETE FROM clients;
DELETE FROM billing_usage;

INSERT INTO clients (id, name, email, attio_record_id, created_at) VALUES
('cli_1', 'Stark Industries', 'tony@stark.com', 'attio_1', '2026-06-01 10:00:00'),
('cli_2', 'Wayne Enterprises', 'bruce@wayne.com', 'attio_2', '2026-06-05 14:30:00'),
('cli_3', 'Oscorp', 'norman@oscorp.com', 'attio_3', '2026-06-10 09:15:00');

INSERT INTO projects (id, client_id, name, status, progress, created_at) VALUES
('proj_1', 'cli_1', 'Arc Reactor Maintenance', 'In Progress', 45, '2026-06-02 08:00:00'),
('proj_2', 'cli_2', 'Batcave Server Rack Install', 'Completed', 100, '2026-06-06 11:00:00'),
('proj_3', 'cli_3', 'Lab HVAC Upgrade', 'Review', 90, '2026-06-11 13:00:00');

INSERT INTO invoices (id, client_id, amount, tax_rate, line_items, status, issued_at, due_date) VALUES
('INV-2026-001', 'cli_1', 4500.00, 0.0825, '[{"description":"Server Maintenance","type":"Labor","qty":10,"rate":150},{"description":"Parts","type":"Material","qty":1,"rate":3000}]', 'Paid', '2026-06-15 00:00:00', '2026-07-15 00:00:00'),
('INV-2026-002', 'cli_2', 12500.00, 0.0825, '[{"description":"Server Rack","type":"Material","qty":1,"rate":10000},{"description":"Installation","type":"Labor","qty":10,"rate":250}]', 'Overdue', '2026-06-01 00:00:00', '2026-07-01 00:00:00'),
('INV-2026-003', 'cli_3', 3200.00, 0.0825, '[{"description":"HVAC Repair","type":"Labor","qty":8,"rate":400}]', 'Pending', '2026-07-20 00:00:00', '2026-08-20 00:00:00'),
('INV-2026-004', 'cli_1', 800.00, 0.0825, '[{"description":"Emergency Dispatch","type":"Fee","qty":1,"rate":800}]', 'Pending', '2026-07-25 00:00:00', '2026-08-25 00:00:00');

INSERT INTO billing_usage (service_name, cost, recorded_at) VALUES
('OpenAI', 145.23, '2026-07-01 00:00:00'),
('Anthropic', 89.50, '2026-07-05 00:00:00'),
('Cloudflare', 20.00, '2026-07-15 00:00:00');
