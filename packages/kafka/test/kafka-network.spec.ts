import { EventEmitter } from 'node:events';
import path from 'node:path';
import { createTestEnv } from '@syncbridge/testing';
import { expect } from 'expect';
import { brokerAddress } from '../src/utils/broker-address.js';
import { OrdersApp } from './_fixtures/kafka-ext/src/index.js';

const FIXTURE = path.resolve(import.meta.dirname, '_fixtures/kafka-ext');

describe('Kafka network permission', () => {
  const env = createTestEnv({ from: FIXTURE });

  afterEach(() => env.reset());
  after(() => env.dispose());

  const connection = (...brokers: string[]) => ({
    brokers,
    retries: 0,
    connectTimeout: 0.2,
  });
  const profile = (...brokers: string[]) => ({
    components: {
      consumer: {
        values: {
          connection: connection(...brokers),
          groupId: 'g',
          topics: ['orders'],
        },
      },
      producer: { values: { connection: connection(...brokers) } },
    },
  });

  /** The cluster its clients find behind the brokers given, in place of one */
  function fake(app: OrdersApp) {
    const metadata = async () => ({
      brokers: new Map([[1, { host: 'node-1', port: 9093 }]]),
    });
    const calls: string[] = [];
    Object.assign(app.consumer.consumer, {
      metadata,
      consume: async () => {
        calls.push('consume');
        return Object.assign(new EventEmitter(), { close: async () => {} });
      },
    });
    Object.assign(app.producer.producer, {
      metadata,
      listApis: async () => {
        calls.push('listApis');
        return [];
      },
    });
    return calls;
  }

  async function until(condition: () => boolean, what: string) {
    for (let i = 0; i < 400 && !condition(); i++)
      await new Promise(resolve => setTimeout(resolve, 5));
    if (!condition()) throw new Error(`Timed out waiting for ${what}`);
  }

  const told = (requests: { targets: { address: string; port: string }[] }[]) =>
    requests.map(r => r.targets.map(t => `${t.address}:${t.port}`).join());

  it('should ask for the brokers given, then for those of the cluster', async () => {
    const network = env.holdNetwork();
    const app = await env.create(OrdersApp, profile('seed-1:9093', 'seed-2'));
    await app.init();
    const calls = fake(app);
    await app.start();
    expect(told(network.waiting)).toEqual([
      'seed-1:9093,seed-2:9092',
      'seed-1:9093,seed-2:9092',
    ]);
    expect(calls).toEqual([]);

    network.allow();
    await until(() => network.requests.length === 4, "the cluster's brokers");
    expect(told(network.waiting)).toEqual(['node-1:9093', 'node-1:9093']);
    expect(calls).toEqual(['listApis']);

    network.allow();
    await until(() => calls.length === 2, 'the consumer');
  });

  it('should ask anew when its brokers change as it waits, and use them alone', async () => {
    const network = env.holdNetwork();
    const app = await env.create(OrdersApp, profile('seed-1'));
    await app.init();
    const calls = fake(app);
    const { consumer } = app.consumer;
    await app.start();
    await env.update(app, profile('seed-3'));
    await env.update(app, profile('seed-2'));
    expect(told(network.waiting)).toEqual(['seed-2:9092', 'seed-2:9092']);
    network.allow();
    await until(() => app.consumer.consumer !== consumer, 'a new client');
    expect(calls).toEqual([]);
    expect(consumer.closed).toBe(true);
  });

  it('should be left unhealthy when refused, and stop as it waits', async () => {
    const network = env.holdNetwork();
    const app = await env.create(OrdersApp, profile('seed-1'));
    await app.start();
    network.refuse('consumer');
    await until(
      () => /refused/.test(app.consumer.statusMessage),
      'the refusal',
    );
    expect(app.stopped).toBe(false);
    await app.stop();
    expect(app.consumer.status).toBe('stopped');
    expect(app.producer.status).toBe('stopped');
  });

  it('should be unhealthy alone of settings its client refuses, until they change', async () => {
    const refused = profile('127.0.0.1:1');
    refused.components.consumer.values.groupId = 'my group';
    const app = await env.create(OrdersApp, refused);
    await app.start();
    expect(app.consumer.status).toBe('unhealthy');
    expect(app.consumer.statusMessage).toMatch(/groupId/);
    expect(app.stopped).toBe(false);
    await env.update(app, profile('127.0.0.1:1'));
    expect(app.consumer.consumer.closed).toBe(false);
  });

  it('should start again with a client that is open', async () => {
    const app = await env.create(OrdersApp, profile('127.0.0.1:1'));
    await app.start();
    await app.stop();
    await app.start();
    expect(app.consumer.consumer.closed).toBe(false);
    expect(app.producer.producer.closed).toBe(false);
  });

  it('should read a broker as the client does', () => {
    expect(brokerAddress('kafka')).toEqual({ host: 'kafka', port: 9092 });
    expect(brokerAddress('kafka:')).toEqual({ host: 'kafka', port: 9092 });
    expect(brokerAddress('kafka:9093')).toEqual({ host: 'kafka', port: 9093 });
    expect(brokerAddress('[::1]:9093')).toEqual({ host: '::1', port: 9093 });
    expect(brokerAddress('::1')).toEqual({ host: '::1', port: 9092 });
  });
});
