import { spawn } from 'child_process';

const isWin = process.platform === 'win32';

function spawnNpm(args) {
  if (isWin) {
    return spawn('cmd.exe', ['/c', 'npm', ...args], { stdio: 'inherit' });
  }
  return spawn('npm', args, { stdio: 'inherit' });
}

const server = spawnNpm(['--prefix', 'server', 'run', 'dev']);
const client = spawnNpm(['--prefix', 'client', 'run', 'dev']);

function shutdown() {
  server.kill();
  client.kill();
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
