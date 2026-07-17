import dayjs from 'dayjs';

// Her device runs in Asia/Manila, so local time == app time on the client.
export const rangeForFilter = ({ preset, customFrom, customTo }) => {
  if (preset === 'week') {
    return { from: dayjs().startOf('week'), to: dayjs().endOf('week') };
  }
  if (preset === 'month') {
    return { from: dayjs().startOf('month'), to: dayjs().endOf('month') };
  }
  return {
    from: customFrom ? dayjs(customFrom).startOf('day') : null,
    to: customTo ? dayjs(customTo).endOf('day') : null,
  };
};

export const dayKey = (d) => dayjs(d).format('YYYY-MM-DD');

export const dayLabel = (d) => {
  const date = dayjs(d);
  if (date.isSame(dayjs(), 'day')) return 'Today';
  if (date.isSame(dayjs().subtract(1, 'day'), 'day')) return 'Yesterday';
  return date.format('ddd, MMM D');
};

export const inputDate = (d = new Date()) => dayjs(d).format('YYYY-MM-DD');
