import styles from './RoomPlan.module.css';

export function RoomPlan() {
  return (
    <svg
      className={styles.plan}
      viewBox="0 0 640 400"
      role="img"
      aria-labelledby="room-plan-title"
      fill="none"
    >
      <title id="room-plan-title">
        Front elevation of the nerdlyy.tech teaching room: a large board, a hologram table, and Teacher on
        stage
      </title>

      <rect x="48" y="36" width="544" height="312" rx="2" stroke="rgba(255,255,255,0.18)" />
      <line x1="48" y1="270" x2="592" y2="270" stroke="rgba(255,255,255,0.12)" />
      <line x1="320" y1="270" x2="320" y2="348" stroke="rgba(255,255,255,0.1)" />
      <line x1="48" y1="348" x2="592" y2="348" stroke="rgba(255,255,255,0.18)" />

      <rect x="148" y="78" width="344" height="194" stroke="rgba(255,255,255,0.55)" />
      <rect x="156" y="86" width="328" height="178" stroke="rgba(255,255,255,0.18)" />
      <line x1="148" y1="282" x2="234" y2="282" stroke="#f07845" strokeWidth="2" />
      <line x1="406" y1="282" x2="492" y2="282" stroke="#6689cc" strokeWidth="2" />

      <ellipse cx="320" cy="312" rx="58" ry="15" stroke="rgba(255,255,255,0.45)" />
      <ellipse cx="320" cy="310" rx="38" ry="9" stroke="rgba(255,255,255,0.24)" />

      <circle cx="470" cy="300" r="4" fill="#f07845" />
      <path
        d="M470 304v14M464 310h12M466 318l4-4 4 4"
        stroke="rgba(255,255,255,0.5)"
        strokeLinecap="round"
      />

      <text x="48" y="24" className={styles.label}>
        Studio · 14 × 12 m
      </text>
      <text x="320" y="66" textAnchor="middle" className={styles.label}>
        Board · 7.6 m
      </text>
      <text x="320" y="368" textAnchor="middle" className={styles.dimension}>
        14 m
      </text>
      <text x="470" y="284" textAnchor="middle" className={styles.label}>
        Teacher
      </text>
      <text x="320" y="338" textAnchor="middle" className={styles.label}>
        Table
      </text>

      <line x1="48" y1="362" x2="48" y2="374" stroke="rgba(255,255,255,0.3)" />
      <line x1="592" y1="362" x2="592" y2="374" stroke="rgba(255,255,255,0.3)" />
      <line x1="48" y1="370" x2="592" y2="370" stroke="rgba(255,255,255,0.18)" />
    </svg>
  );
}
