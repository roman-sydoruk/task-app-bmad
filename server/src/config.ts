const rawPort = process.env.PORT ?? '3001';
const port = parseInt(rawPort, 10);
if (!Number.isInteger(port) || port < 1 || port > 65535 || String(port) !== rawPort.trim()) {
  console.error(`Invalid PORT: "${rawPort}"`);
  process.exit(1);
}

const dbPath = process.env.DB_PATH?.trim();
if (!dbPath) {
  console.error('DB_PATH environment variable is required');
  process.exit(1);
}

export const config = {
  port,
  dbPath,
};
