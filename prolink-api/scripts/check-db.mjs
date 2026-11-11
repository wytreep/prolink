/**
 * Diagnóstico de la conexión a MongoDB Atlas.
 *
 * Uso:  npm run check:db
 *
 * Revisa, en orden: IP pública del equipo, resolución SRV del cluster,
 * alcance TCP a los shards y una conexión real con Mongoose/MongoDB.
 * No imprime credenciales.
 */
import 'dotenv/config';
import dns from 'node:dns/promises';
import net from 'node:net';
import { MongoClient } from 'mongodb';

const uri = process.env.MONGODB_URI;

if (!uri) {
  console.error('Falta MONGODB_URI en el archivo .env');
  process.exit(1);
}

const timeout = (ms) => AbortSignal.timeout(ms);

async function fetchText(url) {
  try {
    const response = await fetch(url, { signal: timeout(8000) });
    return (await response.text()).trim();
  } catch {
    return null;
  }
}

async function printPublicIps() {
  const ipv4 = (await fetchText('https://ipv4.icanhazip.com')) ?? (await fetchText('https://v4.ident.me'));
  const ipv6 = await fetchText('https://api64.ipify.org');
  console.log('IP pública IPv4:', ipv4 ?? 'no disponible');
  console.log(
    'IP pública IPv6:',
    ipv6 && ipv6.includes(':') ? ipv6 : 'no disponible (la red usa IPv4)',
  );
  console.log('Atlas autoriza la IP pública del equipo que ejecuta la API, no la del celular.');
}

async function printSrv() {
  const match = uri.match(/^mongodb\+srv:\/\/[^@]+@([^/?]+)/);
  if (!match) {
    console.log('URI sin +srv: se omite la resolución SRV.');
    return [];
  }
  const host = match[1];
  try {
    const records = await dns.resolveSrv(`_mongodb._tcp.${host}`);
    console.log(`Cluster: ${host}`);
    for (const record of records) {
      const v4 = await dns.resolve4(record.name).catch(() => []);
      const v6 = await dns.resolve6(record.name).catch(() => []);
      console.log(`  ${record.name}:${record.port} A=${v4.join('|') || '-'} AAAA=${v6.join('|') || '-'}`);
    }
    return records;
  } catch (error) {
    console.log(`No se pudo resolver el SRV de ${host}: ${error.message}`);
    return [];
  }
}

function checkTcp(host, port) {
  return new Promise((resolve) => {
    const socket = net.connect({ host, port, timeout: 6000 });
    socket.once('connect', () => {
      socket.destroy();
      resolve(true);
    });
    socket.once('error', () => resolve(false));
    socket.once('timeout', () => {
      socket.destroy();
      resolve(false);
    });
  });
}

async function tryConnect(label, options) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 8000, ...options });
  try {
    await client.connect();
    const users = await client.db().collection('users').countDocuments();
    console.log(`OK  ${label}: conexión establecida (usuarios: ${users})`);
    return true;
  } catch (error) {
    console.log(`ERR ${label}: ${error.message.split('\n')[0]}`);
    return false;
  } finally {
    await client.close().catch(() => {});
  }
}

async function main() {
  await printPublicIps();
  console.log('');
  const records = await printSrv();
  console.log('');

  for (const record of records) {
    const reachable = await checkTcp(record.name, record.port);
    console.log(`TCP ${record.name}:${record.port} -> ${reachable ? 'alcanzable' : 'sin respuesta'}`);
  }
  console.log('');

  const ipv4 = await tryConnect('IPv4', { family: 4 });
  if (!ipv4) {
    await tryConnect('familia automática', {});
  }
  console.log('');

  if (ipv4) {
    console.log('Resultado: la base de datos responde. Inicia la API con npm run dev.');
    return;
  }

  console.log('Resultado: no se pudo conectar. Revisa, en este orden:');
  console.log('  1. Atlas → Security → Network Access: la IP pública debe estar autorizada (o 0.0.0.0/0 temporal).');
  console.log('  2. Atlas → Database: el cluster debe estar Active (no pausado).');
  console.log('  3. El host del .env debe pertenecer a ese mismo proyecto/cluster.');
  console.log('  4. Atlas → Database Access: el usuario del .env debe existir y tener permisos.');
  process.exitCode = 1;
}

main().catch((error) => {
  console.error('Error inesperado:', error.message);
  process.exit(1);
});
