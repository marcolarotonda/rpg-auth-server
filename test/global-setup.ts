import { execFileSync } from 'node:child_process';

import { RYUK_IMAGE, TEST_IMAGES } from './integration/images.js';

/**
 * Pulls the images of the integration tests once, before any test file runs: on a
 * machine without them (a CI runner, a first run) the download would otherwise happen
 * inside the beforeAll hooks and exceed their timeout.
 */
export default function setup() {
    // the CI disables Ryuk: the runner is thrown away after the job, containers included
    if (process.env.TESTCONTAINERS_RYUK_DISABLED !== 'true') {
        // read by testcontainers in the test workers, started after this setup
        process.env.RYUK_CONTAINER_IMAGE ??= RYUK_IMAGE;
        pullIfMissing(process.env.RYUK_CONTAINER_IMAGE);
    }

    for (const image of Object.values(TEST_IMAGES)) {
        pullIfMissing(image);
    }
}

function pullIfMissing(image: string) {
    try {
        execFileSync('docker', ['image', 'inspect', image], {
            stdio: 'ignore',
        });
    } catch {
        console.log(`Pulling ${image} for the integration tests...`);
        execFileSync('docker', ['pull', image], { stdio: 'inherit' });
    }
}
