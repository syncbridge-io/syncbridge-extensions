import { Buffer } from 'node:buffer';
import dgram from 'node:dgram';
import { Component, ServiceStatus } from '@syncbridge/common';
import { IoClientBaseComponent } from './io-client-base.component.js';
import { UdpClientVariables } from './udp-client.variables.js';

/**
 * UdpClient component
 */
@Component({
  className: 'UdpClient',
  displayName: 'UDP Client',
  description: 'UDP client component',
  summary:
    'Sends UDP datagrams and reads the replies, optionally bound to one network interface.',
  tags: ['udp', 'client', 'socket', 'connection'],
})
export class UdpClientComponent<
  TEvents extends UdpClientComponent.Events = UdpClientComponent.Events,
> extends IoClientBaseComponent<TEvents> {
  readonly protocol: string = 'udp';
  declare socket: dgram.Socket & { readonly isBroadcastEnabled: boolean };
  @Component.UseVariables()
  declare values: UdpClientVariables;

  /** Of a client that connects: one only binds to a port to send */
  get peerAddress(): string | undefined {
    return this.values.port
      ? `${this.values.host || '127.0.0.1'}:${this.values.port}`
      : undefined;
  }

  protected async _init(): Promise<void> {
    await super._init();
    this.on('values-updated', () =>
      this._restart().catch(err =>
        this.setStatus(ServiceStatus.unhealthy, err.message),
      ),
    );
  }

  protected async _start(abortSignal: AbortSignal): Promise<void> {
    await super._start(abortSignal);
    /* Without a port it is told whom to send to as it writes */
    if (this.values.port)
      await this.requestNetwork({
        connect: {
          host: this.values.host || '127.0.0.1',
          port: this.values.port,
          protocol: 'udp',
        },
        reason: { en: 'The device it sends to', tr: 'Veri gönderdiği cihaz' },
      });
    this.socket = dgram.createSocket('udp4') as any;
    let isBroadcastEnabled = false;
    Object.defineProperty(this.socket, 'isBroadcastEnabled', {
      get(): any {
        return isBroadcastEnabled;
      },
    });
    const oldSetBroadcast = this.socket.setBroadcast;
    this.socket.setBroadcast = (value: boolean) => {
      isBroadcastEnabled = value;
      oldSetBroadcast.call(this.socket, value);
    };
    this.socket.on('error', err => {
      this.logger?.error(err);
      this.emit('error', err);
      this.setStatus(ServiceStatus.unhealthy, err.message);
    });
    this.socket.on('connect', () => {
      this.emit('connect');
      this.setStatus(ServiceStatus.started);
    });
    this.socket.on('listening', () => {
      const { bindInterface } = this.values;
      const port = this.socket.address().port;
      this.emit('listening', port);
      this.logger?.info(
        `UDP socket listening on port ${port}` +
          (bindInterface ? ` interface ${bindInterface}` : ''),
      );
      this.setStatus(ServiceStatus.started);
    });
    this.socket.on('message', (msg, info) => {
      const info2 = {
        ...info,
        toString() {
          return `${this.address}:${this.port}`;
        },
      };
      this.emit('data', msg, info2);
    });
    if (this.values.bindInterface) {
      this.socket.bind(0, this.values.bindInterface);
    }
    if (this.values.port) {
      this.socket.connect(this.values.port, this.values.host);
    } else this.setStatus(ServiceStatus.started);
  }

  protected async _stop(): Promise<void> {
    const socket = this.socket;
    /* A socket closes once: none is left for a stop before the next opens */
    this.socket = undefined as any;
    if (socket) await new Promise<void>(resolve => socket.close(resolve));
  }

  write(data: string | Buffer, port?: number, host?: string): void {
    host = host || this.values.host;
    port = port || this.values.port;
    if (!host)
      throw new Error(
        'You must provide "host" variable to send message over UDP socket',
      );
    if (!this.socket)
      throw new Error(`Can't write while UDP socket is not open`);
    this.socket.send(data, port, host);
    const info2 = {
      address: host,
      port: port,
      size: data.length,
      toString() {
        return `${this.address}:${this.port}`;
      },
    };
    this.emit('transmit', data, info2);
  }
}

export namespace UdpClientComponent {
  export interface Events extends IoClientBaseComponent.Events {
    data: [data: Buffer, info: dgram.RemoteInfo];
  }

  export const Variables = UdpClientVariables;
  export type Variables = UdpClientVariables;
}
