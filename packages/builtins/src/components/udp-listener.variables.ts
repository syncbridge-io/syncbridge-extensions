import { DefineVariable, EnumSource, VariableType } from '@syncbridge/common';
import { IoClientBaseComponent } from './io-client-base.component.js';

/**
 * Variables
 */
export class UdpListenerVariables extends IoClientBaseComponent.Variables {
  @DefineVariable({
    type: VariableType.Integer,
    label: 'Port',
    description: 'Port number to listen on',
    required: true,
    minValue: 1,
    maxValue: 65535,
    index: 100,
    hotPlug: true,
  })
  declare port: number;

  @DefineVariable({
    label: 'Broadcast',
    description:
      "Sets the SO_BROADCAST socket option. When set to true, UDP packets may be sent to a local interface's broadcast address.",
    index: 101,
    hotPlug: true,
  })
  declare broadcast?: boolean;

  @DefineVariable({
    label: 'Multicast Groups',
    description: 'Multicast groups to be joined',
    type: VariableType.String,
    isArray: true,
    index: 102,
    hotPlug: true,
  })
  declare multicastGroups?: string[];

  @DefineVariable({
    label: 'Bind Interface',
    description:
      'Interface address to bind to. If not specified, will bind to all available addresses',
    enumSource: EnumSource.NetworkAddresses,
    index: 103,
    hotPlug: true,
  })
  declare bindInterface?: string;

  @DefineVariable({
    label: 'Multicast Interface',
    description: 'Interface address to bind for multicast packages',
    enumSource: EnumSource.NetworkAddresses,
    index: 104,
    hotPlug: true,
  })
  declare multicastInterface?: string;
}
