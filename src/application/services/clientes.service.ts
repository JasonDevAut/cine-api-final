import { Inject, Injectable } from '@nestjs/common';
import {
  CLIENTES_REPOSITORY,
  ConflictoError,
  NoEncontradoError,
  ValidacionError,
  type Cliente,
  type ClientesRepository,
  type IdentidadExterna,
} from '../../domain/index.js';
import type { ActualizarPerfilDto } from '../dtos/clientes.dto.js';

@Injectable()
export class ClientesService {
  constructor(@Inject(CLIENTES_REPOSITORY) private readonly clientes: ClientesRepository) {}

  /** Alta automática: el primer acceso de un usuario de Entra ID crea su cliente local. */
  async obtenerOCrear(identidad: IdentidadExterna): Promise<Cliente> {
    return (
      (await this.clientes.buscarPorOid(identidad.oid)) ?? (await this.clientes.crear(identidad))
    );
  }

  async obtenerPerfil(clienteId: number): Promise<Cliente> {
    const cliente = await this.clientes.buscarPorId(clienteId);
    if (!cliente) throw new NoEncontradoError('El cliente no existe.');
    return cliente;
  }

  async actualizarPerfil(clienteId: number, dto: ActualizarPerfilDto): Promise<Cliente> {
    if (dto.dni === undefined && dto.telefono === undefined) {
      throw new ValidacionError('Envíe al menos dni o telefono.');
    }
    if (dto.dni !== undefined && (await this.clientes.existeDni(dto.dni, clienteId))) {
      throw new ConflictoError('El DNI ya está registrado por otro cliente.');
    }
    const cliente = await this.clientes.actualizarPerfil(clienteId, dto);
    if (!cliente) throw new NoEncontradoError('El cliente no existe.');
    return cliente;
  }
}
