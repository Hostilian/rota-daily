// Sharing between phones and phone notifications on Netlify: POST /api/team/new, /api/team/CODE/sync,
// /api/team/CODE/push and /api/push/key. The logic is in src/lib/syncServer.ts and src/lib/pushServer.ts;
// this file only connects it to the site's Netlify Blobs store and to web-push (MPL-2.0, used unchanged).
import { getStore } from '@netlify/blobs';
// @ts-expect-error web-push ships no types; only generateVAPIDKeys and sendNotification are used.
import { generateVAPIDKeys, sendNotification } from 'web-push';
import { handle, type BlobStore, type Push } from '../../src/lib/syncServer.ts';

function blobs(): BlobStore {
  const store = getStore({ name: 'rota-teams', consistency: 'strong' });
  return {
    get: key => store.get(key, { type: 'text' }),
    set: async (key, value) => { await store.set(key, value); },
    delete: async key => { await store.delete(key); },
    list: async prefix => {
      const keys: string[] = [];
      for await (const page of store.list({ prefix, paginate: true })) keys.push(...page.blobs.map(b => b.key));
      return keys;
    },
  };
}

const push: Push = {
  makeKeys: () => generateVAPIDKeys(),
  send: async (to, message, keys) => {
    try {
      const r = await sendNotification(to, JSON.stringify(message), {
        TTL: 6 * 3600,
        vapidDetails: { subject: 'https://rotadaily.app', publicKey: keys.publicKey, privateKey: keys.privateKey },
      });
      return r.statusCode as number;
    } catch (e) {
      return (e as { statusCode?: number }).statusCode ?? 500;
    }
  },
};

export default (req: Request) => handle(req, blobs(), Date.now, push);

export const config = { path: ['/api/team/new', '/api/team/*', '/api/push/key', '/api/invite/*', '/api/link/*'] };
