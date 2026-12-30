import { _ } from "@snappy/core";
import { Icon, Tap, type TapProps } from "@snappy/ui";

import styles from "./PaperButton.module.scss";

export type PaperButtonProps = Omit<TapProps, `children` | `cn`> & {
  icon?: Icon;
  large?: boolean;
  text: string;
  variant?: `cream` | `ink` | `paper`;
};

export const PaperButton = ({ icon, large = false, text, variant = `ink`, ...tapProps }: PaperButtonProps) => (
  <Tap {...tapProps} cn={_.cn(styles.root, styles[variant], large && styles.large)}>
    {icon === undefined ? undefined : <Icon icon={icon} />}
    {text}
  </Tap>
);
