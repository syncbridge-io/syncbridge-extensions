import path from 'node:path';
import { App, AppBase } from '@syncbridge/common';
import { HL7ClientComponent, HL7ServerComponent } from '@syncbridge/hl7';
import { createTestEnv } from '@syncbridge/testing';
import { expect } from 'expect';

const FIXTURE = path.resolve(import.meta.dirname, '_fixtures/hl7-ext');

@App({ displayName: 'HL7 network' })
class NetworkApp extends AppBase {
  @App.UseComponent()
  declare readonly client?: HL7ClientComponent;

  @App.UseComponent()
  declare readonly server?: HL7ServerComponent;
}

describe('HL7 network permission', () => {
  const env = createTestEnv({ from: FIXTURE });

  afterEach(() => env.reset());
  after(() => env.dispose());

  async function hold(components: object) {
    const network = env.holdNetwork();
    const app = await env.create(NetworkApp, { components });
    await app.start();
    return { network, app };
  }

  it('should connect once allowed, not before', async () => {
    const peer = env.serve({ port: 2575, framing: 'mllp' });
    const { network, app } = await hold({
      client: { values: { host: 'lis', port: 2575 } },
    });
    expect(network.waiting).toMatchObject([
      { path: 'client', targets: [{ direction: 'out', address: 'lis' }] },
    ]);
    expect(app.client!.status).toBe('unhealthy');
    await expect(peer.connection({ timeout: 100 })).rejects.toThrow();

    network.allow('client');
    await env.waitFor(app.client!, 'started');
    expect(app.client!.connected).toBe(true);
  });

  it('should ask for its proxy, not for the server behind it', async () => {
    const { network } = await hold({
      client: {
        values: {
          host: 'lis',
          port: 2575,
          proxy_enabled: true,
          proxy: { host: 'proxy', port: 1080 },
        },
      },
    });
    expect(network.waiting[0].targets).toMatchObject([
      { address: 'proxy', port: '1080' },
    ]);
  });

  it('should connect to its new server alone when changed as it waits', async () => {
    const before = env.serve({ port: 2575 });
    const { network, app } = await hold({
      client: { values: { host: 'lis', port: 2575 } },
    });
    const next = env.serve({ port: 2576 });
    await env.update(app, {
      components: { client: { values: { host: 'lis', port: 2576 } } },
    });
    network.allow('client');
    await next.connection();
    await env.waitFor(app.client!, 'started');
    await expect(before.connection({ timeout: 100 })).rejects.toThrow();
  });

  it('should listen once allowed, not before', async () => {
    const { network, app } = await hold({
      server: { values: { port: 2577 } },
    });
    expect(network.waiting[0].targets).toEqual([
      { direction: 'in', protocol: 'tcp', address: 'any', port: '2577' },
    ]);
    expect(app.server!.server.listening).toBe(false);
    network.allow('server');
    await env.waitFor(app.server!, 'started');
    expect(app.server!.server.listening).toBe(true);
  });

  it('should be refused, or stop as it waits, without its app failing', async () => {
    const { network, app } = await hold({
      client: { values: { host: 'lis', port: 2575 } },
      server: { values: { port: 2577 } },
    });
    network.refuse('client');
    await env.waitForEvent(app.client!, 'error');
    expect(app.client!.statusMessage).toMatch(/refused/);
    expect(app.stopped).toBe(false);
    await app.stop();
    expect(app.server!.status).toBe('stopped');
    expect(app.client!.status).toBe('stopped');
  });
});
