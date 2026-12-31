/** `host:port`, `[::1]:port` or a host alone, as the Kafka client reads it */
export function brokerAddress(broker: string): { host: string; port: number } {
  const parts = /^(?:\[(.+)\]|([^:]+))(?::(\d*))?$/.exec(broker);
  return parts
    ? { host: parts[1] || parts[2], port: Number(parts[3]) || 9092 }
    : { host: broker, port: 9092 };
}
