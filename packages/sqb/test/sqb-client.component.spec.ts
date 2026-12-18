import { expect } from 'expect';
import { SqbClientComponent } from '../src/components/sqb-client.component.js';

function createComponent(values: object) {
  const component: any = Object.create(SqbClientComponent.prototype);
  component.values = { pool: {}, ...values };
  component.components = {};
  /* Its state as the engine keeps it; never started here */
  component._context = { status: 'stopped' };
  component.queriesLog = { write: () => undefined };
  // A bare instance has no runtime state for the liveness timer to read
  component._resetLiveness = () => undefined;
  return component;
}

describe('SqbClientComponent', () => {
  it('should write the SQL it runs and what fails to its queries channel', async () => {
    const component = createComponent({
      dialect: 'postgres',
      host: '127.0.0.1',
    });
    const records: any[] = [];
    component.queriesLog = { write: (r: any) => records.push(r) };
    await component._init();
    try {
      component.client.emit('execute', {
        sql: 'select * from orders where id = :id',
        params: { id: 1 },
      });
      component.client.emit('error', new Error('refused'));
      expect(records.map(r => [r.event, r.level, r.message, r.fields])).toEqual(
        [
          [
            'execute',
            'info',
            'select * from orders where id = :id',
            { params: { id: 1 } },
          ],
          ['error', 'error', 'refused', undefined],
        ],
      );
    } finally {
      await component.client.close();
    }
  });

  it('should build a client for each dialect it offers', async () => {
    for (const dialect of [
      'postgres',
      'oracle',
      'mssql',
      'mysql',
      'mariadb',
      'sqlite',
    ]) {
      const component = createComponent({ dialect, database: ':memory:' });
      await component._createClient();
      try {
        expect(component.client.dialect).toEqual(dialect);
      } finally {
        await component.client.close(0);
      }
    }
  });

  it('should run queries on SQLite', async () => {
    const component = createComponent({
      dialect: 'sqlite',
      database: ':memory:',
    });
    await component._createClient();
    try {
      const result = await component
        .getClient()
        .execute('select 1 as one', { objectRows: true });
      expect(result.rows).toEqual([{ one: 1 }]);
    } finally {
      await component.client.close(0);
    }
  });

  it('should refuse a dialect it does not know', async () => {
    const component = createComponent({ dialect: 'db2' });
    await expect(component._createClient()).rejects.toThrow(
      'Unknown database dialect "db2"',
    );
  });
});

describe('SqbClientComponent stopped', () => {
  it('should refuse queries once stopped, not open its pool again', async () => {
    const component = new SqbClientComponent({
      app: {} as any,
      parent: {} as any,
      name: 'database',
      path: 'database',
      values: { dialect: 'sqlite', database: ':memory:', pool: {} },
    } as any);
    await component.init();
    await component.start();
    /* A handler may hold the client it took before the stop */
    const client = component.getClient();
    await client.execute('select 1');
    await component.stop();
    const closed = client.pool.state;

    expect(() => component.getClient()).toThrow(
      'SqbClient component is stopped',
    );
    /* lightning-pool < 4.15.3 opened the pool again: a connection and its
     * timer that nothing closed */
    await expect(client.execute('select 1')).rejects.toThrow('Pool is closed');
    expect(client.pool.state).toBe(closed);
    expect(client.pool.size).toBe(0);

    /* Started again, it queries with a new client */
    await component.start();
    const result = await component
      .getClient()
      .execute('select 1 as one', { objectRows: true });
    expect(result.rows).toEqual([{ one: 1 }]);
    await component.stop();
  });
});
