// The select-only combobox uses a portaled listbox with rich option labels.
export const SelectAria = {
  list: { role: `listbox` },
  option: (selected: boolean) => ({ "aria-selected": selected, "role": `option` }),
  optionRole: `option`,
  trigger: (activeDescendant: string | undefined) => ({
    "aria-activedescendant": activeDescendant,
    "role": `combobox`,
  }),
} as const;
