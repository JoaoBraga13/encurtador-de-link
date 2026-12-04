//importa o gerenciador de conexões do postgres
import { Pool } from 'pg';

//cria e exporta uma instância compartilhada
//export const pool = new Pool();
//Usa DATABASE_URL em ambientes hospedados e PG* no Docker Compose local
const databaseUrl = process.env.DATABASE_URL?.trim();

export const pool = databaseUrl
  ? new Pool({ connectionString: databaseUrl})
  : new Pool();
