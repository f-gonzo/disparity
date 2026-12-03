import styles from './release-badge.module.css';

export default function ReleaseBadge({ stage }: { stage: 'Beta' | 'Alpha' }) {
  return <span className={styles.badge} data-stage={stage}>{stage}</span>;
}
