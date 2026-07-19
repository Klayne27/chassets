import { useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  ArrowDownLeft,
  ArrowUpRight,
  ArrowLeftRight,
  ImagePlus,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import AmountInput from "../../components/ui/AmountInput.jsx";
import SegControl from "../../components/ui/SegControl.jsx";
import Select from "../../components/ui/Select.jsx";
import DatePicker from "../../components/ui/DatePicker.jsx";
import IconByName from "../../components/ui/IconByName.jsx";
import ConfirmDialog from "../../components/ui/ConfirmDialog.jsx";
import ImageLightbox from "../../components/ui/ImageLightbox.jsx";
import { useAccounts } from "../../hooks/queries/useAccounts.js";
import { useCategories } from "../../hooks/queries/useCategories.js";
import { useTags } from "../../hooks/queries/useTags.js";
import {
  useCreateTransaction,
  useUpdateTransaction,
  useDeleteTransaction,
} from "../../hooks/queries/useTransactions.js";
import { uploadsApi } from "../../api/endpoints.js";
import { apiErrorMessage } from "../../api/client.js";
import { pesosToCentavos, centavosToPesos } from "../../lib/currency.js";
import { inputDate } from "../../lib/dates.js";
import { colorHex } from "../../lib/constants.js";

const TYPES = [
  { value: "expense", label: "Expense", icon: <ArrowUpRight className="w-4 h-4" /> },
  { value: "income", label: "Income", icon: <ArrowDownLeft className="w-4 h-4" /> },
  { value: "transfer", label: "Transfer", icon: <ArrowLeftRight className="w-4 h-4" /> },
];

export default function TransactionForm({
  transaction = null,
  defaultDate = null,
  onDone,
}) {
  const isEdit = Boolean(transaction);
  const { data: accounts } = useAccounts();
  const { data: categories } = useCategories();
  const { data: tags } = useTags();

  const [form, setForm] = useState({
    type: transaction?.type || "expense",
    amount: centavosToPesos(transaction?.amount) || "",
    accountId: transaction?.accountId || "",
    toAccountId: transaction?.toAccountId || "",
    categoryId: transaction?.categoryId || "",
    tagIds: transaction?.tagIds || [],
    date: inputDate(transaction?.date || defaultDate || new Date()),
    note: transaction?.note || "",
    receipt: transaction?.receipt || null,
  });
  const set = (patch) => setForm((f) => ({ ...f, ...patch }));

  const [uploading, setUploading] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const fileRef = useRef(null);

  const createMutation = useCreateTransaction();
  const updateMutation = useUpdateTransaction();
  const deleteMutation = useDeleteTransaction();
  const pending = createMutation.isPending || updateMutation.isPending;

  const shouldShowTags = form.type === "expense";

  const accountId = form.accountId || accounts?.[0]?._id || "";
  const visibleCategories = (categories || []).filter(
    (c) => c.kind === (form.type === "income" ? "income" : "expense"),
  );

  // Single tag only — picking one replaces the selection, tapping it clears.
  const toggleTag = (id) => set({ tagIds: form.tagIds.includes(id) ? [] : [id] });

  const pickReceipt = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploading(true);
    try {
      const receipt = await uploadsApi.receipt(file);
      set({ receipt });
    } catch (err) {
      toast.error(apiErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const body = {
      type: form.type,
      amount: pesosToCentavos(form.amount),
      accountId,
      toAccountId: form.type === "transfer" ? form.toAccountId : null,
      categoryId: form.type === "transfer" ? null : form.categoryId,
      tagIds: form.tagIds,
      date: new Date(`${form.date}T12:00:00`).toISOString(),
      note: form.note,
      receipt: form.receipt,
    };
    if (body.amount <= 0) return toast.error("Enter an amount");
    if (form.type === "transfer" && !form.toAccountId)
      return toast.error("Pick a destination");
    if (form.type !== "transfer" && !form.categoryId)
      return toast.error("Pick a category");
    const opts = { onSuccess: onDone };
    if (isEdit) updateMutation.mutate({ id: transaction._id, ...body }, opts);
    else {
      createMutation.mutate(body);
      onDone(); // optimistic — sheet closes immediately
    }
  };

  const accountOptions = (excludeId) =>
    (accounts || [])
      .filter((a) => a._id !== excludeId)
      .map((a) => ({ value: a._id, label: a.name }));

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <SegControl options={TYPES} value={form.type} className="min-w-[276px]" onChange={(type) => set({ type })} />

      <div>
        <label className="section-label block mb-1.5">Amount</label>
        <AmountInput value={form.amount} onChange={(amount) => set({ amount })} />
      </div>

      <div className={form.type === "transfer" ? "grid grid-cols-2 gap-3" : ""}>
        <div>
          <label className="section-label block mb-1.5">
            {form.type === "transfer" ? "From" : "Account"}
          </label>
          <Select
            value={accountId}
            onChange={(v) => set({ accountId: v })}
            options={accountOptions()}
            placeholder="Pick account"
            ariaLabel={form.type === "transfer" ? "From account" : "Account"}
          />
        </div>
        {form.type === "transfer" && (
          <div>
            <label className="section-label block mb-1.5">To</label>
            <Select
              value={form.toAccountId}
              onChange={(v) => set({ toAccountId: v })}
              options={accountOptions(accountId)}
              placeholder="Pick…"
              ariaLabel="Destination account"
            />
          </div>
        )}
      </div>

      {form.type !== "transfer" && (
        <div>
          <label className="section-label block mb-1.5">Category</label>
          <div className="flex flex-wrap gap-2">
            {visibleCategories.map((category) => {
              const active = form.categoryId === category._id;
              return (
                <button
                  key={category._id}
                  type="button"
                  onClick={() => set({ categoryId: category._id })}
                  className={`inline-flex items-center gap-1.5 rounded-full border-2 border-line px-3 py-1.5 text-sm font-bold transition-all duration-100 ${
                    active
                      ? "bg-content text-surface-2 shadow-press"
                      : "bg-surface-2 hover:bg-accent-2/30"
                  }`}
                >
                  <span
                    className="w-5 h-5 rounded-full border border-line grid place-items-center"
                    style={{ background: colorHex(category.color) }}
                  >
                    <IconByName name={category.icon} className="w-3 h-3 text-ink" />
                  </span>
                  {category.name}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {shouldShowTags && 
        <div>
          <label className="section-label block mb-1.5">Tags</label>
          <div className="flex flex-wrap gap-2">
            {(tags || []).map((tag) => {
              const active = form.tagIds.includes(tag._id);
              return (
                <button
                  key={tag._id}
                  type="button"
                  onClick={() => toggleTag(tag._id)}
                  className={`rounded-full border-2 border-line px-3 py-1 text-sm font-bold transition-all duration-100 ${
                    active
                      ? "bg-accent-2 shadow-press text-ink"
                      : "bg-surface-2 hover:bg-accent-2/30"
                  }`}
                >
                  {tag.name}
                </button>
              );
            })}
          </div>
        </div>
      }

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="section-label block mb-1.5">Date</label>
          <DatePicker value={form.date} onChange={(date) => set({ date })} />
        </div>
        <div>
          <label className="section-label block mb-1.5">Note</label>
          <input
            className="input-field"
            value={form.note}
            onChange={(e) => set({ note: e.target.value })}
            placeholder="optional"
          />
        </div>
      </div>

      <div>
        <label className="section-label block mb-1.5">Receipt</label>
        {form.receipt ? (
          <div className="relative inline-block">
            <button
              type="button"
              onClick={() => setLightboxOpen(true)}
              aria-label="View receipt full size"
              className="block rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
              <img
                src={form.receipt.url}
                alt="Receipt"
                className="h-24 rounded-xl border-2 border-line object-cover"
              />
            </button>
            <button
              type="button"
              onClick={() => set({ receipt: null })}
              className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-danger border-2 border-line grid place-items-center"
              aria-label="Remove receipt"
            >
              <X className="w-3.5 h-3.5 text-ink" strokeWidth={3} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            className="btn-secondary text-sm"
            disabled={uploading}
            onClick={() => fileRef.current?.click()}
          >
            {uploading ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <ImagePlus className="w-4 h-4" />
            )}
            {uploading ? "Uploading…" : "Add photo"}
          </button>
        )}
        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={pickReceipt}
        />
      </div>

      <div className="flex gap-2 pt-1">
        {isEdit && (
          <button
            type="button"
            className="btn-danger px-4"
            onClick={() => setConfirmDelete(true)}
            aria-label="Delete transaction"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        )}
        <button
          type="submit"
          className="btn-primary flex-1"
          disabled={pending || uploading}
        >
          {isEdit ? "Save changes" : "Add"}
        </button>
      </div>

      <ImageLightbox
        src={form.receipt?.url}
        alt="Receipt"
        open={lightboxOpen && Boolean(form.receipt)}
        onClose={() => setLightboxOpen(false)}
      />

      <ConfirmDialog
        open={confirmDelete}
        title="Delete this transaction?"
        message="The account balance will be adjusted back."
        onCancel={() => setConfirmDelete(false)}
        onConfirm={() => {
          setConfirmDelete(false);
          deleteMutation.mutate(transaction._id, { onSuccess: onDone });
        }}
      />
    </form>
  );
}
