import { useMemo } from 'react';
import Donut from './Donut.jsx';
import { categorySlotMap, OTHER_COLOR, CATEGORICAL } from '../../lib/chartColors.js';
import { useIsDark } from '../../hooks/useIsDark.js';

// Spend by category. Slices render in STABLE category order (creation order =
// the validated palette order); categories beyond the 8 slots fold into a
// single gray "Other". Legend rows (sorted by value) carry identity in text.
export default function CategoryDonut({ rows = [], categories = [] }) {
  const dark = useIsDark();

  const slices = useMemo(() => {
    const slotMap = categorySlotMap(categories, dark);
    const byId = Object.fromEntries(rows.map((r) => [String(r.categoryId), r]));
    const palette = dark ? CATEGORICAL.dark : CATEGORICAL.light;
    const ordered = [...categories].sort(
      (a, b) => new Date(a.createdAt) - new Date(b.createdAt)
    );
    const named = [];
    let other = 0;
    ordered.forEach((category, i) => {
      const row = byId[String(category._id)];
      if (!row?.total) return;
      if (i < palette.length) {
        named.push({ name: category.name, value: row.total, color: slotMap[category._id] });
      } else {
        other += row.total;
      }
    });
    // uncategorized / deleted-category rows fold into Other too
    rows.forEach((r) => {
      if (!categories.some((c) => String(c._id) === String(r.categoryId))) other += r.total;
    });
    if (other > 0) named.push({ name: 'Other', value: other, color: OTHER_COLOR });
    return named;
  }, [rows, categories, dark]);

  return <Donut slices={slices} emptyText="No spending yet" />;
}
