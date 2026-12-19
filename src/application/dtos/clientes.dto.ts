import { IsOptional, Matches } from 'class-validator';

export class ActualizarPerfilDto {
  @IsOptional()
  @Matches(/^\d{9}$/, { message: 'dni debe tener exactamente 9 dígitos' })
  dni?: string;

  @IsOptional()
  @Matches(/^9\d{8}$/, { message: 'telefono debe ser un celular de 9 dígitos que empiece con 9' })
  telefono?: string;
}
