import {
  useInfiniteQuery,
  useMutation,
  useQueryClient,
} from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { transactionsApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';

export const useTransactions = (params) =>
  useInfiniteQuery({
    queryKey: ['transactions', params],
    queryFn: ({ pageParam = 1 }) =>
      transactionsApi.list({ ...params, page: pageParam, limit: 50 }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.page < last.pages ? last.page + 1 : undefined),
  });

// Every transaction write moves balances, so invalidate accounts (and the
// future stats family) alongside the list.
const invalidateAll = (qc) => {
  qc.invalidateQueries({ queryKey: ['transactions'] });
  qc.invalidateQueries({ queryKey: ['accounts'] });
  qc.invalidateQueries({ queryKey: ['stats'] });
  qc.invalidateQueries({ queryKey: ['budgets'] });
};

export const useCreateTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: transactionsApi.create,
    // Optimistic prepend: the daily action should feel instant.
    onMutate: async (body) => {
      await qc.cancelQueries({ queryKey: ['transactions'] });
      const previous = qc.getQueriesData({ queryKey: ['transactions'] });
      const optimistic = {
        ...body,
        _id: `optimistic-${Date.now()}`,
        date: body.date || new Date().toISOString(),
        optimistic: true,
      };
      qc.setQueriesData({ queryKey: ['transactions'] }, (data) => {
        if (!data?.pages?.length) return data;
        const [first, ...rest] = data.pages;
        return {
          ...data,
          pages: [{ ...first, items: [optimistic, ...first.items], total: first.total + 1 }, ...rest],
        };
      });
      return { previous };
    },
    onError: (err, _body, context) => {
      context?.previous?.forEach(([key, data]) => qc.setQueryData(key, data));
      toast.error(apiErrorMessage(err));
    },
    onSuccess: () => toast.success('Saved!'),
    onSettled: () => invalidateAll(qc),
  });
};

export const useUpdateTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, ...body }) => transactionsApi.update(id, body),
    onSuccess: () => {
      invalidateAll(qc);
      toast.success('Updated');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};

export const useDeleteTransaction = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: transactionsApi.remove,
    onSuccess: () => {
      invalidateAll(qc);
      toast.success('Deleted');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};
