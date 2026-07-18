import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { recurringApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';

export const useRecurring = () =>
  useQuery({ queryKey: ['recurring'], queryFn: recurringApi.list });

// post-now moves balances + creates a transaction, so invalidate broadly.
const invalidate = (qc, broad = false) => {
  qc.invalidateQueries({ queryKey: ['recurring'] });
  if (broad) {
    qc.invalidateQueries({ queryKey: ['transactions'] });
    qc.invalidateQueries({ queryKey: ['accounts'] });
    qc.invalidateQueries({ queryKey: ['stats'] });
    qc.invalidateQueries({ queryKey: ['budgets'] });
  }
};

const useRecurringMutation = (fn, successMsg, broad = false) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      invalidate(qc, broad);
      if (successMsg) toast.success(successMsg);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};

export const useCreateRecurring = () =>
  useRecurringMutation((body) => recurringApi.create(body), 'Recurring charge added');
export const useUpdateRecurring = () =>
  useRecurringMutation(({ id, ...body }) => recurringApi.update(id, body), 'Saved');
export const useDeleteRecurring = () =>
  useRecurringMutation((id) => recurringApi.remove(id), 'Removed');
export const usePostNow = () =>
  useRecurringMutation((id) => recurringApi.postNow(id), 'Posted', true);
