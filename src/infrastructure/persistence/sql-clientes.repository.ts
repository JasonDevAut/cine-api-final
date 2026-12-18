import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import {
  ConflictoError,
  type Cliente,
  type ClientesRepository,
  type IdentidadExterna,
} from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';
import { traducirErroresSql } from './sql-errores.js';

const SELECT_CLIENTE = `
  SELECT id, entra_oid AS entraOid, nombres, email, dni, telefono, fecha_registro AS fechaRegistro
  FROM dbo.Cliente`;

@Injectable()
export class SqlClientesRepository implements ClientesRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async buscarPorOid(oid: string): Promise<Cliente | null> {
    const r = await this.pool
      .request()
      .input('oid', sql.VarChar(64), oid)
      .query<Cliente>(`${SELECT_CLIENTE} WHERE entra_oid = @oid`);
    return r.recordset[0] ?? null;
  }

  async buscarPorId(id: number): Promise<Cliente | null> {
    const r = await this.pool
      .request()
      .input('id', sql.Int, id)
      .query<Cliente>(`${SELECT_CLIENTE} WHERE id = @id`);
    return r.recordset[0] ?? null;
  }

  async crear(identidad: IdentidadExterna): Promise<Cliente> {
    try {
      await this.pool
        .request()
        .input('oid', sql.VarChar(64), identidad.oid)
        .input('nombres', sql.NVarChar(150), identidad.nombres)
        .input('email', sql.NVarChar(150), identidad.email)
        .query(
          'INSERT INTO dbo.Cliente (entra_oid, nombres, email) VALUES (@oid, @nombres, @email)',
        );
    } catch (error) {
      const numero = (error as { number?: number }).number;
      if (numero !== 2601 && numero !== 2627) throw error;
      // Dos peticiones simultáneas del mismo usuario: la otra ya lo creó
      const existente = await this.buscarPorOid(identidad.oid);
      if (existente) return existente;
      throw new ConflictoError(
        `Ya existe otro cliente registrado con el email ${identidad.email}.`,
      );
    }
    return (await this.buscarPorOid(identidad.oid))!;
  }

  async actualizarPerfil(
    id: number,
    datos: { dni?: string; telefono?: string },
  ): Promise<Cliente | null> {
    const req = this.pool.request().input('id', sql.Int, id);
    const sets: string[] = [];
    if (datos.dni !== undefined) {
      req.input('dni', sql.Char(8), datos.dni);
      sets.push('dni = @dni');
    }
    if (datos.telefono !== undefined) {
      req.input('telefono', sql.VarChar(9), datos.telefono);
      sets.push('telefono = @telefono');
    }
    if (sets.length > 0) {
      await traducirErroresSql(
        () => req.query(`UPDATE dbo.Cliente SET ${sets.join(', ')} WHERE id = @id`),
        'Cliente',
      );
    }
    return this.buscarPorId(id);
  }

  async existeDni(dni: string, excluirId: number): Promise<boolean> {
    const r = await this.pool
      .request()
      .input('dni', sql.Char(8), dni)
      .input('excluir', sql.Int, excluirId)
      .query('SELECT 1 AS x FROM dbo.Cliente WHERE dni = @dni AND id <> @excluir');
    return r.recordset.length > 0;
  }
}
