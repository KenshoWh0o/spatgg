import type { NextRequest } from 'next/server';
import { db } from '@/lib/players/server';

/** Joueurs connus dont le nom commence par `q`. La même réponse sert à tous pendant quelques minutes. */
export async function GET(request: NextRequest) {
  const q = (request.nextUrl.searchParams.get('q') ?? '').trim();
  if ([...q].length < 2 || q.length > 40) return Response.json([]);
  const answer = await db.search(q);
  if (!answer.ok) return Response.json({ error: 'base' }, { status: 503 });
  return Response.json(answer.data, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=300' } });
}
