import { Type } from 'typebox';
import { createAiSystem, ENGINE_PACKAGE_MANIFEST } from '../dist/index.js';

const textModule = {
  id: 'text', packageName: ENGINE_PACKAGE_MANIFEST.text.packageName, packageVersion: '0.1.0', runtime: 'shared',
  capabilities: [{
    name: 'text.echo', inputSchema: Type.String(), outputSchema: Type.String(),
    execute: (input) => input,
  }],
};
const system = createAiSystem({ systemId: 'example', runtime: 'server', engines: [textModule] });
system.subscribe((event) => console.log(event.sequence, event.type));
await system.start();
console.log(await system.execute('text.echo', 'Registered package APIs are composed through small host adapters.', { requestId: 'example-1' }));
await system.close();
