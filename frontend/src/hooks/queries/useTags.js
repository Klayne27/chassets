import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { tagsApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';

export const useTags = () =>
  useQuery({
    queryKey: ['tags'],
    queryFn: tagsApi.list,
    staleTime: 5 * 60_000,
  });

const useTagMutation = (fn, successMsg) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['tags'] });
      if (successMsg) toast.success(successMsg);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};

export const useCreateTag = () => useTagMutation((body) => tagsApi.create(body), 'Tag added');
export const useUpdateTag = () =>
  useTagMutation(({ id, ...body }) => tagsApi.update(id, body), 'Tag updated');
export const useDeleteTag = () => useTagMutation((id) => tagsApi.remove(id), 'Tag deleted');
