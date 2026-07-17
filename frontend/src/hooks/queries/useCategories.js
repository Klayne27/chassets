import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import toast from 'react-hot-toast';
import { categoriesApi } from '../../api/endpoints.js';
import { apiErrorMessage } from '../../api/client.js';

export const useCategories = () =>
  useQuery({
    queryKey: ['categories'],
    queryFn: categoriesApi.list,
    staleTime: 5 * 60_000,
  });

const useCategoryMutation = (fn, successMsg) => {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['categories'] });
      if (successMsg) toast.success(successMsg);
    },
    onError: (err) => toast.error(apiErrorMessage(err)),
  });
};

export const useCreateCategory = () =>
  useCategoryMutation((body) => categoriesApi.create(body), 'Category added');

export const useUpdateCategory = () =>
  useCategoryMutation(({ id, ...body }) => categoriesApi.update(id, body), 'Category updated');

export const useDeleteCategory = () =>
  useCategoryMutation((id) => categoriesApi.remove(id), 'Category deleted');
