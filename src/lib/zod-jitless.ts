/**
 * Import first in browser modules that load zod (directly or via the AI
 * SDK). Zod probes `new Function` once when a schema is defined; under our
 * CSP the probe is blocked and caught, but browsers still log it as a policy
 * violation. Jitless mode skips the probe; parsing is unaffected.
 */

import { config } from "zod";

config({ jitless: true });
