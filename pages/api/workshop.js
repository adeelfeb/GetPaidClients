import { sendEmail } from '../../lib/email/smtpMaster';
import EmailDeliveryLog from '../../models/EmailDeliveryLog';
import { jsonError, jsonSuccess } from '../../lib/response';
import { applyCors } from '../../utils';
import { logger } from '../../utils/logger';
import connectDB from '../../lib/db';
import { env } from '../../lib/config';
import WorkshopRegistration from '../../models/WorkshopRegistration';
import NotificationRecipient from '../../models/NotificationRecipient';
import { enqueueWorkshopCrmLead, normalizePhone } from '../../lib/crmWorkshop';

const trimStr = (value, max = 500) => {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, max);
};

const sanitizeUtms = (raw) => {
  const utms = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return utms;
  for (const [key, value] of Object.entries(raw)) {
    const name = key.toLowerCase();
    if (!/^utm_[a-z0-9_]{1,40}$/.test(name)) continue;
    const val = trimStr(value, 200);
    if (val) utms[name] = val;
  }
  return utms;
};

/**
 * Workshop signup endpoint.
 * POST /api/workshop
 * Body: { name, email, phone, website?, openedAt?, answers? }
 */
export default async function handler(req, res) {
  if (await applyCors(req, res)) return;

  if (req.method !== 'POST') {
    res.setHeader('Allow', ['POST']);
    return jsonError(res, 405, `Method ${req.method} not allowed`);
  }

  const { name, email, phone, website, openedAt, answers = {}, utms } = req.body || {};
  const nameStr = trimStr(name, 80);
  const emailStr = trimStr(email, 320).toLowerCase();
  const phoneStr = trimStr(phone, 20);

  const situation = trimStr(answers.situation, 120);
  const hoursPerWeek = trimStr(answers.hoursPerWeek, 80);
  const adsBudget = trimStr(answers.adsBudget, 200);
  const currentRevenue = trimStr(answers.currentRevenue, 80);
  const desiredRevenue = trimStr(answers.desiredRevenue, 80);
  const upfrontInvestment = trimStr(answers.upfrontInvestment, 200);
  const background = trimStr(answers.background, 2000);
  const interestReason = trimStr(answers.interestReason, 2000);

  if (typeof website === 'string' && website.trim()) {
    logger.warn('Workshop signup rejected by honeypot');
    return jsonSuccess(res, 200, "You're on the list! We'll be in touch soon.");
  }

  const openedAtMs = Number(openedAt);
  if (Number.isFinite(openedAtMs) && Date.now() - openedAtMs < 3000) {
    return jsonError(res, 400, 'Please wait a moment before submitting the form.');
  }

  if (!nameStr || !emailStr || !phoneStr) {
    return jsonError(res, 400, 'Name, email, and phone are required');
  }

  if (
    !situation ||
    !hoursPerWeek ||
    !adsBudget ||
    !currentRevenue ||
    !desiredRevenue ||
    !upfrontInvestment ||
    !background ||
    !interestReason
  ) {
    return jsonError(res, 400, 'Please complete all application questions.');
  }

  if (nameStr.length < 2 || nameStr.length > 80) {
    return jsonError(res, 400, 'Please enter a valid name');
  }

  if (!/.+@.+\..+/.test(emailStr)) {
    return jsonError(res, 400, 'Invalid email format');
  }

  if (phoneStr.length < 7 || phoneStr.length > 20 || !/^[\d+\-\s()]+$/.test(phoneStr)) {
    return jsonError(res, 400, 'Please enter a valid phone number');
  }

  try {
    const db = await connectDB();
    if (!db.success) {
      logger.error('Workshop signup database unavailable:', db.error?.message);
      return jsonError(res, 503, 'Registration is temporarily unavailable. Please try again shortly.');
    }

    const submittedAt = new Date().toISOString();
    const answerRows = [
      ['Current situation', situation],
      ['Hours per week', hoursPerWeek],
      ['Ads & software budget', adsBudget],
      ['Current monthly revenue', currentRevenue],
      ['Desired monthly revenue', desiredRevenue],
      ['Upfront investment readiness', upfrontInvestment],
      ['Background', background],
      ['Interest reason', interestReason],
    ];

    const textBody = `New Workshop Intake Submission — GetPaidClients

Name: ${nameStr}
Email: ${emailStr}
Phone: ${phoneStr}
Submitted At: ${submittedAt}

${answerRows.map(([label, value]) => `${label}: ${value}`).join('\n\n')}

Copy-friendly row:
${nameStr} | ${emailStr} | ${phoneStr} | ${submittedAt}`;

    const esc = (v) => String(v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const safeHtmlBody = `
      <!DOCTYPE html>
      <html>
      <head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"><title>Workshop Signup</title></head>
      <body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 640px; margin: 0 auto; padding: 20px;">
        <div style="background-color: #f4f4f4; padding: 20px; border-radius: 5px;">
          <h2 style="color: #333; margin-top: 0;">New Workshop Intake Submission — GetPaidClients</h2>
          <p><strong>Name:</strong> ${esc(nameStr)}</p>
          <p><strong>Email:</strong> ${esc(emailStr)}</p>
          <p><strong>Phone:</strong> ${esc(phoneStr)}</p>
          <p><strong>Submitted At:</strong> ${esc(submittedAt)}</p>
          <hr style="border: none; border-top: 1px solid #ddd; margin: 16px 0;" />
          ${answerRows
            .map(
              ([label, value]) =>
                `<p style="margin: 0 0 12px;"><strong>${esc(label)}:</strong><br/>${esc(value)}</p>`
            )
            .join('')}
        </div>
      </body>
      </html>
    `;

    const registration = await WorkshopRegistration.create({
      name: nameStr,
      email: emailStr,
      phone: phoneStr,
      situation,
      hoursPerWeek,
      adsBudget,
      currentRevenue,
      desiredRevenue,
      upfrontInvestment,
      background,
      interestReason,
      answers: {
        situation,
        hoursPerWeek,
        adsBudget,
        currentRevenue,
        desiredRevenue,
        upfrontInvestment,
        background,
        interestReason,
      },
      submittedAt,
    });

    const crmPayload = {
      name: nameStr,
      email: emailStr,
      phone: normalizePhone(phoneStr),
      workshop_current_situation: situation,
      workshop_hours_per_week: hoursPerWeek,
      workshop_ads_budget: adsBudget,
      workshop_current_revenue: currentRevenue,
      workshop_desired_revenue: desiredRevenue,
      workshop_upfront_investment: upfrontInvestment,
      workshop_background: background,
      workshop_interest_reason: interestReason,
      lead_source: 'youtube_website',
      ...sanitizeUtms(utms),
    };
    await enqueueWorkshopCrmLead(crmPayload, registration._id);

    // Respond immediately; send notification emails in the background.
    logger.info(`Workshop signup received: ${emailStr} (${phoneStr})`);
    const successResponse = jsonSuccess(res, 200, "You're on the list! We'll be in touch soon.");

    void (async () => {
      try {
        const recipientsDocs = await NotificationRecipient.find({ purpose: 'workshop' }).lean();
        const toList = recipientsDocs.length
          ? recipientsDocs.map((r) => r.email)
          : env.WORKSHOP_NOTIFICATION_EMAIL
            ? env.WORKSHOP_NOTIFICATION_EMAIL.split(',').map((s) => s.trim()).filter(Boolean)
            : [];

        await Promise.all(
          toList.map((to) =>
            sendEmail({
              to,
              subject: 'New Workshop Intake Submission — GetPaidClients',
              text: textBody,
              html: safeHtmlBody,
            })
              .then((r) => {
                EmailDeliveryLog.create({
                  to,
                  subject: 'New Workshop Intake Submission — GetPaidClients',
                  success: !!r.success,
                  error: r.error || '',
                  messageId: r.messageId || null,
                }).catch(() => {});
                if (!r.success) logger.warn('Workshop notification failed', { error: r.error });
              })
              .catch((e) => {
                EmailDeliveryLog.create({
                  to,
                  subject: 'New Workshop Intake Submission — GetPaidClients',
                  success: false,
                  error: e?.message || 'Failed',
                }).catch(() => {});
                logger.warn('Workshop notification failed', { error: e?.message });
              })
          )
        );
      } catch (notifyError) {
        logger.warn('Workshop notification fan-out failed', { error: notifyError?.message });
      }
    })();

    return successResponse;
  } catch (error) {
    logger.error('Workshop signup failed:', error.message);
    return jsonError(res, 500, 'Something went wrong. Please try again later.', { error: error.message });
  }
}
