import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { accountsApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';

export const useAccounts = (includeArchived = false) =>
  useQuery({
    queryKey: ['accounts', { includeArchived }],
    queryFn: () => accountsApi.list(includeArchived),
  });

const useAccountMutation = (fn, successMsg) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['accounts'] });
      if (successMsg) toast.success(successMsg);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};

export const useCreateAccount = () =>
  useAccountMutation((body) => accountsApi.create(body), 'Account added');

export const useUpdateAccount = () =>
  useAccountMutation(({ id, ...body }) => accountsApi.update(id, body), 'Account updated');

export const useArchiveAccount = () =>
  useAccountMutation((id) => accountsApi.archive(id), 'Account archived');
