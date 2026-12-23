// Stop a release of the website while the Impressum has no name, address or email.
import { operator } from '../src/config/operator.ts';

const missing = Object.entries(operator).filter(([, value]) => value.length === 0).map(([field]) => field);
if (missing.length) {
  console.error(`The Impressum is incomplete. Fill in ${missing.join(', ')} in src/config/operator.ts before you publish.`);
  process.exit(1);
}
