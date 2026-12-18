import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import type {
  ButacaOcupada,
  DatosFuncion,
  FiltroFunciones,
  Funcion,
  FuncionesRepository,
} from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';
import { traducirErroresSql } from './sql-errores.js';

const SELECT_FUNCION = `
  SELECT f.id, f.pelicula_id AS peliculaId, p.titulo AS pelicula, p.duracion_min AS duracionMin,
         p.clasificacion, f.sala_id AS salaId, s.nombre AS sala, s.tipo AS tipoSala,
         s.sede_id AS sedeId, se.nombre AS sede, f.fecha_hora_inicio AS fechaHoraInicio,
         DATEADD(MINUTE, p.duracion_min, f.fecha_hora_inicio) AS fechaHoraFin,
         f.idioma, f.precio_base AS precioBase
  FROM dbo.Funcion f
  JOIN dbo.Pelicula p ON p.id = f.pelicula_id
  JOIN dbo.Sala s     ON s.id = f.sala_id
  JOIN dbo.Sede se    ON se.id = s.sede_id`;

/** Reserva que ocupa butacas: pagada, o pendiente que aún no vence. */
const RESERVA_ACTIVA = `(r.estado = 'pagada' OR (r.estado = 'pendiente' AND r.expira_en >= dbo.fn_AhoraLima()))`;

@Injectable()
export class SqlFuncionesRepository implements FuncionesRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async listarProximas(filtro: FiltroFunciones): Promise<Funcion[]> {
    const r = await this.pool
      .request()
      .input('peliculaId', sql.Int, filtro.peliculaId ?? null)
      .input('sedeId', sql.Int, filtro.sedeId ?? null)
      .input('fecha', sql.VarChar(10), filtro.fecha ?? null).query<Funcion>(`${SELECT_FUNCION}
        WHERE f.fecha_hora_inicio > dbo.fn_AhoraLima()
          AND p.activo = 1
          AND (@peliculaId IS NULL OR f.pelicula_id = @peliculaId)
          AND (@sedeId IS NULL OR s.sede_id = @sedeId)
          AND (@fecha IS NULL OR CAST(f.fecha_hora_inicio AS DATE) = CAST(@fecha AS DATE))
        ORDER BY f.fecha_hora_inicio, se.nombre, s.nombre`);
    return r.recordset;
  }

  async buscarPorId(id: number): Promise<Funcion | null> {
    const r = await this.pool
      .request()
      .input('id', sql.Int, id)
      .query<Funcion>(`${SELECT_FUNCION} WHERE f.id = @id`);
    return r.recordset[0] ?? null;
  }

  async crear(datos: DatosFuncion): Promise<Funcion> {
    const r = await traducirErroresSql(
      () =>
        this.pool
          .request()
          .input('peliculaId', sql.Int, datos.peliculaId)
          .input('salaId', sql.Int, datos.salaId)
          .input('inicio', sql.DateTime2(0), datos.fechaHoraInicio)
          .input('idioma', sql.VarChar(12), datos.idioma)
          .input('precio', sql.Decimal(10, 2), datos.precioBase).query<{ id: number }>(`
            INSERT INTO dbo.Funcion (pelicula_id, sala_id, fecha_hora_inicio, idioma, precio_base)
            OUTPUT inserted.id
            VALUES (@peliculaId, @salaId, @inicio, @idioma, @precio)`),
      'Función',
    );
    return (await this.buscarPorId(r.recordset[0].id))!;
  }

  async actualizar(id: number, datos: Partial<DatosFuncion>): Promise<Funcion | null> {
    const columnas: Record<keyof DatosFuncion, [string, sql.ISqlType | (() => sql.ISqlType)]> = {
      peliculaId: ['pelicula_id', sql.Int],
      salaId: ['sala_id', sql.Int],
      fechaHoraInicio: ['fecha_hora_inicio', sql.DateTime2(0)],
      idioma: ['idioma', sql.VarChar(12)],
      precioBase: ['precio_base', sql.Decimal(10, 2)],
    };
    const req = this.pool.request().input('id', sql.Int, id);
    const sets: string[] = [];
    for (const [campo, valor] of Object.entries(datos)) {
      const columna = columnas[campo as keyof DatosFuncion];
      if (!columna || valor === undefined) continue;
      req.input(campo, columna[1], valor);
      sets.push(`${columna[0]} = @${campo}`);
    }
    if (sets.length > 0) {
      const r = await traducirErroresSql(
        () => req.query(`UPDATE dbo.Funcion SET ${sets.join(', ')} WHERE id = @id`),
        'Función',
      );
      if (r.rowsAffected[0] === 0) return null;
    }
    return this.buscarPorId(id);
  }

  async eliminar(id: number): Promise<boolean> {
    const r = await traducirErroresSql(
      () =>
        this.pool
          .request()
          .input('id', sql.Int, id)
          .query('DELETE FROM dbo.Funcion WHERE id = @id'),
      'La función tiene historial de reservas y no se puede eliminar',
    );
    return r.rowsAffected[0] > 0;
  }

  async existeSolapamiento(
    salaId: number,
    inicio: Date,
    fin: Date,
    excluirId = 0,
  ): Promise<boolean> {
    const r = await this.pool
      .request()
      .input('salaId', sql.Int, salaId)
      .input('inicio', sql.DateTime2(0), inicio)
      .input('fin', sql.DateTime2(0), fin)
      .input('excluir', sql.Int, excluirId).query(`
        SELECT TOP (1) 1 AS x
        FROM dbo.Funcion f
        JOIN dbo.Pelicula p ON p.id = f.pelicula_id
        WHERE f.sala_id = @salaId
          AND f.id <> @excluir
          AND f.fecha_hora_inicio < @fin
          AND DATEADD(MINUTE, p.duracion_min, f.fecha_hora_inicio) > @inicio`);
    return r.recordset.length > 0;
  }

  async tieneReservasActivas(id: number): Promise<boolean> {
    const r = await this.pool
      .request()
      .input('id', sql.Int, id)
      .query(
        `SELECT TOP (1) 1 AS x FROM dbo.Reserva r WHERE r.funcion_id = @id AND ${RESERVA_ACTIVA}`,
      );
    return r.recordset.length > 0;
  }

  async listarOcupadas(funcionId: number): Promise<ButacaOcupada[]> {
    const r = await this.pool.request().input('funcionId', sql.Int, funcionId)
      .query<ButacaOcupada>(`
        SELECT d.butaca_id AS butacaId,
               CASE r.estado WHEN 'pagada' THEN 'vendida' ELSE 'reservada' END AS estado
        FROM dbo.DetalleReserva d
        JOIN dbo.Reserva r ON r.id = d.reserva_id
        WHERE d.funcion_id = @funcionId
          AND d.activa = 1
          AND ${RESERVA_ACTIVA}`);
    return r.recordset;
  }
}
