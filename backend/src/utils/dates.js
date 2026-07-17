import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc.js';
import timezone from 'dayjs/plugin/timezone.js';

dayjs.extend(utc);
dayjs.extend(timezone);

// Her day boundaries, not the server's (Render runs UTC).
export const APP_TZ = 'Asia/Manila';

export const manilaNow = () => dayjs().tz(APP_TZ);
export const startOfDayManila = (d = manilaNow()) => dayjs(d).tz(APP_TZ).startOf('day');
export const endOfDayManila = (d = manilaNow()) => dayjs(d).tz(APP_TZ).endOf('day');
export const startOfMonthManila = (d = manilaNow()) => dayjs(d).tz(APP_TZ).startOf('month');
export const endOfMonthManila = (d = manilaNow()) => dayjs(d).tz(APP_TZ).endOf('month');

export { dayjs };
