/**
 * Database Orchestration Script
 * -------------------------------------------------------------
 * Executes Prisma operations (generate, migrate, reset, seed)
 * for core services in strict dependency order.
 *
 * Dependency Order:
 *   1. master-management-svc  (@ipl/master-management-svc)
 *   2. motor-insurance-svc    (motor-insurance-svc)
 *   3. api-engine-svc         (@ipl/api-engine-svc)
 *   4. orchestration-svc      (@ipl/orchestration-svc)
 *
 * Usage:
 *   node scripts/db-orchestrate.js                       # Run all (generate + migrate + seed)
 *   node scripts/db-orchestrate.js --generate            # Generate Prisma clients only
 *   node scripts/db-orchestrate.js --migrate             # Run migrations only (migrate deploy)
 *   node scripts/db-orchestrate.js --reset               # Reset DB (migrate reset --force) in order
 *   node scripts/db-orchestrate.js --reset --skip-seed   # Reset DB without seeding
 *   node scripts/db-orchestrate.js --seed                # Run seeds only
 *   node scripts/db-orchestrate.js --skip-seed           # Generate + Migrate without seeding
 *   node scripts/db-orchestrate.js --service motor-insurance-svc # Specific service
 */

const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');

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
    hasMigrations: true,
    hasSeed: true,
    description: 'Core masters (makes, models, variants, RTOs, states, pincodes, G-products)',
  },
  {
    name: 'Motor Insurance Service',
    folder: 'motor-insurance-svc',
    filter: 'motor-insurance-svc',
    hasMigrations: true,
    hasSeed: true,
    description: 'Insurer motor mappings linked to master tables',
  },
  {
    name: 'API Engine Service',
    folder: 'api-engine-svc',
    filter: '@ipl/api-engine-svc',
    hasMigrations: true,
    hasSeed: true,
    description: 'API registries, endpoints, operations, field mappings, schemas',
  },
  {
    name: 'Orchestration Service',
    folder: 'orchestration-svc',
    filter: '@ipl/orchestration-svc',
    hasMigrations: true,
    hasSeed: true,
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
  const onlyGenerate = args.includes('--generate');
  const onlyMigrate = args.includes('--migrate');
  const onlyReset = args.includes('--reset');
  const onlySeed = args.includes('--seed');
  const skipSeed = args.includes('--skip-seed');

  let targetService = null;
  const serviceArgIndex = args.indexOf('--service');
  if (serviceArgIndex !== -1 && args[serviceArgIndex + 1]) {
    targetService = args[serviceArgIndex + 1].toLowerCase();
  }

  const runAll = !onlyGenerate && !onlyMigrate && !onlyReset && !onlySeed;

  const shouldGenerate = runAll || onlyGenerate || onlyReset;
  const shouldMigrate = (runAll || onlyMigrate) && !onlyReset;
  const shouldReset = onlyReset;
  const shouldSeed = ((runAll && !skipSeed) || onlySeed) && !onlyReset;

  logHeader('Database Multi-Service Orchestrator');
  console.log(`Modes active:`);
  console.log(`  • Generate Prisma Clients : ${shouldGenerate ? colors.green + 'YES' : colors.dim + 'NO'}${colors.reset}`);
  if (shouldReset) {
    console.log(`  • Reset Database (Force)  : ${colors.yellow + 'YES' + (skipSeed ? ' (skip seed)' : ' (with seed)')}${colors.reset}`);
  } else {
    console.log(`  • Run Migrations (Deploy) : ${shouldMigrate ? colors.green + 'YES' : colors.dim + 'NO'}${colors.reset}`);
    console.log(`  • Run Seeders             : ${shouldSeed ? colors.green + 'YES' : colors.dim + 'NO'}${colors.reset}`);
  }
  if (targetService) {
    console.log(`  • Filter Service          : ${colors.yellow}${targetService}${colors.reset}`);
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
    let seedSuccess = true;

    if (shouldGenerate) {
      console.log(`  ${colors.blue}➜ Generating Prisma Client...${colors.reset}`);
      const ok = runCommand(`pnpm --filter ${svc.filter} prisma:generate`);
      if (!ok) {
        console.error(`  ${colors.red}✖ Failed to generate client for ${svc.name}${colors.reset}`);
        genSuccess = false;
      } else {
        console.log(`  ${colors.green}✓ Client generated${colors.reset}`);
      }
    }

    if (shouldReset && genSuccess) {
      console.log(`  ${colors.yellow}➜ Resetting database (prisma migrate reset --force)...${colors.reset}`);
      const seedFlag = skipSeed ? ' --skip-seed' : '';
      const ok = runCommand(`pnpm --filter ${svc.filter} exec prisma migrate reset --force${seedFlag}`);
      if (!ok) {
        console.error(`  ${colors.red}✖ Reset failed for ${svc.name}${colors.reset}`);
        resetSuccess = false;
      } else {
        console.log(`  ${colors.green}✓ Database reset successful${colors.reset}`);
      }
    }

    if (shouldMigrate && genSuccess) {
      const migrationsDir = path.join('apps', svc.folder, 'prisma', 'migrations');
      if (svc.hasMigrations && fs.existsSync(migrationsDir)) {
        console.log(`  ${colors.blue}➜ Deploying migrations (prisma migrate deploy)...${colors.reset}`);
        const ok = runCommand(`pnpm --filter ${svc.filter} exec prisma migrate deploy`);
        if (!ok) {
          console.error(`  ${colors.red}✖ Migration failed for ${svc.name}${colors.reset}`);
          migSuccess = false;
        } else {
          console.log(`  ${colors.green}✓ Migrations applied${colors.reset}`);
        }
      } else {
        console.log(`  ${colors.blue}➜ Pushing database schema (prisma db push)...${colors.reset}`);
        const ok = runCommand(`pnpm --filter ${svc.filter} exec prisma db push --skip-generate`);
        if (!ok) {
          console.error(`  ${colors.red}✖ DB push failed for ${svc.name}${colors.reset}`);
          migSuccess = false;
        } else {
          console.log(`  ${colors.green}✓ Schema pushed${colors.reset}`);
        }
      }
    }

    if (shouldSeed && genSuccess && migSuccess && svc.hasSeed) {
      console.log(`  ${colors.blue}➜ Seeding database...${colors.reset}`);
      const ok = runCommand(`pnpm --filter ${svc.filter} prisma:seed`);
      if (!ok) {
        console.error(`  ${colors.red}✖ Seeding failed for ${svc.name}${colors.reset}`);
        seedSuccess = false;
      } else {
        console.log(`  ${colors.green}✓ Database seeded${colors.reset}`);
      }
    }

    const elapsed = ((Date.now() - svcStart) / 1000).toFixed(1);
    const overallSuccess = genSuccess && migSuccess && resetSuccess && seedSuccess;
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
  logHeader(`Execution Summary (Total: ${totalElapsed}s)`);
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
  console.error('Fatal orchestrator error:', err);
  process.exit(1);
});

