import path from 'node:path';
import { pinggy } from '@pinggy/pinggy';
import { createTestEnv } from '@syncbridge/testing';
import { expect } from 'expect';
import { TunnelApp } from './_fixtures/pinggy-ext/src/index.js';

const FIXTURE = path.resolve(import.meta.dirname, '_fixtures/pinggy-ext');

describe('Pinggy network permission', () => {
  const env = createTestEnv({ from: FIXTURE });
  const { forward } = pinggy;
  let opened: number;

  beforeEach(() => {
    opened = 0;
    (pinggy as any).forward = async () => {
      opened++;
      return {
        urls: async () => ['test:1'],
        getStatus: async () => 'live',
        stop: async () => undefined,
        setTunnelErrorCallback: () => undefined,
      };
    };
  });
  afterEach(async () => {
    await env.reset();
    (pinggy as any).forward = forward;
  });
  after(() => env.dispose());

  async function hold() {
    const network = env.holdNetwork();
    const app = await env.create(TunnelApp, {
      components: {
        tunnel: { values: { authToken: 'token-1', localPort: 0 } },
      },
    });
    await app.start();
    return { network, app };
  }

  it('should open its tunnel once allowed, not before', async () => {
    const { network, app } = await hold();
    expect(network.waiting[0].targets).toEqual([
      {
        direction: 'out',
        protocol: 'tcp',
        address: 'a.pinggy.io',
        port: '443',
      },
    ]);
    expect(opened).toBe(0);
    network.allow('tunnel');
    await env.waitFor(app.tunnel, 'started');
    expect(opened).toBe(1);
  });

  it('should open none when refused, or stopped as it waits', async () => {
    const { network, app } = await hold();
    network.refuse('tunnel');
    await env.waitForEvent(app.tunnel, 'error');
    expect(app.tunnel.statusMessage).toMatch(/refused/);
    expect(app.stopped).toBe(false);
    await app.stop();

    const again = await env.create(TunnelApp, {
      components: {
        tunnel: { values: { authToken: 'token-1', localPort: 0 } },
      },
    });
    await again.start();
    await again.stop();
    expect(again.tunnel.status).toBe('stopped');
    expect(opened).toBe(0);
  });
});
