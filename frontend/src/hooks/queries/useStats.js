import { useQuery } from '@tanstack/react-query';
import { statsApi } from '../../api/endpoints.js';

export const useSummaryStats = (params) =>
  useQuery({ queryKey: ['stats', 'summary', params], queryFn: () => statsApi.summary(params) });

export const useByCategory = (params) =>
  useQuery({
    queryKey: ['stats', 'by-category', params],
    queryFn: () => statsApi.byCategory(params),
  });

export const useByTag = (params) =>
  useQuery({ queryKey: ['stats', 'by-tag', params], queryFn: () => statsApi.byTag(params) });

export const useBalanceHistory = (params) =>
  useQuery({
    queryKey: ['stats', 'balance-history', params],
    queryFn: () => statsApi.balanceHistory(params),
  });

export const useIncomeVsExpense = (granularity = 'monthly') =>
  useQuery({
    queryKey: ['stats', 'income-vs-expense', granularity],
    queryFn: () => statsApi.incomeVsExpense(granularity),
  });

export const useByDay = (params) =>
  useQuery({ queryKey: ['stats', 'by-day', params], queryFn: () => statsApi.byDay(params) });

export const useCalendar = (month) =>
  useQuery({ queryKey: ['stats', 'calendar', month], queryFn: () => statsApi.calendar(month) });

export const useMonthlySummary = (month, enabled = true) =>
  useQuery({
    queryKey: ['stats', 'monthly-summary', month],
    queryFn: () => statsApi.monthlySummary(month),
    enabled,
  });
