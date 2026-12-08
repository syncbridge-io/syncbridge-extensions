import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { expect } from 'expect';
import { provideLibaio } from '../src/utils/libaio.js';

describe('provideLibaio', () => {
  let base: string;
  let t64: string;
  let client: string;

  beforeEach(() => {
    base = fs.mkdtempSync(path.join(os.tmpdir(), 'libaio-'));
    t64 = path.join(base, 'lib', 'libaio.so.1t64');
    client = path.join(base, 'instantclient');
    fs.mkdirSync(path.dirname(t64));
    fs.mkdirSync(client);
    fs.writeFileSync(t64, 'libaio');
  });

  afterEach(() => {
    fs.rmSync(base, { recursive: true, force: true });
  });

  it('should copy libaio.so.1t64 into the directory as libaio.so.1, readable to every user', () => {
    provideLibaio(t64, client);
    const copy = path.join(client, 'libaio.so.1');
    expect(fs.readFileSync(copy, 'utf8')).toBe('libaio');
    expect(fs.statSync(copy).mode & 0o777).toBe(0o644);
    expect(fs.readdirSync(client)).toEqual(['libaio.so.1']);
  });

  it('should leave a copy that matches the host alone', () => {
    provideLibaio(t64, client);
    const copy = path.join(client, 'libaio.so.1');
    const { ino } = fs.statSync(copy);
    provideLibaio(t64, client);
    expect(fs.statSync(copy).ino).toBe(ino);
  });

  it('should copy again when the host has upgraded libaio', () => {
    provideLibaio(t64, client);
    fs.writeFileSync(t64, 'libaio, upgraded');
    const later = new Date(Date.now() + 5000);
    fs.utimesSync(t64, later, later);
    provideLibaio(t64, client);
    expect(fs.readFileSync(path.join(client, 'libaio.so.1'), 'utf8')).toBe(
      'libaio, upgraded',
    );
  });

  it('should throw when the host file cannot be read', () => {
    expect(() =>
      provideLibaio(path.join(base, 'none', 'libaio.so.1t64'), client),
    ).toThrow();
    expect(fs.readdirSync(client)).toEqual([]);
  });
});
