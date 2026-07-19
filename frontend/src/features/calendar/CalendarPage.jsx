import { useMemo, useState } from 'react';
import dayjs from 'dayjs';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import Money from '../../components/ui/Money.jsx';
import DayDetailSheet from './DayDetailSheet.jsx';
import { useCalendar } from '../../hooks/queries/useStats.js';
import { formatCompact } from '../../lib/currency.js';

const WEEKDAYS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];

export default function CalendarPage() {
  const [month, setMonth] = useState(dayjs().format('YYYY-MM'));
  const { data, isLoading } = useCalendar(month);
  const [selectedDay, setSelectedDay] = useState(null);

  const byDay = useMemo(
    () => Object.fromEntries((data?.days || []).map((d) => [d.day, d])),
    [data]
  );

  // Build the grid: leading blanks for the first weekday, then each day.
  const cells = useMemo(() => {
    const first = dayjs(`${month}-01`);
    const daysInMonth = first.daysInMonth();
    const leading = first.day(); // 0=Sun
    const out = [];
    for (let i = 0; i < leading; i += 1) out.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      out.push(first.date(d).format('YYYY-MM-DD'));
    }
    return out;
  }, [month]);

  const monthTotals = (data?.days || []).reduce(
    (acc, d) => ({ expense: acc.expense + d.expense, income: acc.income + d.income }),
    { expense: 0, income: 0 }
  );

  const todayKey = dayjs().format('YYYY-MM-DD');
  const shift = (n) => setMonth(dayjs(`${month}-01`).add(n, 'month').format('YYYY-MM'));

  return (
    <div className="space-y-4">
      <h1 className="font-display font-bold text-2xl">Calendar</h1>

      <div className="flex items-center justify-center gap-2">
        <button className="icon-btn" onClick={() => shift(-1)} aria-label="Previous month">
          <ChevronLeft className="w-5 h-5" />
        </button>
        <span className="font-display font-bold w-40 text-center">
          {dayjs(`${month}-01`).format('MMMM YYYY')}
        </span>
        <button className="icon-btn" onClick={() => shift(1)} aria-label="Next month">
          <ChevronRight className="w-5 h-5" />
        </button>
      </div>

      {/* lg: totals ride beside the grid so they're visible without scrolling */}
      <div className="space-y-4 lg:flex lg:items-start lg:gap-4 lg:space-y-0">
        <div className="flex-1 min-w-0">
      {isLoading ? (
        <SkeletonList count={1} height="h-80" />
      ) : (
        <div className="card-base p-3 sm:p-4 ">
          <div className="grid grid-cols-7 mb-1">
            {WEEKDAYS.map((w, i) => (
              <div key={i} className="text-center text-[11px] font-bold text-content-muted py-1">
                {w}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1 sm:gap-1.5">
            {cells.map((day, i) => {
              if (!day) return <div key={`b${i}`} />;
              const cell = byDay[day];
              const isToday = day === todayKey;
              const hasActivity = Boolean(cell);
              return (
                <button
                  key={day}
                  onClick={() => setSelectedDay(day)}
                  className={`aspect-square rounded-xl border-2 p-1 flex flex-col items-center justify-start transition-all duration-100 ease-out-soft
                    hover:-translate-y-0.5 hover:shadow-soft
                    ${isToday ? 'border-line bg-accent-2/40' : 'border-line/25'}
                    ${hasActivity ? 'bg-surface-2' : ''}`}
                >
                  <span
                    className={`text-xs font-bold leading-none mt-0.5 ${
                      isToday ? 'text-ink dark:text-content' : ''
                    }`}
                  >
                    {dayjs(day).date()}
                  </span>
                  {cell && (
                    <span className="mt-auto w-full flex flex-col items-center gap-0.5 leading-none">
                      {cell.expense > 0 && (
                        <span className="text-[9px] font-bold text-danger">
                          {formatCompact(cell.expense)}
                        </span>
                      )}
                      {cell.income > 0 && (
                        <span className="text-[9px] font-bold text-success">
                          +{formatCompact(cell.income)}
                        </span>
                      )}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>
      )}
        </div>

        <div className="card-base p-4 flex items-center justify-around text-sm lg:w-56 lg:shrink-0 lg:flex-col lg:gap-4">
          <div className="text-center">
            <p className="section-label">Spent</p>
            <Money centavos={monthTotals.expense} className="font-bold text-danger" />
          </div>
          <div className="w-px h-8 bg-line/20 lg:w-full lg:h-px" />
          <div className="text-center">
            <p className="section-label">Earned</p>
            <Money centavos={monthTotals.income} className="font-bold text-success" />
          </div>
        </div>
      </div>

      <DayDetailSheet day={selectedDay} onClose={() => setSelectedDay(null)} />
    </div>
  );
}
