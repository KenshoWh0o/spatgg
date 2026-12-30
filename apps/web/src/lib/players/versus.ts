/** Deux joueurs côte à côte : les parties qu'ils ont jouées ensemble, et qui a fini devant. */
type Played = { id: string; at: number; place: number };
export type Shared = { id: string; at: number; a: number; b: number };
export type Versus = { games: Shared[]; /** Fois où chacun a fini devant l'autre. */ a: number; b: number };

export function versus(first: Played[], second: Played[]): Versus {
  const places = new Map(second.map((g) => [g.id, g.place]));
  const games = first.flatMap(({ id, at, place }) => {
    const other = places.get(id);
    return other === undefined ? [] : [{ id, at, a: place, b: other }];
  });
  const ahead = games.filter((g) => g.a < g.b).length;
  return { games, a: ahead, b: games.length - ahead };
}
