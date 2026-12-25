import {
  App,
  AppBase,
  decodeProfile,
  encodeProfile,
  ExtensionRegistry,
  Profile,
  SECRET_PREFIX,
} from '@syncbridge/common';
import { expect } from 'expect';
import {
  KafkaConsumerComponent,
  KafkaProducerComponent,
} from '../src/index.js';

@App({ className: 'KafkaVariablesTestApp' })
class TestApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly consumer: KafkaConsumerComponent;

  @App.UseComponent({ required: true })
  declare readonly producer: KafkaProducerComponent;
}

const KEY = 'test-key';

describe('Kafka settings', () => {
  const brokers = ['localhost:9092'];
  let appUri: string;
  let uris: Record<'consumer' | 'producer', string>;

  before(async () => {
    const consumer = await ExtensionRegistry.registerClass(
      KafkaConsumerComponent,
    );
    const producer = await ExtensionRegistry.registerClass(
      KafkaProducerComponent,
    );
    uris = { consumer: consumer.uri, producer: producer.uri };
    appUri = (await ExtensionRegistry.registerClass(TestApp)).uri;
  });

  /** A profile whose clients have the connection, its consumer the values */
  function profileOf(connection: object, values?: object) {
    return new Profile({
      id: 'orders',
      displayName: 'Orders',
      appUri,
      components: {
        consumer: {
          uri: uris.consumer,
          values: {
            topics: ['orders'],
            groupId: 'orders',
            connection: { brokers, ...connection },
            ...values,
          },
        },
        producer: {
          uri: uris.producer,
          values: { connection: { brokers, ...connection } },
        },
      },
    } as any);
  }

  function decoded(profile: Profile, slot: 'consumer' | 'producer') {
    return (decodeProfile(profile, { cryptoSecretKey: KEY }).components as any)[
      slot
    ].values;
  }

  it('should take a part of a second for a duration', () => {
    const connection = { retryDelay: 0.2, connectTimeout: 1.5 };
    expect(
      decoded(profileOf(connection, { maxWaitTime: 0.5 }), 'consumer'),
    ).toMatchObject({ connection, maxWaitTime: 0.5 });
  });

  it('should refuse a fraction for a count or a size', () => {
    for (const [connection, values] of [
      [{}, { maxBytes: 1024.5 }],
      [{}, { highWaterMark: 1.5 }],
      [{ retries: 2.5 }, {}],
      [{ maxInflights: 1.5 }, {}],
    ])
      expect(() => decoded(profileOf(connection, values), 'consumer')).toThrow(
        /integer/,
      );
  });

  for (const slot of ['consumer', 'producer'] as const) {
    it(`should give the connection of a ${slot} its defaults`, () => {
      expect(decoded(profileOf({}), slot).connection).toMatchObject({
        brokers,
        timeout: 5,
        retries: 3,
        retryDelay: 1,
        requestTimeout: 30,
      });
    });

    it(`should keep the SASL password of a ${slot} encrypted`, () => {
      const sasl = { mechanism: 'PLAIN', username: 'app', password: 'pw' };
      const profile = profileOf({ sasl_enabled: true, sasl });
      const stored: any = encodeProfile(profile, { cryptoSecretKey: KEY });
      const { password } = stored.components[slot].values.connection.sasl;
      expect(password.startsWith(SECRET_PREFIX)).toBe(true);
      expect(decoded(stored, slot).connection.sasl).toMatchObject(sasl);
      /* One saved in clear before is read still */
      expect(decoded(profile, slot).connection.sasl).toMatchObject(sasl);
    });
  }
});
