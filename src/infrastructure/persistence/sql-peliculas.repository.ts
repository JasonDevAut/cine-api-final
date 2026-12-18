import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import type { DatosPelicula, Pelicula, PeliculasRepository } from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';
import { traducirErroresSql } from './sql-errores.js';

const SELECT_PELICULA = `
  SELECT p.id, p.titulo, p.sinopsis, p.duracion_min AS duracionMin, p.clasificacion,
         p.genero_id AS generoId, g.nombre AS genero, p.poster_url AS posterUrl, p.activo
  FROM dbo.Pelicula p
  JOIN dbo.Genero g ON g.id = p.genero_id`;

const COLUMNAS_PELICULA: Record<
  keyof DatosPelicula,
  [string, sql.ISqlType | (() => sql.ISqlType)]
> = {
  titulo: ['titulo', sql.NVarChar(150)],
  sinopsis: ['sinopsis', sql.NVarChar(1000)],
  duracionMin: ['duracion_min', sql.Int],
  clasificacion: ['clasificacion', sql.VarChar(4)],
  generoId: ['genero_id', sql.Int],
  posterUrl: ['poster_url', sql.NVarChar(500)],
};

@Injectable()
export class SqlPeliculasRepository implements PeliculasRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async listarActivas(): Promise<Pelicula[]> {
    const r = await this.pool
      .request()
      .query<Pelicula>(`${SELECT_PELICULA} WHERE p.activo = 1 ORDER BY p.titulo`);
    return r.recordset;
  }

  async buscarPorId(id: number): Promise<Pelicula | null> {
    const r = await this.pool
      .request()
      .input('id', sql.Int, id)
      .query<Pelicula>(`${SELECT_PELICULA} WHERE p.id = @id`);
    return r.recordset[0] ?? null;
  }

  async crear(datos: DatosPelicula): Promise<Pelicula> {
    const req = this.pool.request();
    for (const [campo, [, tipo]] of Object.entries(COLUMNAS_PELICULA)) {
      req.input(campo, tipo, datos[campo as keyof DatosPelicula]);
    }
    const r = await traducirErroresSql(
      () =>
        req.query<{ id: number }>(`
          INSERT INTO dbo.Pelicula (titulo, sinopsis, duracion_min, clasificacion, genero_id, poster_url)
          OUTPUT inserted.id
          VALUES (@titulo, @sinopsis, @duracionMin, @clasificacion, @generoId, @posterUrl)`),
      'Película',
    );
    return (await this.buscarPorId(r.recordset[0].id))!;
  }

  async actualizar(id: number, datos: Partial<DatosPelicula>): Promise<Pelicula | null> {
    const req = this.pool.request().input('id', sql.Int, id);
    const sets: string[] = [];
    for (const [campo, valor] of Object.entries(datos)) {
      const columna = COLUMNAS_PELICULA[campo as keyof DatosPelicula];
      if (!columna || valor === undefined) continue;
      req.input(campo, columna[1], valor);
      sets.push(`${columna[0]} = @${campo}`);
    }
    if (sets.length > 0) {
      const r = await traducirErroresSql(
        () => req.query(`UPDATE dbo.Pelicula SET ${sets.join(', ')} WHERE id = @id`),
        'Película',
      );
      if (r.rowsAffected[0] === 0) return null;
    }
    return this.buscarPorId(id);
  }

  async darDeBaja(id: number): Promise<boolean> {
    const r = await this.pool
      .request()
      .input('id', sql.Int, id)
      .query('UPDATE dbo.Pelicula SET activo = 0 WHERE id = @id');
    return r.rowsAffected[0] > 0;
  }
}
