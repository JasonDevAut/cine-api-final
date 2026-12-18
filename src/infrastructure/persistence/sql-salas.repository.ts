import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import type {
  Butaca,
  DatosNuevaSala,
  Sala,
  SalasRepository,
  TipoSala,
} from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';
import { traducirErroresSql } from './sql-errores.js';

const SELECT_SALA = `
  SELECT s.id, s.sede_id AS sedeId, se.nombre AS sede, s.nombre, s.tipo, s.capacidad
  FROM dbo.Sala s
  JOIN dbo.Sede se ON se.id = s.sede_id`;

@Injectable()
export class SqlSalasRepository implements SalasRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async listar(): Promise<Sala[]> {
    const r = await this.pool.request().query<Sala>(`${SELECT_SALA} ORDER BY s.sede_id, s.nombre`);
    return r.recordset;
  }

  async buscarPorId(id: number): Promise<Sala | null> {
    const r = await this.pool
      .request()
      .input('id', sql.Int, id)
      .query<Sala>(`${SELECT_SALA} WHERE s.id = @id`);
    return r.recordset[0] ?? null;
  }

  async existeNombreEnSede(sedeId: number, nombre: string, excluirId = 0): Promise<boolean> {
    const r = await this.pool
      .request()
      .input('sedeId', sql.Int, sedeId)
      .input('nombre', sql.NVarChar(50), nombre)
      .input('excluir', sql.Int, excluirId)
      .query(
        'SELECT 1 AS x FROM dbo.Sala WHERE sede_id = @sedeId AND nombre = @nombre AND id <> @excluir',
      );
    return r.recordset.length > 0;
  }

  async crearConButacas(datos: DatosNuevaSala): Promise<Sala> {
    const tx = new sql.Transaction(this.pool);
    await tx.begin();
    try {
      const sala = await new sql.Request(tx)
        .input('sedeId', sql.Int, datos.sedeId)
        .input('nombre', sql.NVarChar(50), datos.nombre)
        .input('tipo', sql.VarChar(4), datos.tipo)
        .input('capacidad', sql.Int, datos.butacas.length).query<{ id: number }>(`
          INSERT INTO dbo.Sala (sede_id, nombre, tipo, capacidad)
          OUTPUT inserted.id
          VALUES (@sedeId, @nombre, @tipo, @capacidad)`);
      const salaId = sala.recordset[0].id;

      // Todas las butacas en una sola sentencia (OPENJSON evita el límite de parámetros)
      await new sql.Request(tx)
        .input('salaId', sql.Int, salaId)
        .input('butacas', sql.NVarChar(sql.MAX), JSON.stringify(datos.butacas)).query(`
          INSERT INTO dbo.Butaca (sala_id, fila, numero, tipo)
          SELECT @salaId, b.fila, b.numero, b.tipo
          FROM OPENJSON(@butacas) WITH (fila CHAR(1) '$.fila', numero INT '$.numero', tipo VARCHAR(12) '$.tipo') b`);

      await tx.commit();
      return (await this.buscarPorId(salaId))!;
    } catch (error) {
      await tx.rollback();
      return traducirErroresSql(() => Promise.reject(error), 'Sala');
    }
  }

  async actualizar(id: number, datos: { nombre?: string; tipo?: TipoSala }): Promise<Sala | null> {
    const req = this.pool.request().input('id', sql.Int, id);
    const sets: string[] = [];
    if (datos.nombre !== undefined) {
      req.input('nombre', sql.NVarChar(50), datos.nombre);
      sets.push('nombre = @nombre');
    }
    if (datos.tipo !== undefined) {
      req.input('tipo', sql.VarChar(4), datos.tipo);
      sets.push('tipo = @tipo');
    }
    if (sets.length > 0) {
      const r = await traducirErroresSql(
        () => req.query(`UPDATE dbo.Sala SET ${sets.join(', ')} WHERE id = @id`),
        'Sala',
      );
      if (r.rowsAffected[0] === 0) return null;
    }
    return this.buscarPorId(id);
  }

  async listarButacas(salaId: number): Promise<Butaca[]> {
    const r = await this.pool
      .request()
      .input('salaId', sql.Int, salaId)
      .query<Butaca>(
        'SELECT id, fila, numero, tipo FROM dbo.Butaca WHERE sala_id = @salaId ORDER BY fila, numero',
      );
    return r.recordset;
  }
}
