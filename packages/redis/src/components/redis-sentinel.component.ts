import { omit } from '@jsopen/objects';
import { Component, ServiceStatus } from '@syncbridge/common';
import * as ioredis from 'ioredis';
import type { SentinelConnectionOptions } from 'ioredis/built/connectors/SentinelConnector/index.js';
import type { CommonRedisOptions } from 'ioredis/built/redis/RedisOptions.js';
import { noOp } from '../constants.js';
import { stopClient } from '../utils/stop-client.js';
import { RedisComponent } from './redis.component.js';
import { RedisSentinelVariables } from './redis-sentinel.variables.js';

@Component({
  displayName: 'Redis Sentinel Client',
  description: 'Redis sentinel client component',
  summary:
    'Connects to the master of a Redis Sentinel group and gives apps its ioredis client.',
  tags: ['sentinel'],
})
export class RedisSentinelComponent<
  TEvents extends RedisSentinelComponent.Events = RedisSentinelComponent.Events,
> extends RedisComponent<TEvents> {
  declare protected _client: ioredis.Redis;
  private _stopping?: boolean;

  @Component.UseVariables()
  declare values: RedisSentinelVariables;

  get client(): ioredis.Redis {
    if (!this._client) throw new Error('Not initialized yet.');
    return this._client;
  }

  /** The master it asks the sentinels for, and how many they are */
  protected get _glanceText(): string | undefined {
    const n = this.values.sentinels?.length ?? 0;
    return (
      `${this.values.name} · ${n} ${n === 1 ? 'sentinel' : 'sentinels'}` +
      (this.values.db ? ` · db ${this.values.db}` : '')
    );
  }

  protected async _init(): Promise<void> {
    await super._init();
    const options: CommonRedisOptions & SentinelConnectionOptions = omit(
      this.values,
      ['sentinelTls', 'sentinelTls_enabled', 'tls', 'tls_enabled'],
    );
    options.lazyConnect = true;
    if (this.values.tls_enabled) options.tls = this.values.tls ?? {};
    options.enableTLSForSentinelMode = this.values.sentinelTls_enabled;
    if (options.enableTLSForSentinelMode)
      options.sentinelTLS = this.values.sentinelTls;
    this._client = new ioredis.Redis(options);
    this._watchClient(this._client);
    this._client.on('error', err => this.logger?.error(err));
    this._client.on('close', (err?: Error) => {
      if (!this._stopping) {
        this.setStatus(
          ServiceStatus.unhealthy,
          err?.message ?? 'Connection closed unexpectedly',
        );
      }
      this.emitSafe('disconnect', err);
    });
    this._client.on('ready', () => {
      this.setStatus(ServiceStatus.started);
      this.emitSafe('connect');
    });
    this._client.on('reconnecting', () => {
      this.emitSafe('reconnecting');
    });
  }

  protected async _start(abortSignal: AbortSignal): Promise<void> {
    await super._start(abortSignal);
    this._stopping = false;
    await this.requestNetwork({
      connect: this.values.sentinels.map(({ host, port }) => ({ host, port })),
      reason: {
        en: 'The Sentinels that tell where Redis is',
        tr: "Redis'in yerini söyleyen Sentinel sunucuları",
      },
    });
    const servers = await this._findServers();
    if (abortSignal.aborted) return;
    await this.requestNetwork({
      connect: servers,
      reason: {
        en: 'The Redis servers its Sentinels tell of',
        tr: "Sentinel'lerin bildirdiği Redis sunucuları",
      },
    });
    await new Promise<void>((resolve, reject) => {
      this._client.connect(err => {
        if (err) {
          this.setStatus(ServiceStatus.unhealthy, err.message);
          // Otherwise it keeps retrying in the background
          this._client.disconnect();
          reject(err);
          return;
        }
        resolve();
      });
    });
  }

  /**
   * The group's master and the replicas that may take its place, as the first
   * Sentinel to answer tells them. None when none does: connecting tells why
   */
  protected async _findServers(): Promise<{ host: string; port: number }[]> {
    const { name, sentinels, sentinelUsername, sentinelPassword } = this.values;
    const clients = sentinels.map(({ host, port }) => {
      const client = new ioredis.Redis({
        host,
        port,
        username: sentinelUsername,
        password: sentinelPassword,
        tls: this.values.sentinelTls_enabled
          ? (this.values.sentinelTls ?? {})
          : undefined,
        retryStrategy: () => null,
        enableReadyCheck: false,
        replyMapping: 'legacy',
        commandTimeout: 5000,
      });
      client.on('error', noOp);
      return client;
    });
    try {
      return await Promise.any(
        clients.map(async client => {
          const master = await client.call(
            'sentinel',
            'get-master-addr-by-name',
            name,
          );
          if (!Array.isArray(master)) throw new Error(`No master of "${name}"`);
          const replicas = await client
            .call('sentinel', 'slaves', name)
            .catch(noOp);
          return [
            { host: String(master[0]), port: Number(master[1]) },
            ...(Array.isArray(replicas) ? replicas : []).map(fieldsOf),
          ].filter(server => server.host && server.port);
        }),
      );
    } catch {
      return [];
    } finally {
      for (const client of clients) client.disconnect();
    }
  }

  protected async _stop(): Promise<void> {
    this._stopping = true;
    await stopClient(this._client);
    return super._stop();
  }
}

/** A replica's address, from the names and values Sentinel lists it with */
function fieldsOf(reply: unknown): { host: string; port: number } {
  const fields = Array.isArray(reply) ? reply : [];
  const field = (name: string) => fields[fields.indexOf(name) + 1];
  return { host: String(field('ip')), port: Number(field('port')) };
}

export namespace RedisSentinelComponent {
  export interface Events extends RedisComponent.Events {
    connect: [];
    disconnect: [error: Error | undefined];
    reconnecting: [];
  }

  export const Variables = RedisSentinelVariables;
  export type Variables = RedisSentinelVariables;
}
