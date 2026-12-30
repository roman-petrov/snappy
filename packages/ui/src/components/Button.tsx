import { _ } from "@snappy/core";

import { $ } from "../$";
import styles from "./Button.module.scss";
import { Icon } from "./Icon";
import { Tap, type TapProps } from "./Tap";

export type ButtonProps = Omit<TapProps, `children` | `cn`> & {
  cn?: string;
  icon?: Icon;
  large?: boolean;
  text: string;
  type?: `default` | `ghost` | `primary`;
};

export const Button = ({ cn = ``, icon, large = false, text, type = `default`, ...tapProps }: ButtonProps) => (
  <Tap
    {...tapProps}
    cn={_.cn(
      styles.root,
      $.typography(large ? `buttonLarge` : `button`),
      type === `primary` ? styles.primary : type === `ghost` ? styles.ghost : styles.default,
      large && styles.large,
      cn,
    )}
  >
    {icon === undefined ? undefined : <Icon icon={icon} />}
    {text}
  </Tap>
);
