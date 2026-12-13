#!/usr/bin/env node
import process from 'node:process';
// Said plainly, before anything is loaded that an older Node cannot load.
if (Number(process.versions.node.split('.')[0]) < 22) {
    console.error(`flaky-quarantine needs Node 22 or newer: this is Node ${process.versions.node}`);
    process.exit(2);
}
const { main } = await import('./cli.js');
process.exitCode = await main(process.argv.slice(2), {
    cwd: process.cwd(),
    env: process.env,
    out: (line) => console.log(line),
});
