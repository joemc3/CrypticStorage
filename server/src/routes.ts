import { Router } from 'express';
import { prisma } from './config/prisma';
import { env, isTest } from './config/env';
import { authRouter } from './modules/auth/router';
import { activityRouter, contactsRouter, storageRouter, usersRouter } from './modules/users/router';
import { fileContentRouter, filesRouter } from './modules/files/router';
import { foldersRouter } from './modules/folders/router';
import { sharesRouter } from './modules/shares/router';
import { witnessesRouter } from './modules/witnesses/router';
import { handoffRouter } from './modules/handoff/router';
import { handler, ok } from './lib/http';
import { clearOutbox, outbox } from './lib/mail';
import { setClockOverride } from './lib/clock';
import { runHandoffTimer } from './jobs/handoff';
import { MAX_FILE_BYTES } from './config/limits';
import { z } from 'zod';

export const apiRouter = Router();

apiRouter.get(
  '/health',
  handler(async (_req, res) => {
    let database = 'ok';
    try {
      await prisma.$queryRaw`SELECT 1`;
    } catch {
      database = 'unavailable';
    }
    res.status(database === 'ok' ? 200 : 503).json({
      status: database === 'ok' ? 'ok' : 'degraded',
      database,
      storage: env.STORAGE_DRIVER,
      time: new Date().toISOString(),
    });
  })
);

// Public: the app states the file size limit from this one number.
apiRouter.get(
  '/limits',
  handler(async (_req, res) => ok(res, { maxFileSize: MAX_FILE_BYTES }))
);

apiRouter.use('/auth', authRouter);
apiRouter.use('/users', usersRouter);
apiRouter.use('/storage', storageRouter);
apiRouter.use('/activity', activityRouter);
apiRouter.use('/files', fileContentRouter);
apiRouter.use('/files', filesRouter);
apiRouter.use('/folders', foldersRouter);
apiRouter.use('/shares', sharesRouter);
apiRouter.use('/witnesses', witnessesRouter);
apiRouter.use('/handoff', handoffRouter);
apiRouter.use('/contacts', contactsRouter);

if (isTest) {
  // Lets the end-to-end run fetch verification links. Never mounted outside NODE_ENV=test.
  apiRouter.get(
    '/_test/mail',
    handler(async (req, res) => {
      const to = typeof req.query.to === 'string' ? req.query.to : undefined;
      ok(res, outbox().filter((m) => to === undefined || m.to === to));
    })
  );
  // Lets the end-to-end run move the handoff timer's clock and run one pass of the job.
  apiRouter.post(
    '/_test/clock',
    handler(async (req, res) => {
      const { now } = z.object({ now: z.string().datetime().nullable() }).parse(req.body);
      setClockOverride(now ? new Date(now) : null);
      ok(res, { now });
    })
  );
  apiRouter.post(
    '/_test/handoff-tick',
    handler(async (_req, res) => ok(res, await runHandoffTimer()))
  );
  apiRouter.delete(
    '/_test/mail',
    handler(async (_req, res) => {
      clearOutbox();
      ok(res, { cleared: true });
    })
  );
}
