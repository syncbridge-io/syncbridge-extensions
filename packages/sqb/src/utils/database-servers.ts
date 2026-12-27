import type { NetworkRequest } from '@syncbridge/common';
import type { SqbClientVariables } from '../components/sqb-client.variables.js';

/* What each driver connects to when no port is given; SQLite, to nothing */
const DEFAULT_PORTS: Record<string, number> = {
  postgres: 5432,
  oracle: 1521,
  mssql: 1433,
  mysql: 3306,
  mariadb: 3306,
};

/**
 * The servers a client of these values connects to, read from them as the
 * dialect's driver does: PostgreSQL and Oracle take a URL as the host, and
 * PostgreSQL a list. None where they do not tell: the driver has its say then.
 */
export function databaseServers(
  values: Pick<SqbClientVariables, 'dialect' | 'host' | 'port'>,
): NetworkRequest.Connect[] {
  const { dialect, port } = values;
  const defaultPort = DEFAULT_PORTS[dialect];
  if (!defaultPort) return [];
  const host = values.host?.trim();
  if (dialect === 'postgres' || dialect === 'oracle') {
    /* Oracle's address is in its host alone */
    if (!host && dialect === 'oracle') return [];
    const addresses = addressesOf(host || '127.0.0.1');
    /* PostgreSQL's driver gives the first one's port to those without */
    const shared =
      dialect === 'postgres'
        ? addresses[0]?.port || port
        : port || addresses[0]?.port;
    return addresses.map(address => ({
      host: address.host,
      port: (dialect === 'postgres' && address.port) || shared || defaultPort,
    }));
  }
  /* A named instance: SQL Server Browser is asked for its port, not known here */
  const instance = dialect === 'mssql' && host && /^(.+)\\.+$/.exec(host);
  if (instance) return [{ host: instance[1], port: 1434, protocol: 'udp' }];
  return [{ host: host || 'localhost', port: port || defaultPort }];
}

/** `scheme://user:password@a:5432,b/database` as its servers */
function addressesOf(text: string): { host: string; port?: number }[] {
  /* A Unix socket, a WebSocket, or a host told in the query */
  if (/^\/|^(socket|unix|wss?):|[?&]host=/i.test(text)) return [];
  const authority = text.replace(/^[a-z]+:\/\//i, '').split(/[/?]/)[0];
  return authority
    .slice(authority.lastIndexOf('@') + 1)
    .split(',')
    .flatMap(entry => {
      const parts = /^(?:\[(.+)\]|([^:]+))(?::(\d+))?$/.exec(entry.trim());
      return parts
        ? [{ host: parts[1] || parts[2], port: Number(parts[3]) || undefined }]
        : [];
    });
}
