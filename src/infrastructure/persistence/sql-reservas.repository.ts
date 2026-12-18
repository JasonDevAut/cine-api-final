import { Inject, Injectable } from '@nestjs/common';
import sql from 'mssql';
import type {
  ButacaReservada,
  MetodoPago,
  Reserva,
  ReservaRegistrada,
  ReservasRepository,
  ResultadoSp,
} from '../../domain/index.js';
import { MSSQL_POOL } from '../database/mssql.provider.js';

type FilaReserva = Omit<Reserva, 'butacas' | 'pago'> & {
  pagoMetodo: MetodoPago | null;
  pagoMonto: number | null;
  pagoCodigoOperacion: string | null;
  pagoFecha: Date | null;
};

const SELECT_RESERVA = `
  SELECT r.id, r.cliente_id AS clienteId, r.funcion_id AS funcionId, p.titulo AS pelicula,
         se.nombre AS sede, s.nombre AS sala, f.fecha_hora_inicio AS fechaHoraFuncion,
         r.fecha_reserva AS fechaReserva, r.expira_en AS expiraEn, r.monto_total AS montoTotal,
         r.estado, r.codigo_qr AS codigoQr,
         pa.metodo AS pagoMetodo, pa.monto AS pagoMonto, pa.codigo_operacion AS pagoCodigoOperacion,
         pa.fecha AS pagoFecha
  FROM dbo.Reserva r
  JOIN dbo.Funcion f  ON f.id = r.funcion_id
  JOIN dbo.Pelicula p ON p.id = f.pelicula_id
  JOIN dbo.Sala s     ON s.id = f.sala_id
  JOIN dbo.Sede se    ON se.id = s.sede_id
  LEFT JOIN dbo.Pago pa ON pa.reserva_id = r.id`;

/** Repository Pattern: las operaciones críticas se delegan a los stored procedures. */
@Injectable()
export class SqlReservasRepository implements ReservasRepository {
  constructor(@Inject(MSSQL_POOL) private readonly pool: sql.ConnectionPool) {}

  async registrar(params: {
    clienteId: number;
    funcionId: number;
    butacas: number[];
    minutosVencimiento: number;
  }): Promise<ResultadoSp<ReservaRegistrada>> {
    const r = await this.pool
      .request()
      .input('ClienteId', sql.Int, params.clienteId)
      .input('FuncionId', sql.Int, params.funcionId)
      .input('Butacas', sql.VarChar(200), params.butacas.join(','))
      .input('MinutosVencimiento', sql.Int, params.minutosVencimiento)
      .output('ReservaId', sql.Int)
      .output('MontoTotal', sql.Decimal(10, 2))
      .output('ExpiraEn', sql.DateTime2(0))
      .output('Codigo', sql.Int)
      .output('Mensaje', sql.NVarChar(200))
      .execute('dbo.sp_RegistrarReserva');

    const o = r.output as {
      ReservaId: number;
      MontoTotal: number;
      ExpiraEn: Date;
      Codigo: number;
      Mensaje: string;
    };
    return {
      codigo: o.Codigo,
      mensaje: o.Mensaje,
      datos:
        o.Codigo === 0
          ? { reservaId: o.ReservaId, montoTotal: Number(o.MontoTotal), expiraEn: o.ExpiraEn }
          : null,
    };
  }

  listarPorCliente(clienteId: number): Promise<Reserva[]> {
    return this.cargar(
      'WHERE r.cliente_id = @clienteId ORDER BY r.fecha_reserva DESC, r.id DESC',
      (req) => req.input('clienteId', sql.Int, clienteId),
    );
  }

  async buscarPorId(id: number): Promise<Reserva | null> {
    const [reserva] = await this.cargar('WHERE r.id = @id', (req) => req.input('id', sql.Int, id));
    return reserva ?? null;
  }

  async cancelar(id: number): Promise<boolean> {
    const r = await this.pool.request().input('id', sql.Int, id).query<{ filas: number }>(`
      SET XACT_ABORT ON;
      BEGIN TRANSACTION;
        UPDATE dbo.Reserva
           SET estado = 'cancelada', codigo_qr = NULL, fecha_actualizacion = dbo.fn_AhoraLima()
         WHERE id = @id
           AND (estado = 'pagada' OR (estado = 'pendiente' AND expira_en >= dbo.fn_AhoraLima()));
        DECLARE @filas INT = @@ROWCOUNT;
        IF @filas = 1
          UPDATE dbo.DetalleReserva SET activa = 0 WHERE reserva_id = @id AND activa = 1;
      COMMIT TRANSACTION;
      SELECT @filas AS filas;`);
    return r.recordset[0]?.filas === 1;
  }

  async vencerPendientes(): Promise<{ reservas: number; funciones: number[] }> {
    const r = await this.pool.request().query<{ funcionId: number }>(`
      SET XACT_ABORT ON;
      DECLARE @Vencidas TABLE (id INT PRIMARY KEY, funcion_id INT);
      BEGIN TRANSACTION;
        UPDATE dbo.Reserva
           SET estado = 'vencida', fecha_actualizacion = dbo.fn_AhoraLima()
        OUTPUT inserted.id, inserted.funcion_id INTO @Vencidas (id, funcion_id)
         WHERE estado = 'pendiente' AND expira_en < dbo.fn_AhoraLima();

        UPDATE d SET activa = 0
          FROM dbo.DetalleReserva d
          JOIN @Vencidas v ON v.id = d.reserva_id
         WHERE d.activa = 1;
      COMMIT TRANSACTION;
      SELECT COUNT(*) AS reservas FROM @Vencidas;
      SELECT DISTINCT funcion_id AS funcionId FROM @Vencidas;`);

    const recordsets = r.recordsets as unknown as [{ reservas: number }[], { funcionId: number }[]];
    return {
      reservas: recordsets[0][0].reservas,
      funciones: recordsets[1].map((f) => f.funcionId),
    };
  }

  /** Carga reservas con sus butacas y su pago (2 consultas). */
  private async cargar(
    filtro: string,
    parametros: (req: sql.Request) => sql.Request,
  ): Promise<Reserva[]> {
    const filas = (
      await parametros(this.pool.request()).query<FilaReserva>(`${SELECT_RESERVA} ${filtro}`)
    ).recordset;
    if (filas.length === 0) return [];

    const detalles = await this.pool
      .request()
      .input('ids', sql.NVarChar(sql.MAX), JSON.stringify(filas.map((f) => f.id))).query<
      ButacaReservada & { reservaId: number }
    >(`
        SELECT d.reserva_id AS reservaId, d.butaca_id AS butacaId, b.fila, b.numero, b.tipo, d.precio
        FROM dbo.DetalleReserva d
        JOIN dbo.Butaca b ON b.id = d.butaca_id
        WHERE d.reserva_id IN (SELECT CAST(value AS INT) FROM OPENJSON(@ids))
        ORDER BY b.fila, b.numero`);

    const porReserva = new Map<number, ButacaReservada[]>();
    for (const { reservaId, ...butaca } of detalles.recordset) {
      porReserva.set(reservaId, [
        ...(porReserva.get(reservaId) ?? []),
        { ...butaca, precio: Number(butaca.precio) },
      ]);
    }

    return filas.map(({ pagoMetodo, pagoMonto, pagoCodigoOperacion, pagoFecha, ...r }) => ({
      ...r,
      montoTotal: Number(r.montoTotal),
      butacas: porReserva.get(r.id) ?? [],
      pago:
        pagoMetodo && pagoFecha
          ? {
              metodo: pagoMetodo,
              monto: Number(pagoMonto),
              codigoOperacion: pagoCodigoOperacion ?? '',
              fecha: pagoFecha,
            }
          : null,
    }));
  }
}
