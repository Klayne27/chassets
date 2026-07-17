import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { budgetsApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';

export const useBudgets = (month) =>
  useQuery({
    queryKey: ['budgets', month || 'current'],
    queryFn: () => budgetsApi.list(month),
  });

const useBudgetMutation = (fn, successMsg) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['budgets'] });
      qc.invalidateQueries({ queryKey: ['stats'] });
      if (successMsg) toast.success(successMsg);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};

export const useUpsertBudget = () =>
  useBudgetMutation(({ categoryId, amount }) => budgetsApi.upsert(categoryId, amount), 'Budget saved');

export const useDeleteBudget = () =>
  useBudgetMutation((categoryId) => budgetsApi.remove(categoryId), 'Budget removed');
