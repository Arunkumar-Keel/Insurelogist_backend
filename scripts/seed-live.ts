import { spawn } from 'child_process';
import * as path from 'path';

interface ServiceSeedConfig {
  key: string;
  name: string;
  scriptPath: string;
}

const SERVICES: ServiceSeedConfig[] = [
  {
    key: 'master-management',
    name: 'Master Management Service',
    scriptPath: 'apps/master-management-svc/prisma/seed.ts',
  },
  {
    key: 'api-engine',
    name: 'API Engine Service',
    scriptPath: 'apps/api-engine-svc/prisma/seed.ts',
  },
  {
    key: 'motor-insurance',
    name: 'Motor Insurance Service',
    scriptPath: 'apps/motor-insurance-svc/prisma/seed.ts',
  },
  {
    key: 'orchestration',
    name: 'Orchestration Service',
    scriptPath: 'apps/orchestration-svc/prisma/seed.ts',
  },
  {
    key: 'insurelogist',
    name: 'Insurelogist Service',
    scriptPath: 'apps/insurelogist-svc/prisma/seed.ts',
  },
];

function runService(svc: ServiceSeedConfig): Promise<boolean> {
  console.log(`\n============================================================`);
  console.log(`▶ Seeding Live for: ${svc.name}`);
  console.log(`  Source: seeders/live-seeders/${svc.key} (fallback: seeders/${svc.key})`);
  console.log(`============================================================\n`);

  return new Promise((resolve) => {
    const child = spawn(
      'npx',
      ['ts-node', '-r', 'tsconfig-paths/register', svc.scriptPath],
      {
        stdio: 'inherit',
        shell: true,
        env: {
          ...process.env,
          SEEDER_ENV: 'live',
        },
      }
    );

    child.on('close', (code) => {
      if (code === 0) {
        console.log(`\n✔ Completed Live seed for: ${svc.name}`);
        resolve(true);
      } else {
        console.error(`\n✗ Live seed failed for ${svc.name} (exit code: ${code})`);
        resolve(false);
      }
    });

    child.on('error', (err) => {
      console.error(`\n✗ Error running ${svc.name}:`, err.message);
      resolve(false);
    });
  });
}

async function main() {
  // Parse optional --service=xxx
  const args = process.argv.slice(2);
  let selectedService: string | undefined;

  for (const arg of args) {
    if (arg.startsWith('--service=')) {
      selectedService = arg.split('=')[1].trim();
    } else if (arg.startsWith('-s=')) {
      selectedService = arg.split('=')[1].trim();
    }
  }

  let targets = SERVICES;
  if (selectedService && selectedService !== 'all') {
    targets = SERVICES.filter((s) => s.key === selectedService);
    if (targets.length === 0) {
      console.error(`\n❌ Unknown service: "${selectedService}"`);
      console.error(`Available services: ${SERVICES.map((s) => s.key).join(', ')}\n`);
      process.exit(1);
    }
  }

  console.log(`\n╔══════════════════════════════════════════════════════════╗`);
  console.log(`║               🌱 RUNNING LIVE SEEDERS                   ║`);
  console.log(`╠══════════════════════════════════════════════════════════╣`);
  console.log(`║ Target Folder: seeders/live-seeders/                    ║`);
  console.log(`║ Services:      ${targets.map((s) => s.key).join(', ')}`);
  console.log(`╚══════════════════════════════════════════════════════════╝`);

  const results: { name: string; success: boolean }[] = [];

  for (const svc of targets) {
    const success = await runService(svc);
    results.push({ name: svc.name, success });
  }

  console.log(`\n============================================================`);
  console.log(`                   LIVE SEEDING SUMMARY                     `);
  console.log(`============================================================`);
  for (const r of results) {
    console.log(`  ${r.success ? '✔' : '✗'} ${r.name}`);
  }
  console.log(`============================================================\n`);

  const allSuccess = results.every((r) => r.success);
  process.exit(allSuccess ? 0 : 1);
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});

