// api/index.ts
import type { IncomingMessage, ServerResponse } from 'node:http';
import { getApp } from '../server';

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  const app = await getApp();
  return app(req as any, res as any);
}
