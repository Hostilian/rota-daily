// Sharing between phones on Netlify: POST /api/team/new and POST /api/team/CODE/sync. The logic is in
// src/lib/syncServer.ts; this file only connects it to the site's Netlify Blobs store.
import { getStore } from '@netlify/blobs';
import { handle, type BlobStore } from '../../src/lib/syncServer.ts';

function blobs(): BlobStore {
  const store = getStore({ name: 'rota-teams', consistency: 'strong' });
  return {
    get: key => store.get(key, { type: 'text' }),
    set: async (key, value) => { await store.set(key, value); },
    list: async prefix => {
      const keys: string[] = [];
      for await (const page of store.list({ prefix, paginate: true })) keys.push(...page.blobs.map(b => b.key));
      return keys;
    },
  };
}

export default (req: Request) => handle(req, blobs());

export const config = { path: ['/api/team/new', '/api/team/*'] };