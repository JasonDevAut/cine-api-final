/** Claves y TTL de Redis usados por la aplicación. */
export const ClavesCache = {
  // Catálogos (precargados al arrancar, TTL = CATALOGO_CACHE_TTL_SECONDS)
  peliculas: () => 'catalogo:peliculas',
  pelicula: (id: number) => `catalogo:pelicula:${id}`,
  generos: () => 'catalogo:generos',
  sedes: () => 'catalogo:sedes',
  salas: () => 'catalogo:salas',
  butacasSala: (salaId: number) => `catalogo:sala:${salaId}:butacas`,

  // Cartelera de funciones por filtros (300 s)
  prefijoCartelera: 'cartelera:',
  cartelera: (f: { sedeId?: number; fecha?: string; peliculaId?: number }) =>
    `cartelera:sede:${f.sedeId ?? 'todas'}:fecha:${f.fecha ?? 'todas'}:pelicula:${f.peliculaId ?? 'todas'}`,

  // Butacas ocupadas en la BD por función (60 s)
  ocupadas: (funcionId: number) => `ocupadas:funcion:${funcionId}`,
} as const;

export const TtlCache = {
  carteleraSegundos: 300,
  ocupadasSegundos: 60,
} as const;
