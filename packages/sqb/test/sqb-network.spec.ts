import net from 'node:net';
import path from 'node:path';
import { createTestEnv } from '@syncbridge/testing';
import { expect } from 'expect';
import { RecordsApp } from './_fixtures/sqb-ext/src/index.js';

const FIXTURE = path.resolve(import.meta.dirname, '_fixtures/sqb-ext');

describe('SqbClient network permission', () => {
  const env = createTestEnv({ from: FIXTURE });

  afterEach(() => env.reset());
  after(() => env.dispose());

  async function hold(values: object) {
    const network = env.holdNetwork();
    const app = await env.create(RecordsApp, {
      components: { db: { values } as any },
    });
    await app.start();
    return { network, app };
  }

  it('should ask nothing for SQLite', async () => {
    const { network, app } = await hold({
      dialect: 'sqlite',
      database: ':memory:',
    });
    expect(network.requests).toEqual([]);
    expect(app.db.status).toBe('started');
  });

  it('should connect once allowed, not before', async () => {
    /* A real port: its pool connects outside the test's virtual network */
    let connections = 0;
    const server = net.createServer(socket => {
      connections++;
      socket.destroy();
    });
    await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
    try {
      const { port } = server.address() as net.AddressInfo;
      const { network, app } = await hold({
        dialect: 'postgres',
        host: '127.0.0.1',
        port,
      });
      expect(network.waiting[0].targets).toEqual([
        {
          direction: 'out',
          protocol: 'tcp',
          address: '127.0.0.1',
          port: String(port),
        },
      ]);
      expect(connections).toBe(0);
      const failed = env.waitForEvent(app.db, 'error');
      network.allow('db');
      await failed;
      expect(connections).toBeGreaterThan(0);
      expect(app.db.status).toBe('unhealthy');
    } finally {
      await new Promise(r => server.close(r));
    }
  });

  it('should be refused, changed again and again and stopped as it waits', async () => {
    const { network, app } = await hold({
      dialect: 'postgres',
      host: 'lab-db',
    });
    network.refuse('db');
    await env.waitForEvent(app.db, 'error');
    expect(app.db.statusMessage).toMatch(/refused/);
    expect(app.stopped).toBe(false);
    for (const port of [5433, 5434]) {
      await env.update(app, {
        components: {
          db: { values: { dialect: 'postgres', host: 'lab-db', port } } as any,
        },
      });
      expect(app.db.statusMessage).toBe(
        `Waiting for permission: connect to lab-db tcp ${port}`,
      );
    }
    await app.stop();
    expect(app.db.status).toBe('stopped');
  });
});
