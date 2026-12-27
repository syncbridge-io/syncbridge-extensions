import { App, AppBase } from '@syncbridge/common';
import { NgrokTcpClientComponent } from '@syncbridge/ngrok';

/** Only its tunnel */
@App({ displayName: 'Tunnel' })
export class TunnelApp extends AppBase {
  @App.UseComponent({ required: true })
  declare readonly tunnel: NgrokTcpClientComponent;
}
