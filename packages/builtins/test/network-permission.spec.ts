import dgram from 'node:dgram';
import type net from 'node:net';
import path from 'node:path';
import {
  HttpServerComponent,
  TcpClientComponent,
  TcpServerComponent,
  UdpClientComponent,
  UdpListenerComponent,
} from '@syncbridge/builtins';
import { App, AppBase } from '@syncbridge/common';
import { createTestEnv } from '@syncbridge/testing';
import { expect } from 'expect';

const FIXTURE = path.resolve(import.meta.dirname, '_fixtures/echo-ext');

@App({ displayName: 'Network' })
class NetworkApp extends AppBase {
  @App.UseComponent()
  declare readonly tcpServer?: TcpServerComponent;

  @App.UseComponent()
  declare readonly httpServer?: HttpServerComponent;

  @App.UseComponent()
  declare readonly tcpClient?: TcpClientComponent;

  @App.UseComponent()
  declare readonly udpClient?: UdpClientComponent;

  @App.UseComponent()
  declare readonly udpListener?: UdpListenerComponent;
}

describe('network permission', () => {
  const env = createTestEnv({ from: FIXTURE });

  afterEach(() => env.reset());
  after(() => env.dispose());

  /** The app started, its component waiting for the admin */
  async function hold(name: keyof NetworkApp & string, values: object) {
    const network = env.holdNetwork();
    const app = await env.create(NetworkApp, {
      components: { [name]: { values } },
    });
    await app.start();
    return { network, app, component: (app as any)[name] };
  }

  const outOf = (address: string, port: string, protocol = 'tcp') => ({
    direction: 'out',
    protocol,
    address,
    port,
  });
  const inOn = (port: string, protocol = 'tcp') => ({
    direction: 'in',
    protocol,
    address: 'any',
    port,
  });

  for (const [name, values, target] of [
    ['tcpServer', { port: 17101 }, inOn('17101')],
    /* Other programs of the machine need it too */
    ['tcpServer', { port: 17102, bindInterface: '127.0.0.1' }, inOn('17102')],
    ['httpServer', { port: 17103 }, inOn('17103')],
    ['tcpClient', { host: 'device', port: 4001 }, outOf('device', '4001')],
    [
      'tcpClient',
      {
        host: 'device',
        port: 4001,
        proxy_enabled: true,
        proxy: { host: 'proxy', port: 1080 },
      },
      outOf('proxy', '1080'),
    ],
    [
      'udpClient',
      { host: '127.0.0.1', port: 17104 },
      outOf('127.0.0.1', '17104', 'udp'),
    ],
    ['udpListener', { port: 17105 }, inOn('17105', 'udp')],
  ] as const) {
    describe(`${name} of ${JSON.stringify(values)}`, () => {
      it('should wait for it, opening nothing, and stop meanwhile', async () => {
        const { network, app, component } = await hold(name, values);
        expect(network.waiting).toMatchObject([
          { path: name, targets: [target] },
        ]);
        expect(network.waiting[0].reason).toEqual({
          en: expect.any(String),
          tr: expect.any(String),
        });
        expect(component.status).toBe('unhealthy');
        expect(component.statusMessage).toMatch(/Waiting for permission/);
        expect(!!component.server?.listening || !!component.socket).toBe(false);
        await app.stop();
        expect(component.status).toBe('stopped');
      });

      it('should be left unhealthy when refused, the app running', async () => {
        const { network, app, component } = await hold(name, values);
        network.refuse(name);
        await env.waitForEvent(component, 'error');
        expect(component.status).toBe('unhealthy');
        expect(component.statusMessage).toMatch(/refused/);
        expect(app.stopped).toBe(false);
      });
    });
  }

  it('should listen, and answer, once allowed', async () => {
    const { network, app, component } = await hold('tcpServer', {
      port: 17001,
    });
    component.server.on('connection', (socket: net.Socket) =>
      socket.pipe(socket),
    );
    network.allow('tcpServer');
    await env.waitFor(component, 'started');
    const conn = await env.connect(app, 'tcpServer');
    expect(String(await conn.request('ping'))).toBe('ping');
  });

  it('should answer HTTP once allowed', async () => {
    const { network, component } = await hold('httpServer', { port: 17003 });
    network.allow('httpServer');
    await env.waitFor(component, 'started');
    expect(component.server.listening).toBe(true);
  });

  it('should ask anew when its server changes as it waits, and connect to that alone', async () => {
    const before = env.serve({ port: 4001 });
    const device = env.serve({ port: 4002 });
    const { network, app, component } = await hold('tcpClient', {
      host: 'device',
      port: 4001,
    });
    await env.update(app, {
      components: { tcpClient: { values: { host: 'device', port: 4002 } } },
    });
    expect(network.waiting.map(r => r.targets[0].port)).toEqual(['4002']);

    network.allow('tcpClient');
    await device.connection();
    await env.waitFor(component, 'started');
    await expect(before.connection({ timeout: 100 })).rejects.toThrow();
  });

  it('should read datagrams once allowed, and restart as it runs or waits', async () => {
    const free = dgram.createSocket('udp4');
    await new Promise<void>(resolve => free.bind(0, resolve));
    const { port } = free.address();
    await new Promise<void>(resolve => free.close(resolve));
    const { network, app, component } = await hold('udpListener', { port });
    network.allow('udpListener');
    await env.waitFor(component, 'started');
    const sender = dgram.createSocket('udp4');
    try {
      const received = env.waitForEvent(component, 'data');
      sender.send('hello', port, '127.0.0.1');
      expect(String((await received)[0])).toBe('hello');
    } finally {
      sender.close();
    }

    /* It closes its socket once, however often it is restarted waiting */
    for (const next of [17106, 17107]) {
      await env.update(app, {
        components: { udpListener: { values: { port: next } } },
      });
      expect(network.waiting).toHaveLength(1);
      expect(network.waiting[0].targets).toEqual([inOn(String(next), 'udp')]);
    }
    expect(component.statusMessage).toMatch(/Waiting for permission/);
    expect(() => component.write('x', 1, '127.0.0.1')).toThrow(/not open/);
  });

  it('should ask nothing for a UDP client told whom to send to as it writes', async () => {
    const { network, component } = await hold('udpClient', {
      host: '127.0.0.1',
    });
    expect(network.requests).toEqual([]);
    expect(component.status).toBe('started');
  });
});
