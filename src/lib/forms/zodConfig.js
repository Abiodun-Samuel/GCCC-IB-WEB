import { z } from 'zod';

// The website's CSP has no 'unsafe-eval' (ADR 0057). Zod tries `new Function` to
// see whether it may compile its fast object parser; the CSP blocks that try and
// reports it as a violation, though Zod catches it. `jitless` skips the try
// (zod/v4/core/util.js). Imported first in main.jsx, before any form rule is made.
z.config({ jitless: true });
