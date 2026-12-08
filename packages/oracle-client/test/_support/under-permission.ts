/* Run by unpack.spec.ts under `node --permission`, as the engine runs the
 * plugin: unpacks the zip, asks for libaio and copies a t64 beside the
 * client, and tells what came of it */
import { findLibaio, provideLibaio } from '../../src/utils/libaio.js';
import { unpackClient } from '../../src/utils/unpack.js';

const [zip, target, t64] = process.argv.slice(2);
try {
  unpackClient(zip, target);
  const libaio = findLibaio();
  provideLibaio(t64, target);
  console.log(JSON.stringify({ unpacked: true, libaio, provided: true }));
} catch (err: any) {
  console.log(JSON.stringify({ error: `${err.code || ''} ${err.message}` }));
}
