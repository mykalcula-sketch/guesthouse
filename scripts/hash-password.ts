// Creates the ADMIN_PASSWORD_HASH line for your .env file.
// Usage: npm run hash-password      (you will be asked for the password)

import { createInterface } from 'node:readline';
import { hashPassword } from '../src/auth/password.ts';

function ask(question: string, hidden: boolean): Promise<string> {
  return new Promise((resolve) => {
    const rl = createInterface({ input: process.stdin, output: process.stdout, terminal: true });
    if (hidden) {
      const out = rl as unknown as { _writeToOutput: (s: string) => void; output: NodeJS.WriteStream };
      out._writeToOutput = (s: string) => {
        if (s.includes(question)) process.stdout.write(s);
        else if (!/[\r\n]/.test(s)) process.stdout.write('*');
      };
    }
    rl.question(question, (answer) => {
      rl.close();
      process.stdout.write('\n');
      resolve(answer);
    });
  });
}

const pw = await ask('Choose an admin password (at least 12 characters): ', true);
if (pw.length < 12) {
  console.error('\nPassword too short — use at least 12 characters (a short sentence works well).');
  process.exit(1);
}
const again = await ask('Type it again: ', true);
if (pw !== again) {
  console.error('\nThe two passwords do not match. Nothing was created.');
  process.exit(1);
}
console.log('\nCopy this whole line into your .env file:\n');
console.log(`ADMIN_PASSWORD_HASH=${hashPassword(pw)}\n`);
