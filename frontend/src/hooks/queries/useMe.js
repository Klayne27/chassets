import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { meApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';

export const useMe = () =>
  useQuery({
    queryKey: ['me'],
    queryFn: meApi.get,
    staleTime: 5 * 60_000,
  });

export const useUpdateMe = () => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: meApi.update,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['me'] });
      toast.success('Saved');
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};
