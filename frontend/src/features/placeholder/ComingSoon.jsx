import { Construction } from 'lucide-react';
import EmptyState from '../../components/ui/EmptyState.jsx';

export default function ComingSoon({ title }) {
  return (
    <div className="space-y-4">
      <h1 className="font-display font-bold text-2xl">{title}</h1>
      <EmptyState
        icon={<Construction className="w-7 h-7 text-ink dark:text-content" />}
        title={`${title} is coming in a later phase`}
        caption="the skeleton is ready for it ✨"
      />
    </div>
  );
}
