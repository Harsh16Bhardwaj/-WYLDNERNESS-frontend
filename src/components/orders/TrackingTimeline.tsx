import { FiPackage, FiTruck, FiHome, FiNavigation, FiCheckCircle } from 'react-icons/fi';
import type { TrackingRecord, TrackingStatus } from '../../features/orders/types';

export const trackingLabels: Record<TrackingStatus, string> = {
  maharashtra_distributor: 'Maharashtra distributor',
  delhi_transit: 'Delhi transit',
  delhi_distributor: 'Delhi distributor',
  out_for_delivery: 'Out for delivery',
  delivered: 'Delivered',
};
const stages = [
  {
    status: 'maharashtra_distributor',
    Icon: FiPackage,
  },
  {
    status: 'delhi_transit',
    Icon: FiTruck,
  },
  {
    status: 'delhi_distributor',
    Icon: FiHome,
  },
  {
    status: 'out_for_delivery',
    Icon: FiNavigation,
  },
  {
    status: 'delivered',
    Icon: FiCheckCircle,
  },
] as const;

export function TrackingTimeline({ record }: { record: TrackingRecord }) {
  return (
    <ol className="tracking-timeline" aria-label="Simulated delivery milestones">
      {stages.map(({ status, Icon }, index) => {
        const reached = record.milestones.find((milestone) => milestone.status === status);
        const current = index === record.currentStage;
        return (
          <li
            key={status}
            className={`tracking-milestone ${reached ? 'is-complete' : ''} ${current ? 'is-current' : ''}`}
            aria-current={current ? 'step' : undefined}
          >
            <span className="tracking-icon">
              <Icon size={24} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-sm font-semibold">{trackingLabels[status]}</p>
              <p className="mt-2 text-xs text-muted">
                {reached ? (
                  <time dateTime={reached.reachedAt}>
                    {new Date(reached.reachedAt).toLocaleTimeString('en-IN')}
                  </time>
                ) : (
                  'Upcoming'
                )}
              </p>
              {current && (
                <p className="mt-2 text-xs font-semibold text-pine">
                  {index === 4 ? 'Journey complete' : 'Current milestone'}
                </p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
