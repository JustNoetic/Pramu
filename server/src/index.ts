import { serve } from '@hono/node-server';
import { createApp } from './app';
import { db } from './db/client';

const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret || jwtSecret.length < 32) throw new Error('JWT_SECRET belum di-set (min. 32 karakter, lihat server/.env.example)');

const app = createApp({ db, jwtSecret, secureCookie: process.env.NODE_ENV === 'production' });
const port = Number(process.env.PORT ?? 3000);
serve({ fetch: app.fetch, port }, (info) => console.log(`API: http://localhost:${info.port}/api`));
