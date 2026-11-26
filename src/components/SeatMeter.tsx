import { availability, seatsText } from "@/lib/format";
import type { CampusEvent } from "@/lib/types";
import styles from "./SeatMeter.module.css";

type Props = Pick<CampusEvent, "status" | "free_spots" | "capacity_limit" | "waitlist_enabled" | "registered_count">;

export function SeatMeter(props: Props) {
  const state = availability(props);
  const filled = Math.min(100, Math.round((props.registered_count / props.capacity_limit) * 100));
  return (
    <div className={styles.meter} data-state={state}>
      <span className={styles.text}>{seatsText(props)}</span>
      {state !== "closed" && (
        <span className={styles.track} role="meter" aria-valuemin={0} aria-valuemax={props.capacity_limit} aria-valuenow={props.registered_count} aria-label={`Занято ${props.registered_count} из ${props.capacity_limit}`}>
          <span className={styles.fill} style={{ inlineSize: `${filled}%` }} />
        </span>
      )}
    </div>
  );
}
