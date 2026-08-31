import { prisma } from './prisma.js';

export function startBackgroundScheduler() {
  console.log('⏰ VortexOps Background Scheduler Initialized (Uptime Monitoring & Heartbeat).');

  // Check uptime probes every 60 seconds
  setInterval(async () => {
    try {
      const probes = await prisma.uptimeProbe.findMany();
      for (const probe of probes) {
        const probeUrl = probe.targetUrl || probe.url;
        if (probe.type === 'http' && probeUrl) {
          const start = Date.now();
          try {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 6000);
            const res = await fetch(probeUrl, {
              signal: controller.signal,
              headers: { 'User-Agent': 'VortexOps-Uptime-Monitor/2.4' }
            });
            clearTimeout(timeoutId);

            const latency = Math.max(1, Date.now() - start);
            const status = res.status < 400 ? 'operational' : res.status < 500 ? 'degraded' : 'down';

            await prisma.uptimeProbe.update({
              where: { id: probe.id },
              data: {
                responseTimeMs: latency,
                status,
                lastChecked: new Date()
              }
            });
          } catch {
            await prisma.uptimeProbe.update({
              where: { id: probe.id },
              data: {
                responseTimeMs: 0,
                status: 'down',
                lastChecked: new Date()
              }
            });
          }
        }
      }
    } catch {}
  }, 60000);
}
