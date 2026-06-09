import { app } from './app';
import { config } from './config';
import { runMigrations } from './db/migrate';

runMigrations();

app
  .listen(config.port, () => {
    console.log(`Server listening on http://localhost:${config.port}`);
  })
  .on('error', (err: NodeJS.ErrnoException) => {
    console.error(`Failed to start server: ${err.message}`);
    process.exit(1);
  });
