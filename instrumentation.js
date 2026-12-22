export async function register() {
  if (process.env.NEXT_RUNTIME !== 'nodejs') return;
  if (process.env.NEXT_PHASE === 'phase-production-build') return;
  const { startWorkshopCrmRetryLoop, processPendingWorkshopCrmLeads } = await import('./lib/crmWorkshop');
  startWorkshopCrmRetryLoop();
  void processPendingWorkshopCrmLeads();
}
