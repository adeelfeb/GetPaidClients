import CrmLeadDelivery from '../models/CrmLeadDelivery';
import { env } from './config';
import connectDB from './db';
import { logger } from '../utils/logger';

const RETRY_DELAYS_MS = [60_000, 5 * 60_000, 30 * 60_000, 2 * 60 * 60_000, 6 * 60 * 60_000];
const SEND_TIMEOUT_MS = 10_000;
const LOCK_STALE_MS = 5 * 60_000;
const SWEEP_INTERVAL_MS = 60_000;
const TIMER_KEY = Symbol.for('gpc.workshopCrmRetryTimer');

let processing = false;
let processAgain = false;

export function normalizePhone(raw) {
  const trimmed = String(raw || '').trim();
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return trimmed;
  if (trimmed.startsWith('+')) return `+${digits}`;
  if (digits.startsWith('00')) return `+${digits.slice(2)}`;
  if (digits.length === 10) return `+91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `+91${digits.slice(1)}`;
  if (digits.length === 12 && digits.startsWith('91')) return `+${digits}`;
  return `+${digits}`;
}

async function sendToCrm(url, payload) {
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  });
  if (!response.ok) {
    const body = await response.text().catch(() => '');
    throw new Error(`CRM responded ${response.status}${body ? `: ${body.slice(0, 200)}` : ''}`);
  }
}

export async function enqueueWorkshopCrmLead(payload, registrationId) {
  if (!env.WORKSHOP_CRM_WEBHOOK_URL) {
    logger.warn('Workshop CRM webhook URL is not configured; skipping CRM sync');
    return null;
  }
  try {
    const lead = await CrmLeadDelivery.create({
      registrationId: registrationId || undefined,
      payload,
      nextAttemptAt: new Date(),
    });
    startWorkshopCrmRetryLoop();
    void processPendingWorkshopCrmLeads();
    return lead;
  } catch (error) {
    logger.error('Failed to queue workshop CRM lead; sending directly', { error: error?.message });
    void sendToCrm(env.WORKSHOP_CRM_WEBHOOK_URL, payload).catch((sendError) => {
      logger.error('Direct workshop CRM send failed', { error: sendError?.message });
    });
    return null;
  }
}

export async function processPendingWorkshopCrmLeads() {
  const url = env.WORKSHOP_CRM_WEBHOOK_URL;
  if (!url) return;

  if (processing) {
    processAgain = true;
    return;
  }
  processing = true;

  try {
    const db = await connectDB();
    if (!db.success) {
      logger.warn('Workshop CRM retry skipped; database unavailable');
      return;
    }

    const now = new Date();
    while (true) {
      const lead = await CrmLeadDelivery.findOneAndUpdate(
        {
          sentAt: null,
          nextAttemptAt: { $lte: now },
          $or: [{ lockedAt: null }, { lockedAt: { $lte: new Date(now.getTime() - LOCK_STALE_MS) } }],
        },
        { $set: { lockedAt: now }, $inc: { attempts: 1 } },
        { sort: { nextAttemptAt: 1 }, new: true }
      );
      if (!lead) break;

      try {
        await sendToCrm(url, lead.payload);
        await CrmLeadDelivery.updateOne(
          { _id: lead._id },
          { $set: { sentAt: new Date(), lastError: '' }, $unset: { lockedAt: 1 } }
        );
        logger.info(`Workshop CRM lead delivered: ${lead.registrationId || lead._id}`);
      } catch (error) {
        const delay = RETRY_DELAYS_MS[Math.min(Math.max(lead.attempts - 1, 0), RETRY_DELAYS_MS.length - 1)];
        await CrmLeadDelivery.updateOne(
          { _id: lead._id },
          {
            $set: {
              nextAttemptAt: new Date(Date.now() + delay),
              lastError: String(error?.message || error).slice(0, 500),
            },
            $unset: { lockedAt: 1 },
          }
        );
        logger.warn('Workshop CRM delivery failed; retry scheduled', {
          error: error?.message,
          attempt: lead.attempts,
        });
        break;
      }
    }
  } catch (error) {
    logger.warn('Workshop CRM retry sweep failed', { error: error?.message });
  } finally {
    processing = false;
    if (processAgain) {
      processAgain = false;
      void processPendingWorkshopCrmLeads();
    }
  }
}

export function startWorkshopCrmRetryLoop() {
  if (globalThis[TIMER_KEY]) return;
  const timer = setInterval(() => {
    void processPendingWorkshopCrmLeads();
  }, SWEEP_INTERVAL_MS);
  timer.unref?.();
  globalThis[TIMER_KEY] = timer;
}
