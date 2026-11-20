import { spawn } from 'child_process';
import * as readline from 'readline';

interface ServiceResetConfig {
  key: string;
  name: string;
  appDir: string;
  isProtected?: boolean; // Protected from default bulk reset
}

const SERVICES: ServiceResetConfig[] = [
  {
    key: 'master-management',
    name: 'Master Management Service',
    appDir: 'apps/master-management-svc',
  },
  {
    key: 'api-engine',
    name: 'API Engine Service',
    appDir: 'apps/api-engine-svc',
  },
  {
    key: 'motor-insurance',
    name: 'Motor Insurance Service',
    appDir: 'apps/motor-insurance-svc',
  },
  {
    key: 'orchestration',
    name: 'Orchestration Service',
    appDir: 'apps/orchestration-svc',
    isProtected: true, // SKIPPED BY DEFAULT (Holds live workflow runs, keys & logs)
  },
  {
    key: 'insurelogist',
    name: 'Insurelogist Service',
    appDir: 'apps/insurelogist-svc',
    isProtected: true, // SKIPPED BY DEFAULT (Holds live leads, policies & customer data)
  },
];

function promptConfirmation(question: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(question, (ans) => {
      rl.close();
      resolve(ans.trim());
    });
  });
}

function runReset(svc: ServiceResetConfig): Promise<boolean> {
  console.log(`\n============================================================`);
  console.log(`▶ Resetting LIVE Database for: ${svc.name}`);
  console.log(`  Directory: ${svc.appDir}`);
  console.log(`============================================================\n`);

  return new Promise((resolve) => {
    const child = spawn('npx', ['prisma', 'migrate', 'reset'], {
      cwd: svc.appDir,
      stdio: 'inherit',
      shell: true,
      env: {
        ...process.env,
        SEEDER_ENV: 'live',
      },
    });

    child.on('close', (code) => {
      if (code === 0) {
        console.log(`\n✔ Completed Live reset for: ${svc.name}`);
        resolve(true);
      } else {
        console.error(`\n✗ Live reset failed for ${svc.name} (exit code: ${code})`);
        resolve(false);
      }
    });

    child.on('error', (err) => {
      console.error(`\n✗ Error running reset for ${svc.name}:`, err.message);
      resolve(false);
    });
  });
}

async function main() {
  const args = process.argv.slice(2);
  let selectedService: string | undefined;
  let includeAll = false;

  for (const arg of args) {
    if (arg.startsWith('--service=')) {
      selectedService = arg.split('=')[1].trim();
    } else if (arg.startsWith('-s=')) {
      selectedService = arg.split('=')[1].trim();
    } else if (arg === '--all' || arg === '--include-all') {
      includeAll = true;
    }
  }

  let targets: ServiceResetConfig[];
  let skippedServices: ServiceResetConfig[] = [];

  if (selectedService && selectedService !== 'all') {
    targets = SERVICES.filter((s) => s.key === selectedService);
    if (targets.length === 0) {
      console.error(`\n❌ Unknown service: "${selectedService}"`);
      console.error(`Available services: ${SERVICES.map((s) => s.key).join(', ')}\n`);
      process.exit(1);
    }
  } else if (includeAll) {
    targets = SERVICES;
  } else {
    // Default safe behavior: reset only master services, skip protected ones
    targets = SERVICES.filter((s) => !s.isProtected);
    skippedServices = SERVICES.filter((s) => s.isProtected);
  }

  console.log(`\n╔══════════════════════════════════════════════════════════╗`);
  console.log(`║             ⚠️  LIVE DATABASE RESET & SEED              ║`);
  console.log(`╠══════════════════════════════════════════════════════════╣`);
  console.log(`║ THIS WILL DROP ALL TABLES IN THE TARGET LIVE DATABASE!   ║`);
  console.log(`║ Target Services:  ${targets.map((s) => s.key).join(', ')}`);
  if (skippedServices.length > 0) {
    console.log(`║ 🛡️ Protected/Skipped: ${skippedServices.map((s) => s.key).join(', ')}`);
    console.log(`║    (orchestration & insurelogist hold live user/lead data)`);
  }
  console.log(`║ After reset, it will seed from: seeders/live-seeders/   ║`);
  console.log(`╚══════════════════════════════════════════════════════════╝\n`);

  const answer = await promptConfirmation(
    `Are you sure you want to RESET the LIVE database? Type 'RESET' to confirm: `
  );

  if (answer.toUpperCase() !== 'RESET') {
    console.log(`\n🛑 Live reset cancelled by user. No tables were modified.\n`);
    process.exit(0);
  }

  const results: { name: string; success: boolean }[] = [];

  for (const svc of targets) {
    const success = await runReset(svc);
    results.push({ name: svc.name, success });
  }

  console.log(`\n============================================================`);
  console.log(`                   LIVE RESET SUMMARY                       `);
  console.log(`============================================================`);
  for (const r of results) {
    console.log(`  ${r.success ? '✔' : '✗'} ${r.name}`);
  }
  if (skippedServices.length > 0) {
    for (const s of skippedServices) {
      console.log(`  ⊘ [SKIPPED PROTECTED] ${s.name}`);
    }
  }
  console.log(`============================================================\n`);

  const allSuccess = results.every((r) => r.success);
  process.exit(allSuccess ? 0 : 1);
}

main().catch((err) => {
  console.error('Unexpected error:', err);
  process.exit(1);
});
