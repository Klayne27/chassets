import { useState } from 'react';
import { Plus, X } from 'lucide-react';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import { useTags, useCreateTag, useDeleteTag } from '../../hooks/queries/useTags.js';

export default function TagManager() {
  const { data: tags, isLoading } = useTags();
  const createMutation = useCreateTag();
  const deleteMutation = useDeleteTag();
  const [newTag, setNewTag] = useState('');
  const [deleting, setDeleting] = useState(null);

  const addTag = (e) => {
    e.preventDefault();
    if (!newTag.trim()) return;
    createMutation.mutate({ name: newTag.trim() }, { onSuccess: () => setNewTag('') });
  };

  return (
    <div className="card-base p-5">
      <p className="section-label mb-3">Tags</p>

      {isLoading ? (
        <SkeletonList count={1} height="h-10" />
      ) : (
        <div className="flex flex-wrap gap-2 mb-4">
          {(tags || []).map((tag) => (
            <span
              key={tag._id}
              className="badge-solid !text-sm !px-3 !py-1 inline-flex items-center gap-1.5"
            >
              {tag.name}
              <button
                className="hover:text-danger transition-colors"
                aria-label={`Delete ${tag.name}`}
                onClick={() => setDeleting(tag)}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      <form onSubmit={addTag} className="flex gap-2">
        <input
          className="input-field flex-1"
          value={newTag}
          onChange={(e) => setNewTag(e.target.value)}
          placeholder="New tag…"
        />
        <button
          type="submit"
          className="btn-secondary px-4 shrink-0"
          disabled={!newTag.trim() || createMutation.isPending}
          aria-label="Add tag"
        >
          <Plus className="w-4 h-4" />
        </button>
      </form>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete tag "${deleting?.name}"?`}
        message="Transactions keep their other tags."
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          deleteMutation.mutate(deleting._id);
          setDeleting(null);
        }}
      />
    </div>
  );
}
