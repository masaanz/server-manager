import { prisma } from './lib/prisma.js';
import bcrypt from 'bcryptjs';

async function main() {
  console.log('🌱 Initializing Clean Real Production VortexOps Database...');

  // Safe reset
  await prisma.activityLog.deleteMany();
  await prisma.deploymentHistory.deleteMany();
  await prisma.dockerContainer.deleteMany();
  await prisma.appProject.deleteMany();
  await prisma.firewallRule.deleteMany();
  await prisma.bannedIp.deleteMany();
  await prisma.backupJob.deleteMany();
  await prisma.proxyHost.deleteMany();
  await prisma.uptimeProbe.deleteMany();
  await prisma.cronTask.deleteMany();
  await prisma.alertChannel.deleteMany();
  await prisma.server.deleteMany();
  await prisma.user.deleteMany();

  // 1. Create Official Superadmin User
  const passwordHash = await bcrypt.hash('VortexSuperAdmin2026!', 10);
  const superAdmin = await prisma.user.create({
    data: {
      name: 'Super Admin',
      email: 'admin@vortexops.io',
      passwordHash,
      role: 'superadmin',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80'
    }
  });

  // 2. Initial Activity Log
  await prisma.activityLog.create({
    data: {
      user: superAdmin.name,
      userRole: 'SUPERADMIN',
      action: 'VortexOps Platform Initialized',
      category: 'auth',
      target: 'Production Control Plane',
      status: 'success',
      details: 'Superadmin account ready. Clean state initialized.'
    }
  });

  console.log('======================================================');
  console.log('✅ Real Production Superadmin Initialized Successfully!');
  console.log('📧 Email:    admin@vortexops.io');
  console.log('🔑 Password: VortexSuperAdmin2026!');
  console.log('🧹 Clean state: 0 mock servers, ready for real fleet.');
  console.log('======================================================');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
