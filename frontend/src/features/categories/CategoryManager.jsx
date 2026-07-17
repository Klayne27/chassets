import { useState } from 'react';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import ResponsiveFormShell from '../../components/ui/ResponsiveFormShell.jsx';
import ConfirmDialog from '../../components/ui/ConfirmDialog.jsx';
import SkeletonList from '../../components/ui/SkeletonList.jsx';
import IconByName from '../../components/ui/IconByName.jsx';
import CategoryForm from './CategoryForm.jsx';
import { useCategories, useDeleteCategory } from '../../hooks/queries/useCategories.js';
import { colorHex } from '../../lib/constants.js';

export default function CategoryManager() {
  const { data: categories, isLoading } = useCategories();
  const deleteMutation = useDeleteCategory();
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);

  return (
    <div className="card-base p-5">
      <div className="flex items-center justify-between mb-3">
        <p className="section-label">Categories</p>
        <button
          className="btn-secondary px-3 py-1.5 text-xs"
          onClick={() => {
            setEditing(null);
            setFormOpen(true);
          }}
        >
          <Plus className="w-3.5 h-3.5" /> New
        </button>
      </div>

      {isLoading ? (
        <SkeletonList count={3} height="h-12" />
      ) : (
        <ul className="divide-y-2 divide-line/10">
          {(categories || []).map((category) => (
            <li key={category._id} className="flex items-center gap-3 py-2">
              <div
                className="w-9 h-9 rounded-lg border-2 border-line grid place-items-center shrink-0"
                style={{ background: colorHex(category.color) }}
              >
                <IconByName name={category.icon} className="w-5 h-5 text-ink" />
              </div>
              <span className="font-bold flex-1 truncate">{category.name}</span>
              {category.kind === 'income' && <span className="badge-solid">income</span>}
              <button
                className="icon-btn"
                aria-label={`Edit ${category.name}`}
                onClick={() => {
                  setEditing(category);
                  setFormOpen(true);
                }}
              >
                <Pencil className="w-4 h-4" />
              </button>
              <button
                className="icon-btn-danger"
                aria-label={`Delete ${category.name}`}
                onClick={() => setDeleting(category)}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </li>
          ))}
        </ul>
      )}

      <ResponsiveFormShell
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Edit category' : 'New category'}
      >
        <CategoryForm
          key={editing?._id || 'new'}
          category={editing}
          onDone={() => setFormOpen(false)}
        />
      </ResponsiveFormShell>

      <ConfirmDialog
        open={Boolean(deleting)}
        title={`Delete ${deleting?.name}?`}
        message="Budgets and transactions using it will lose this label."
        onCancel={() => setDeleting(null)}
        onConfirm={() => {
          deleteMutation.mutate(deleting._id);
          setDeleting(null);
        }}
      />
    </div>
  );
}
