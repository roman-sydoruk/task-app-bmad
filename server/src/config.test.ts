import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

describe('config', () => {
  beforeEach(() => {
    vi.spyOn(process, 'exit').mockImplementation((code) => {
      throw new Error(`process.exit(${code})`);
    });
    vi.resetModules();
    delete process.env.PORT;
    process.env.DB_PATH = '/test/db.db'; // safe default — DB_PATH is now required
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('uses default port 3001 when PORT is unset', async () => {
    const { config } = await import('./config');
    expect(config.port).toBe(3001);
  });

  it('accepts a valid PORT', async () => {
    process.env.PORT = '4000';
    const { config } = await import('./config');
    expect(config.port).toBe(4000);
  });

  it('exits on non-integer PORT string', async () => {
    process.env.PORT = 'abc';
    await expect(import('./config')).rejects.toThrow('process.exit(1)');
  });

  it('exits on port 0', async () => {
    process.env.PORT = '0';
    await expect(import('./config')).rejects.toThrow('process.exit(1)');
  });

  it('exits on port > 65535', async () => {
    process.env.PORT = '99999';
    await expect(import('./config')).rejects.toThrow('process.exit(1)');
  });

  it('exits on float port', async () => {
    process.env.PORT = '3001.5';
    await expect(import('./config')).rejects.toThrow('process.exit(1)');
  });

  it('exits when DB_PATH is unset', async () => {
    delete process.env.DB_PATH;
    await expect(import('./config')).rejects.toThrow('process.exit(1)');
  });

  it('exits when DB_PATH is whitespace-only', async () => {
    process.env.DB_PATH = '   ';
    await expect(import('./config')).rejects.toThrow('process.exit(1)');
  });

  it('uses provided DB_PATH', async () => {
    process.env.DB_PATH = '/tmp/test.db';
    const { config } = await import('./config');
    expect(config.dbPath).toBe('/tmp/test.db');
  });
});
