import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { loansApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';

export const useLoans = () => useQuery({ queryKey: ['loans'], queryFn: loansApi.list });

// Linked loans move balances and create transactions → invalidate broadly.
const invalidate = (qc) => {
  qc.invalidateQueries({ queryKey: ['loans'] });
  qc.invalidateQueries({ queryKey: ['transactions'] });
  qc.invalidateQueries({ queryKey: ['accounts'] });
  qc.invalidateQueries({ queryKey: ['stats'] });
  qc.invalidateQueries({ queryKey: ['categories'] }); // Loans category may appear
};

const useLoanMutation = (fn, successMsg) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      invalidate(qc);
      if (successMsg) toast.success(successMsg);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};

export const useCreateLoan = () => useLoanMutation((body) => loansApi.create(body), 'Loan added');
export const useUpdateLoan = () =>
  useLoanMutation(({ id, ...body }) => loansApi.update(id, body), 'Saved');
export const useDeleteLoan = () => useLoanMutation((id) => loansApi.remove(id), 'Loan deleted');
export const useAddRepayment = () =>
  useLoanMutation(({ id, ...body }) => loansApi.addRepayment(id, body), 'Repayment recorded');
export const useRemoveRepayment = () =>
  useLoanMutation(
    ({ id, repaymentId }) => loansApi.removeRepayment(id, repaymentId),
    'Repayment removed'
  );
