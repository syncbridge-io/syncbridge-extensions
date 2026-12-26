import {
  decodeValues,
  ExtensionRegistry,
  VariableType,
} from '@syncbridge/common';
import { expect } from 'expect';
import { TcpClientComponent } from '../src/index.js';

describe('TcpClientComponent settings', () => {
  async function decode(values: Record<string, any>) {
    const { metadata } =
      await ExtensionRegistry.registerClass(TcpClientComponent);
    return decodeValues(metadata.variables!, { host: 'localhost', ...values });
  }

  it('should take a port and a wait in milliseconds, written as a text too', async () => {
    expect(await decode({ port: '5000', connectTimeout: 250 })).toMatchObject({
      result: true,
      values: { port: 5000, connectTimeout: 250 },
    });
  });

  it('should refuse a fraction, not round it to another port', async () => {
    for (const values of [
      { port: 5000.5 },
      { port: 5000, connectTimeout: 0.5 },
      {
        port: 5000,
        proxy_enabled: true,
        proxy: { host: 'proxy', port: 1080.5 },
      },
    ])
      expect((await decode(values)).result).toBe(false);
  });

  it('should check the settings of its proxy, and give them their defaults', async () => {
    const proxy = { host: 'proxy', port: 1080 };
    const on = { port: 5000, proxy_enabled: true };
    expect(await decode({ ...on, proxy })).toMatchObject({
      result: true,
      values: { proxy: { ...proxy, proxyType: 'v5' } },
    });
    expect((await decode({ ...on, proxy: { host: 'proxy' } })).result).toBe(
      false,
    );
    expect((await decode({ port: 5000 })).result).toBe(true);
  });

  it('should not check the settings of a proxy that is off', async () => {
    for (const proxy of [{}, { host: 'proxy' }])
      for (const off of [{}, { proxy_enabled: false }])
        expect((await decode({ port: 5000, ...off, proxy })).result).toBe(true);
  });

  it("should keep the proxy's password as a secret", async () => {
    const { metadata } =
      await ExtensionRegistry.registerClass(TcpClientComponent);
    expect((metadata.variables!.proxy as any).variables.password.type).toBe(
      VariableType.Secret,
    );
  });
});
