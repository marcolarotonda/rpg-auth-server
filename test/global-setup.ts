import { execFileSync } from 'node:child_process';

import { TEST_IMAGES } from './integration/images.js';

/**
 * Pulls the images of the integration tests once, before any test file runs: on a
 * machine without them (a CI runner, a first run) the download would otherwise happen
 * inside the beforeAll hooks and exceed their timeout.
 */
export default function setup() {
    for (const image of Object.values(TEST_IMAGES)) {
        try {
            execFileSync('docker', ['image', 'inspect', image], {
                stdio: 'ignore',
            });
        } catch {
            console.log(`Pulling ${image} for the integration tests...`);
            execFileSync('docker', ['pull', image], { stdio: 'inherit' });
        }
    }
}
