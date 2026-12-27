import path from 'node:path';
import { App, AppBase } from '@syncbridge/common';
import {
  RedisSentinelComponent,
  RedisStandaloneComponent,
} from '@syncbridge/redis';
import { createTestEnv } from '@syncbridge/testing';
import { expect } from 'expect';
import { FakeRedis } from './_fixtures/fake-redis.js';

const FIXTURE = path.resolve(import.meta.dirname, '_fixtures/redis-ext');

@App({ displayName: 'Redis network' })
class NetworkApp extends AppBase {
  @App.UseComponent()
  declare readonly single?: RedisStandaloneComponent;

  @App.UseComponent()
  declare readonly group?: RedisSentinelComponent;
}

describe('Redis network permission', () => {
  /* The fakes listen on real ports */
  const env = createTestEnv({ from: FIXTURE, network: 'real' });
  let master: FakeRedis;
  let sentinel: FakeRedis;

  beforeEach(async () => {
    master = await new FakeRedis().listen();
    sentinel = await new FakeRedis().listen();
    sentinel.master = { host: '127.0.0.1', port: master.port };
  });
  afterEach(async () => {
    await env.reset();
    await master.close();
    await sentinel.close();
  });
  after(() => env.dispose());

  async function hold(components: object) {
    const network = env.holdNetwork();
    const app = await env.create(NetworkApp, { components });
    await app.start();
    return { network, app };
  }
  const single = () => ({
    single: { values: { host: '127.0.0.1', port: master.port } },
  });
  const group = () => ({
    group: {
      values: {
        name: 'mymaster',
        sentinels: [{ host: '127.0.0.1', port: sentinel.port }],
      },
    },
  });
  async function until(condition: () => boolean, what: string) {
    for (let i = 0; i < 400 && !condition(); i++)
      await new Promise(resolve => setTimeout(resolve, 5));
    if (!condition()) throw new Error(`Timed out waiting for ${what}`);
  }

  it('should connect to its server once allowed, not before', async () => {
    const { network, app } = await hold(single());
    expect(network.waiting[0].targets).toMatchObject([
      { address: '127.0.0.1', port: String(master.port) },
    ]);
    expect(master.connections).toBe(0);
    network.allow('single');
    await env.waitFor(app.single!, 'started');
    expect(master.connections).toBe(1);
  });

  it('should stop as it waits, never connected', async () => {
    const { app } = await hold({ ...single(), ...group() });
    await app.stop();
    expect(app.single!.status).toBe('stopped');
    expect(app.group!.status).toBe('stopped');
    expect(master.connections + sentinel.connections).toBe(0);
  });

  it('should ask for its Sentinels, then for the servers they tell of', async () => {
    sentinel.replicas = [{ host: '127.0.0.9', port: 6380 }];
    const { network, app } = await hold(group());
    expect(network.waiting[0].targets).toMatchObject([
      { port: String(sentinel.port) },
    ]);
    expect(sentinel.connections).toBe(0);

    network.allow('group');
    await until(() => network.requests.length === 2, 'the second request');
    expect(network.waiting[0].targets).toMatchObject([
      { address: '127.0.0.1', port: String(master.port) },
      { address: '127.0.0.9', port: '6380' },
    ]);
    expect(master.connections).toBe(0);

    network.allow('group');
    await env.waitFor(app.group!, 'started');
    expect(master.connections).toBe(1);
  });

  it('should be left unhealthy when refused, its app running', async () => {
    const { network, app } = await hold(group());
    network.refuse('group');
    await env.waitForEvent(app.group!, 'error');
    expect(app.group!.statusMessage).toMatch(/refused/);
    expect(app.stopped).toBe(false);
  });
});
