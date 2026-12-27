import { expect } from 'expect';
import { getConnectionConfig } from 'postgrejs';
import { databaseServers } from '../src/utils/database-servers.js';

describe('databaseServers', () => {
  const of = (dialect: string, host?: string, port?: number) =>
    databaseServers({ dialect, host, port }).map(
      s => `${s.host}:${s.port}${s.protocol ? `/${s.protocol}` : ''}`,
    );

  it("should take each driver's own port when none is given", () => {
    expect(of('postgres', 'db')).toEqual(['db:5432']);
    expect(of('oracle', 'db')).toEqual(['db:1521']);
    expect(of('mssql', 'db')).toEqual(['db:1433']);
    expect(of('mysql', 'db')).toEqual(['db:3306']);
    expect(of('mariadb', 'db')).toEqual(['db:3306']);
    expect(of('mssql', 'db', 14330)).toEqual(['db:14330']);
  });

  it("should take each driver's own host when none is given", () => {
    expect(of('postgres')).toEqual(['127.0.0.1:5432']);
    expect(of('mssql')).toEqual(['localhost:1433']);
    expect(of('mysql')).toEqual(['localhost:3306']);
  });

  it('should tell none where there is no server, or it is not known', () => {
    expect(of('sqlite', 'db')).toEqual([]);
    expect(of('oracle')).toEqual([]);
    expect(of('postgres', '/var/run/postgresql')).toEqual([]);
    expect(of('postgres', 'socket:///var/run/postgresql')).toEqual([]);
    expect(of('postgres', 'postgres:///shop?host=/tmp')).toEqual([]);
  });

  it('should read a URL as the driver does, without its password', () => {
    expect(of('postgres', 'postgres://app:p%40ss@db:5433/shop', 1)).toEqual([
      'db:5433',
    ]);
    expect(of('oracle', 'oracle://app:pass@db:1522/ORCL')).toEqual(['db:1522']);
    /* Oracle's port setting wins over the URL's, PostgreSQL's does not */
    expect(of('oracle', 'db:1522/ORCL', 1523)).toEqual(['db:1523']);
  });

  it('should tell every server of a PostgreSQL list', () => {
    expect(of('postgres', '[::1]:5433')).toEqual(['::1:5433']);
  });

  it("should tell the servers of PostgreSQL's driver itself", () => {
    for (const [host, port] of [
      ['a:5433,b', 5440],
      ['a:5433,b', undefined],
      ['a,b:5433', 5440],
      ['a,b', undefined],
      ['postgres://app:pass@a:5433,b/shop', 5440],
      ['db', 5440],
      ['db:5433', 5440],
    ] as [string, number | undefined][]) {
      const config = getConnectionConfig({ host, port });
      const servers = config.hosts ?? [config];
      expect(of('postgres', host, port)).toEqual(
        servers.map(s => `${s.host}:${s.port ?? 5432}`),
      );
    }
  });

  it("should tell a named instance's browser: its own port is not known", () => {
    expect(of('mssql', 'db\\SQLEXPRESS', 1433)).toEqual(['db:1434/udp']);
  });
});
