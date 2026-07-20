import RecurringCharge from '../models/RecurringCharge.js';
import { ApiError } from '../middleware/errorHandler.js';
import * as transactionService from './transactionService.js';
import * as alertService from './alertService.js';
import { APP_TZ, dayjs, manilaNow, endOfDayManila } from '../utils/dates.js';

// Anchor chosen start dates to Manila noon so day math never straddles a tz
// boundary (Render runs UTC; her "due day" is Asia/Manila).
const atManilaNoon = (dateLike) =>
  dayjs(dateLike).tz(APP_TZ).hour(12).minute(0).second(0).millisecond(0);

// The next occurrence after `fromDate`, based on frequency + anchors.
export function advance(charge, fromDate) {
  const d = dayjs(fromDate).tz(APP_TZ);
  if (charge.frequency === 'weekly') return d.add(1, 'week');
  if (charge.frequency === 'yearly') return d.add(1, 'year');
  // monthly: keep the anchored day-of-month, clamped to the target month length
  const next = d.add(1, 'month');
  const dom = Math.min(charge.dayOfMonth || d.date(), next.daysInMonth());
  return next.date(dom);
}

// Derive the schedule fields from a chosen first-due date + frequency.
export function scheduleFieldsFrom(startDate, frequency) {
  if (!['weekly', 'monthly', 'yearly'].includes(frequency)) {
    throw new ApiError(400, 'Invalid frequency', 'VALIDATION');
  }
  const start = atManilaNoon(startDate);
  if (!start.isValid()) throw new ApiError(400, 'Invalid start date', 'VALIDATION');
  return {
    frequency,
    nextDueDate: start.toDate(),
    dayOfMonth: start.date(),
    weekday: start.day(),
    month: start.month() + 1,
  };
}

// Auto-post every occurrence that is due (<= end of today, Manila). The atomic
// advance of nextDueDate is the idempotency lock: the cron tick and the lazy
// fallback can run concurrently and never double-post. Catch-up is implicit —
// a charge whose nextDueDate is still <= cutoff after advancing is re-selected
// and posted again on its own original date.
async function postDueCharges() {
  const cutoff = endOfDayManila().toDate();
  let guard = 0;
  const results = [];

  while (guard++ < 500) {
    const charge = await RecurringCharge.findOne({
      isActive: true,
      nextDueDate: { $lte: cutoff },
    });
    if (!charge) break;

    const dueDate = charge.nextDueDate;
    const nextDue = advance(charge, dueDate).toDate();

    // Claim: only proceed if nextDueDate still equals the value we read.
    const claimed = await RecurringCharge.findOneAndUpdate(
      { _id: charge._id, nextDueDate: dueDate },
      { $set: { nextDueDate: nextDue, lastPostedAt: new Date() } }
    );
    if (!claimed) continue; // another runner claimed it; re-loop

    // Past the charge's end date → stop, don't post this occurrence.
    if (charge.endDate && dayjs(dueDate).isAfter(dayjs(charge.endDate))) {
      await RecurringCharge.updateOne({ _id: charge._id }, { isActive: false });
      continue;
    }

    const tx = await transactionService.createTransaction(
      charge.userId,
      {
        type: charge.type,
        amount: charge.amount,
        accountId: charge.accountId,
        categoryId: charge.categoryId,
        tagIds: charge.tagIds,
        date: dueDate, // posted on its real due date, even after downtime
        note: charge.note,
      },
      { recurringChargeId: charge._id }
    );
    results.push(tx._id);
    await alertService.notifyAutoPost(charge);

    // If the advanced date is now beyond the end date, deactivate.
    if (charge.endDate && dayjs(nextDue).isAfter(dayjs(charge.endDate))) {
      await RecurringCharge.updateOne({ _id: charge._id }, { isActive: false });
    }
  }
  return results;
}

async function sendReminders() {
  const now = manilaNow();
  const charges = await RecurringCharge.find({ isActive: true });
  for (const c of charges) {
    const due = dayjs(c.nextDueDate).tz(APP_TZ);
    const remindFrom = due.subtract(c.reminderDaysBefore, 'day');
    const alreadyReminded =
      c.remindedForDueDate && dayjs(c.remindedForDueDate).isSame(c.nextDueDate);
    // Only while the due date is still ahead and inside the reminder window.
    if (!alreadyReminded && due.isAfter(now) && now.isAfter(remindFrom)) {
      await alertService.notifyReminder(c);
      await RecurringCharge.updateOne({ _id: c._id }, { remindedForDueDate: c.nextDueDate });
    }
  }
}

// Called by the scheduler tick and the lazy fallback middleware.
export async function runDueTasks() {
  const posted = await postDueCharges();
  await sendReminders();
  return posted;
}

// Manual "post it now" — posts today and rolls the schedule forward one period.
export async function postNow(userId, id) {
  const charge = await RecurringCharge.findOne({ _id: id, userId });
  if (!charge) throw new ApiError(404, 'Recurring charge not found', 'NOT_FOUND');
  const tx = await transactionService.createTransaction(
    userId,
    {
      type: charge.type,
      amount: charge.amount,
      accountId: charge.accountId,
      categoryId: charge.categoryId,
      tagIds: charge.tagIds,
      date: new Date(),
      note: charge.note,
    },
    { recurringChargeId: charge._id }
  );
  charge.nextDueDate = advance(charge, charge.nextDueDate).toDate();
  charge.lastPostedAt = new Date();
  await charge.save();
  return tx;
}
