/**
 * Database Reset Orchestration Script
 * -------------------------------------------------------------
 * Executes Generate + Migrate + Reset for core services
 * in strict dependency order.
 *
 * Dependency Order:
 *   1. master-management-svc  (@ipl/master-management-svc)
 *   2. motor-insurance-svc    (motor-insurance-svc)
 *   3. api-engine-svc         (@ipl/api-engine-svc)
 *   4. orchestration-svc      (@ipl/orchestration-svc)
 *
 * What it does for each service in order:
 *   1. prisma generate                (Generates the Prisma Client)
 *   2. prisma migrate deploy          (Ensures all pending migrations are ready)
 *   3. prisma migrate reset --force   (Drops DB, re-applies all migrations & seeds)
 *
 * Usage:
 *   node scripts/db-reset.js                              # Full Generate + Migrate + Reset + Seed
 *   node scripts/db-reset.js --skip-seed                  # Reset without running seeders
 *   node scripts/db-reset.js --service motor-insurance-svc # Target specific service
 */

const { execSync } = require('child_process');

const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  dim: '\x1b[2m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
  red: '\x1b[31m',
};

const SERVICES = [
  {
    name: 'Master Management Service',
    folder: 'master-management-svc',
    filter: '@ipl/master-management-svc',
    description: 'Core masters (makes, models, variants, RTOs, states, pincodes, G-products)',
  },
  {
    name: 'Motor Insurance Service',
    folder: 'motor-insurance-svc',
    filter: 'motor-insurance-svc',
    description: 'Insurer motor mappings linked to master tables',
  },
  {
    name: 'API Engine Service',
    folder: 'api-engine-svc',
    filter: '@ipl/api-engine-svc',
    description: 'API registries, endpoints, operations, field mappings, schemas',
  },
  {
    name: 'Orchestration Service',
    folder: 'orchestration-svc',
    filter: '@ipl/orchestration-svc',
    description: 'Workflow definitions, steps, step bindings, insurer configs, journeys',
  },
];

function logHeader(title) {
  console.log(`\n${colors.cyan}${colors.bright}============================================================${colors.reset}`);
  console.log(`${colors.cyan}${colors.bright}  ${title}${colors.reset}`);
  console.log(`${colors.cyan}${colors.bright}============================================================${colors.reset}\n`);
}

function runCommand(cmd, cwd = process.cwd()) {
  try {
    execSync(cmd, {
      cwd,
      stdio: 'inherit',
      env: { ...process.env, FORCE_COLOR: '1' },
    });
    return true;
  } catch {
    return false;
  }
}

async function main() {
  const args = process.argv.slice(2);
  const skipSeed = args.includes('--skip-seed');

  let targetService = null;
  const serviceArgIndex = args.indexOf('--service');
  if (serviceArgIndex !== -1 && args[serviceArgIndex + 1]) {
    targetService = args[serviceArgIndex + 1].toLowerCase();
  }

  logHeader('Database Reset Pipeline (Generate + Migrate + Reset)');
  console.log(`Pipeline steps for each service:`);
  console.log(`  1. Generate Client    : ${colors.green}prisma generate${colors.reset}`);
  console.log(`  2. Deploy Migrations  : ${colors.green}prisma migrate deploy${colors.reset}`);
  console.log(`  3. Reset Database     : ${colors.yellow}prisma migrate reset --force${skipSeed ? ' --skip-seed' : ''}${colors.reset}`);
  if (targetService) {
    console.log(`  • Filter Service      : ${colors.yellow}${targetService}${colors.reset}`);
  }
  console.log('');

  const servicesToRun = targetService
    ? SERVICES.filter(s => s.folder.toLowerCase().includes(targetService) || s.filter.toLowerCase().includes(targetService))
    : SERVICES;

  if (servicesToRun.length === 0) {
    console.error(`${colors.red}No matching service found for: ${targetService}${colors.reset}`);
    process.exit(1);
  }

  const startTime = Date.now();
  const summary = [];

  for (let i = 0; i < servicesToRun.length; i++) {
    const svc = servicesToRun[i];
    const svcStart = Date.now();

    console.log(`\n${colors.yellow}${colors.bright}[${i + 1}/${servicesToRun.length}] ${svc.name} (${svc.folder})${colors.reset}`);
    console.log(`${colors.dim}    ${svc.description}${colors.reset}`);

    let genSuccess = true;
    let migSuccess = true;
    let resetSuccess = true;

    console.log(`  ${colors.blue}➜ [1/3] Generating Prisma Client...${colors.reset}`);
    const okGen = runCommand(`pnpm --filter ${svc.filter} prisma:generate`);
    if (!okGen) {
      console.error(`  ${colors.red}✖ Failed to generate client for ${svc.name}${colors.reset}`);
      genSuccess = false;
    } else {
      console.log(`  ${colors.green}✓ Client generated${colors.reset}`);
    }

    if (genSuccess) {
      console.log(`  ${colors.blue}➜ [2/3] Checking & deploying migrations...${colors.reset}`);
      const okMig = runCommand(`pnpm --filter ${svc.filter} exec prisma migrate deploy`);
      if (!okMig) {
        console.error(`  ${colors.red}✖ Migration deploy failed for ${svc.name}${colors.reset}`);
        migSuccess = false;
      } else {
        console.log(`  ${colors.green}✓ Migrations deployed${colors.reset}`);
      }
    }

    if (genSuccess && migSuccess) {
      console.log(`  ${colors.yellow}➜ [3/3] Resetting database (prisma migrate reset --force)...${colors.reset}`);
      const seedFlag = skipSeed ? ' --skip-seed' : '';
      const okReset = runCommand(`pnpm --filter ${svc.filter} exec prisma migrate reset --force${seedFlag}`);
      if (!okReset) {
        console.error(`  ${colors.red}✖ Reset failed for ${svc.name}${colors.reset}`);
        resetSuccess = false;
      } else {
        console.log(`  ${colors.green}✓ Database reset & reapplied successfully${colors.reset}`);
      }
    }

    const elapsed = ((Date.now() - svcStart) / 1000).toFixed(1);
    const overallSuccess = genSuccess && migSuccess && resetSuccess;
    summary.push({
      name: svc.name,
      folder: svc.folder,
      success: overallSuccess,
      elapsed,
    });

    if (!overallSuccess) {
      console.error(`\n${colors.red}${colors.bright}Stopped pipeline: ${svc.name} encountered an error.${colors.reset}`);
      break;
    }
  }

  const totalElapsed = ((Date.now() - startTime) / 1000).toFixed(1);
  logHeader(`Reset Pipeline Summary (Total: ${totalElapsed}s)`);
  console.log(`Service Name                             Status      Duration`);
  console.log(`----------------------------------------------------------------`);
  for (const item of summary) {
    const paddedName = item.name.padEnd(40, ' ');
    const status = item.success
      ? `${colors.green}SUCCESS${colors.reset}`
      : `${colors.red}FAILED ${colors.reset}`;
    console.log(`${paddedName} ${status}     ${item.elapsed}s`);
  }
  console.log(`----------------------------------------------------------------\n`);

  if (summary.some(item => !item.success)) {
    process.exit(1);
  }
}

main().catch(err => {
  console.error('Fatal reset orchestrator error:', err);
  process.exit(1);
});

